'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ChevronLeftIcon } from 'lucide-react'
import OptionSelector from './option-selector'
import { useAppStore } from '@/app/(app)/_stores/app-state-store'
import { trpc } from '@/client/trpc/client'
import { QuestionCategory } from '@/payload/types'

type CategorySelectorProps = {
  className?: string
  style?: React.CSSProperties
}

export default function CategorySelector({
  className,
  style,
}: CategorySelectorProps) {
  const setAge = useAppStore((state) => state.setAge)
  const setGender = useAppStore((state) => state.setGender)

  const getCategoriesQuery = trpc.question.getCategories.useQuery()
  const setQuestionCategory = useAppStore((state) => state.setQuestionCategory)
  const questionCategory = useAppStore((state) => state.questionCategory)
  return (
    <div className={cn('space-y-4', className)} style={style}>
      <Button
        icon={<ChevronLeftIcon />}
        variant="outline"
        size="sm"
        onClick={() => {
          setAge('')
          setGender('')
        }}
      >
        Back
      </Button>
      <OptionSelector
        title="Select a category"
        queryResult={getCategoriesQuery}
        imageSelector={(questionCategory: QuestionCategory) =>
          questionCategory.image
        }
        labelSelector={(questionCategory: QuestionCategory) =>
          questionCategory.questionCategory
        }
        keySelector={(questionCategory: QuestionCategory) =>
          questionCategory.slug
        }
        value={questionCategory}
        onValueChange={setQuestionCategory}
      />
    </div>
  )
}
