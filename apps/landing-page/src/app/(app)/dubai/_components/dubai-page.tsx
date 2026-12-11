import { getPayloadClient } from '@/lib/payload'
import { getServices } from '@/payload/actions'
import AchievementSection from '../../_components/achievement-section'
import BlogsSection from '../../_components/blogs-section'
import BookingSection from '../../_components/booking-section'
import ContactSection from '../../_components/contact-section'
import DeepTmsSection from '../../_components/deep-tms-section'
import HeroSection from '../../_components/hero-section'
import HomeReviewsSection from '../../_components/home-reviews-section'
import MapSection from '../../_components/map-section'
import MeterSection from '../../_components/meter-section'
import MindCheckSection from '../../_components/mind-check-section'
import { flattenNews } from '../../_components/news-card'
import NewsSection from '../../_components/news-section'
import PartnersSection from '../../_components/partners-section'
import PopupNotification from '../../_components/popup-notification'
import ServicesSection from '../../_components/services-section'
import TestimonialSection from '../../_components/testimonial-section'
import TreatmentSection from '../../_components/treatment-section'
import WellnessSection from '../../_components/wellness-section'
import WhyChooseSection from '../../_components/why-choose-section'
import Link from 'next/link'
import { GULF_PLACES, gulfJsonLd, gulfPath, type GulfPlace } from '@/lib/seo/gulf'
import { DUBAI_CONTACT, DUBAI_FAQS, DUBAI_HEADINGS, DUBAI_HERO, DUBAI_NOTES, DUBAI_STEPS } from './content'
import DubaiEnquiryForm from './enquiry-form'
import DubaiHero from './hero'
import DubaiRates from './rates'
import '../dubai.css'


const SEO_CONDITIONS = ['Anxiety', 'Depression', 'OCD', 'ADHD', 'Bipolar disorder', 'Panic attacks', 'Stress & burnout', 'Insomnia', 'Autism assessment', 'Relationship & marriage counselling', 'Child & teen psychology', 'Addiction recovery']

