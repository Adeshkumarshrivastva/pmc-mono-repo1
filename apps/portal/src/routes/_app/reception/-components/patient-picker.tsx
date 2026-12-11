import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useDebounce } from 'use-debounce'
import { SearchIcon, UserPlusIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { billingApi, billingKeys, GENDER_LABELS, GENDERS, type Gender, type PatientRow } from '../-lib/billing'

export type PickedPatient = Pick<PatientRow, 'id' | 'code' | 'name' | 'phone' | 'age' | 'gender' | 'address' | 'status'>

export type NewPatientDraft = { name: string; phone: string; email: string; age: string; gender: Gender | '' }

export type PatientSelection =
  | { kind: 'existing'; patient: PickedPatient }
  | { kind: 'new'; draft: NewPatientDraft }
  | null

export function newPatientPayload(draft: NewPatientDraft) {
  const age = draft.age.trim() ? Number(draft.age) : undefined
  return {
    name: draft.name.trim(),
    phone: draft.phone.trim() || undefined,
    email: draft.email.trim() || undefined,
    age: Number.isFinite(age) ? age : undefined,
    gender: draft.gender || undefined,
  }
}

// Search the clinic register, or register a walk-in right here (it is saved with the bill/prescription).
// `nameOnly` is for forms that already ask for phone/age/gender themselves.
export function PatientPicker({
  value,
  onChange,
  nameOnly = false,
}: {
  value: PatientSelection
  onChange: (value: PatientSelection) => void
  nameOnly?: boolean
}) {
  const [search, setSearch] = useState('')
  const [debounced] = useDebounce(search.trim(), 250)
  const [focused, setFocused] = useState(false)

  const resultsQuery = useQuery({
    queryKey: billingKeys.patients({ search: debounced, picker: true }),
    queryFn: () => billingApi.patients({ search: debounced, page: 1, pageSize: 8 }),
    enabled: focused && value === null,
  })

  // Registers the walk-in straight away so the patient gets their PAT id before billing
  const queryClient = useQueryClient()
  const saveMutation = useMutation({
    mutationFn: (draft: NewPatientDraft) => billingApi.createPatient(newPatientPayload(draft)),
    onSuccess: (patient) => {
      toast.success(`Patient saved as ${patient.code}`)
      queryClient.invalidateQueries({ queryKey: billingKeys.all })
      onChange({ kind: 'existing', patient })
    },
    onError: (error) => toast.error(error.message),
  })

  if (value?.kind === 'existing') {
    const patient = value.patient
    return (
      <div className="flex items-start justify-between gap-3 rounded-lg border bg-muted/30 p-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{patient.name}</span>
            <Badge variant="outline">{patient.code}</Badge>
            {patient.status === 'INACTIVE' && <Badge variant="destructive">Inactive</Badge>}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {[
              patient.phone,
              patient.age != null ? `${patient.age} yrs` : null,
              patient.gender ? GENDER_LABELS[patient.gender] : null,
            ]
              .filter(Boolean)
              .join(' · ') || 'No contact details'}
          </div>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)} icon={<XIcon />}>
          Change
        </Button>
      </div>
    )
  }

  if (value?.kind === 'new') {
    const draft = value.draft
    const update = (patch: Partial<NewPatientDraft>) => onChange({ kind: 'new', draft: { ...draft, ...patch } })
    return (
      <div className="space-y-3 rounded-lg border border-dashed p-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-medium">
            <UserPlusIcon className="h-4 w-4" /> New patient — registered when you save
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            Search existing instead
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="np-name">Full name</Label>
            <Input id="np-name" value={draft.name} onChange={(event) => update({ name: event.target.value })} />
          </div>
          {!nameOnly && (
            <>
              <div className="space-y-1">
                <Label htmlFor="np-phone">Phone</Label>
                <Input
                  id="np-phone"
                  value={draft.phone}
                  onChange={(event) => update({ phone: event.target.value })}
                  placeholder="10-digit mobile"
                  inputMode="tel"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="np-age">Age</Label>
                <Input
                  id="np-age"
                  value={draft.age}
                  onChange={(event) => update({ age: event.target.value.replace(/\D/g, '').slice(0, 3) })}
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-1">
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
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="np-email">Email (optional — the bill is emailed here)</Label>
                <Input
                  id="np-email"
                  type="email"
                  value={draft.email}
                  onChange={(event) => update({ email: event.target.value })}
                />
              </div>
            </>
          )}
        </div>
        {!nameOnly && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">Save now to get the patient ID and use it for the bill.</span>
            <Button
              type="button"
              size="sm"
              loading={saveMutation.isPending}
              disabled={!draft.name.trim() || saveMutation.isPending}
              onClick={() => saveMutation.mutate(draft)}
            >
              Save patient
            </Button>
          </div>
        )}
      </div>
    )
  }

  const results = resultsQuery.data?.data ?? []
  const showResults = focused

  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        placeholder="Search patient by name, phone or PAT number…"
        className="pl-8"
        autoComplete="off"
      />
      {showResults && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-md border bg-popover shadow-md">
          {resultsQuery.isFetching && results.length === 0 && (
            <div className="px-3 py-2 text-sm text-muted-foreground">Searching…</div>
          )}
          {results.map((patient) => (
            <button
              key={patient.id}
              type="button"
              className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-accent"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange({ kind: 'existing', patient })
                setSearch('')
              }}
            >
              <span className="min-w-0">
                <span className="font-medium">{patient.name}</span>
                <span className="ml-2 text-xs text-muted-foreground">{patient.phone ?? 'no phone'}</span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{patient.code}</span>
            </button>
          ))}
          <button
            type="button"
            className="flex w-full items-center gap-2 border-t px-3 py-2 text-left text-sm font-medium text-primary hover:bg-accent"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              const digits = search.replace(/\D/g, '')
              const looksLikePhone = digits.length >= 7 && digits.length === search.replace(/[\s+-]/g, '').length
              onChange({
                kind: 'new',
                draft: {
                  name: looksLikePhone ? '' : search.trim(),
                  phone: looksLikePhone ? search.trim() : '',
                  email: '',
                  age: '',
                  gender: '',
                },
              })
              setSearch('')
            }}
          >
            <UserPlusIcon className="h-4 w-4" /> Register new patient{search.trim() ? ` “${search.trim()}”` : ''}
          </button>
        </div>
      )}
    </div>
  )
}
