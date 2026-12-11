'use client'

import { useEffect, useState } from 'react'
import type { Home } from '@/payload/types'
import { getURLFromMedia } from '@/payload/utils'
import SVGImageIcon from '@/components/svg-image-icon'

type AchievementSectionProps = {
  data: Home['achievementSection']
}

const COUNT_DURATION_MS = 2200
const PAUSE_BETWEEN_LOOPS_MS = 1500
// Each card starts its count a beat after the previous one, so all four don't tick in
// lockstep — reads as a lively cascade instead of a single robotic blink.
const STAGGER_STEP_MS = 200

// Fast start, gentle settle at the target — feels like the number is "arriving"
// rather than ticking at a constant rate.
function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3
}

// Splits "214,089+" into { prefix: '', target: 214089, suffix: '+' } so the digits can be
// animated while the surrounding text (currency symbols, "+", etc.) stays as authored.
function parseStatNumber(raw: string): { prefix: string; target: number; suffix: string } {
  const match = raw.match(/^(\D*)([\d,]+)(.*)$/)
  if (!match) return { prefix: '', target: 0, suffix: raw }
  const [, prefix, digits, suffix] = match
  return { prefix, target: Number(digits.replace(/,/g, '')), suffix }
}

// Counts up from 0 to the target with an ease-out curve, pauses, then loops forever.
function AnimatedStatNumber({ value, delay = 0 }: { value: string; delay?: number }) {
  const { prefix, target, suffix } = parseStatNumber(value)
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!target) return undefined

    let rafId: number
    let timeoutId: ReturnType<typeof setTimeout>
    let cancelled = false

    const countUp = () => {
      const startTime = performance.now()

      const step = (now: number) => {
        if (cancelled) return
        const linearProgress = Math.min((now - startTime) / COUNT_DURATION_MS, 1)
        setDisplay(Math.round(target * easeOutCubic(linearProgress)))
        if (linearProgress < 1) {
          rafId = requestAnimationFrame(step)
        } else {
          timeoutId = setTimeout(() => {
            if (cancelled) return
            setDisplay(0)
            timeoutId = setTimeout(countUp, 50)
          }, PAUSE_BETWEEN_LOOPS_MS)
        }
      }

      rafId = requestAnimationFrame(step)
    }

    timeoutId = setTimeout(countUp, delay)

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      clearTimeout(timeoutId)
    }
  }, [target, delay])

  return (
    <>
      {prefix}
      {display.toLocaleString('en-US')}
      {suffix}
    </>
  )
}

export default function AchievementSection({ data }: AchievementSectionProps) {
  return (
    <section className="w-full bg-primary">
      <div className="px-4 sm:px-6 lg:px-12 xl:px-16 section-y">
        <div className="max-w-7xl mx-auto text-center">
          {data?.title && (
            <h2 className="section-title text-primary-foreground mb-6">{data.title}</h2>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data?.achievements?.map((item, index) => (
              <div
                key={item.id ?? index}
                className="group flex flex-col items-center gap-2 rounded-xl bg-white p-5 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="flex flex-col items-center gap-2">
                  <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 transition-colors duration-300 group-hover:bg-primary/15">
                    {item.icon && <SVGImageIcon src={getURLFromMedia(item.icon)} className="h-8 w-8 text-primary" />}
                  </span>
                  <p className="text-2xl font-bold tabular-nums text-primary md:text-3xl">
                    {item.number && <AnimatedStatNumber value={item.number} delay={index * STAGGER_STEP_MS} />}
                  </p>
                </div>
                <p className="font-semibold text-primary md:text-xl">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
