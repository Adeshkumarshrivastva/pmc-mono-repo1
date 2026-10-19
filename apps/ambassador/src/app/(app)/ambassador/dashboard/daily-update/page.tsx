'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { submitDailyUpdate } from './actions'
import { getAssignedTasks } from '../tasks.actions'
import { useFormStatus } from 'react-dom'
import { renderSafe } from '@/lib/utils'
import { withBasePath } from '@/lib/base-path'
import { FileTextIcon, ImageIcon, XIcon } from 'lucide-react'

type Task = {
  id: string
  title: string
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" className="w-full md:w-auto" disabled={pending}>
      {pending ? 'Submitting...' : 'Submit Daily Update'}
    </Button>
  )
}

export default function DailyUpdate() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [submitted, setSubmitted] = useState(false)
  const [tasks, setTasks] = useState<Task[]>([])
  const [selectedTaskId, setSelectedTaskId] = useState<string>('none')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    getAssignedTasks().then((data) => {
      setTasks(data as Task[])
    }).catch(() => {})
  }, [])

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  function removePhoto() {
    setPhotoFile(null)
    setPhotoPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function removePdf() {
    setPdfFile(null)
    if (pdfInputRef.current) pdfInputRef.current.value = ''
  }

  async function uploadPhoto(): Promise<string | null> {
    if (!photoFile) return null
    const formData = new FormData()
    formData.append('file', photoFile)
    const res = await fetch(withBasePath('/api/upload'), { method: 'POST', body: formData })
    if (!res.ok) throw new Error('Photo upload failed')
    const data = await res.json()
    return data.url as string
  }

  async function uploadPdf(): Promise<string | null> {
    if (!pdfFile) return null
    const formData = new FormData()
    formData.append('file', pdfFile)
    const res = await fetch(withBasePath('/api/upload'), { method: 'POST', body: formData })
    if (!res.ok) throw new Error('PDF upload failed')
    const data = await res.json()
    return data.url as string
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Daily Working Update</h1>

      <Card>
        <CardHeader>
          <CardTitle>Submit Your Daily Update</CardTitle>
          <CardDescription>Fill in your daily work activities and the person you met.</CardDescription>
        </CardHeader>
        <CardContent>
          {submitted ? (
            <div className="text-center py-8">
              <h3 className="text-xl font-bold text-green-600 mb-2">Update Submitted!</h3>
              <p className="text-muted-foreground">Your daily update has been successfully saved.</p>
            </div>
          ) : (
            <form
              action={async (formData) => {
                setUploading(true)
                try {
                  if (selectedTaskId && selectedTaskId !== 'none') {
                    formData.set('taskId', selectedTaskId)
                  }
                  const [photoUrl, pdfUrl] = await Promise.all([uploadPhoto(), uploadPdf()])
                  if (photoUrl) formData.set('photo', photoUrl)
                  if (pdfUrl) formData.set('pdfUrl', pdfUrl)
                  await submitDailyUpdate(formData)
                  setSubmitted(true)
                  setPhotoFile(null)
                  setPhotoPreview(null)
                  setPdfFile(null)
                  setTimeout(() => setSubmitted(false), 3000)
                } finally {
                  setUploading(false)
                }
              }}
              className="space-y-4"
            >
              <input type="hidden" name="date" value={date} />

              <div className="space-y-2">
                <label htmlFor="date" className="block text-sm font-medium">
                  Date
                </label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              {tasks.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium">
                    Related Task <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a task (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No specific task</SelectItem>
                      {tasks.map((task) => (
                        <SelectItem key={task.id} value={task.id}>
                          {renderSafe(task.title)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="personName" className="block text-sm font-medium">
                  Person Name <span className="text-destructive">*</span>
                </label>
                <Input
                  id="personName"
                  name="personName"
                  type="text"
                  placeholder="Name of the person you met"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="personMobile" className="block text-sm font-medium">
                    Mobile Number <span className="text-destructive">*</span>
                  </label>
                  <Input
                    id="personMobile"
                    name="personMobile"
                    type="tel"
                    placeholder="Person's mobile number"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="personEmail" className="block text-sm font-medium">
                    Email <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <Input
                    id="personEmail"
                    name="personEmail"
                    type="email"
                    placeholder="Person's email address"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="description" className="block text-sm font-medium">
                  Description <span className="text-destructive">*</span>
                </label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Describe your interaction and work today..."
                  rows={5}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Photo Upload */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium">
                    Photo <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  {photoPreview ? (
                    <div className="relative inline-block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoPreview}
                        alt="Preview"
                        className="h-32 w-32 rounded-md object-cover border"
                      />
                      <button
                        type="button"
                        onClick={removePhoto}
                        className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5"
                      >
                        <XIcon className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 cursor-pointer border border-dashed rounded-md px-4 py-6 text-muted-foreground hover:bg-muted/50 transition-colors w-full justify-center"
                    >
                      <ImageIcon className="h-5 w-5" />
                      <span className="text-sm">Click to upload photo</span>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </div>

                {/* PDF Upload */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium">
                    PDF Document <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  {pdfFile ? (
                    <div className="flex items-center gap-2 border rounded-md px-4 py-3 bg-muted/30">
                      <FileTextIcon className="h-5 w-5 text-red-500 shrink-0" />
                      <span className="text-sm truncate flex-1">{pdfFile.name}</span>
                      <button
                        type="button"
                        onClick={removePdf}
                        className="bg-destructive text-destructive-foreground rounded-full p-0.5 shrink-0"
                      >
                        <XIcon className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => pdfInputRef.current?.click()}
                      className="flex items-center gap-2 cursor-pointer border border-dashed rounded-md px-4 py-6 text-muted-foreground hover:bg-muted/50 transition-colors w-full justify-center"
                    >
                      <FileTextIcon className="h-5 w-5" />
                      <span className="text-sm">Click to upload PDF</span>
                    </div>
                  )}
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                  />
                </div>
              </div>

              <SubmitButton />
              {uploading && (
                <p className="text-sm text-muted-foreground">Uploading files...</p>
              )}
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
