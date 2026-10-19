import { Table } from '@tanstack/react-table'
import { SlidersHorizontal } from 'lucide-react'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'

interface FilterProps<TData> {
  table: Table<TData>
}

export function Filter<TData>({ table }: FilterProps<TData>) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          icon={<SlidersHorizontal className="m-2 h-4 w-4" />}
          variant="outline"
        >
          Filter
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Filter </SheetTitle>
          <SheetDescription>
            Filter the data according to your needs using the filters below.
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-6 py-4">
          <div className="grid grid-cols-4 items-center gap-8">
            <Label className="text-right">ID</Label>
            <Input
              placeholder="Filter Id"
              value={(table.getColumn('id')?.getFilterValue() as string) ?? ''}
              onChange={(event) =>
                table.getColumn('id')?.setFilterValue(event.target.value)
              }
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-8">
            <Label className="text-right">Profession</Label>
            <Input
              placeholder="Filter Profession"
              value={
                (table
                  .getColumn('currentProfession')
                  ?.getFilterValue() as string) ?? ''
              }
              onChange={(event) =>
                table
                  .getColumn('currentProfession')
                  ?.setFilterValue(event.target.value)
              }
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-8">
            <Label className="text-right">Designation</Label>
            <Input
              placeholder="Filter Designation"
              value={
                (table.getColumn('designation')?.getFilterValue() as string) ??
                ''
              }
              onChange={(event) =>
                table
                  .getColumn('designation')
                  ?.setFilterValue(event.target.value as string)
              }
              className="col-span-3"
            />
          </div>
        </div>
        <SheetFooter>
          <SheetClose asChild>
            <Button type="submit">Save changes</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
