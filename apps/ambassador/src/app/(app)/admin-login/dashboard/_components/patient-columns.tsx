'use client'

import { ColumnDef } from '@tanstack/react-table'
import { Checkbox } from '@/components/ui/checkbox'
import { DataTableColumnHeader } from '@/components/ui/column-header'
import { PatientsAmbassadorType } from '@/lib/types'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import ReportContent from './report-content'
import { Score } from '@/payload/types'
import SuperJSON from 'superjson'
import { Button } from '@/components/ui/button'
import PatientAction from './patient-action'

export const patientsColumns: ColumnDef<PatientsAmbassadorType>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'id',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Patient ID" />
    ),
  },
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Name" />
    ),
  },
  {
    accessorKey: 'age',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="age" />
    ),
  },
  {
    accessorKey: 'gender',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Gender" />
    ),
  },
  {
    accessorKey: 'mobileNumber',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Mobile" />
    ),
  },
  {
    accessorKey: 'email',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Email" />
    ),
  },
  {
    accessorKey: 'ambassadorId',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Ambassador Id" />
    ),
  },
  {
    accessorKey: 'ambassador.name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Ambassador Name" />
    ),
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
  },
  {
    accessorKey: 'grades',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Report" />
    ),
    cell: ({ row }) => {
      const rawGrades = row.original.grades as string | Score[]
      const grades: Score[] =
        typeof rawGrades === 'string' ? SuperJSON.parse(rawGrades) : rawGrades

      return (
        <Dialog>
          <DialogTrigger asChild>
            <Button size="sm">Report</Button>
          </DialogTrigger>
          <DialogContent className="flex h-[90vh] max-w-4xl flex-col">
            <DialogHeader>
              <DialogTitle>Test Results of the Patient</DialogTitle>
            </DialogHeader>
            <div className="min-h-0 flex-1">
              {grades.length > 0 ? (
                <ReportContent grades={grades} />
              ) : (
                <p>No data</p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      return <PatientAction row={row} />
    },
  },
]
