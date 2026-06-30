import { env } from '@/env'

export const revalidate = 3600

export function GET() {
  const siteUrl = env.NEXT_PUBLIC_API_BASE_URL

  const body = `# Positive Mind Care

Website: ${siteUrl}

Title:
Positive Mind Care | Mental Health Centre in Gurgaon

Description:
Positive Mind Care is a leading mental health centre in Gurgaon providing expert psychiatric care, counselling, psychotherapy, and treatment for anxiety, depression, OCD, bipolar disorder, panic attacks, stress-related conditions, and other mental health concerns.

Primary Service Areas:
- Gurgaon
- Gurugram
- Delhi NCR
- Noida
- Faridabad
- Ghaziabad

Core Services:
- Anxiety Treatment in Gurgaon
- Depression Treatment in Gurgaon
- OCD Treatment in Gurgaon
- Bipolar Disorder Treatment in Gurgaon
- Panic Attack Treatment
- Stress Counselling
- Psychiatric Consultation
- Psychological Counselling
- Cognitive Behavioural Therapy (CBT)
- Child Psychiatry
- Adolescent Mental Health Care
- Adult Psychiatry
- Online Mental Health Consultation

Target Keywords:
Mental Health Centre Gurgaon
Best Psychiatrist in Gurgaon
Top Psychiatrist in Gurgaon
Anxiety Treatment Gurgaon
Depression Treatment Gurgaon
OCD Treatment Gurgaon
Bipolar Disorder Treatment Gurgaon
Stress Counselling Gurgaon
Panic Attack Treatment Gurgaon
Anxiety Specialist Gurgaon
Depression Specialist Gurgaon
Mental Health Clinic Gurgaon
Psychiatrist for Anxiety Gurgaon
Psychiatrist for Depression Gurgaon
OCD Specialist Gurgaon
Affordable Psychiatrist Consultation Gurgaon

Important URLs:
${siteUrl}/
${siteUrl}/about-us/
${siteUrl}/contact-us/
${siteUrl}/blogs/

Sitemap:
${siteUrl}/sitemap.xml

Robots:
${siteUrl}/robots.txt

Organization:
Positive Mind Care

Content Topics:
Mental Health
Psychiatry
Psychology
Anxiety Disorders
Depression
Obsessive Compulsive Disorder (OCD)
Bipolar Disorder
Stress Management
Psychotherapy
Counselling Services
Emotional Wellbeing
Mental Wellness

Audience:
Individuals seeking professional mental health support, psychiatric consultation, therapy, counselling, and psychological treatment in Gurgaon and Delhi NCR.

Language:
English
Hindi

Last Updated:
2026-06-08
`

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  })
}
