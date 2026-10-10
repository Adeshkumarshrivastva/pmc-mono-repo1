import { useMutation } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import type { InferResponseType } from 'hono'
import { TrashIcon, CirclePlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { honoClient } from '@/lib/hono-client'
import type { HonoClient } from '@/lib/hono-client'
import { localMinutesToUtcMinutes, utcMinutesToLocalMinutes } from '@/lib/date'
import { TIME_OPTIONS } from '@/lib/booking'

type AvailabilityData = InferResponseType<
  HonoClient['server']['admin']['experts'][':expertId']['availability']['$get'],
  200
>

interface ExpertAvailabilityFormProps {
  expertId: string
  initialData?: AvailabilityData
  onSuccess?: () => void
}

type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6

const DAY_LABELS: { index: DayIndex; label: string }[] = [
  { index: 1, label: 'Monday' },
  { index: 2, label: 'Tuesday' },
  { index: 3, label: 'Wednesday' },
  { index: 4, label: 'Thursday' },
  { index: 5, label: 'Friday' },
  { index: 6, label: 'Saturday' },
  { index: 0, label: 'Sunday' },
]

const MODE_OPTIONS: { value: 'ALL' | 'IN_PERSON' | 'VIRTUAL'; label: string }[] = [
  { value: 'ALL', label: 'All modes' },
  { value: 'IN_PERSON', label: 'In Clinic' },
  { value: 'VIRTUAL', label: 'Virtual' },
]

const timeRangeSchema = z
  .object({
    startMinutes: z.number(),
    endMinutes: z.number(),
    mode: z.enum(['IN_PERSON', 'VIRTUAL']).nullable().optional(),
  })
  .refine((val) => val.endMinutes > val.startMinutes, {
    message: 'End time must be after start time',
    path: ['endMinutes'],
  })

const dayAvailabilitySchema = z
  .object({
    dayIndex: z.number(),
    ranges: z.array(timeRangeSchema),
  })
  .refine(
    (val) => {
      // ranges only conflict if they could apply to the same mode (one of them is "all modes", or they share a mode)
      for (let i = 0; i < val.ranges.length; i++) {
        for (let j = i + 1; j < val.ranges.length; j++) {
          const a = val.ranges[i]
          const b = val.ranges[j]
          const sameMode = !a.mode || !b.mode || a.mode === b.mode
          const timeOverlaps = a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes
          if (sameMode && timeOverlaps) {
            return false
          }
        }
      }
      return true
    },
    {
      message: 'Time ranges must not overlap for the same mode on a given day',
      path: ['ranges'],
    },
  )

const validationSchema = z.object({
  days: z.array(dayAvailabilitySchema),
})

type FormValues = z.infer<typeof validationSchema>

interface DayAvailabilityFieldProps {
  dayIndex: number
  dayLabel: string
  form: ReturnType<typeof useForm<FormValues>>
}

export default function ExpertAvailabilityForm({ expertId, initialData, onSuccess }: ExpertAvailabilityFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(validationSchema),
    defaultValues: {
      days: initialData?.days || [],
    },
  })

  const daysField = useFieldArray({
    control: form.control,
    name: 'days',
  })

  const saveAvailabilityMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const response = await honoClient.server.admin.experts[':expertId'].availability.$post({
        param: { expertId },
        json: {
          days: values.days.map((d) => ({
            dayIndex: d.dayIndex,
            ranges: d.ranges,
          })),
        },
      })

      if (!response.ok) {
        throw new Error('Failed to save availability')
      }

      return response.json()
    },
    onSuccess: () => {
      toast.success('Availability updated successfully')
      onSuccess?.()
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update availability')
    },
  })

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((values) => saveAvailabilityMutation.mutate(values))} className="space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">Weekly schedule</span>
          <div className="flex items-center gap-2">
            <Button
              type="submit"
              disabled={saveAvailabilityMutation.isPending}
              loading={saveAvailabilityMutation.isPending}
            >
              Save availability
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                form.reset({ days: initialData?.days || [] })
              }}
            >
              Reset all
            </Button>
          </div>
        </div>

        <div className="rounded-lg border bg-muted/40 p-4 space-y-3 ">
          {daysField.fields.map((dayField, dayFieldIndex) => {
            const label = DAY_LABELS.find((d) => d.index === dayField.dayIndex)?.label

            return (
              <DayAvailabilityField key={dayField.id} dayIndex={dayFieldIndex} dayLabel={label ?? ''} form={form} />
            )
          })}
        </div>
      </form>
    </Form>
  )
}

function DayAvailabilityField({ dayIndex, dayLabel, form }: DayAvailabilityFieldProps) {
  const rangesField = useFieldArray({
    control: form.control,
    name: `days.${dayIndex}.ranges`,
  })

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <div className="text-l font-medium">{dayLabel}</div>
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => {
              rangesField.append({ startMinutes: 270, endMinutes: 690, mode: null })
            }}
          >
            <CirclePlusIcon className="size-4" />
          </Button>
        </div>
      </div>

      <div className="space-y-2 pl-10">
        {rangesField.fields.map((range, rangeIndex) => (
          <div key={range.id} className="flex flex-wrap items-center group gap-2 rounded-md bg-background p-2">
            <FormField
              control={form.control}
              name={`days.${dayIndex}.ranges.${rangeIndex}.startMinutes`}
              render={({ field }) => (
                <FormItem className="w-32">
                  <FormLabel className="text-xs">From</FormLabel>
                  <FormControl>
                    <Select
                      value={field.value !== undefined ? String(utcMinutesToLocalMinutes(field.value)) : ''}
                      onValueChange={(val) => {
                        field.onChange(localMinutesToUtcMinutes(Number(val)))
                        void form.trigger(`days.${dayIndex}`)
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Start" />
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={String(opt.value)}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name={`days.${dayIndex}.ranges.${rangeIndex}.endMinutes`}
              render={({ field }) => (
                <FormItem className="w-32">
                  <FormLabel className="text-xs">To</FormLabel>
                  <FormControl>
                    <Select
                      value={field.value !== undefined ? String(utcMinutesToLocalMinutes(field.value)) : ''}
                      onValueChange={(val) => {
                        field.onChange(localMinutesToUtcMinutes(Number(val)))
                        void form.trigger(`days.${dayIndex}`)
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="End" />
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={String(opt.value)}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name={`days.${dayIndex}.ranges.${rangeIndex}.mode`}
              render={({ field }) => (
                <FormItem className="w-32">
                  <FormLabel className="text-xs">Mode</FormLabel>
                  <FormControl>
                    <Select
                      value={field.value ?? 'ALL'}
                      onValueChange={(val) => {
                        field.onChange(val === 'ALL' ? null : val)
                        void form.trigger(`days.${dayIndex}`)
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Mode" />
                      </SelectTrigger>
                      <SelectContent>
                        {MODE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="w-32">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  rangesField.remove(rangeIndex)
                }}
                className="mr-1 opacity-10 group-hover:opacity-100"
              >
                <TrashIcon className="size-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