/* Crawlable, keyword-rich copy for each place (visible text, not hidden). */
function SeoSection({ place }: { place: GulfPlace }) {
  const others = GULF_PLACES.filter((p) => p.slug !== place.slug)
  const region = place.countryCode === 'AE' ? 'the UAE' : 'Ireland'
  return (
    <section className="section-y w-full bg-accent px-4 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <h2 className="section-title text-primary">Online psychiatrist &amp; psychologist in {place.name}</h2>
        <p className="text-muted-foreground">
          Positive Mind Care connects people in {place.name} and across {region} with experienced psychiatrists, clinical psychologists and
          counsellors over private video sessions. Whether you need an online psychiatrist, a therapist for anxiety or depression, ADHD or autism
          assessment, or relationship counselling, you can book from home, with appointments at a time that suits {place.name}. Many of our
          patients are Indian and South Asian families and professionals living abroad, and appointments are arranged around your local time.
        </p>
        <div>
          <h3 className="card-title text-primary">Conditions we treat online for {place.name} residents</h3>
          <ul className="mt-2 grid gap-1 text-muted-foreground sm:grid-cols-2 lg:grid-cols-3">
            {SEO_CONDITIONS.map((c) => (
              <li key={c}>
                {c} treatment in {place.name}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="card-title text-primary">Areas we serve in {place.name}</h3>
          <p className="mt-2 text-muted-foreground">
            {place.areas.join(', ')} and every other part of {place.name}. Sessions are online, so you can join from anywhere in {region}.
          </p>
        </div>
        <div>
          <h3 className="card-title text-primary">Also available in</h3>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {others.map((p) => (
              <li key={p.slug}>
                <Link className="text-primary underline-offset-2 hover:underline" href={gulfPath(p)}>
                  Psychiatrist in {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/** Swaps "Dubai"/"دبئی" for the page's place, so each city page reads naturally. */
function localize<T>(value: T, place: GulfPlace): T {
  if (place.slug === 'dubai') return value
  const swap = (s: string) => s.replaceAll('Dubai', place.name).replaceAll('دبي', place.nameAr)
  const walk = (v: unknown): unknown =>
    typeof v === 'string' ? swap(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v
  return walk(value) as T
}

function Arabic({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p lang="ar" dir="rtl" className={`leading-loose ${className ?? ''}`}>
      {children}
    </p>
  )
}

function Heading({ text }: { text: { en: string; ar: string; text?: string; textAr?: string } }) {
  return (
    <div className="w-full bg-accent px-4 pb-2 pt-5 text-center text-primary">
      <h2 className="section-title">{text.en}</h2>
      <Arabic className="text-lg text-[#9a7328]">{text.ar}</Arabic>
      <div className="mx-auto my-1 h-1 w-20 rounded-full bg-[#d4a853]" />
      {text.text ? <p className="mx-auto max-w-3xl text-muted-foreground">{text.text}</p> : null}
      {text.textAr ? <Arabic className="mx-auto max-w-3xl text-muted-foreground">{text.textAr}</Arabic> : null}
    </div>
  )
}

/* Same sections, in the same order, as the India home page — plus Arabic text and Dubai blocks. */
export default async function DubaiPage({ place }: { place: GulfPlace }) {
  const payload = await getPayloadClient()

  const [homeData, topBlogs, services, topNews] = await Promise.all([
    payload.findGlobal({ slug: 'home', depth: 2 }),
    payload.find({ collection: 'blog', sort: '-publishedAt', limit: 3, depth: 2 }),
    getServices({}),
    payload.find({ collection: 'news', sort: '-publishedAt', limit: 10, depth: 2 }),
  ])

  const steps = localize(DUBAI_STEPS, place)
  const headings = localize(DUBAI_HEADINGS, place)
  const notes = localize(DUBAI_NOTES, place)
  const faqs = localize(DUBAI_FAQS, place).map((f) => {
    if (f.question.startsWith('What time zone')) return { ...f, answer: place.timeZone }
    if (f.question.startsWith('Is this an emergency')) return { ...f, answer: `No. ${place.emergency}`, answerAr: `لا. للمساعدة العاجلة اتصل أو راسلنا على واتساب على الرقم ${DUBAI_CONTACT.phoneDisplay}.` }
    return f
  })
  const whatsappHref = `https://api.whatsapp.com/send?phone=${encodeURIComponent(DUBAI_CONTACT.phone)}&text=${encodeURIComponent(DUBAI_CONTACT.whatsappMessage.replace('Dubai', place.name))}`

  return (
    <div className="dubai-theme flex min-h-screen flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(gulfJsonLd(place, faqs)) }} />
      <PopupNotification />

      <DubaiHero whatsappHref={whatsappHref} place={place} />
      <div className="dubai-divider" />

      <Heading text={headings.steps} />
      <section className="w-full bg-accent py-1">
        <div className="group overflow-hidden py-3 [container-type:inline-size]">
          <div className="flex w-max gap-5 animate-marquee-single [--duration:30s] [animation-delay:-15s] group-hover:[animation-play-state:paused]">
          {steps.map((step, index) => (
            <div key={step.title} className="w-72 shrink-0 rounded-2xl border-t-4 border-[#d4a853] bg-white p-4 text-center shadow-lg">
              <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-primary text-xl font-bold text-[#f7e3a8]">
                {index + 1}
              </div>
              <h3 className="card-title text-primary">{step.title}</h3>
              <Arabic className="mb-2 text-lg text-[#9a7328]">{step.titleAr}</Arabic>
              <p className="text-muted-foreground">{step.text}</p>
            </div>
          ))}
          </div>
        </div>
      </section>

      <Heading text={headings.rates} />
      <section className="w-full bg-accent pb-2">
        <DubaiRates />
      </section>

      <Heading text={notes.experts} />
      <div id="dubai-experts" className="scroll-mt-24">
        <BookingSection data={homeData.bookingSection} />
      </div>

      <Heading text={notes.tests} />
      <MeterSection data={homeData.meterSection} />
      <Heading text={notes.trial} />
      <HeroSection data={homeData.heroSetion} />
      <Heading text={notes.deepTms} />
      <DeepTmsSection data={homeData.deepTmsSection} />
      <Heading text={notes.treatment} />
      <TreatmentSection data={homeData.treatmentSection} />
      <Heading text={notes.wellness} />
      <WellnessSection data={homeData.wellnessSection} />
      <Heading text={notes.services} />
      <ServicesSection data={homeData.servicesSection} services={services.docs} />
      <Heading text={notes.mindCheck} />
      <MindCheckSection data={homeData.meterSection} />
      <Heading text={notes.news} />
      <NewsSection data={homeData.newsSection} news={flattenNews(topNews.docs).slice(0, 3)} />
      <Heading text={notes.why} />
      <WhyChooseSection data={homeData.whyChooseSection} />
      <Heading text={notes.map} />
      <MapSection data={homeData.mapSection} />
      <Heading text={notes.contact} />
      <ContactSection data={homeData.contactSection} />
      <Heading text={notes.testimonials} />
      <TestimonialSection data={homeData.testimonialSection} />
      <Heading text={notes.achievements} />
      <AchievementSection data={homeData.achievementSection} />
      <PartnersSection data={homeData.partnersSection} />
      <Heading text={notes.blogs} />
      <BlogsSection data={homeData.blogsSection} blogs={topBlogs.docs} />
      <Heading text={notes.reviews} />
      <HomeReviewsSection />

      <SeoSection place={place} />

      <Heading text={headings.faqs} />
      <section className="w-full bg-accent px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-3">
          {faqs.map((faq) => (
            <details key={faq.question} className="rounded-xl border border-border bg-primary-foreground p-4">
              <summary className="cursor-pointer font-semibold text-primary">
                {faq.question}
                <Arabic>{faq.questionAr}</Arabic>
              </summary>
              <p className="mt-2 text-muted-foreground">{faq.answer}</p>
              <Arabic className="text-muted-foreground">{faq.answerAr}</Arabic>
            </details>
          ))}
        </div>
      </section>

      <div className="dubai-divider" />
      <section id="dubai-enquiry" className="dubai-hero section-y w-full scroll-mt-24 px-4 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 text-center text-primary-foreground">
            <h2 className="section-title">{headings.book.en}</h2>
            <Arabic className="text-xl">{headings.book.ar}</Arabic>
          </div>
          <DubaiEnquiryForm />
        </div>
      </section>
    </div>
  )
}
