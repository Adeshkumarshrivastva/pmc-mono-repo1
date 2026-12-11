export type SeoLocation = {
  slug: string
  /** Name used in titles / keywords, e.g. "Gurugram" */
  name: string
  /** Alternate spelling people search for, used in titles and body copy */
  alias?: string
  kind: 'home' | 'region' | 'city' | 'locality'
  /** Unique paragraph about serving / reaching this place */
  about: string
  /** Approximate travel note */
  travel: string
  /** Nearby location slugs for internal linking */
  nearby: string[]
}

export const LOCATIONS: SeoLocation[] = [
  {
    slug: 'gurugram',
    name: 'Gurugram',
    alias: 'Gurgaon',
    kind: 'home',
    about:
      'Our centre is in Sector 51, Gurugram (also written Gurgaon), inside M2K Corporate Park, Mayfield Garden. Residents of the Sector 40-57 belt, Golf Course Road, Sohna Road, DLF Phases 1-5, Sushant Lok, South City and Nirvana Country can reach us without leaving the city, and corporate professionals from Cyber City and Udyog Vihar often book early-morning or evening slots around work.',
    travel: 'Most Gurugram sectors are within 10-30 minutes by road.',
    nearby: ['golf-course-road', 'sohna-road', 'dlf-cyber-city', 'sushant-lok', 'south-city', 'manesar'],
  },
  {
    slug: 'delhi-ncr',
    name: 'Delhi NCR',
    kind: 'region',
    about:
      'We see patients from across the National Capital Region - Gurugram, Delhi, Noida, Greater Noida, Faridabad and Ghaziabad. If travelling is a barrier, secure video consultations let you start care from home and visit the centre only for in-person steps such as Deep TMS sessions or detailed assessments.',
    travel: 'Online appointments are available for anyone in the NCR; in-person visits are in Sector 51, Gurugram.',
    nearby: ['gurugram', 'delhi', 'noida', 'faridabad', 'ghaziabad', 'south-delhi'],
  },
  {
    slug: 'delhi',
    name: 'Delhi',
    kind: 'city',
    about:
      'Many of our patients travel from Delhi - from Vasant Kunj, Saket, Dwarka, Janakpuri, Rohini and beyond - because they want a focused mental health centre with psychiatrists, clinical psychologists and Deep TMS under one roof. The NH-48 corridor and the Metro network make the commute manageable, and follow-ups can be done online.',
    travel: 'Approximately 45-90 minutes depending on traffic and the part of Delhi you start from.',
    nearby: ['south-delhi', 'dwarka', 'delhi-ncr', 'gurugram', 'noida'],
  },
  {
    slug: 'south-delhi',
    name: 'South Delhi',
    kind: 'locality',
    about:
      'South Delhi neighbourhoods such as Vasant Kunj, Vasant Vihar, Saket, Greater Kailash, Hauz Khas and Defence Colony are among the closest parts of Delhi to Sector 51, Gurugram. Patients from here typically choose us for confidential, appointment-based care without long waiting rooms.',
    travel: 'Approximately 35-60 minutes via MG Road / NH-48, depending on traffic.',
    nearby: ['delhi', 'dwarka', 'gurugram', 'golf-course-road'],
  },
  {
    slug: 'dwarka',
    name: 'Dwarka',
    kind: 'locality',
    about:
      'Dwarka residents have a direct road link to Gurugram via the Dwarka Expressway and NH-48. Families from Dwarka sectors and Palam commonly combine one in-person assessment with online follow-ups so that most review visits need no travel at all.',
    travel: 'Approximately 30-50 minutes via the Dwarka Expressway, subject to traffic.',
    nearby: ['delhi', 'south-delhi', 'gurugram', 'palam-vihar'],
  },
  {
    slug: 'noida',
    name: 'Noida',
    kind: 'city',
    about:
      'People from Noida - Sector 18, Sector 62, Sector 137 and the expressway societies - often look for a specialist centre that offers Deep TMS and structured therapy rather than medication alone. We offer online first consultations so you can plan treatment before making the trip.',
    travel: 'Approximately 75-120 minutes by road; video consultation is recommended for review visits.',
    nearby: ['greater-noida', 'ghaziabad', 'delhi', 'delhi-ncr'],
  },
  {
    slug: 'greater-noida',
    name: 'Greater Noida',
    kind: 'city',
    about:
      'For Greater Noida and Noida Extension residents, distance is the main hurdle to continuous care. We therefore plan treatment so that assessment and follow-ups happen online, with in-person visits kept to the essentials.',
    travel: 'Approximately 1.5-2.5 hours by road; online consultation available.',
    nearby: ['noida', 'ghaziabad', 'faridabad', 'delhi-ncr'],
  },
  {
    slug: 'faridabad',
    name: 'Faridabad',
    kind: 'city',
    about:
      'Faridabad patients - from Sector 15, Sector 21, NIT, Greater Faridabad and Neharpar - reach Gurugram via the Gurugram-Faridabad road or the NH-48 corridor. Many choose us for a second opinion on long-standing anxiety, depression or OCD that has not improved enough with earlier treatment.',
    travel: 'Approximately 50-90 minutes by road depending on route and traffic.',
    nearby: ['delhi', 'south-delhi', 'gurugram', 'delhi-ncr', 'ghaziabad'],
  },
  {
    slug: 'ghaziabad',
    name: 'Ghaziabad',
    kind: 'city',
    about:
      'Ghaziabad residents in Indirapuram, Vaishali, Raj Nagar and Crossings Republik can start with an online consultation and visit the centre only when an in-person assessment or a Deep TMS plan is recommended.',
    travel: 'Approximately 1.5-2.5 hours by road; online consultation available.',
    nearby: ['noida', 'greater-noida', 'delhi', 'delhi-ncr'],
  },
  {
    slug: 'sohna',
    name: 'Sohna',
    kind: 'locality',
    about:
      'Sohna and the Sohna-Gurugram corridor are a short drive from our Sector 51 centre via Sohna Road, so families in the area can access specialist psychiatry and counselling without going into Delhi.',
    travel: 'Approximately 30-50 minutes via Sohna Road.',
    nearby: ['sohna-road', 'gurugram', 'south-city', 'manesar'],
  },
  {
    slug: 'sohna-road',
    name: 'Sohna Road',
    kind: 'locality',
    about:
      'Sohna Road societies and sectors - Sector 47-49, Sector 65-67, Vatika India Next, Ardee City and Malibu Town - are close to our clinic. Appointment-based visits keep waiting time short for busy professionals and families.',
    travel: 'Approximately 10-25 minutes by road.',
    nearby: ['gurugram', 'south-city', 'golf-course-road', 'sohna'],
  },
  {
    slug: 'golf-course-road',
    name: 'Golf Course Road',
    kind: 'locality',
    about:
      'Golf Course Road and Golf Course Extension Road - Sector 53-58, DLF Phase 5, Sector 62-65 - are minutes from our Sector 51 clinic. Executives and families here commonly seek discreet, private consultations for stress, anxiety, burnout and depression.',
    travel: 'Approximately 5-20 minutes by road.',
    nearby: ['gurugram', 'dlf-cyber-city', 'sohna-road', 'sushant-lok'],
  },
  {
    slug: 'dlf-cyber-city',
    name: 'DLF Cyber City',
    kind: 'locality',
    about:
      'Professionals working in DLF Cyber City, Udyog Vihar and the nearby corporate belt often face long hours, performance pressure and disrupted sleep. We offer slot-based appointments and online sessions so that care fits around a demanding schedule.',
    travel: 'Approximately 20-35 minutes by road depending on traffic.',
    nearby: ['gurugram', 'golf-course-road', 'mg-road', 'sushant-lok'],
  },
  {
    slug: 'mg-road',
    name: 'MG Road',
    kind: 'locality',
    about:
      'MG Road, Sector 14 and Sikanderpur are well connected to our centre by road and Metro. Patients from the MG Road corridor include working professionals and students looking for confidential support for anxiety, low mood and stress.',
    travel: 'Approximately 15-30 minutes by road.',
    nearby: ['dlf-cyber-city', 'gurugram', 'sushant-lok', 'golf-course-road'],
  },
  {
    slug: 'sushant-lok',
    name: 'Sushant Lok',
    kind: 'locality',
    about:
      'Sushant Lok Phase 1-3, Sector 43 and the nearby residential blocks are a short drive from our clinic. Families from this area frequently book for children, teenagers and parents together, so we keep consultations private and unhurried.',
    travel: 'Approximately 10-20 minutes by road.',
    nearby: ['gurugram', 'golf-course-road', 'mg-road', 'dlf-cyber-city'],
  },
  {
    slug: 'south-city',
    name: 'South City',
    kind: 'locality',
    about:
      'South City 1 and 2, Sector 47-50 and the adjoining neighbourhoods are among our nearest catchments. Patients can come in for scheduled sessions with minimal travel, which helps consistency with therapy.',
    travel: 'Approximately 5-15 minutes by road.',
    nearby: ['gurugram', 'sohna-road', 'golf-course-road', 'palam-vihar'],
  },
  {
    slug: 'palam-vihar',
    name: 'Palam Vihar',
    kind: 'locality',
    about:
      'Palam Vihar, Carterpuri and the Dwarka-facing side of Gurugram connect to our centre through city roads and the Dwarka Expressway. Residents often combine in-person assessment with online therapy follow-ups.',
    travel: 'Approximately 20-40 minutes by road.',
    nearby: ['dwarka', 'gurugram', 'south-city', 'manesar'],
  },
  {
    slug: 'manesar',
    name: 'Manesar',
    kind: 'locality',
    about:
      'Manesar, IMT Manesar and the industrial belt along NH-48 have long working hours and shift patterns that can disturb sleep and mood. We offer online consultations and evening slots so treatment does not clash with work.',
    travel: 'Approximately 40-70 minutes via NH-48.',
    nearby: ['gurugram', 'palam-vihar', 'sohna', 'rewari'],
  },
  {
    slug: 'rewari',
    name: 'Rewari',
    kind: 'city',
    about:
      'Patients from Rewari and Bawal travel to Gurugram for specialist psychiatry and Deep TMS that is not available closer to home. Online first consultations help you decide on a treatment plan before you travel.',
    travel: 'Approximately 1.5-2 hours by road; online consultation available.',
    nearby: ['manesar', 'gurugram', 'sohna', 'delhi-ncr'],
  },
]

export const LOCATION_MAP = Object.fromEntries(LOCATIONS.map((l) => [l.slug, l])) as Record<string, SeoLocation>
