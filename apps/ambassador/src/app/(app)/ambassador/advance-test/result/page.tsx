'use client'

import invariant from 'tiny-invariant'
import { Spinner } from '@/components/ui/spinner'
import ResultCard from '../_components/result-card'
import { useReactToPrint } from 'react-to-print'
import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import Radar from '../_components/radar-chart'
import { useRouter } from 'next/navigation'
import { trpc } from '@/client/trpc/client'
import { Question, Score } from '@/payload/types'
import { useAppStore } from '@/app/(app)/_stores/app-state-store'
import { match, P } from 'ts-pattern'
import { ErrorMessage } from '@/components/ui/error-message'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/utils'
import { ChevronLeftIcon } from 'lucide-react'

export default function ResultPage() {
  const age = useAppStore((state) => state.age)
  const gender = useAppStore((state) => state.gender)
  const answers = useAppStore((store) => store.answers)
  const patientId = useAppStore((store) => store.patientId)
  const contentRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const { toast } = useToast()
  const reactToPrintFn = useReactToPrint({
    contentRef,
    pageStyle: '@page {size: A4}',
    bodyClass: 'p-10',
    suppressErrors: true,
    documentTitle: 'Positive Mind Care Advance Test Result',
  })

  if (!age || !gender || !patientId) {
    return null
  }

  const getQuestionsQuery = trpc.question.getQuestions.useQuery({ age, gender })
  const getScoresQuery = trpc.question.getScores.useQuery({ age, gender })
  const createResultMutation = trpc.ambassador.createResult.useMutation({
    onSuccess: () => {
      toast({
        title: 'Report Saved!',
      })
    },
    onError: (error) => {
      toast({
        title: 'Error Occurred!',
        description: getErrorMessage(error),
      })
    },
  })

  return match([getQuestionsQuery, getScoresQuery])
    .returnType<React.ReactNode>()
    .with([{ status: 'pending' }, { status: P._ }], () => (
      <div className="flex min-h-screen w-full items-center justify-center">
        <Spinner />
        <div className="ml-4 text-sm text-muted-foreground">
          Loading Result...
        </div>
      </div>
    ))
    .with(
      [{ status: 'error' }, { status: P._ }],
      ([{ error: questionsError }, { error: scoresError }]) => {
        const errorMessage =
          questionsError?.message ||
          scoresError?.message ||
          'Something went wrong!'
        return (
          <ErrorMessage
            title="Error Occurred!"
            description={errorMessage}
            onRefresh={() => router.refresh()}
          />
        )
      },
    )
    .with(
      [{ status: 'success' }, { status: 'success' }],
      ([{ data: questions }, { data: scores }]) => {
        const { scoreForCategory, qna } = calculateScoreForCategory(
          questions,
          answers,
        )
        const grades = getGrades(scoreForCategory, scores)
        const chartData = getChartData(grades)

        return (
          <div className="p-4">
            <Button
              className="mb-4"
              icon={<ChevronLeftIcon />}
              variant="secondary"
              size="sm"
              onClick={() => {
                router.replace('/ambassador/dashboard')
              }}
            >
              Back
            </Button>
            <div className="text-lg font-medium">Test Result</div>
            <div className="mb-8 text-sm text-muted-foreground">
              Your Advance Test Result provides a comprehensive assessment of
              your mental health, spirituality, and professional life, offering
              personalized insights for growth
            </div>
            <div ref={contentRef}>
              <div className="flex h-full items-center justify-center py-10">
                <Radar
                  data={chartData}
                  min={0}
                  max={4}
                  dataKey="value"
                  labelKey="category"
                  valueLabel={{
                    1: 'Good',
                    2: 'Mild',
                    3: 'Moderate',
                    4: 'Severe',
                  }}
                />
              </div>
              <div className="space-y-4">
                {grades.map((data) => (
                  <ResultCard key={data.id} data={data} />
                ))}
              </div>
            </div>
            <div className="space-x-4">
              <Button
                className="my-4"
                size="lg"
                onClick={() => {
                  reactToPrintFn()
                }}
              >
                Download
              </Button>
              <Button
                className="my-4"
                size="lg"
                onClick={() => {
                  createResultMutation.mutate({
                    patientId: patientId,
                    grades: grades,
                    qna: qna,
                  })
                }}
              >
                Save
              </Button>
            </div>
          </div>
        )
      },
    )
    .otherwise(() => null)
}

function getChartData(grades: Score[]) {
  return grades.map(({ grade, questionCategory }) => {
    invariant(grade && typeof grade === 'object', 'grade should be present')
    invariant(
      questionCategory && typeof questionCategory === 'object',
      'question category should be present',
    )

    const valueMap = {
      GOOD: 1,
      MILD: 2,
      MODERATE: 3,
      SEVERE: 4,
    }

    return {
      value: valueMap[grade.slug as keyof typeof valueMap] ?? 0,
      category: questionCategory.questionCategory,
      name: grade.slug,
    }
  })
}

function getGrades(scoreForCategory: Record<string, number>, scores: Score[]) {
  return Object.entries(scoreForCategory).map(([category, categoryScore]) => {
    const score: Score | undefined = scores.find((score: Score) => {
      invariant(
        score.questionCategory && typeof score.questionCategory === 'object',
        'score should have a category',
      )
      return (
        score.questionCategory.slug === category &&
        score.min <= categoryScore &&
        score.max >= categoryScore
      )
    })
    invariant(score, 'score should be present')
    return score
  })
}

function calculateScoreForCategory(
  questions: Question[],
  answers: Record<string, number>,
) {
  const scoreForCategory: Record<string, number> = {}
  const qna: { question: string; answer: string; score: number }[] = []

  for (const question of questions) {
    invariant(
      question.questionCategory &&
        typeof question.questionCategory === 'object',
      'question should have a category',
    )

    const category = question.questionCategory.slug
    if (typeof scoreForCategory[category] !== 'number') {
      scoreForCategory[category] = 0
    }

    const optionIndex = answers[question.id]
    const option = question.options?.[optionIndex]

    const score = option?.score ?? 0
    scoreForCategory[category] += score

    qna.push({
      question: question.question,
      answer: option?.answer ?? 'ANSWER UNAVAILABLE',
      score: score,
    })
  }

  return { scoreForCategory, qna }
}
