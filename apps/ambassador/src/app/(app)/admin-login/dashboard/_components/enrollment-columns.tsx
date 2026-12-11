'use client'

import { ColumnDef } from '@tanstack/react-table'
import { FileText, IdCardIcon } from 'lucide-react'
import Link from 'next/link'
import { Checkbox } from '@/components/ui/checkbox'
import { DataTableColumnHeader } from '../../../../../components/ui/column-header'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { EnrollmentsType } from '@/types/enrollment-schema'
import DisplayMedia from '../../../../../components/ui/display-media'
import ColumnsAction from './column-action'
import { File } from '@prisma/client'

export const enrollmentsColumns: ColumnDef<EnrollmentsType>[] = [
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
      <DataTableColumnHeader column={column} title="Enrollment ID" />
    ),
    cell: ({ row }) => {
      const id = row.getValue('id') as string
      return (
        <Link
          className={buttonVariants({ variant: 'link' })}
          href={`/admin-login/dashboard/enrollment/${id}`}
        >
          <Button variant="link">{id}</Button>
        </Link>
      )
    },
  },
  {
    accessorKey: 'ambassadorCode',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Ambassador ID" />
    ),
    cell: ({ row }) => {
      const code = row.getValue('ambassadorCode') as string | null
      return code || <span className="text-xs text-muted-foreground">-</span>
    },
  },
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Name" />
    ),
  },
  {
    accessorKey: 'email',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Email" />
    ),
  },
  {
    accessorKey: 'mobileNumber',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Mobile" />
    ),
  },
  {
    accessorKey: 'governmentDocument',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Govt. ID" />
    ),
    cell: ({ row }) => {
      const govtId = row.getValue('governmentDocument') as File | null
      if (!govtId) {
        return <span className="text-xs text-muted-foreground">-</span>
      }
      return (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm">
              <IdCardIcon className="h-5 w-5" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Government ID of the Applicant</DialogTitle>
            </DialogHeader>
            <DisplayMedia
              media={govtId.url}
              mimeType={govtId.mimeType}
              width={500}
              height={500}
              className="h-full w-full rounded-2xl object-cover"
              alt="Government Id"
            />
          </DialogContent>
        </Dialog>
      )
    },
  },
  {
    accessorKey: 'educationalQualification',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Education" />
    ),
  },
  {
    accessorKey: 'currentProfession',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Profession" />
    ),
  },
  {
    accessorKey: 'designation',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Designation" />
    ),
  },
  {
    accessorKey: 'educationalDocument',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Educational Doc." />
    ),
    cell: ({ row }) => {
      const educationalDoc = row.getValue('educationalDocument') as File
      return (
        <Dialog>
          <DialogTrigger asChild>
            <FileText className="h-6 w-12" />
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Educational certificate of the Applicant
              </DialogTitle>
            </DialogHeader>
            <DisplayMedia
              media={educationalDoc.url}
              mimeType={educationalDoc.mimeType}
              width={500}
              height={500}
              className="h-full w-full rounded-2xl object-cover"
              alt="Eduactional Document"
            />
          </DialogContent>
        </Dialog>
      )
    },
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const status = row.getValue('status') as string
      const styles: Record<string, string> = {
        PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
        APPROVED: 'bg-green-100 text-green-800 border-green-200',
        REJECTED: 'bg-red-100 text-red-800 border-red-200',
      }
      return (
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status] ?? 'bg-gray-100 text-gray-800'}`}
        >
          {status}
        </span>
      )
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      return <ColumnsAction row={row} />
    },
  },
]
