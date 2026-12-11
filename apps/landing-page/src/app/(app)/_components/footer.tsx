import Link from 'next/link'
import Image from 'next/image'
import type { Footer } from '@/payload/types'
import { Logo } from '@/components/ui/logo'
import { getURLFromMedia } from '@/payload/utils'
import { toSiteHref } from '@/lib/links'
import { AMBASSADOR_APP_URL } from '@/lib/ambassador'

const SEO_LINKS = [
  ['anxiety-treatment-in-gurugram', 'Anxiety Treatment in Gurugram'],
  ['depression-treatment-in-gurugram', 'Depression Treatment in Gurugram'],
  ['ocd-treatment-in-gurugram', 'OCD Treatment in Gurugram'],
  ['psychiatrist-in-gurugram', 'Psychiatrist in Gurugram'],
  ['deep-tms-treatment-in-gurugram', 'Deep TMS in Gurugram'],
  ['anxiety-treatment-in-delhi-ncr', 'Anxiety Treatment in Delhi NCR'],
  ['depression-treatment-in-delhi-ncr', 'Depression Treatment in Delhi NCR'],
  ['ocd-treatment-in-delhi-ncr', 'OCD Treatment in Delhi NCR'],
  ['psychiatrist-in-delhi', 'Psychiatrist in Delhi'],
  ['anxiety-treatment-in-faridabad', 'Anxiety Treatment in Faridabad'],
  ['depression-treatment-in-faridabad', 'Depression Treatment in Faridabad'],
  ['psychiatrist-in-noida', 'Psychiatrist in Noida'],
  ['mental-health-clinic-in-gurugram', 'Mental Health Clinic in Gurugram'],
  ['areas-we-serve', 'All Areas We Serve'],
] as const

