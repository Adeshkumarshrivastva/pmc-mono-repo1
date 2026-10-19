import { cn, getURLFromMedia } from '@/lib/utils'
import { match } from 'ts-pattern'
import {
  RadioGroup,
  RadioGroupItem,
  RadioGroupIndicator,
} from '@radix-ui/react-radio-group'
import { CheckCircle2Icon } from 'lucide-react'
import Image from 'next/image'
import { UseQueryResult } from '@tanstack/react-query'
import { Media } from '@/payload/types'

type OptionSelectorProps<T> = {
  title: React.ReactNode
  queryResult: UseQueryResult<T[], unknown>
  imageSelector: (item: T) => Media | string
  labelSelector: (item: T) => string
  keySelector: (item: T) => string
  value?: string
  onValueChange: (value: string) => void
  className?: string
  style?: React.CSSProperties
}

export default function OptionSelector<T>({
  title,
  queryResult,
  keySelector,
  labelSelector,
  imageSelector,
  value,
  onValueChange,
  className,
  style,
}: OptionSelectorProps<T>) {
  return (
    <div className={cn(className)} style={style}>
      <div className="space-y-4">
        <div className="text-lg font-medium">{title}</div>
        {match(queryResult)
          .returnType<React.ReactNode>()
          .with({ status: 'pending' }, () => {
            return (
              <div className="grid grid-cols-3 gap-4 md:grid-cols-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="animate-pulse aspect-square rounded-md bg-muted"
                  />
                ))}
              </div>
            )
          })
          .with({ status: 'success' }, ({ data }) => {
            return (
              <RadioGroup
                value={value}
                onValueChange={onValueChange}
                className="grid grid-cols-3 gap-4 md:grid-cols-4"
              >
                {data.map((item) => {
                  return (
                    <RadioGroupItem
                      key={keySelector(item)}
                      value={keySelector(item)}
                      className="relative flex aspect-square flex-col items-center justify-center gap-2 rounded-md border data-[state='checked']:border-primary"
                    >
                      <RadioGroupIndicator className="pointer-events-none absolute right-2 top-2">
                        <CheckCircle2Icon className="size-6 fill-primary text-primary-foreground" />
                      </RadioGroupIndicator>
                      <Image
                        src={getURLFromMedia(imageSelector(item))}
                        alt={labelSelector(item)}
                        width={100}
                        height={100}
                        className="m-2 w-20 object-contain md:w-24"
                      />
                      <div className="m-2 text-xs text-muted-foreground">
                        {labelSelector(item)}
                      </div>
                    </RadioGroupItem>
                  )
                })}
              </RadioGroup>
            )
          })
          .otherwise(() => null)}
      </div>
    </div>
  )
}
