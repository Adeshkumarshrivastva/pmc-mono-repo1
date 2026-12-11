import Link from 'next/link'
import {
  Clapperboard,
  Video,
  CircleDashed,
  Image as ImageIcon,
  Building2,
  Mic,
  Newspaper,
  Users,
  MailOpen,
} from 'lucide-react'

const SECTIONS = [
  { href: '/social-media/reels', label: 'Reels', description: 'Short, snappy clips', icon: Clapperboard },
  { href: '/social-media/video', label: 'Video', description: 'Full-length videos', icon: Video },
  { href: '/social-media/story', label: 'Story', description: 'Day-to-day moments', icon: CircleDashed },
  { href: '/social-media/post', label: 'Post', description: 'Photos & announcements', icon: ImageIcon },
  { href: '/social-media/tour', label: 'Tour', description: 'Walk through the clinic', icon: Building2 },
  { href: '/social-media/podcast', label: 'Podcast', description: 'Listen to our episodes', icon: Mic },
  {
    href: '/social-media/weekly-digest',
    label: 'Weekly Digest',
    description: 'This week, summed up',
    icon: Newspaper,
  },
  { href: '/social-media/interviews', label: 'Interviews', description: 'Conversations & insights', icon: Users },
  { href: '/social-media/newsletter', label: 'Newsletter', description: 'Our updates, in full', icon: MailOpen },
] as const

export default function SocialMediaPage() {
  return (
    <section className="w-full bg-accent">
      <div className="max-w-7xl mx-auto px-4 py-10 sm:py-14 md:py-20 lg:py-24">
        <div className="mb-10 text-center sm:mb-12 md:mb-16">
          <h1 className="page-title text-primary">
            Social Media
          </h1>
          <div className="mx-auto mt-4 h-1 w-16 rounded-full bg-card" />
          <p className="mt-4 text-base text-muted-foreground sm:text-lg">
            Everything we share — pick a category to explore
          </p>
        </div>
        {/* 3 per row from tablet up so the 9 categories form even rows; on phones
            (2 per row) the odd one out spans the full width */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
          {SECTIONS.map((section, index) => {
            const Icon = section.icon
            const isOddLast = index === SECTIONS.length - 1 && SECTIONS.length % 2 === 1
            return (
              <Link
                key={section.href}
                href={section.href}
                className={`${isOddLast ? 'col-span-2 sm:col-span-1' : ''} group flex flex-col items-center gap-3 rounded-2xl bg-white px-4 py-8 text-center shadow-md ring-1 ring-primary/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-card/40 sm:px-6 sm:py-10`}
              >
                <span className="flex size-14 items-center justify-center rounded-full bg-card/15 text-primary transition-colors duration-300 group-hover:bg-card group-hover:text-white">
                  <Icon className="size-7" strokeWidth={1.75} />
                </span>
                <span className="text-lg font-semibold text-primary sm:text-xl">{section.label}</span>
                <span className="text-sm text-muted-foreground">{section.description}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
