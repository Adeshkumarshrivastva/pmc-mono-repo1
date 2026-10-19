import { cn } from '@/lib/utils'
import React from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { useAppStore } from '@/app/(app)/_stores/app-state-store'
import { match } from 'ts-pattern'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { ChevronRightIcon } from 'lucide-react'
import invariant from 'tiny-invariant'
import { trpc } from '@/client/trpc/client'

type AnswerMeterProps = {
  className?: string
  style?: React.CSSProperties
}

export default function AnswerMeter({ className, style }: AnswerMeterProps) {
  const age = useAppStore((store) => store.age)
  const gender = useAppStore((store) => store.gender)

  invariant(age, 'age should be defined')
  invariant(gender, 'gender should be defined')

  const getQuestionsQuery = trpc.question.getQuestions.useQuery({ age, gender })

  const answers = useAppStore((store) => store.answers)

  return match(getQuestionsQuery)
    .returnType<React.ReactNode>()
    .with({ status: 'success' }, ({ data }) => {
      const totalQuestions = data.length
      const answeredCount = Object.values(answers).filter(
        (value) => typeof value === 'number',
      ).length
      const percentage = Math.round((answeredCount / totalQuestions) * 100)
      const chartData = [
        { value: percentage, key: 'answered' },
        { value: 100 - percentage, key: 'not-answered' },
      ]
      return (
        <div
          className={cn(
            'flex items-center gap-4 rounded-t-md border border-b-0 px-3 py-2',
            className,
          )}
          style={style}
        >
          <div className="relative h-10 w-10">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={chartData}
                  startAngle={90}
                  endAngle={-270}
                  innerRadius="80%"
                  outerRadius="125%"
                  dataKey="value"
                  nameKey="key"
                >
                  <Cell className="fill-primary" />
                  <Cell className="fill-muted-foreground/30" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-1 items-center justify-between">
            <div>
              <p className="text-sm font-medium text-primary">
                {answeredCount} of {totalQuestions} questions answered
              </p>
              <p className="text-sm text-muted-foreground">
                {getMotivationalMessage(percentage)}
              </p>
            </div>
            {percentage === 100 && (
              <Link
                href="/ambassador/advance-test/result"
                className={cn(
                  'text-primary',
                  buttonVariants({
                    variant: 'outline',
                    size: 'sm',
                  }),
                )}
              >
                <span>View Result</span>
                <ChevronRightIcon className="size-4" />
              </Link>
            )}
          </div>
        </div>
      )
    })
    .otherwise(() => null)
}

function getMotivationalMessage(percentage: number) {
  if (percentage === 0) {
    return "Let's get started! 🚀"
  }
  if (percentage < 25) {
    return 'Great start! Keep going! 💪'
  }
  if (percentage < 50) {
    return "You're making progress! 🌟"
  }
  if (percentage < 75) {
    return 'Almost there! Keep it up! 🎯'
  }
  if (percentage < 100) {
    return 'So close to the finish line! 🏃'
  }
  return "Amazing job! You've completed everything! 🎉"
}
