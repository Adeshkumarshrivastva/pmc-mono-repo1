import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { PencilIcon, PlusIcon, SearchIcon, StethoscopeIcon, Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
import { honoClient } from '@/lib/hono-client'
import { queryClient } from '@/lib/query-client'
import {
  billingApi,
  billingKeys,
  CATEGORY_LABELS,
  formatINR,
  PACKAGE_OPTIONS,
  SERVICE_CATEGORIES,
  unwrap,
  type BillingService,
  type ServiceCategory,
} from './-lib/billing'
import { BackLink, EmptyState, PageTitle } from './-components/page-bits'

export const Route = createFileRoute('/_app/reception/price-list')({
  component: PriceListPage,
})

function PriceListPage() {
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<BillingService | 'new' | null>(null)
  const [deleting, setDeleting] = useState<BillingService | null>(null)

  const servicesQuery = useQuery({ queryKey: billingKeys.services(), queryFn: billingApi.services })
  const services = (servicesQuery.data ?? []).filter((service) =>
    `${service.name} ${CATEGORY_LABELS[service.category]}`.toLowerCase().includes(search.trim().toLowerCase()),
  )

  const remove = useMutation({
    mutationFn: (service: BillingService) =>
      unwrap(honoClient.server.billing.services[':id'].$delete({ param: { id: service.id } })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      setDeleting(null)
      toast.success('Service removed from the price list')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/dashboard" label="Back to Dashboard" />
      <PageTitle
        icon={StethoscopeIcon}
        title="Price list"
        description="Consultations, sessions, tests, packages and charges you bill patients for."
        actions={
          <Button icon={<PlusIcon />} onClick={() => setEditing('new')}>
            Add service
          </Button>
        }
      />

      <div className="relative md:w-80">
        <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search services"
          className="pl-8"
        />
      </div>

      {servicesQuery.isError ? (
        <EmptyState>{servicesQuery.error.message}</EmptyState>
      ) : servicesQuery.isPending ? (
        <TableSkeleton rows={6} columns={4} />
      ) : services.length === 0 ? (
        <EmptyState>
          {search ? 'No services match that search.' : 'The price list is empty — add the first service.'}
        </EmptyState>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Times billed</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {services.map((service) => (
                <TableRow key={service.id}>
                  <TableCell className="font-medium">{service.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{CATEGORY_LABELS[service.category]}</Badge>
                  </TableCell>
                  <TableCell>{service.timesBilled}</TableCell>
                  <TableCell className="text-right font-medium">{formatINR(service.price)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" aria-label="Edit service" onClick={() => setEditing(service)}>
                        <PencilIcon />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Remove service"
                        onClick={() => setDeleting(service)}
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
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          {editing !== null && (
            <ServiceForm
              key={editing === 'new' ? 'new' : editing.id}
              service={editing === 'new' ? null : editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {deleting?.name}?</DialogTitle>
            <DialogDescription>
              It will no longer be offered on new bills. Bills that already used it keep their own price snapshot, so
              past bills aren't affected.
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
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ServiceForm({ service, onDone }: { service: BillingService | null; onDone: () => void }) {
  const [category, setCategory] = useState<ServiceCategory>(service?.category ?? 'CONSULTATION')
  const [name, setName] = useState(service?.name ?? '')
  const [price, setPrice] = useState(service ? String(service.price) : '')
  const [packageName, setPackageName] = useState<string>(
    service?.category === 'PACKAGE' && PACKAGE_OPTIONS.some((option) => option.name === service.name)
      ? service.name
      : PACKAGE_OPTIONS[0].name,
  )
  const [error, setError] = useState('')

  const save = useMutation({
    mutationFn: () => {
      // Packages come at fixed prices — the chosen package decides both name and price
      const preset = PACKAGE_OPTIONS.find((option) => option.name === packageName)
      const payload =
        category === 'PACKAGE' && preset
          ? { name: preset.name, category, price: preset.price }
          : { name: name.trim(), category, price: Math.round(Number(price)) }
      if (!payload.name || !Number.isFinite(payload.price) || payload.price < 0) {
        throw new Error('Name and a valid price are required')
      }
      return service
        ? unwrap(honoClient.server.billing.services[':id'].$patch({ param: { id: service.id }, json: payload }))
        : unwrap(honoClient.server.billing.services.$post({ json: payload }))
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast.success(service ? 'Service updated' : 'Service added')
      onDone()
    },
    onError: (err: Error) => setError(err.message),
  })

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate()
      }}
    >
      <DialogHeader>
        <DialogTitle>{service ? 'Edit service' : 'Add service'}</DialogTitle>
      </DialogHeader>
      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="space-y-2">
        <Label>Category</Label>
        <Select value={category} onValueChange={(value) => setCategory(value as ServiceCategory)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SERVICE_CATEGORIES.map((value) => (
              <SelectItem key={value} value={value}>
                {CATEGORY_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {category === 'PACKAGE' ? (
        <div className="space-y-2">
          <Label>Package</Label>
          <Select value={packageName} onValueChange={setPackageName}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PACKAGE_OPTIONS.map((option) => (
                <SelectItem key={option.name} value={option.name}>
                  {option.name} · {formatINR(option.price)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="svc-name">Name</Label>
            <Input
              id="svc-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Deep TMS session"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="svc-price">Price (₹)</Label>
            <Input
              id="svc-price"
              type="number"
              min={0}
              step={1}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="500"
            />
          </div>
        </>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending} disabled={save.isPending}>
          {service ? 'Save changes' : 'Save service'}
        </Button>
      </DialogFooter>
    </form>
  )
}
