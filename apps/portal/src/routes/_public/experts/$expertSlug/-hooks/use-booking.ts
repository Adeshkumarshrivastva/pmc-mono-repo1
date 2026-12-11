import { useCallback } from 'react'
import { z } from 'zod'
import { useQueryState } from 'nuqs'
import dayjs from '@/lib/dayjs'
import { preferredCountry } from '@/lib/country-price'
import { toDDMMYYYY } from '@/lib/date'
import { DATE_FORMAT } from '@/lib/booking'

const monthSchema = z.coerce.number().int().min(1).max(12)
const yearSchema = z.coerce.number().int().min(2000).max(2100)
const dateSchema = z
  .string()
  .regex(/^\d{2}-\d{2}-\d{4}$/)
  .refine(
    (dateStr) => {
      return dayjs(dateStr, DATE_FORMAT, true).isValid()
    },
    { message: 'Invalid date' },
  )
const slotSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  .refine(
    (slotStr) => {
      return dayjs(slotStr).isValid()
    },
    { message: 'Invalid slot datetime' },
  )
const modeSchema = z.enum(['IN_PERSON', 'VIRTUAL'])

const today = dayjs()

export function useBooking() {
  const [month, setMonth] = useQueryState('month', {
    parse: (value) => {
      const parsedMonth = monthSchema.safeParse(value)
      return parsedMonth.success ? parsedMonth.data : today.month() + 1
    },
    serialize: String,
    defaultValue: today.month() + 1,
    clearOnDefault: false,
  })

  const [year, setYear] = useQueryState('year', {
    parse: (value) => {
      const parsedYear = yearSchema.safeParse(value)
      return parsedYear.success ? parsedYear.data : today.year()
    },
    serialize: String,
    defaultValue: today.year(),
    clearOnDefault: false,
  })

  const [date, setDate] = useQueryState('date', {
    parse: (value) => {
      const parsedDate = dateSchema.safeParse(value)
      return parsedDate.success ? parsedDate.data : toDDMMYYYY(today)
    },
    serialize: String,
    defaultValue: toDDMMYYYY(today),
    clearOnDefault: false,
  })

  const [slot, setSlot] = useQueryState('slot', {
    parse: (value) => {
      const parsedSlot = slotSchema.safeParse(value)
      return parsedSlot.success ? parsedSlot.data : null
    },
    defaultValue: null,
  })

  const [serviceMode, setServiceMode] = useQueryState('serviceMode', {
    parse: (value) => {
      const parsedMode = modeSchema.safeParse(value)
      return parsedMode.success ? parsedMode.data : null
    },
    defaultValue: null,
  })

  const [country, setCountry] = useQueryState('country', { defaultValue: preferredCountry() })

  const getSelectedDate = useCallback(() => {
    return dayjs(date, DATE_FORMAT).toDate()
  }, [date])

  const setSelectedDate = (newDate: Date) => {
    const currentDate = dayjs(date, DATE_FORMAT)

    if (!dayjs(newDate).isSame(currentDate)) {
      setDate(toDDMMYYYY(newDate))
    }
  }

  const setSelectedYear = (newDate: Date) => {
    const newYear = dayjs(newDate).year()
    if (year !== newYear) {
      setYear(newYear)
    }
  }

  const setSelectedMonth = (newDate: Date) => {
    const newMonth = dayjs(newDate).month() + 1
    if (month !== newMonth) {
      setMonth(newMonth)
    }
  }

  const getSelectedSlot = () => {
    if (slot) {
      return dayjs(slot).utc().toDate()
    }
    return null
  }

  const setSelectedSlot = (newDateTime: Date | null) => {
    const newSlot = newDateTime ? dayjs(newDateTime).utc().toJSON() : null

    if (slot !== newSlot) {
      setSlot(newSlot)
    }
  }

  const getSelectedMode = () => serviceMode

  const setSelectedMode = (newMode: 'IN_PERSON' | 'VIRTUAL' | null) => {
    if (serviceMode !== newMode) {
      setServiceMode(newMode)
      // slots differ by mode, so a previously picked slot may no longer be valid
      setSelectedSlot(null)
    }
  }

  return {
    month,
    year,
    getSelectedDate,
    setSelectedYear,
    setSelectedMonth,
    setSelectedDate,
    getSelectedSlot,
    setSelectedSlot,
    getSelectedMode,
    setSelectedMode,
    country,
    setCountry,
  }
}
