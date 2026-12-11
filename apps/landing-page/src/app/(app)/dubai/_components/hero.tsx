import Flag from '../../_components/flag'
import type { GulfPlace } from '@/lib/seo/gulf'
import { DUBAI_HERO, DUBAI_HIGHLIGHTS } from './content'

/* Decorative skyline: Burj Al Arab, towers, Burj Khalifa, Dubai Frame. */
function Skyline() {
  return (
    <svg viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" aria-hidden className="block h-24 w-full sm:h-32">
      <g fill="#06251b">
        <path d="M90 260V80l6-30 4 30c55 35 80 100 80 180Z" />
        <path d="M230 260V170h40v90ZM285 260V130l25-20 25 20v130ZM350 260V185h55v75ZM430 260V110h30v150ZM475 260V150l40 20v90ZM540 260V190h60v70Z" />
        <path d="M680 260v-70h12v-55h10V85h8V45h6V0h4v45h6v40h8v50h10v55h12v70Z" />
        <path d="M780 260V160h45v100ZM840 260V120l18-35 18 35v140ZM900 260V180h50v80Z" />
        <path d="M1000 260V90h110v170h-18V108h-74v152Z" />
        <path d="M1140 260V150h35v110ZM1190 260V105q30 20 30 60v95ZM1240 260V185h60v75ZM1320 260V140h30v120ZM0 260v-60h60v60ZM1370 260v-70h70v70Z" />
        <path d="M0 240h1440v20H0Z" />
      </g>
    </svg>
  )
}

export default function DubaiHero({ whatsappHref, place }: { whatsappHref: string; place: GulfPlace }) {
  const isHub = place.slug === 'dubai'
  const title = isHub ? DUBAI_HERO.title : `Online Psychiatrist & Psychologist in ${place.name}`
  const titleAr = isHub ? DUBAI_HERO.titleAr : `طبيب نفسي ومعالج نفسي عبر الإنترنت في ${place.nameAr}`
  const descriptionAr = isHub
    ? DUBAI_HERO.descriptionAr
    : `تحدث مع أطباء ومعالجين نفسيين من بوزيتيف مايند كير عبر الإنترنت من ${place.nameAr}. علاج القلق والاكتئاب والوسواس القهري وفرط الحركة والتوتر. سيحدد فريقنا الموعد المناسب لك.`
  const description = isHub
    ? DUBAI_HERO.description
    : `Talk to Positive Mind Care psychiatrists and psychologists online from ${place.name}. Anxiety, depression, OCD, ADHD and stress care. Our team will arrange a time that suits you.`
  return (
    <section className="dubai-hero relative w-full overflow-hidden text-center text-white">
      <div className="mx-auto max-w-4xl space-y-3 px-4 pt-8 sm:pt-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#d4a853]/70 px-4 py-1.5 text-sm font-semibold text-[#f7e3a8]">
          <Flag country="dubai" />
          Positive Mind Care for {place.short}
        </span>
        <h1 className="dubai-gold-text text-3xl font-extrabold leading-tight sm:text-5xl">{title}</h1>
        <p lang="ar" dir="rtl" className="text-xl leading-loose sm:text-2xl">
          {titleAr}
        </p>
        <p className="mx-auto max-w-2xl text-base text-white/80 sm:text-lg">{description}</p>
        <p lang="ar" dir="rtl" className="mx-auto max-w-2xl leading-loose text-white/80">
          {descriptionAr}
        </p>
        <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
          <a
            href="#dubai-experts"
            className="rounded-full bg-[#d4a853] px-8 py-3 font-bold text-[#06251b] shadow-lg transition hover:bg-[#f7e3a8]"
          >
            Book a Consultation · احجز استشارة
          </a>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-white/60 px-8 py-3 font-bold transition hover:bg-white/10"
          >
            WhatsApp Us · تواصل عبر واتساب
          </a>
        </div>
        <ul className="grid grid-cols-2 gap-3 pt-1 md:grid-cols-4">
          {DUBAI_HIGHLIGHTS.map((item) => (
            <li key={item.en} className="rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur">
              <div className="text-sm font-bold">{item.en}</div>
              <div lang="ar" dir="rtl" className="leading-loose text-[#f7e3a8]">
                {item.ar}
              </div>
            </li>
          ))}
        </ul>
      </div>
      <Skyline />
    </section>
  )
}
