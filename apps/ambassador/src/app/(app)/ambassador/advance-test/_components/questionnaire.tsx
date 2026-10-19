import { cn, getURLFromMedia } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ChevronLeftIcon } from 'lucide-react'
import { useState } from 'react'
import { match } from 'ts-pattern'
import { Spinner } from '@/components/ui/spinner'
import invariant from 'tiny-invariant'
import Image from 'next/image'
import { Label } from '@/components/ui/label'
import { useAppStore } from '@/app/(app)/_stores/app-state-store'
import { useRouter } from 'next/navigation'
import { trpc } from '@/client/trpc/client'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Question, QuestionCategory } from '@/payload/types'

type QuestionnaireProps = {
  gender: string
  age: string
  category: string
  className?: string
  style?: React.CSSProperties
}

export default function Questionnaire({
  gender,
  age,
  category,
  className,
  style,
}: QuestionnaireProps) {
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0)
  const answers = useAppStore((store) => store.answers)
  const setAnswer = useAppStore((store) => store.setAnswer)
  const setQuestionCategory = useAppStore((state) => state.setQuestionCategory)
  const getQuestionsQuery = trpc.question.getQuestions.useQuery({
    age,
    category,
    gender,
  })
  const router = useRouter()

  return (
    <div className={cn('space-y-4', className)} style={style}>
      <Button
        icon={<ChevronLeftIcon />}
        variant="ghost"
        size="sm"
        onClick={() => {
          setQuestionCategory(undefined)
        }}
      >
        Back
      </Button>
      {match(getQuestionsQuery)
        .returnType<React.ReactNode>()
        .with({ status: 'pending' }, () => {
          return (
            <div className="flex h-[320px] flex-col items-center justify-center gap-4">
              <Spinner />
              <div className="text-xs text-muted-foreground">
                Loading Questions...
              </div>
            </div>
          )
        })
        .with({ status: 'success' }, ({ data }) => {
          const currentQuestion: Question = data[activeQuestionIndex]
          const currentCategory: string | QuestionCategory | null | undefined =
            currentQuestion.questionCategory
          invariant(currentQuestion, 'index should have a correct question')
          invariant(
            typeof currentCategory === 'object',
            'data should have been populated',
          )

          return (
            <div className="space-y-4">
              {currentCategory ? (
                <div className="flex items-center gap-3 rounded-md border px-3 py-2">
                  <Image
                    src={getURLFromMedia(currentCategory.image)}
                    alt={currentCategory.questionCategory}
                    width={32}
                    height={32}
                  />
                  <div className="flex-1">
                    <div className="text-sm text-muted-foreground">
                      {currentCategory.questionCategory}
                    </div>
                    <div className="text-xs font-medium text-muted-foreground">
                      {activeQuestionIndex + 1} of {data.length}
                    </div>
                  </div>
                </div>
              ) : null}
              <div>Q. {currentQuestion.question}</div>
              <div>
                <RadioGroup
                  key={currentQuestion.id}
                  value={answers[currentQuestion.id]?.toString()}
                  onValueChange={(optionIndex) => {
                    setAnswer(currentQuestion.id, Number.parseInt(optionIndex))
                  }}
                >
                  {currentQuestion.options?.map((option, index) => {
                    return (
                      <div
                        className="flex items-center space-x-2"
                        key={`${currentQuestion.id}-${index}`}
                      >
                        <RadioGroupItem value={index.toString()} />
                        <Label htmlFor="r2">{option.answer}</Label>
                      </div>
                    )
                  })}
                </RadioGroup>
              </div>
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  disabled={activeQuestionIndex === 0}
                  onClick={() => {
                    setActiveQuestionIndex((prev) => Math.max(0, prev - 1))
                  }}
                >
                  Prev
                </Button>
                <Button
                  variant="default"
                  disabled={activeQuestionIndex === data.length - 1}
                  onClick={() => {
                    setActiveQuestionIndex((prev) =>
                      Math.min(data.length - 1, prev + 1),
                    )
                  }}
                >
                  Next
                </Button>
              </div>
            </div>
          )
        })
        .with({ status: 'error' }, ({ error }) => {
          return (
            <div className="flex h-full flex-col items-center justify-center gap-4">
              <p>
                {error.message
                  ? error.message
                  : 'Something went wrong. Please try again later.'}
              </p>
              <Button onClick={() => router.refresh()}>Refresh</Button>
            </div>
          )
        })
        .otherwise(() => null)}
    </div>
  )
}
