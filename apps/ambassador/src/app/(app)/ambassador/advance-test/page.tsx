'use client'

import { useMemo } from 'react'
import CriteriaSelector from './_components/criteria-selector'
import CategorySelector from './_components/category-selector'
import Questionnaire from './_components/questionnaire'
import AnswerMeter from './_components/answer-meter'
import { useAppStore } from '@/app/(app)/_stores/app-state-store'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

export default function AdvanceTest() {
  const age = useAppStore((state) => state.age)
  const gender = useAppStore((state) => state.gender)
  const patientId = useAppStore((state) => state.patientId)
  const questionCategory = useAppStore((state) => state.questionCategory)
  const router = useRouter()

  const content = useMemo(() => {
    if (!age || !gender) {
      return <CriteriaSelector />
    }

    if (!patientId) {
      return (
        <div className="flex h-screen flex-col items-center justify-center space-y-4">
          <div>Please fill the patient form first.</div>
          <Button
            onClick={() => {
              router.replace('/ambassador/dashboard')
            }}
          >
            Dashboard
          </Button>
        </div>
      )
    }

    return (
      <div>
        {questionCategory ? (
          <Questionnaire
            gender={gender}
            age={age}
            category={questionCategory}
          />
        ) : (
          <CategorySelector />
        )}
        <AnswerMeter className="fixed bottom-0 left-1/2 w-full max-w-screen-md -translate-x-1/2" />
      </div>
    )
  }, [age, gender, questionCategory, patientId, router])

  return <div>{content}</div>
}