export default function Footer({ data }: { data: Footer }) {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="w-full max-w-7xl mx-auto px-4 py-8 space-y-8 sm:px-6 lg:px-12 xl:px-16">
        <div className="grid grid-cols-1 md:grid-cols-15 gap-6">
          <div className="md:col-span-3 space-y-4">
            <div className="flex">
              <Link href="/" className="flex items-center gap-2">
                <Logo className="h-24 w-auto" />
              </Link>
            </div>
            <div>
              <div className="font-medium">Address:</div>
              <div className="text-primary-foreground/50">
                GF - 43, M2K Corporate Park,
                <br />
                N Block, Mayfield Garden,
                <br />
                Sector 51, Gurugram, Haryana 122018
              </div>
              <a
                href="https://www.google.com/maps/place/Positive+Mind+Care+-+Depression,+Anxiety+%26+OCD+Treatment+Centre/@28.4266007,77.0588524,17z/data=!3m1!4b1!4m6!3m5!1s0x390d23e654c134cd:0x44c0585d514db050!8m2!3d28.4266007!4d77.0588524!16s%2Fg%2F11k9xy_qqs?entry=ttu&g_ep=EgoyMDI2MTEwOC4wIKXMDSoASAFQAw%3D%3D"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block text-primary-foreground/50 underline hover:text-primary-foreground"
              >
                Location
              </a>
            </div>
            <div>
              <div className="font-medium">Contact:</div>
              <div className="text-primary-foreground/50">089205 30832</div>
            </div>
          </div>
          <div className="md:col-span-2 space-y-4">
            {getURLFromMedia(data.footer?.info?.image || '') ? (
              <Image src={getURLFromMedia(data.footer?.info?.image || '')} alt="Positive Mind Care logo" width={94} height={69} />
            ) : null}
            <div className="font-medium">{data.footer?.info?.title}</div>
            <div className="text-primary-foreground/50">{data.footer?.info?.info}</div>
          </div>
          <div className="md:col-span-2 space-y-4">
            <h3 className="mb-4 min-h-14 text-lg font-medium uppercase">SITE MAP</h3>
            <ul className="space-y-2">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  {item.id === 'home' ? (
                    <Link
                      href={toSiteHref(item.href)}
                      className="transition-colors text-primary-foreground/50 hover:text-primary-foreground"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      href={toSiteHref(item.href)}
                      rel="noopener noreferrer"
                      className="transition-colors text-primary-foreground/50 hover:text-primary-foreground"
                    >
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div className="md:col-span-2 space-y-4">
            <h3 className="mb-4 min-h-14 text-lg font-medium uppercase">Awareness Campaign</h3>
            <ul className="space-y-2">
              {AWARENESS_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={toSiteHref(item.href)}
                    rel="noopener noreferrer"
                    className="transition-colors text-primary-foreground/50 hover:text-primary-foreground"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="md:col-span-2 space-y-4">
            <h3 className="mb-4 min-h-14 text-lg font-medium uppercase">Explore</h3>
            <ul className="space-y-2">
              {EXPLORE_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={toSiteHref(item.href)}
                    rel="noopener noreferrer"
                    className="transition-colors text-primary-foreground/50 hover:text-primary-foreground"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="md:col-span-4 space-y-4">
            <h3 className="mb-4 min-h-14 text-lg font-medium uppercase">OUR SERVICES</h3>
            {/* A real CSS grid, not two independent <ul>s: LINKS_1[i] and LINKS_2[i] share a row,
                so a taller item (e.g. a 3-line label) grows that row in BOTH columns together —
                rows line up across the two columns instead of drifting independently. */}
            <ul className="grid grid-cols-2 items-start gap-x-6 gap-y-2">
              {LINKS_1.flatMap((item, i) => [
                <li key={item.id}>
                  <a
                    href={toSiteHref(item.href)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors text-primary-foreground/50 hover:text-primary-foreground"
                  >
                    {item.label}
                  </a>
                </li>,
                LINKS_2[i] && (
                  <li key={LINKS_2[i].id}>
                    <a
                      href={toSiteHref(LINKS_2[i].href)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors text-primary-foreground/50 hover:text-primary-foreground"
                    >
                      {LINKS_2[i].label}
                    </a>
                  </li>
                ),
              ])}
            </ul>
          </div>
        </div>
        <nav aria-label="Treatment by location" className="border-t border-primary-foreground/20 pt-4">
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs">
            {SEO_LINKS.map(([slug, label]) => (
              <li key={slug}>
                <Link href={`/${slug}`} className="text-primary-foreground/50 hover:text-primary-foreground">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex justify-center">
          <div className="flex text-sm justify-center space-x-6">
            <p className="transition-colors text-primary-foreground/50 hover:text-primary-foreground">
              Copyright © {new Date().getFullYear()}
            </p>
            <a
              href="/terms-and-conditions"
              rel="noopener noreferrer"
              className="transition-colors text-primary-foreground/50 hover:text-primary-foreground"
            >
              Terms & Conditions
            </a>
            <a
              href="/privacy-policy"
              rel="noopener noreferrer"
              className="transition-colors text-primary-foreground/50 hover:text-primary-foreground"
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
  { id: 'home', href: '/', label: 'Home' },
  { id: 'about', href: '/about-us', label: 'About Us' },
  { id: 'deepTms', href: '/deep-tms', label: 'Deep TMS' },
  { id: 'contact-us', href: '/contact-us', label: 'Contact' },
  { id: 'services', href: '/services', label: 'Services' },
  { id: 'our-experts', href: '/portal/experts', label: 'Our Experts' },
  { id: 'offers', href: '/offers', label: 'Offers' },
]

const EXPLORE_ITEMS = [
  { id: 'ambassador', href: AMBASSADOR_APP_URL, label: 'Ambassador' },
  { id: 'academy', href: '/academy', label: 'Academy' },
]

const AWARENESS_ITEMS = [
  { id: 'blogs', href: '/blogs', label: 'Blogs' },
  { id: 'webinar', href: '/webinars', label: 'Webinars & Workshops' },
  // { id: 'press-release', href: '/press-release', label: 'Press Releases' },
  // { id: 'news', href: '/news', label: 'News' },
  // { id: 'campaigns', href: '/campaigns', label: 'Campaigns' },
  // { id: 'ambassador-program', href: '/ambassador-program', label: 'Ambassador Program' },
  { id: 'internship', href: '/internship', label: 'Internship' },
  { id: 'franchise', href: '/franchise', label: 'Franchise' },
]

const LINKS_1 = [
  {
    id: 'ocd',
    href: '/services/brainsway-tms-system/obsessive-compulsive-and-related-disorders',
    label: 'Obsessive Compulsive & Related Disorders',
  },
  { id: 'addiction', href: '/services/brainsway-tms-system/addiction', label: 'Addiction' },
  { id: 'tinnitus', href: '/services/brainsway-tms-system/deep-tms-tinnitus', label: 'Tinnitus' },
  { id: 'schizophrenia', href: '/services/brainsway-tms-system/deep-tms-schizophrenia', label: 'Schizophrenia' },
]

const LINKS_2 = [
  {
    id: 'anxiety',
    href: '/services/brainsway-tms-system/anxiety-and-related-disorders',
    label: 'Anxiety & Related Disorders',
  },
  { id: 'bipolar', href: '/services/brainsway-tms-system/bipolar-depression', label: 'Bipolar Depression' },
  { id: 'smoking', href: '/services/brainsway-tms-system/dtms-smoking-cessation', label: 'Smoking Cessation' },
  { id: 'mdd', href: '/services/brainsway-tms-system/major-depressive-disorder', label: 'Major depressive Disorder' },
]
