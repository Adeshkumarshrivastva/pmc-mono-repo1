import type { Metadata } from 'next'
import { fitDescription, fitTitle } from './meta'
import { CLINIC_PHONE, DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from './site'

/** Overseas places served online. `dubai` is the hub at /dubai; the rest live at /dubai/<slug>. */
export type GulfPlace = {
  slug: string
  name: string
  nameAr: string
  country: 'United Arab Emirates' | 'Ireland'
  /** ISO 3166-1 alpha-2, used for schema.org areaServed */
  countryCode: 'AE' | 'IE'
  /** Short regional phrase used in titles, e.g. "Dubai, UAE" */
  short: string
  /** Neighbourhoods / areas people from here search with */
  areas: string[]
  /** Time difference note shown in the FAQ */
  timeZone: string
  emergency: string
}

export const GULF_PLACES: GulfPlace[] = [
  {
    slug: 'dubai',
    name: 'Dubai',
    nameAr: 'دبي',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    short: 'Dubai, UAE',
    areas: ['Deira', 'Bur Dubai', 'Jumeirah', 'Business Bay', 'Downtown Dubai', 'Dubai Marina', 'JLT', 'Al Barsha', 'Karama', 'Mirdif', 'Al Qusais', 'Dubai Silicon Oasis'],
    timeZone: 'Dubai time, which is 1 hour 30 minutes behind India.',
    emergency: 'For urgent help, call or WhatsApp Positive Mind Care on +91 89205 30832.',
  },
  {
    slug: 'abu-dhabi',
    name: 'Abu Dhabi',
    nameAr: 'أبوظبي',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    short: 'Abu Dhabi, UAE',
    areas: ['Khalidiyah', 'Al Reem Island', 'Yas Island', 'Mussafah', 'Corniche', 'Saadiyat Island', 'Khalifa City', 'Al Mushrif'],
    timeZone: 'Abu Dhabi time, which is 1 hour 30 minutes behind India.',
    emergency: 'For urgent help, call or WhatsApp Positive Mind Care on +91 89205 30832.',
  },
  {
    slug: 'sharjah',
    name: 'Sharjah',
    nameAr: 'الشارقة',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    short: 'Sharjah, UAE',
    areas: ['Al Nahda', 'Al Majaz', 'Al Qasimia', 'Muwaileh', 'Al Taawun', 'Rolla', 'University City'],
    timeZone: 'Sharjah time, which is 1 hour 30 minutes behind India.',
    emergency: 'For urgent help, call or WhatsApp Positive Mind Care on +91 89205 30832.',
  },
  {
    slug: 'ajman',
    name: 'Ajman',
    nameAr: 'عجمان',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    short: 'Ajman, UAE',
    areas: ['Al Nuaimiya', 'Al Rashidiya', 'Al Jurf', 'Ajman Corniche'],
    timeZone: 'Ajman time, which is 1 hour 30 minutes behind India.',
    emergency: 'For urgent help, call or WhatsApp Positive Mind Care on +91 89205 30832.',
  },
  {
    slug: 'ras-al-khaimah',
    name: 'Ras Al Khaimah',
    nameAr: 'رأس الخيمة',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    short: 'RAK, UAE',
    areas: ['Al Nakheel', 'Al Hamra', 'Julphar', 'Al Marjan Island'],
    timeZone: 'Ras Al Khaimah time, which is 1 hour 30 minutes behind India.',
    emergency: 'For urgent help, call or WhatsApp Positive Mind Care on +91 89205 30832.',
  },
  {
    slug: 'fujairah',
    name: 'Fujairah',
    nameAr: 'الفجيرة',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    short: 'Fujairah, UAE',
    areas: ['Fujairah City', 'Dibba', 'Al Faseel', 'Madhab'],
    timeZone: 'Fujairah time, which is 1 hour 30 minutes behind India.',
    emergency: 'For urgent help, call or WhatsApp Positive Mind Care on +91 89205 30832.',
  },
  {
    slug: 'al-ain',
    name: 'Al Ain',
    nameAr: 'العين',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    short: 'Al Ain, UAE',
    areas: ['Al Jimi', 'Al Mutawaa', 'Al Khabisi', 'Zakher'],
    timeZone: 'Al Ain time, which is 1 hour 30 minutes behind India.',
    emergency: 'For urgent help, call or WhatsApp Positive Mind Care on +91 89205 30832.',
  },
  {
    slug: 'umm-al-quwain',
    name: 'Umm Al Quwain',
    nameAr: 'أم القيوين',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    short: 'UAQ, UAE',
    areas: ['Al Salama', 'Al Raas', 'Umm Al Quwain Marina'],
    timeZone: 'Umm Al Quwain time, which is 1 hour 30 minutes behind India.',
    emergency: 'For urgent help, call or WhatsApp Positive Mind Care on +91 89205 30832.',
  },
  {
    slug: 'dublin',
    name: 'Dublin',
    nameAr: 'دبلن',
    country: 'Ireland',
    countryCode: 'IE',
    short: 'Dublin, Ireland',
    areas: ['Dublin City Centre', 'Tallaght', 'Blanchardstown', 'Swords', 'Dún Laoghaire', 'Clonsilla'],
    timeZone: 'Irish time. India is 4 hours 30 minutes ahead in summer and 5 hours 30 minutes ahead in winter, and we confirm the slot in your local time.',
    emergency: 'For urgent help, call or WhatsApp Positive Mind Care on +91 89205 30832.',
  },
]

export const GULF_MAP = Object.fromEntries(GULF_PLACES.map((p) => [p.slug, p])) as Record<string, GulfPlace>
export const GULF_CITY_SLUGS = GULF_PLACES.filter((p) => p.slug !== 'dubai').map((p) => p.slug)

export const gulfPath = (place: GulfPlace) => (place.slug === 'dubai' ? '/dubai' : `/dubai/${place.slug}`)

/** Search phrases people use from the Gulf / abroad - covers conditions, specialists and "online" intent. */
const CONDITION_TERMS = [
  'psychiatrist',
  'online psychiatrist',
  'psychologist',
  'online psychologist',
  'therapist',
  'online therapy',
  'online counselling',
  'counselling',
  'mental health clinic',
  'mental health services',
  'mental health support',
  'anxiety treatment',
  'depression treatment',
  'OCD treatment',
  'ADHD treatment',
  'ADHD assessment',
  'autism assessment',
  'bipolar disorder treatment',
  'stress management',
  'burnout counselling',
  'panic attack treatment',
  'insomnia treatment',
  'sleep problems treatment',
  'relationship counselling',
  'marriage counselling',
  'couples therapy',
  'child psychologist',
  'child psychiatrist',
  'teen counselling',
  'addiction treatment',
  'trauma therapy',
  'grief counselling',
  'Deep TMS',
  'CBT therapy',
  'Indian psychiatrist',
  'Hindi speaking psychiatrist',
  'Urdu speaking psychologist',
  'Arabic speaking psychiatrist',
]

export function gulfKeywords(place: GulfPlace): string[] {
  const set = new Set<string>()
  for (const t of CONDITION_TERMS) {
    set.add(`${t} in ${place.name}`)
  }
  set.add(`best psychiatrist in ${place.name}`)
  set.add(`best psychologist in ${place.name}`)
  set.add(`psychiatrist near me ${place.name}`)
  set.add(`mental health ${place.name}`)
  set.add(`online doctor consultation ${place.name}`)
  set.add(`online psychiatrist consultation ${place.country === 'Ireland' ? 'Ireland' : 'UAE'}`)
  set.add(`Indian psychiatrist online ${place.name}`)
  set.add(`Positive Mind Care ${place.name}`)
  for (const t of ['طبيب نفسي', 'طبيب نفسي أونلاين', 'معالج نفسي', 'استشارة نفسية أونلاين', 'علاج الاكتئاب', 'علاج القلق', 'علاج الوسواس القهري', 'علاج فرط الحركة وتشتت الانتباه', 'استشارات أسرية وزوجية', 'عيادة صحة نفسية']) {
    set.add(`${t} في ${place.nameAr}`)
  }
  if (place.countryCode === 'AE') for (const t of ['طبيب نفسي في الإمارات', 'استشارة نفسية أونلاين الإمارات', 'علاج نفسي للجالية الهندية في الإمارات']) set.add(t)
  for (const area of place.areas.slice(0, 6)) {
    set.add(`psychiatrist in ${area} ${place.name}`)
    set.add(`counselling in ${area}`)
  }
  if (place.countryCode === 'AE') {
    for (const t of ['psychiatrist in UAE', 'online psychiatrist UAE', 'psychologist in UAE', 'online therapy UAE', 'mental health UAE', 'anxiety treatment UAE', 'depression treatment UAE', 'mental health care for expats in UAE', 'Indian psychiatrist in UAE', 'Hindi speaking psychiatrist UAE']) set.add(t)
  } else {
    for (const t of ['psychiatrist in Ireland', 'online psychiatrist Ireland', 'Indian psychiatrist in Ireland', 'online therapy Ireland', 'mental health support for Indians in Ireland']) set.add(t)
  }
  return [...set]
}

export function gulfTitle(place: GulfPlace) {
  const n = place.name
  return fitTitle(
    `Online Psychiatrist in ${n} | ${SITE_NAME}`,
    `Online Psychiatrist & Psychologist in ${n} | ${SITE_NAME}`,
    `Psychiatrist & Therapist in ${n} Online | ${SITE_NAME}`,
    `Online Mental Health Care in ${n} | ${SITE_NAME}`,
  )
}

export function gulfDescription(place: GulfPlace) {
  const n = place.name
  const where = place.countryCode === 'AE' ? 'the UAE' : 'Ireland'
  return fitDescription(
    `Book an online psychiatrist or psychologist in ${n}. Anxiety, depression, OCD, ADHD and stress care by Positive Mind Care experts. Private video sessions.`,
    `Online psychiatrist and psychologist for ${n} and ${where}: anxiety, depression, OCD, ADHD and stress. Private video sessions. Book a slot today.`,
    `Consult an online psychiatrist or therapist in ${n}. Confidential video sessions for anxiety, depression, OCD and ADHD. Book with Positive Mind Care.`,
  )
}

export function gulfMetadata(place: GulfPlace): Metadata {
  const path = gulfPath(place)
  const url = `${SITE_URL}${path}`
  const title = gulfTitle(place)
  const description = gulfDescription(place)
  return {
    title: { absolute: title },
    description,
    keywords: gulfKeywords(place),
    alternates: { canonical: url, languages: { [place.countryCode === 'AE' ? 'en-AE' : 'en-IE']: url, ...(place.countryCode === 'AE' ? { 'ar-AE': url } : {}) } },
    robots: { index: true, follow: true },
    openGraph: { type: 'website', url, title, description, siteName: SITE_NAME, locale: place.countryCode === 'AE' ? 'en_AE' : 'en_IE', images: [DEFAULT_OG_IMAGE] },
    twitter: { card: 'summary_large_image', title, description, images: [DEFAULT_OG_IMAGE] },
  }
}

export function gulfJsonLd(place: GulfPlace, faqs: { question: string; answer: string }[]) {
  const url = `${SITE_URL}${gulfPath(place)}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['MedicalBusiness', 'LocalBusiness'],
        '@id': `${SITE_URL}/#clinic`,
        name: SITE_NAME,
        url: SITE_URL,
        telephone: CLINIC_PHONE,
        image: DEFAULT_OG_IMAGE,
        medicalSpecialty: 'Psychiatric',
        availableService: { '@type': 'MedicalTherapy', name: `Online psychiatry and psychology consultation for ${place.name}` },
        areaServed: [
          { '@type': 'City', name: place.name },
          { '@type': 'Country', name: place.country },
        ],
      },
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: gulfTitle(place),
        description: gulfDescription(place),
        inLanguage: ['en', 'ar'],
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@type': 'MedicalCondition', name: 'Anxiety, depression, OCD, ADHD and stress' },
        mainEntity: { '@id': `${url}#faq` },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          ...(place.slug === 'dubai'
            ? [{ '@type': 'ListItem', position: 2, name: 'Dubai & UAE', item: `${SITE_URL}/dubai` }]
            : [
                { '@type': 'ListItem', position: 2, name: 'Dubai & UAE', item: `${SITE_URL}/dubai` },
                { '@type': 'ListItem', position: 3, name: place.name, item: url },
              ]),
        ],
      },
    ],
  }
}
