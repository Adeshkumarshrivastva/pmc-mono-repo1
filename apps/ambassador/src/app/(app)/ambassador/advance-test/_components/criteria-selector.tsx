'use client'

import { cn } from '@/lib/utils'
import OptionSelector from './option-selector'
import { useAppStore } from '@/app/(app)/_stores/app-state-store'
import { trpc } from '@/client/trpc/client'
import { Age, Gender } from '@/payload/types'

type CriteriaSelectorProps = {
  className?: string
  style?: React.CSSProperties
}

export default function CriteriaSelector({
  className,
  style,
}: CriteriaSelectorProps) {
  const getAgesQuery = trpc.question.getAges.useQuery()
  const getGendersQuery = trpc.question.getGenders.useQuery()

  const age = useAppStore((state) => state.age)
  const setAge = useAppStore((state) => state.setAge)

  const gender = useAppStore((state) => state.gender)
  const setGender = useAppStore((state) => state.setGender)

  return (
    <div className={cn('space-y-8', className)} style={style}>
      <OptionSelector
        title="Select your age"
        queryResult={getAgesQuery}
        imageSelector={(age: Age) => age.image}
        labelSelector={(age: Age) => age.age}
        keySelector={(age: Age) => age.slug}
        value={age}
        onValueChange={setAge}
      />
      <OptionSelector
        title="Select your gender"
        queryResult={getGendersQuery}
        imageSelector={(gender: Gender) => gender.image}
        labelSelector={(gender: Gender) => gender.gender}
        keySelector={(gender: Gender) => gender.slug}
        value={gender}
        onValueChange={setGender}
      />
    </div>
  )
}
