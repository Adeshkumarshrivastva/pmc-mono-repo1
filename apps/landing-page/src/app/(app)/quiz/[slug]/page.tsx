import { getPayload } from 'payload'
import { notFound } from 'next/navigation'
import config from '@payload-config'

import type { Quiz } from '@/payload/types'
import QuizRender from '../-component/quiz'
import { fitDescription, fitTitle } from '@/lib/seo/meta'

type QuizPageProps = {
  params: Promise<{
    slug: string
  }>
}

export default async function QuizPage({ params }: QuizPageProps) {
  const { slug } = await params
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'quiz',
    where: {
      slug: {
        equals: slug,
      },
    },
    limit: 1,
    depth: 2,
  })

  const quiz = docs[0] as Quiz | undefined

  if (!quiz || !quiz.questionnaire || quiz.questionnaire.length === 0) {
    notFound()
  }

  return <QuizRender quiz={quiz} />
}

export async function generateMetadata({ params }: QuizPageProps) {
  const { slug } = await params

  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'quiz',
    where: {
      slug: {
        equals: slug,
      },
    },
    limit: 1,
  })

  const quiz = docs[0] as Quiz | undefined

  if (!quiz) {
    return {
      title: 'Quiz Not Found',
    }
  }

  return {
    title: { absolute: fitTitle(`${quiz.title} | Free Mental Health Test`, `${quiz.title} | Positive Mind Care`, `${quiz.title} | Mental Health Quiz`) },
    description: fitDescription(quiz.description || '', `${quiz.description || `Take our ${quiz.title} to assess your mental health.`} Free, private online test from Positive Mind Care. Not a diagnosis.`, `Take the free ${quiz.title} online from Positive Mind Care, Gurugram. Get an instant, private result and know when to talk to a psychiatrist or psychologist.`),
  }
}
