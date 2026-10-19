import Link from 'next/link'
import { Logo } from './logo'

export default function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-8 md:gap-8">
          <div className="space-y-4 md:col-span-5">
            <div className="flex">
              <Link href="/" className="flex items-center gap-2">
                <Logo className="size-16" />
                <div className="text-left">
                  <div className="text-2xl font-semibold leading-tight">
                    Positive
                  </div>
                  <div className="text-base leading-tight">Mind Care</div>
                </div>
              </Link>
            </div>
            <div>
              <div className="font-medium">Address:</div>
              <div className="text-primary-foreground/50">
                804 (A), Arcadia, South City II, Sector 49,
                <br />
                Gurugram, Fatehpur, Haryana 122018
              </div>
            </div>
            <div>
              <div className="font-medium">Contact:</div>
              <div className="text-primary-foreground/50">089205 30832</div>
            </div>
          </div>
          <div className="space-y-4 md:col-span-2">
            <h3 className="mb-4 text-lg font-medium uppercase">QUICK LINKS</h3>
            <ul className="space-y-2">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.path}
                    rel="noopener noreferrer"
                    className="text-primary-foreground/50 transition-colors hover:text-primary-foreground"
                  >
                    {item.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-4 md:col-span-1">
            <h3 className="mb-4 text-lg font-medium uppercase">CONNECT</h3>
            <ul className="space-y-2">
              {FOLLOW_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-foreground/50 transition-colors hover:text-primary-foreground"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
          {/* left column */}
          <div className="text-center text-sm text-primary-foreground/50 sm:justify-self-start sm:text-left">
            Copyright © {new Date().getFullYear()}
          </div>

          {/* right column */}
          <div className="flex justify-center space-x-6 text-sm sm:justify-self-end">
            <a
              href="/terms-and-conditions"
              rel="noopener noreferrer"
              className="text-primary-foreground/50 transition-colors hover:text-primary-foreground"
            >
              Terms & Conditions
            </a>
            <a
              href="/privacy-policy"
              rel="noopener noreferrer"
              className="text-primary-foreground/50 transition-colors hover:text-primary-foreground"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}

const NAV_ITEMS = [
  { id: 'enroll', title: 'Enroll Now', path: '/enroll' },
  {
    id: 'check',
    title: 'Check Enrollment Status',
    path: '/enroll/check-status',
  },
  { id: 'login', title: 'Login as Ambassador', path: '/ambassador' },
]

const FOLLOW_ITEMS = [
  {
    id: 'facebook',
    href: 'https://www.facebook.com/positivemindcaree',
    label: 'Facebook',
  },
  {
    id: 'youtube',
    href: 'https://www.youtube.com/@PositiveMindCare',
    label: 'Youtube',
  },
  {
    id: 'instagram',
    href: 'https://www.instagram.com/positivemindcare',
    label: 'Instagram',
  },
  {
    id: 'linkedin',
    href: 'https://www.linkedin.com/company/positive-mind-care',
    label: 'Linkedin',
  },
  {
    id: 'twitter',
    href: 'https://twitter.com/PositivMindCare',
    label: 'Twitter',
  },
]
