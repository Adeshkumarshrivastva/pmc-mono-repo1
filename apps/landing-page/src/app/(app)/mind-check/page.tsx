import Link from 'next/link'
import { MindCheckQuiz } from '../_components/mind-check-quiz'
import { pageMeta } from '@/lib/seo/meta'

export const metadata = pageMeta('/mind-check', 'Free Mind Check: Mental Health Test | Positive Mind Care', 'Take the free 2-minute Mind Check online mental health test and get a personalised wellness score for anxiety, depression and stress. Private, not a diagnosis.', ['free mental health test', 'online anxiety test', 'depression test online', 'stress test online', 'mental wellness score', 'mental health self assessment'])

export default function MindCheckPage() {
  return (
    <div className="mind-check min-h-screen bg-accent px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm text-primary underline underline-offset-4">
          ← Back to home
        </Link>
        {/* Page heading (hidden):
        <h1 className="page-title mb-8 mt-4 text-center text-primary">
          Our PMC Package
        </h1>
        */}
        <MindCheckQuiz mode="quiz" />
      </div>
    </div>
  )
}
