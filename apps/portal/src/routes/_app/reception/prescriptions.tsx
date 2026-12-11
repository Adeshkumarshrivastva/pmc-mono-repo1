import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useDebounce } from 'use-debounce'
import { z } from 'zod'
import { toast } from 'sonner'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  FileTextIcon,
  ImageIcon,
  DownloadIcon,
  ImagePlusIcon,
  PlusIcon,
  SendIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/ui/table-skeleton'
import { TablePagination } from '@/components/ui/table-pagination'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { honoClient } from '@/lib/hono-client'
import { queryClient } from '@/lib/query-client'
import { downloadBlobAsFile } from '@/lib/utils'
import letterheadTop from '@/assets/billing/letterhead-top.jpg'
import letterheadBottom from '@/assets/billing/letterhead-bottom.jpg'
import {
  billingApi,
  billingKeys,
  formatDay,
  GENDER_LABELS,
  GENDERS,
  todayISO,
  unwrap,
  openWhatsapp,
  type Gender,
  type Prescription,
  type PrescriptionDetail,
  downscaleImage,
} from './-lib/billing'
import { BackLink, DoctorField, EmptyState, PageTitle } from './-components/page-bits'
import { PatientPicker, newPatientPayload, type PatientSelection } from './-components/patient-picker'

export const Route = createFileRoute('/_app/reception/prescriptions')({
  validateSearch: z.object({ patientId: z.string().optional(), rx: z.string().optional() }),
  component: PrescriptionsPage,
})

const MAX_PHOTOS = 6

type Draft = {
  patient: PatientSelection
  age: string
  gender: Gender | ''
  phone: string
  address: string
  doctor: string
  date: string
  complaint: string
  investigation: string
  diagnosis: string
  followUpDate: string
  photos: string[]
}

const emptyDraft = (): Draft => ({
  patient: null,
  age: '',
  gender: '',
  phone: '',
  address: '',
  doctor: '',
  date: todayISO(),
  complaint: '',
  investigation: '',
  diagnosis: '',
  followUpDate: '',
  photos: [],
})

type Tab = 'create' | 'preview' | 'records' | 'photos'
type Shot = { src: string; caption: string }

