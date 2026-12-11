import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { CheckCircle2Icon, ReceiptIcon, UserPlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { PageTitle } from './-components/page-bits'
import { PatientFormDialog } from './-components/patient-form-dialog'
import type { ClinicPatient } from './-lib/billing'

export const Route = createFileRoute('/_app/reception/add-patient')({
  component: AddPatientPage,
})

function AddPatientPage() {
  const [open, setOpen] = useState(true)
  const [saved, setSaved] = useState<ClinicPatient | null>(null)

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <PageTitle
        icon={UserPlusIcon}
        title="Add patient"
        description="Register a walk-in. The patient ID is generated when you save."
        actions={
          <Button icon={<UserPlusIcon />} onClick={() => setOpen(true)}>
            Add patient
          </Button>
        }
      />

      {saved && (
        <Card className="max-w-xl">
          <CardContent className="space-y-4 pt-6">
            <div className="flex items-center gap-3">
              <CheckCircle2Icon className="size-8 text-green-600" />
              <div>
                <div className="font-semibold">{saved.name} is registered</div>
                <div className="text-sm text-muted-foreground">
                  Patient ID <strong>{saved.code}</strong>
                </div>
              </div>
            </div>
            <Button asChild>
              <Link to="/reception/billing/new" search={{ patientId: saved.id }}>
                <ReceiptIcon /> Create bill for {saved.code}
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <PatientFormDialog open={open} onClose={() => setOpen(false)} onSaved={setSaved} />
    </div>
  )
}
