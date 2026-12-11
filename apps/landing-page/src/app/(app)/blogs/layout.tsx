import { pageMeta } from '@/lib/seo/meta'

export const metadata = pageMeta('/blogs', 'Mental Health Blog: Anxiety, Depression, OCD | PMC', 'Expert articles on anxiety, depression, OCD, ADHD, stress and wellbeing by the clinical team at Positive Mind Care, Gurugram. Practical, doctor-reviewed advice.')

export default function Layout({ children }: React.PropsWithChildren) {
  return children
}