function PrescriptionsPage() {
  const navigate = useNavigate()
  const { patientId, rx } = Route.useSearch()
  const [tab, setTab] = useState<Tab>(rx ? 'preview' : 'create')
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [error, setError] = useState('')
  const [photoBusy, setPhotoBusy] = useState(false)
  const [viewer, setViewer] = useState<{ list: Shot[]; index: number } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const update = (patch: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...patch }))

  // A saved prescription pinned to Preview (after saving, or opened from the records)
  const [previewId, setPreviewId] = useState<string | null>(rx ?? null)
  const previewQuery = useQuery({
    queryKey: billingKeys.prescription(previewId ?? ''),
    queryFn: () => billingApi.prescription(previewId!),
    enabled: Boolean(previewId),
  })

  const presetQuery = useQuery({
    queryKey: billingKeys.patient(patientId ?? ''),
    queryFn: () => billingApi.patient(patientId!),
    enabled: Boolean(patientId),
  })
  useEffect(() => {
    if (presetQuery.data) pickPatient({ kind: 'existing', patient: presetQuery.data.patient })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetQuery.data])

  // Picking a registered patient pulls their details in once
  const pickPatient = (selection: PatientSelection) => {
    if (selection?.kind === 'existing') {
      const patient = selection.patient
      update({
        patient: selection,
        age: patient.age != null ? String(patient.age) : '',
        gender: patient.gender ?? '',
        phone: patient.phone ?? '',
        address: patient.address ?? '',
      })
    } else if (selection?.kind === 'new' && draft.patient?.kind !== 'new' && selection.draft.phone) {
      // A phone number typed into the search carries over to the form's phone field
      update({ patient: selection, phone: selection.draft.phone })
    } else {
      update({ patient: selection })
    }
  }

  const save = useMutation({
    mutationFn: async () => {
      const patient = draft.patient
      if (!patient) throw new Error('Choose a patient or register a new one')
      if (patient.kind === 'new' && !patient.draft.name.trim()) throw new Error('Enter the new patient’s name')
      const age = draft.age.trim() ? Number(draft.age) : undefined
      return unwrap<{ prescription: Prescription }>(
        honoClient.server.billing.prescriptions.$post({
          json: {
            ...(patient.kind === 'existing'
              ? { patientId: patient.patient.id }
              : {
                  newPatient: newPatientPayload({
                    name: patient.draft.name,
                    phone: draft.phone,
                    email: patient.draft.email,
                    age: draft.age,
                    gender: draft.gender,
                  }),
                }),
            patientAge: Number.isFinite(age) ? age : undefined,
            patientGender: draft.gender || undefined,
            patientPhone: draft.phone.trim() || undefined,
            patientAddress: draft.address.trim() || undefined,
            doctor: draft.doctor.trim() || undefined,
            prescribedOn: draft.date,
            complaint: draft.complaint.trim() || undefined,
            investigation: draft.investigation.trim() || undefined,
            diagnosis: draft.diagnosis.trim() || undefined,
            followUpDate: draft.followUpDate || undefined,
            photos: draft.photos,
          },
        }),
      )
    },
    onSuccess: async ({ prescription }) => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast.success(`Prescription ${prescription.number} saved`)
      setDraft(emptyDraft())
      setError('')
      setPreviewId(prescription.id)
      setTab('preview')
    },
    onError: (err: Error) => setError(err.message),
  })

  const pickPhotos = async (files: FileList | null) => {
    const images = Array.from(files ?? []).filter((file) => file.type.startsWith('image/'))
    if (images.length === 0) return
    const room = MAX_PHOTOS - draft.photos.length
    if (room <= 0) return toast.error(`Up to ${MAX_PHOTOS} photos per prescription`)
    setPhotoBusy(true)
    try {
      const added = await Promise.all(images.slice(0, room).map(downscaleImage))
      setDraft((prev) => ({ ...prev, photos: [...prev.photos, ...added] }))
      toast.success(`${added.length} photo${added.length > 1 ? 's' : ''} added`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add that image')
    } finally {
      setPhotoBusy(false)
    }
  }

  // After the doctor writes the medicines by hand on the printed form, reception uploads that page back
  const handwrittenInputRef = useRef<HTMLInputElement>(null)
  const uploadHandwritten = useMutation({
    mutationFn: async (files: FileList | null) => {
      const images = Array.from(files ?? []).filter((file) => file.type.startsWith('image/'))
      if (images.length === 0) throw new Error('Choose a photo of the handwritten prescription')
      const photos = await Promise.all(images.slice(0, MAX_PHOTOS).map(downscaleImage))
      return unwrap<{ prescription: Prescription }>(
        honoClient.server.billing.prescriptions[':id'].photos.$post({ param: { id: previewId! }, json: { photos } }),
      )
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast.success('Handwritten prescription uploaded to the patient’s record')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  // Opens reception's own WhatsApp with the patient's number and the PDF link typed in: the doctor's
  // handwritten copy if it was uploaded, otherwise the printed form
  const sendOnWhatsapp = useMutation({
    mutationFn: () =>
      openWhatsapp(() =>
        unwrap<{ copy: 'printed' | 'handwritten'; phone: string; message: string }>(
          honoClient.server.billing.prescriptions[':id'].share.$post({
            param: { id: previewId! },
            json: { copy: 'auto' },
          }),
        ),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const downloadPdf = useMutation({
    mutationFn: async () => {
      const response = await honoClient.server.billing.prescriptions[':id'].pdf.$get({ param: { id: previewId! } })
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(body?.error ?? 'Could not download the PDF')
      }
      return response.blob()
    },
    onSuccess: (blob) => downloadBlobAsFile(blob, `${preview?.number || 'prescription'}.pdf`),
    onError: (err: Error) => toast.error(err.message),
  })

  const draftShots: Shot[] = draft.photos.map((src, i) => ({ src, caption: `Draft photo ${i + 1}` }))
  const draftName =
    draft.patient?.kind === 'existing'
      ? draft.patient.patient.name
      : draft.patient?.kind === 'new'
        ? draft.patient.draft.name
        : ''
  const draftHasContent = Boolean(
    draftName.trim() ||
      draft.complaint.trim() ||
      draft.investigation.trim() ||
      draft.diagnosis.trim() ||
      draft.photos.length,
  )

  const preview: LetterheadData | null =
    previewId && previewQuery.data
      ? fromSaved(previewQuery.data)
      : !previewId && draftHasContent
        ? {
            code: draft.patient?.kind === 'existing' ? draft.patient.patient.code : '',
            number: '',
            date: draft.date,
            name: draftName,
            age: draft.age,
            gender: draft.gender ? GENDER_LABELS[draft.gender] : '',
            phone: draft.phone,
            address: draft.address,
            doctor: draft.doctor,
            complaint: draft.complaint,
            investigation: draft.investigation,
            diagnosis: draft.diagnosis,
            followUpDate: draft.followUpDate,
            photos: draft.photos,
          }
        : null

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/dashboard" label="Back to Dashboard" />
      <PageTitle
        icon={FileTextIcon}
        title="Prescriptions"
        description="Prepare the letterhead prescription for the doctor — medicines are written in by hand."
      />

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
          <TabsList>
            <TabsTrigger value="create" className="gap-1.5">
              <PlusIcon className="h-4 w-4" /> New prescription
            </TabsTrigger>
            <TabsTrigger value="preview" className="gap-1.5">
              <EyeIcon className="h-4 w-4" /> Preview
            </TabsTrigger>
            <TabsTrigger value="records" className="gap-1.5">
              <FileTextIcon className="h-4 w-4" /> All records
            </TabsTrigger>
            <TabsTrigger value="photos" className="gap-1.5">
              <ImageIcon className="h-4 w-4" /> All photos
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            void pickPhotos(event.target.files)
            event.target.value = ''
          }}
        />
      </div>

      {draft.photos.length > 0 && tab === 'create' && (
        <div className="no-print space-y-2">
          <div className="text-xs font-medium text-muted-foreground">
            Attached to this prescription · {draft.photos.length}/{MAX_PHOTOS}
          </div>
          <div className="flex flex-wrap gap-3">
            {draft.photos.map((src, i) => (
              <div key={i} className="relative">
                <button type="button" onClick={() => setViewer({ list: draftShots, index: i })} className="block">
                  <img src={src} alt={`Attached photo ${i + 1}`} className="h-20 w-20 rounded-md border object-cover" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute -right-2 -top-2 rounded-full border bg-background p-0.5 text-muted-foreground hover:text-red-600"
                  onClick={() => update({ photos: draft.photos.filter((_, index) => index !== i) })}
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'create' && (
        <Card className="no-print">
          <CardContent className="space-y-5 pt-6">
            {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="space-y-2">
              <Label>Patient</Label>
              <PatientPicker value={draft.patient} onChange={pickPatient} nameOnly />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="rx-age">Age</Label>
                <Input
                  id="rx-age"
                  value={draft.age}
                  onChange={(event) => update({ age: event.target.value.replace(/\D/g, '').slice(0, 3) })}
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-2">
                <Label>Gender</Label>
                <Select
                  value={draft.gender || undefined}
                  onValueChange={(gender) => update({ gender: gender as Gender })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    {GENDERS.map((gender) => (
                      <SelectItem key={gender} value={gender}>
                        {GENDER_LABELS[gender]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rx-phone">Phone</Label>
                <Input
                  id="rx-phone"
                  value={draft.phone}
                  onChange={(event) => update({ phone: event.target.value })}
                  inputMode="tel"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rx-date">Date</Label>
                <Input
                  id="rx-date"
                  type="date"
                  value={draft.date}
                  onChange={(event) => update({ date: event.target.value })}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="rx-address">Address</Label>
                <Input
                  id="rx-address"
                  value={draft.address}
                  onChange={(event) => update({ address: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rx-doctor">Doctor</Label>
                <DoctorField id="rx-doctor" value={draft.doctor} onChange={(doctor) => update({ doctor })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rx-follow">Follow-up date</Label>
                <Input
                  id="rx-follow"
                  type="date"
                  value={draft.followUpDate}
                  onChange={(event) => update({ followUpDate: event.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rx-cc">Complaint</Label>
              <Input
                id="rx-cc"
                value={draft.complaint}
                onChange={(event) => update({ complaint: event.target.value })}
                placeholder="e.g. Low mood and poor sleep for 3 weeks"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rx-ix">Investigation</Label>
              <Input
                id="rx-ix"
                value={draft.investigation}
                onChange={(event) => update({ investigation: event.target.value })}
                placeholder="Tests advised or already done"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rx-dx">Diagnosis</Label>
              <Input
                id="rx-dx"
                value={draft.diagnosis}
                onChange={(event) => update({ diagnosis: event.target.value })}
              />
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                icon={<ImagePlusIcon />}
                loading={photoBusy}
                disabled={photoBusy || draft.photos.length >= MAX_PHOTOS}
                onClick={() => fileInputRef.current?.click()}
              >
                Attach photo
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setDraft(emptyDraft())}>
                  Clear
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setPreviewId(null)
                    setTab('preview')
                  }}
                >
                  Preview
                </Button>
                <Button type="button" loading={save.isPending} disabled={save.isPending} onClick={() => save.mutate()}>
                  Save prescription
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'preview' && (
        <section className="space-y-3">
          {previewId && previewQuery.isPending ? (
            <TableSkeleton rows={6} columns={2} />
          ) : preview ? (
            <>
              {/* Same width as the letterhead below; the buttons share it equally */}
              <div className="no-print mx-auto flex w-full max-w-3xl flex-wrap items-center gap-2">
                {!previewId && <span className="text-sm text-muted-foreground">Draft — not saved yet</span>}
                <div className="flex w-full flex-wrap gap-2 [&>button]:flex-1">
                  {previewId && draftHasContent && (
                    <Button variant="outline" onClick={() => setPreviewId(null)}>
                      Preview form draft
                    </Button>
                  )}
                  {previewId && (
                    <>
                      <input
                        ref={handwrittenInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        onChange={(event) => {
                          uploadHandwritten.mutate(event.target.files)
                          event.target.value = ''
                        }}
                      />
                      <Button
                        variant="outline"
                        icon={<ImagePlusIcon />}
                        loading={uploadHandwritten.isPending}
                        disabled={uploadHandwritten.isPending || preview.photos.length >= MAX_PHOTOS}
                        onClick={() => handwrittenInputRef.current?.click()}
                      >
                        Upload handwritten copy
                      </Button>
                    </>
                  )}
                  {previewId && (
                    <Button
                      variant="outline"
                      icon={<SendIcon />}
                      loading={sendOnWhatsapp.isPending}
                      disabled={sendOnWhatsapp.isPending || !preview.phone}
                      title={preview.phone ? `Sends to ${preview.phone}` : 'No phone number on this prescription'}
                      onClick={() => sendOnWhatsapp.mutate()}
                    >
                      {preview.photos.length > 0 ? 'Send handwritten copy on WhatsApp' : 'Send on WhatsApp'}
                    </Button>
                  )}
                  {previewId && (
                    <Button
                      variant="outline"
                      icon={<DownloadIcon />}
                      loading={downloadPdf.isPending}
                      disabled={downloadPdf.isPending}
                      onClick={() => downloadPdf.mutate()}
                    >
                      Download
                    </Button>
                  )}
                </div>
              </div>
              <Letterhead data={preview} />
            </>
          ) : (
            <EmptyState>
              Fill the “New prescription” form, or open one from “All records” — its letterhead shows here.
            </EmptyState>
          )}
        </section>
      )}

      {tab === 'records' && (
        <RecordsTab
          onOpen={(id) => {
            setPreviewId(id)
            setTab('preview')
            navigate({ to: '/reception/prescriptions', search: { rx: id }, replace: true })
          }}
          onDeleted={(id) => {
            if (previewId === id) setPreviewId(null)
          }}
        />
      )}

      {tab === 'photos' && (
        <PhotosTab
          draftShots={draftShots}
          onAdd={() => fileInputRef.current?.click()}
          canAdd={draft.photos.length < MAX_PHOTOS && !photoBusy}
          onView={(list, index) => setViewer({ list, index })}
          onOpen={(id) => {
            setPreviewId(id)
            setTab('preview')
          }}
        />
      )}

      <PhotoViewer viewer={viewer} onChange={setViewer} />
    </div>
  )
}

type LetterheadData = {
  code: string
  number: string
  date: string
  name: string
  age: string
  gender: string
  phone: string
  address: string
  doctor: string
  complaint: string
  investigation: string
  diagnosis: string
  followUpDate: string
  photos: string[]
}

function fromSaved({ prescription, patient }: PrescriptionDetail): LetterheadData {
  return {
    code: patient?.code ?? '',
    number: prescription.number,
    date: prescription.prescribedOn,
    name: prescription.patientName,
    age: prescription.patientAge != null ? String(prescription.patientAge) : '',
    gender: prescription.patientGender ? GENDER_LABELS[prescription.patientGender] : '',
    phone: prescription.patientPhone ?? '',
    address: prescription.patientAddress ?? '',
    doctor: prescription.doctor ?? '',
    complaint: prescription.complaint ?? '',
    investigation: prescription.investigation ?? '',
    diagnosis: prescription.diagnosis ?? '',
    followUpDate: prescription.followUpDate ?? '',
    photos: prescription.photos,
  }
}

function Letterhead({ data }: { data: LetterheadData }) {
  return (
    <div className="print-area mx-auto flex min-h-[760px] max-w-3xl flex-col overflow-hidden rounded-lg border bg-white text-gray-900">
      <img src={letterheadTop} alt="Positive Mind Care and Research Centre" className="block h-auto w-full" />
      <div className="flex-1 px-8 pb-6 pt-4">
        <p className="mb-3 text-center text-xs italic text-[#385246]">सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः</p>
        <div className="mb-3 flex flex-wrap justify-between gap-2 border-b-2 border-[#385246] pb-2 text-xs text-gray-500">
          <span>
            Patient ID: <strong className="text-gray-900">{data.code || '—'}</strong>
          </span>
          <span>
            Date: <strong className="text-gray-900">{data.date ? formatDay(data.date) : '—'}</strong>
          </span>
        </div>
        <div className="mb-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <span>
            <b className="text-gray-500">Name:</b> {data.name || '—'}
          </span>
          <span>
            <b className="text-gray-500">Age:</b> {data.age || '—'}
          </span>
          <span>
            <b className="text-gray-500">Gender:</b> {data.gender || '—'}
          </span>
          <span>
            <b className="text-gray-500">Phone:</b> {data.phone || '—'}
          </span>
        </div>
        <p className="mb-1.5 text-sm">
          <b className="text-gray-500">Address:</b> {data.address || '—'}
        </p>
        {data.doctor && (
          <p className="mb-1.5 text-sm">
            <b className="text-gray-500">Doctor:</b> {data.doctor}
          </p>
        )}
        {data.complaint && (
          <p className="mb-1.5 text-sm">
            <b className="text-gray-500">Complaint:</b> {data.complaint}
          </p>
        )}
        {data.investigation && (
          <p className="mb-1.5 text-sm">
            <b className="text-gray-500">Investigation:</b> {data.investigation}
          </p>
        )}
        {data.diagnosis && (
          <p className="mb-1.5 text-sm">
            <b className="text-gray-500">Diagnosis:</b> {data.diagnosis}
          </p>
        )}
        <div className="mt-3 border-t-2 border-[#385246] pt-2 text-2xl font-bold text-[#385246]">&#8478;</div>
        {/* Blank room under the ℞ — the doctor writes the medicines in by hand */}
        <div className="min-h-[300px]" aria-hidden="true" />
        {data.photos.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            {data.photos.map((src, i) => (
              <img
                key={i}
                src={src}
                alt={`Attachment ${i + 1}`}
                className="max-h-64 w-full rounded border object-contain"
              />
            ))}
          </div>
        )}
        {data.followUpDate && (
          <p className="mt-4 text-sm">
            <b className="text-gray-500">Follow-up:</b> {formatDay(data.followUpDate)}
          </p>
        )}
        <div className="mt-10 text-right">
          <small className="ml-auto block w-44 border-t pt-1 text-[10px] text-gray-500">Signature</small>
        </div>
      </div>
      <img src={letterheadBottom} alt="" className="mt-auto block h-auto w-full" />
    </div>
  )
}

function RecordsTab({ onOpen, onDeleted }: { onOpen: (id: string) => void; onDeleted: (id: string) => void }) {
  const [search, setSearch] = useState('')
  const [debounced] = useDebounce(search.trim(), 300)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [deleting, setDeleting] = useState<Prescription | null>(null)

  const params = { search: debounced, page, pageSize }
  const listQuery = useQuery({
    queryKey: billingKeys.prescriptions(params),
    queryFn: () => billingApi.prescriptions(params),
    placeholderData: keepPreviousData,
  })

  const remove = useMutation({
    mutationFn: (rx: Prescription) =>
      unwrap(honoClient.server.billing.prescriptions[':id'].$delete({ param: { id: rx.id } })).then(() => rx),
    onSuccess: async (rx) => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      onDeleted(rx.id)
      setDeleting(null)
      toast.success(`Prescription ${rx.number} deleted`)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const data = listQuery.data
  return (
    <div className="no-print space-y-4">
      <div className="relative md:w-80">
        <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Search Rx number, patient, diagnosis…"
          className="pl-8"
        />
      </div>
      {listQuery.isError ? (
        <EmptyState>{listQuery.error.message}</EmptyState>
      ) : !data ? (
        <TableSkeleton rows={6} columns={6} />
      ) : data.data.length === 0 ? (
        <EmptyState>{debounced ? 'No prescriptions match that search.' : 'No prescriptions yet.'}</EmptyState>
      ) : (
        <>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rx</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Age / Gender</TableHead>
                  <TableHead>Diagnosis</TableHead>
                  <TableHead>Photos</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((rx) => (
                  <TableRow key={rx.id}>
                    <TableCell className="font-medium">{rx.number}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDay(rx.prescribedOn)}</TableCell>
                    <TableCell>{rx.patientName}</TableCell>
                    <TableCell>
                      {rx.patientAge ?? '—'}
                      {rx.patientGender && (
                        <span className="text-muted-foreground"> · {GENDER_LABELS[rx.patientGender]}</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-56 truncate">{rx.diagnosis || '—'}</TableCell>
                    <TableCell>{rx.photoCount > 0 ? <Badge variant="outline">{rx.photoCount}</Badge> : '—'}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="outline" onClick={() => onOpen(rx.id)}>
                          Open
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Delete prescription"
                          onClick={() => setDeleting(rx)}
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {data.pagination.totalPages > 1 && (
            <TablePagination
              page={page}
              onPageChange={setPage}
              pageSize={pageSize}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setPage(1)
              }}
              totalPages={data.pagination.totalPages}
            />
          )}
        </>
      )}

      <Dialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete prescription?</DialogTitle>
            <DialogDescription>
              {deleting?.number} for {deleting?.patientName} will be permanently removed, with its photos.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={remove.isPending}
              disabled={remove.isPending}
              onClick={() => deleting && remove.mutate(deleting)}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PhotosTab({
  draftShots,
  onAdd,
  canAdd,
  onView,
  onOpen,
}: {
  draftShots: Shot[]
  onAdd: () => void
  canAdd: boolean
  onView: (list: Shot[], index: number) => void
  onOpen: (id: string) => void
}) {
  const [pageSize, setPageSize] = useState(10)
  const photosQuery = useQuery({
    queryKey: billingKeys.prescriptions({ withPhotos: true, pageSize }),
    queryFn: () => billingApi.prescriptions({ withPhotos: true, page: 1, pageSize }),
    placeholderData: keepPreviousData,
  })
  const groups = photosQuery.data?.data ?? []
  const nothing = draftShots.length === 0 && groups.length === 0

  return (
    <div className="no-print space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Reports and handwritten notes attached to prescriptions.</p>
        <Button variant="outline" icon={<ImagePlusIcon />} disabled={!canAdd} onClick={onAdd}>
          Add photo to the new prescription
        </Button>
      </div>
      {photosQuery.isPending ? (
        <TableSkeleton rows={3} columns={4} />
      ) : nothing ? (
        <EmptyState>No photos yet. Up to {MAX_PHOTOS} photos can be attached to each prescription.</EmptyState>
      ) : (
        <>
          {draftShots.length > 0 && (
            <PhotoGroup title="Current prescription · not saved yet" shots={draftShots} onView={onView} />
          )}
          {groups.map((rx) => {
            const shots = rx.photos.map((src, i) => ({
              src,
              caption: `${rx.number} · ${rx.patientName} · photo ${i + 1}`,
            }))
            return (
              <PhotoGroup
                key={rx.id}
                title={`${rx.number} — ${rx.patientName} · ${formatDay(rx.prescribedOn)}`}
                shots={shots}
                onView={onView}
                action={
                  <Button size="sm" variant="outline" onClick={() => onOpen(rx.id)}>
                    Open prescription
                  </Button>
                }
              />
            )
          })}
          {photosQuery.data && photosQuery.data.pagination.total > groups.length && (
            <Button variant="outline" loading={photosQuery.isFetching} onClick={() => setPageSize((size) => size + 10)}>
              Load more
            </Button>
          )}
        </>
      )}
    </div>
  )
}

function PhotoGroup({
  title,
  shots,
  onView,
  action,
}: {
  title: string
  shots: Shot[]
  onView: (list: Shot[], index: number) => void
  action?: React.ReactNode
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {shots.map((shot, i) => (
          <button key={i} type="button" onClick={() => onView(shots, i)} className="block cursor-zoom-in">
            <img
              src={shot.src}
              alt={shot.caption}
              className="h-36 w-full rounded-md border object-cover hover:border-primary"
            />
          </button>
        ))}
      </div>
    </div>
  )
}

function PhotoViewer({
  viewer,
  onChange,
}: {
  viewer: { list: Shot[]; index: number } | null
  onChange: (viewer: { list: Shot[]; index: number } | null) => void
}) {
  const step = (delta: number) =>
    viewer && onChange({ ...viewer, index: (viewer.index + delta + viewer.list.length) % viewer.list.length })

  useEffect(() => {
    if (!viewer) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') step(1)
      if (event.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const shot = viewer?.list[viewer.index]
  return (
    <Dialog open={viewer !== null} onOpenChange={(open) => !open && onChange(null)}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="text-sm">{shot?.caption}</DialogTitle>
          <DialogDescription>
            {viewer && viewer.list.length > 1 ? `${viewer.index + 1} of ${viewer.list.length}` : ' '}
          </DialogDescription>
        </DialogHeader>
        {shot && <img src={shot.src} alt={shot.caption} className="max-h-[70vh] w-full rounded-md object-contain" />}
        {viewer && viewer.list.length > 1 && (
          <DialogFooter className="sm:justify-between">
            <Button variant="outline" icon={<ChevronLeftIcon />} onClick={() => step(-1)}>
              Previous
            </Button>
            <Button variant="outline" icon={<ChevronRightIcon />} iconPosition="right" onClick={() => step(1)}>
              Next
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
