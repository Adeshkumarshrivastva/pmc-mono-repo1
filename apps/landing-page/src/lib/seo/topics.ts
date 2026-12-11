export type SeoTopic = {
  slug: string
  /** Title-case name used in H1 / title: "Anxiety Treatment" */
  name: string
  /** Lower-case noun used mid-sentence: "anxiety" */
  noun: string
  /** Extra search phrasings; "{loc}" is replaced with the location name */
  variants: string[]
  /** Opening paragraph. "{loc}" is replaced with the location name */
  intro: string
  signsTitle: string
  signs: string[]
  /** How care is delivered at Positive Mind Care */
  approach: string[]
  faqs: { q: string; a: string }[]
  related: string[]
}

export const TOPICS: SeoTopic[] = [
  {
    slug: 'anxiety-treatment',
    name: 'Anxiety Treatment',
    noun: 'anxiety',
    variants: ['Anxiety Specialist in {loc}', 'Best Anxiety Doctor in {loc}', 'Anxiety Psychiatrist in {loc}', 'Anxiety Disorder Treatment in {loc}', 'Anxiety Therapy in {loc}', 'Anxiety Clinic in {loc}'],
    intro:
      'Looking for anxiety treatment in {loc}? Positive Mind Care offers evidence-based care for generalised anxiety, social anxiety, health anxiety, panic and stress-related worry. After a detailed assessment by a psychiatrist, we build a plan that may combine therapy, lifestyle changes and - where appropriate - medication, so you are treated for the cause and not only the symptoms.',
    signsTitle: 'When anxiety needs professional help',
    signs: [
      'Constant worry that feels hard to switch off, even about small things',
      'Racing heart, tight chest, sweating, trembling or breathlessness without a physical cause',
      'Avoiding meetings, crowds, travel or social events because of fear',
      'Poor sleep, muscle tension, irritability or difficulty concentrating',
      'Anxiety that has lasted for weeks and is affecting work, studies or relationships',
    ],
    approach: [
      'Comprehensive psychiatric assessment to separate anxiety disorders from other causes such as thyroid problems or sleep loss',
      'Cognitive Behavioural Therapy (CBT) and exposure-based techniques with a clinical psychologist',
      'Medication only when clinically needed, with clear explanation of benefits and side effects',
      'Breathing, relaxation and sleep-hygiene skills you can use daily',
      'Regular review so the plan is adjusted as you improve',
    ],
    faqs: [
      { q: 'How do I know if my anxiety is a disorder or normal stress?', a: 'Stress usually fades when the situation passes. An anxiety disorder is persistent, out of proportion to the situation, and interferes with daily life. A short assessment with a psychiatrist can tell you which it is.' },
      { q: 'Is medication always needed for anxiety?', a: 'No. Many people improve with therapy and lifestyle changes alone. Medication is considered when symptoms are severe or therapy alone is not enough, and the decision is made together with you.' },
      { q: 'How long does anxiety treatment take?', a: 'Mild to moderate anxiety often improves within a few weeks to a few months of regular therapy. The duration varies by person and condition, and your doctor will review progress at each visit.' },
    ],
    related: ['panic-attack-treatment', 'stress-management', 'phobia-treatment', 'insomnia-treatment'],
  },
  {
    slug: 'depression-treatment',
    name: 'Depression Treatment',
    noun: 'depression',
    variants: ['Depression Specialist in {loc}', 'Best Depression Doctor in {loc}', 'Depression Psychiatrist in {loc}', 'Depression Therapy in {loc}', 'Depression Counselling in {loc}', 'Treatment Resistant Depression in {loc}'],
    intro:
      'Positive Mind Care provides depression treatment in {loc} for adults, adolescents and older adults. Depression is a medical condition - not weakness - and responds well to the right care. We combine psychiatric evaluation, psychotherapy and, for people who have not improved with medicines, advanced options such as Deep TMS (Transcranial Magnetic Stimulation).',
    signsTitle: 'Signs of depression to watch for',
    signs: [
      'Persistent low mood, emptiness or hopelessness lasting two weeks or more',
      'Loss of interest or pleasure in activities you once enjoyed',
      'Changes in sleep or appetite, constant tiredness or low energy',
      'Difficulty concentrating, indecision, guilt or feeling worthless',
      'Withdrawing from family and friends, or thoughts that life is not worth living',
    ],
    approach: [
      'Structured assessment of severity, history and any physical contributors',
      'Antidepressant medication where indicated, with careful monitoring',
      'Psychotherapy such as CBT and interpersonal therapy',
      'Deep TMS for suitable patients, including those with treatment-resistant depression',
      'Family guidance and relapse-prevention planning',
    ],
    faqs: [
      { q: 'Can depression be treated without long-term medication?', a: 'Often yes. Therapy, lifestyle changes and non-drug treatments such as Deep TMS can play a major role. Your psychiatrist will recommend what fits your severity and history.' },
      { q: 'What if I have thoughts of harming myself?', a: 'Please seek help immediately: call a trusted person, go to the nearest emergency department, or call the Tele-MANAS helpline at 14416 (India, free, 24x7). You can also call our centre to be seen promptly.' },
      { q: 'Is Deep TMS safe for depression?', a: 'Deep TMS is a non-invasive, non-surgical treatment that is cleared by regulators such as the US FDA for major depressive disorder. Suitability is checked in an assessment first, as it is not right for everyone.' },
    ],
    related: ['deep-tms-treatment', 'anxiety-treatment', 'bipolar-disorder-treatment', 'counselling'],
  },
  {
    slug: 'ocd-treatment',
    name: 'OCD Treatment',
    noun: 'OCD',
    variants: ['OCD Specialist in {loc}', 'Best OCD Doctor in {loc}', 'OCD Psychiatrist in {loc}', 'OCD Therapy in {loc}', 'Obsessive Compulsive Disorder Treatment in {loc}', 'Deep TMS for OCD in {loc}'],
    intro:
      'Obsessive Compulsive Disorder (OCD) can take over hours of the day, but it is treatable. Positive Mind Care offers OCD treatment in {loc} using Exposure and Response Prevention (ERP), medication when needed and Deep TMS - a non-invasive therapy cleared by the US FDA for OCD - for patients who have not responded enough to standard care.',
    signsTitle: 'Common signs of OCD',
    signs: [
      'Repeated unwanted thoughts, images or urges you cannot dismiss (obsessions)',
      'Rituals such as washing, checking, counting or arranging that you feel compelled to perform',
      'Spending more than an hour a day on thoughts or rituals',
      'Needing reassurance repeatedly, or avoiding places and objects that trigger distress',
      'Distress or shame that is affecting work, study, family life or sleep',
    ],
    approach: [
      'Detailed OCD assessment, including symptom type and severity scales',
      'Exposure and Response Prevention (ERP), the gold-standard therapy for OCD',
      'Medication such as SSRIs where appropriate, with regular dose review',
      'Deep TMS sessions for suitable patients, scheduled at the centre',
      'Family sessions so loved ones stop unintentionally feeding the cycle',
    ],
    faqs: [
      { q: 'Is OCD just being very clean or organised?', a: 'No. OCD involves distressing obsessions and compulsions that feel out of your control and take significant time. Liking things tidy is not the same as having OCD.' },
      { q: 'Does Deep TMS work for OCD?', a: 'Deep TMS has been cleared by the US FDA as an add-on treatment for OCD. Results vary by individual, and a psychiatrist will assess whether it is suitable for you.' },
      { q: 'Can OCD be cured?', a: 'OCD is usually managed rather than "cured" in the sense of never returning, but with ERP and the right treatment many people achieve a major reduction in symptoms and return to normal life.' },
    ],
    related: ['deep-tms-treatment', 'anxiety-treatment', 'depression-treatment', 'psychologist'],
  },
  {
    slug: 'bipolar-disorder-treatment',
    name: 'Bipolar Disorder Treatment',
    noun: 'bipolar disorder',
    variants: ['Bipolar Disorder Specialist in {loc}', 'Bipolar Psychiatrist in {loc}', 'Mood Disorder Treatment in {loc}', 'Mania Treatment in {loc}'],
    intro:
      'Bipolar disorder involves episodes of unusually high mood or irritability (mania or hypomania) alternating with depression. Positive Mind Care provides bipolar disorder treatment in {loc} with careful diagnosis, mood-stabilising medication, psychoeducation and long-term follow-up to prevent relapse.',
    signsTitle: 'Signs that may point to bipolar disorder',
    signs: [
      'Periods of very high energy, little need for sleep and racing thoughts',
      'Impulsive spending, risk-taking or unusually big plans during high phases',
      'Deep low phases with sadness, fatigue and loss of interest',
      'Rapid mood shifts that are out of character and last days to weeks',
      'Family history of bipolar disorder or severe mood problems',
    ],
    approach: [
      'Careful diagnostic interview, since bipolar disorder is often mistaken for depression',
      'Mood stabilisers and other medication, individually titrated and monitored',
      'Psychoeducation for patient and family to recognise early warning signs',
      'Sleep and routine regulation, which strongly affect relapse risk',
      'Regular long-term follow-up, in person or online',
    ],
    faqs: [
      { q: 'Is bipolar disorder lifelong?', a: 'It is usually a long-term condition, but with consistent treatment many people live stable, productive lives. Staying on the plan and attending reviews matters most.' },
      { q: 'Can I stop medicines when I feel well?', a: 'Please do not stop mood-stabilising medication on your own, as relapse risk rises. Any change should be planned with your psychiatrist.' },
    ],
    related: ['depression-treatment', 'psychiatrist', 'insomnia-treatment', 'schizophrenia-treatment'],
  },
  {
    slug: 'adhd-treatment',
    name: 'ADHD Treatment',
    noun: 'ADHD',
    variants: ['ADHD Specialist in {loc}', 'ADHD Doctor in {loc}', 'ADHD Assessment in {loc}', 'ADHD in Adults in {loc}', 'ADHD Treatment for Children in {loc}'],
    intro:
      'Attention-Deficit/Hyperactivity Disorder (ADHD) affects children, teenagers and adults. Positive Mind Care offers ADHD assessment and treatment in {loc}, including structured diagnostic evaluation, parent and teacher guidance, behavioural strategies and medication when appropriate.',
    signsTitle: 'Common signs of ADHD',
    signs: [
      'Difficulty sustaining attention, frequent careless mistakes or losing things',
      'Restlessness, fidgeting or feeling constantly "on the go"',
      'Impulsive decisions, interrupting others, difficulty waiting for a turn',
      'Trouble organising tasks, meeting deadlines or following instructions',
      'Symptoms present across settings - home, school or work - and since childhood',
    ],
    approach: [
      'Structured ADHD assessment with history, rating scales and observation',
      'Behavioural and skills coaching for children, teens and adults',
      'Medication where clinically indicated, started and monitored by a psychiatrist',
      'Parent and school guidance for consistent routines',
      'Screening for linked issues such as anxiety, learning difficulties or sleep problems',
    ],
    faqs: [
      { q: 'Can adults have ADHD?', a: 'Yes. Many adults are diagnosed late. Symptoms often show up as disorganisation, missed deadlines and difficulty focusing at work.' },
      { q: 'Is there an online ADHD screening?', a: 'You can take our free ADHD self-assessment on this website as a first step. It is a screening aid, not a diagnosis; a clinician must confirm it.' },
    ],
    related: ['child-psychologist', 'autism-treatment', 'psychologist', 'anxiety-treatment'],
  },
  {
    slug: 'panic-attack-treatment',
    name: 'Panic Attack Treatment',
    noun: 'panic attacks',
    variants: ['Panic Disorder Treatment in {loc}', 'Panic Attack Doctor in {loc}', 'Panic Attack Specialist in {loc}', 'Panic Attack Therapy in {loc}'],
    intro:
      'A panic attack can feel like a heart attack - sudden, intense fear with a pounding heart, breathlessness and dizziness. Positive Mind Care provides panic attack and panic disorder treatment in {loc}: first ruling out medical causes, then teaching you to break the fear cycle with therapy and, when needed, medication.',
    signsTitle: 'Symptoms of a panic attack',
    signs: [
      'Sudden surge of fear peaking within minutes',
      'Palpitations, chest tightness, sweating, shaking or tingling',
      'Feeling of choking, dizziness, nausea or being detached from reality',
      'Fear of losing control, "going mad" or dying',
      'Worry about the next attack that makes you avoid places or activities',
    ],
    approach: [
      'Medical screening so heart, thyroid and other causes are not missed',
      'CBT with interoceptive exposure to reduce fear of body sensations',
      'Breathing and grounding techniques for use during an attack',
      'Short-term or long-term medication when clinically appropriate',
      'Gradual return to avoided places and activities',
    ],
    faqs: [
      { q: 'Are panic attacks dangerous?', a: 'A panic attack itself is not physically dangerous, but chest pain should always be medically checked first. After that, panic disorder responds well to treatment.' },
      { q: 'What should I do during an attack?', a: 'Slow your breathing (in for 4 seconds, out for 6), name five things you can see, and remind yourself it will pass in minutes. Seek urgent care if you are unsure about chest pain.' },
    ],
    related: ['anxiety-treatment', 'phobia-treatment', 'stress-management', 'psychiatrist'],
  },
  {
    slug: 'deep-tms-treatment',
    name: 'Deep TMS Treatment',
    noun: 'Deep TMS',
    variants: ['Deep TMS Therapy in {loc}', 'TMS Treatment in {loc}', 'Deep TMS Centre in {loc}', 'TMS for Depression in {loc}', 'TMS for OCD in {loc}', 'Brainsway Deep TMS in {loc}'],
    intro:
      'Deep Transcranial Magnetic Stimulation (Deep TMS) is a non-invasive, drug-free brain stimulation therapy. Positive Mind Care offers Deep TMS in {loc} using the BrainsWay system, an option for people with depression or OCD who have not improved enough with medicines. Sessions are outpatient, with no anaesthesia and no downtime.',
    signsTitle: 'Who may be considered for Deep TMS',
    signs: [
      'Depression that has not responded enough to two or more antidepressants',
      'OCD that persists despite medication and therapy',
      'Patients who cannot tolerate medication side effects',
      'People who prefer a non-drug, non-surgical option',
      'Not suitable for everyone - for example, some people with metal implants or seizure history need special evaluation',
    ],
    approach: [
      'Pre-treatment psychiatric assessment and safety screening',
      'Personalised motor-threshold mapping before the first session',
      'Short outpatient sessions, typically scheduled several days a week over several weeks',
      'Progress tracking with standard rating scales',
      'Continued therapy and medication review alongside TMS',
    ],
    faqs: [
      { q: 'Is Deep TMS painful?', a: 'Most people feel a tapping sensation on the scalp. It is generally well tolerated and no anaesthesia is needed.' },
      { q: 'How many sessions are needed?', a: 'A typical course runs for several weeks of regular sessions. Your psychiatrist will set the schedule after assessment.' },
      { q: 'What does Deep TMS treat?', a: 'The BrainsWay Deep TMS system is cleared by the US FDA for major depression, OCD and smoking cessation. Other uses are evaluated case by case.' },
    ],
    related: ['depression-treatment', 'ocd-treatment', 'de-addiction-treatment', 'psychiatrist'],
  },
  {
    slug: 'psychiatrist',
    name: 'Psychiatrist',
    noun: 'psychiatric care',
    variants: ['Best Psychiatrist in {loc}', 'Top Psychiatrist in {loc}', 'Psychiatrist Near Me in {loc}', 'Psychiatric Doctor in {loc}', 'Psychiatrist Consultation in {loc}', 'Affordable Psychiatrist in {loc}'],
    intro:
      'Searching for a psychiatrist in {loc}? Positive Mind Care brings experienced psychiatrists, clinical psychologists and Deep TMS specialists together in one centre. A psychiatrist is a medical doctor who can diagnose mental health conditions, prescribe medication and coordinate therapy for a complete treatment plan.',
    signsTitle: 'When to see a psychiatrist',
    signs: [
      'Low mood, anxiety or worry that lasts more than a couple of weeks',
      'Sleep problems, appetite changes or loss of interest in daily life',
      'Panic, intrusive thoughts, compulsions or unexplained physical symptoms',
      'Mood swings, anger outbursts, hallucinations or unusual beliefs',
      'Substance use you are finding hard to control',
    ],
    approach: [
      'Unhurried first consultation with a full history',
      'Clear diagnosis, explained in plain language',
      'Medication only where it helps, with side effects and alternatives discussed',
      'Referral to in-house therapy and, where suitable, Deep TMS',
      'Confidential records and flexible in-person or online follow-ups',
    ],
    faqs: [
      { q: 'What is the difference between a psychiatrist and a psychologist?', a: 'A psychiatrist is a medical doctor who can prescribe medicines. A psychologist provides therapy and psychological testing. Many people benefit from both and we provide both in one place.' },
      { q: 'How can I book a psychiatrist appointment?', a: 'Use the booking form on our website, call +91 89205 30832 or message us on WhatsApp. Online and in-person slots are available.' },
      { q: 'Is my visit confidential?', a: 'Yes. Your consultation and records are private and shared only with your consent or where the law requires.' },
    ],
    related: ['psychologist', 'counselling', 'mental-health-clinic', 'depression-treatment'],
  },
  {
    slug: 'psychologist',
    name: 'Psychologist',
    noun: 'psychological therapy',
    variants: ['Best Psychologist in {loc}', 'Clinical Psychologist in {loc}', 'Psychologist Near Me in {loc}', 'Therapist in {loc}', 'CBT Therapy in {loc}', 'Psychotherapy in {loc}'],
    intro:
      'Positive Mind Care has clinical psychologists in {loc} who provide psychotherapy, psychological assessment and skills-based counselling. Therapy is tailored to you - whether you are working through anxiety, depression, OCD, relationship difficulties, trauma or life transitions.',
    signsTitle: 'When therapy can help',
    signs: [
      'You feel stuck in negative thinking or unhelpful habits',
      'Stress, grief or life changes feel overwhelming',
      'Relationships or work are suffering because of emotions you cannot manage',
      'You want a psychological assessment, for example for attention, personality or IQ',
      'You prefer talking therapy, either alone or alongside medication',
    ],
    approach: [
      'Cognitive Behavioural Therapy (CBT) and related evidence-based approaches',
      'Exposure therapy for anxiety, phobias and OCD',
      'Psychological assessments including IQ, personality and ADHD screening',
      'Structured sessions with homework and measurable goals',
      'In-person or secure online sessions',
    ],
    faqs: [
      { q: 'How many therapy sessions will I need?', a: 'It depends on the concern. Many people see benefit within 8-16 sessions; some need longer. Your therapist reviews progress with you regularly.' },
      { q: 'Can I take therapy online?', a: 'Yes. Secure video sessions are available for patients across Delhi NCR and beyond.' },
    ],
    related: ['counselling', 'psychiatrist', 'anxiety-treatment', 'ocd-treatment'],
  },
  {
    slug: 'counselling',
    name: 'Counselling Services',
    noun: 'counselling',
    variants: ['Counselling in {loc}', 'Counsellor in {loc}', 'Mental Health Counselling in {loc}', 'Online Counselling in {loc}', 'Stress Counselling in {loc}'],
    intro:
      'Sometimes you just need a confidential, non-judgemental space to talk. Positive Mind Care offers professional counselling in {loc} for stress, grief, relationship issues, career pressure and emotional difficulties - with an easy route to psychiatric care if a deeper problem is found.',
    signsTitle: 'Reasons people seek counselling',
    signs: [
      'Feeling overwhelmed, lonely or emotionally drained',
      'Grief, a breakup, job loss or a major life change',
      'Conflict with family, partner or colleagues',
      'Low confidence, anger or difficulty making decisions',
      'Exam, career or performance pressure',
    ],
    approach: [
      'Supportive, confidential one-to-one sessions',
      'Practical coping and communication skills',
      'Goal-setting and progress review',
      'Escalation to a psychiatrist if symptoms need medical care',
      'Flexible in-person and online sessions',
    ],
    faqs: [
      { q: 'Is counselling different from therapy?', a: 'Counselling is usually shorter and focused on a specific issue; therapy goes deeper into patterns and conditions. We help you choose what fits.' },
      { q: 'Will anyone know I came for counselling?', a: 'No. Sessions are confidential and records are protected.' },
    ],
    related: ['psychologist', 'stress-management', 'marriage-counselling', 'child-psychologist'],
  },
  {
    slug: 'de-addiction-treatment',
    name: 'De-addiction Treatment',
    noun: 'addiction',
    variants: ['Addiction Treatment in {loc}', 'Alcohol De-addiction in {loc}', 'Drug De-addiction in {loc}', 'Smoking Cessation in {loc}', 'De-addiction Centre in {loc}'],
    intro:
      'Addiction is a treatable health condition. Positive Mind Care offers addiction and de-addiction treatment in {loc} for alcohol, tobacco, cannabis and other substances, using medical assessment, counselling and relapse-prevention planning. Deep TMS is also an option for smoking cessation in suitable patients.',
    signsTitle: 'Signs of problem substance use',
    signs: [
      'Using more, or for longer, than you intended',
      'Failed attempts to cut down or stop',
      'Cravings, withdrawal symptoms or needing more to get the same effect',
      'Problems at work, with money, health or family because of use',
      'Continuing to use despite clear harm',
    ],
    approach: [
      'Confidential medical and psychiatric assessment',
      'Safe medically-supervised management of withdrawal where needed',
      'Motivational and relapse-prevention counselling',
      'Treatment of linked anxiety, depression or sleep problems',
      'Deep TMS for smoking cessation where suitable, and family support',
    ],
    faqs: [
      { q: 'Do I need to be admitted?', a: 'Not always. Many people can be treated as outpatients. Severe withdrawal, such as from heavy alcohol use, may need closer medical supervision, which we will advise on.' },
      { q: 'Is it too late for my family member?', a: 'No. Recovery is possible at any stage, and family involvement improves outcomes. Call us for guidance on how to approach the conversation.' },
    ],
    related: ['deep-tms-treatment', 'counselling', 'psychiatrist', 'depression-treatment'],
  },
  {
    slug: 'schizophrenia-treatment',
    name: 'Schizophrenia Treatment',
    noun: 'schizophrenia',
    variants: ['Schizophrenia Specialist in {loc}', 'Psychosis Treatment in {loc}', 'Schizophrenia Doctor in {loc}'],
    intro:
      'Schizophrenia and other psychotic disorders can cause hallucinations, false beliefs and disorganised thinking, but early and consistent treatment makes a major difference. Positive Mind Care provides schizophrenia treatment in {loc} with antipsychotic medication, psychosocial support and family education.',
    signsTitle: 'Warning signs of psychosis',
    signs: [
      'Hearing voices or seeing things others do not',
      'Strong beliefs that others are plotting against you or controlling your mind',
      'Disorganised speech, behaviour or sudden withdrawal',
      'Neglecting self-care, a sharp drop in work or study performance',
      'Sleeplessness, suspiciousness or unusual fear',
    ],
    approach: [
      'Psychiatric assessment, including ruling out substance or medical causes',
      'Antipsychotic medication tailored to symptoms and tolerability',
      'Psychoeducation and family support to improve adherence',
      'Social skills and relapse-prevention planning',
      'Regular review in person or online',
    ],
    faqs: [
      { q: 'Can a person with schizophrenia live normally?', a: 'Many people do with consistent treatment and support. Early treatment and family involvement improve outcomes.' },
      { q: 'What if the patient refuses treatment?', a: 'This is common because insight can be limited. Call us for guidance; we can advise how to approach the situation sensitively and safely.' },
    ],
    related: ['bipolar-disorder-treatment', 'psychiatrist', 'insomnia-treatment', 'counselling'],
  },
  {
    slug: 'ptsd-treatment',
    name: 'PTSD & Trauma Treatment',
    noun: 'trauma and PTSD',
    variants: ['PTSD Treatment in {loc}', 'Trauma Therapy in {loc}', 'PTSD Specialist in {loc}', 'Trauma Counselling in {loc}'],
    intro:
      'After an accident, assault, loss or other traumatic event, some people continue to relive it for months or years. Positive Mind Care offers PTSD and trauma treatment in {loc} using trauma-focused therapy, medication when indicated and careful pacing so you are never pushed faster than you can manage.',
    signsTitle: 'Common PTSD symptoms',
    signs: [
      'Intrusive memories, nightmares or flashbacks',
      'Avoiding reminders of the event',
      'Feeling constantly on edge, jumpy or irritable',
      'Numbness, guilt or detachment from others',
      'Sleep problems and difficulty concentrating',
    ],
    approach: [
      'Gentle trauma-informed assessment',
      'Trauma-focused CBT and related evidence-based therapy',
      'Medication for sleep, anxiety or depression when needed',
      'Stabilisation and grounding skills before deeper work',
      'Support for family members',
    ],
    faqs: [
      { q: 'Do I have to talk about everything that happened?', a: 'No. Therapy is paced with you, and you decide how much to share and when.' },
      { q: 'Can PTSD appear months after the event?', a: 'Yes. Symptoms can be delayed. If distress persists beyond a month, get an assessment.' },
    ],
    related: ['anxiety-treatment', 'depression-treatment', 'insomnia-treatment', 'psychologist'],
  },
  {
    slug: 'insomnia-treatment',
    name: 'Insomnia & Sleep Disorder Treatment',
    noun: 'insomnia and sleep problems',
    variants: ['Insomnia Treatment in {loc}', 'Sleep Disorder Treatment in {loc}', 'Sleep Specialist in {loc}', 'Sleeping Problem Doctor in {loc}'],
    intro:
      'Poor sleep and mental health affect each other. Positive Mind Care provides insomnia and sleep disorder treatment in {loc}, looking for underlying anxiety, depression, stress or lifestyle causes and treating them with sleep-focused therapy (CBT-I), habit changes and, if appropriate, short-term medication.',
    signsTitle: 'Signs of a sleep problem that needs attention',
    signs: [
      'Difficulty falling asleep or staying asleep for more than three weeks',
      'Waking very early and being unable to go back to sleep',
      'Feeling unrefreshed, tired or irritable through the day',
      'Racing thoughts at bedtime',
      'Reliance on sleeping pills or alcohol to sleep',
    ],
    approach: [
      'Sleep history and screening for anxiety, depression and medical causes',
      'CBT for insomnia (CBT-I), the recommended first-line treatment',
      'Sleep hygiene and schedule coaching',
      'Short-term, carefully monitored medication only when needed',
      'Guidance on screen use, caffeine and shift work',
    ],
    faqs: [
      { q: 'Are sleeping pills safe long term?', a: 'Many sleeping medicines are meant for short-term use. We focus on addressing the cause and on CBT-I, which has lasting benefit.' },
      { q: 'How is insomnia linked to mental health?', a: 'Chronic insomnia raises the risk of depression and anxiety, and these conditions in turn disturb sleep, so treating both together works best.' },
    ],
    related: ['anxiety-treatment', 'depression-treatment', 'stress-management', 'psychiatrist'],
  },
  {
    slug: 'stress-management',
    name: 'Stress & Burnout Treatment',
    noun: 'stress and burnout',
    variants: ['Stress Management in {loc}', 'Burnout Treatment in {loc}', 'Work Stress Counselling in {loc}', 'Stress Specialist in {loc}'],
    intro:
      'Long-term pressure at work, in studies or at home can drain you physically and emotionally. Positive Mind Care offers stress and burnout treatment in {loc}, helping you identify triggers, rebuild routines and recover - with medical care if stress has turned into anxiety, depression or sleep problems.',
    signsTitle: 'Signs of chronic stress or burnout',
    signs: [
      'Constant exhaustion even after rest',
      'Headaches, stomach upset, muscle tension or frequent illness',
      'Cynicism, detachment or reduced performance at work',
      'Irritability, low patience, difficulty relaxing',
      'Relying on caffeine, alcohol or screens to cope',
    ],
    approach: [
      'Assessment of stress load, sleep and mood',
      'Stress-management skills, time boundaries and relaxation training',
      'CBT for unhelpful thinking patterns',
      'Medical review for anxiety, depression or physical contributors',
      'Workplace and lifestyle recommendations',
    ],
    faqs: [
      { q: 'Is burnout a medical condition?', a: 'It is recognised by the WHO as an occupational phenomenon, and it often overlaps with depression and anxiety, which are medical conditions that can be treated.' },
      { q: 'Can I take sessions after work hours?', a: 'Yes. Evening and online slots are available for working professionals.' },
    ],
    related: ['anxiety-treatment', 'insomnia-treatment', 'counselling', 'depression-treatment'],
  },
  {
    slug: 'child-psychologist',
    name: 'Child Psychologist',
    noun: 'child and adolescent mental health',
    variants: ['Child Psychiatrist in {loc}', 'Child Counselling in {loc}', 'Adolescent Therapy in {loc}', 'Teenager Counselling in {loc}', 'Child Behaviour Problems Treatment in {loc}'],
    intro:
      'Children and teenagers can struggle with anxiety, low mood, school refusal, attention problems or behaviour changes. Positive Mind Care offers child and adolescent psychology and psychiatry in {loc}, with gentle assessment, play- and talk-based therapy, and clear guidance for parents.',
    signsTitle: 'When to seek help for your child',
    signs: [
      'Sudden change in mood, sleep, appetite or school performance',
      'Frequent tantrums, aggression or defiance beyond the usual',
      'Excessive fears, clinginess, or refusing to go to school',
      'Difficulty paying attention, sitting still or making friends',
      'Self-harm, withdrawal or talk of not wanting to live - seek help urgently',
    ],
    approach: [
      'Age-appropriate developmental and emotional assessment',
      'Play therapy, CBT and parent-training programmes',
      'ADHD, learning and autism-spectrum screening where relevant',
      'School coordination and practical routines',
      'Medication only when clearly needed and always explained to parents',
    ],
    faqs: [
      { q: 'At what age can a child see a psychologist?', a: 'Even young children can benefit, with sessions adapted to their age, often involving parents. Early help usually works best.' },
      { q: 'Will my child be put on medication?', a: 'Most children improve with therapy and parent guidance. Medication is considered only when truly necessary.' },
    ],
    related: ['adhd-treatment', 'autism-treatment', 'counselling', 'anxiety-treatment'],
  },
  {
    slug: 'autism-treatment',
    name: 'Autism Assessment & Support',
    noun: 'autism spectrum disorder',
    variants: ['Autism Assessment in {loc}', 'Autism Specialist in {loc}', 'Autism Therapy in {loc}', 'ASD Treatment in {loc}'],
    intro:
      'Early identification of Autism Spectrum Disorder (ASD) helps children and adults get the right support. Positive Mind Care offers autism assessment and support in {loc}, including developmental evaluation, behavioural strategies, parent training and guidance on therapies and school support.',
    signsTitle: 'Possible early signs of autism',
    signs: [
      'Limited eye contact or response to their name',
      'Delayed or unusual speech and communication',
      'Repetitive movements or strong need for routine',
      'Intense interests or unusual reactions to sounds and textures',
      'Difficulty with back-and-forth social interaction',
    ],
    approach: [
      'Structured developmental and behavioural assessment',
      'Autism screening tools plus clinician evaluation',
      'Parent coaching and behavioural strategies',
      'Referral coordination for speech and occupational therapy',
      'Support for co-occurring anxiety or ADHD',
    ],
    faqs: [
      { q: 'Can autism be diagnosed in adults?', a: 'Yes. Many adults are assessed later in life, especially after struggling with social or sensory difficulties.' },
      { q: 'Is there an online autism screening?', a: 'Our website has a free autism self-assessment as a first step. It does not replace a clinical diagnosis.' },
    ],
    related: ['child-psychologist', 'adhd-treatment', 'psychologist', 'counselling'],
  },
  {
    slug: 'phobia-treatment',
    name: 'Phobia & Social Anxiety Treatment',
    noun: 'phobias and social anxiety',
    variants: ['Phobia Treatment in {loc}', 'Social Anxiety Treatment in {loc}', 'Fear of Flying Therapy in {loc}', 'Specific Phobia Specialist in {loc}'],
    intro:
      'An intense, irrational fear of an object, place or social situation can limit travel, work and relationships. Positive Mind Care treats phobias and social anxiety in {loc} with graded exposure therapy and CBT - approaches with strong evidence - and medication only where it adds value.',
    signsTitle: 'Signs of a phobia or social anxiety',
    signs: [
      'Intense fear that is out of proportion to the real danger',
      'Avoiding the feared object, place or social situation',
      'Panic or physical symptoms when faced with the trigger',
      'Fear of embarrassment or being judged by others',
      'Life choices shaped around avoiding the fear',
    ],
    approach: [
      'Assessment to identify triggers and avoidance patterns',
      'Graded exposure therapy at a pace you control',
      'CBT to change fear-driven thinking',
      'Relaxation and breathing skills',
      'Short-term medication in selected cases',
    ],
    faqs: [
      { q: 'Can phobias be overcome?', a: 'Yes. Exposure-based therapy has high success rates for specific phobias and social anxiety.' },
      { q: 'Will I be forced to face my fear on day one?', a: 'No. Exposure is gradual and agreed with you step by step.' },
    ],
    related: ['anxiety-treatment', 'panic-attack-treatment', 'psychologist', 'counselling'],
  },
  {
    slug: 'marriage-counselling',
    name: 'Marriage & Relationship Counselling',
    noun: 'relationship concerns',
    variants: ['Couple Therapy in {loc}', 'Relationship Counselling in {loc}', 'Marriage Counsellor in {loc}', 'Pre-marital Counselling in {loc}', 'Family Therapy in {loc}'],
    intro:
      'Conflict, communication breakdown, trust issues or distance can strain even strong relationships. Positive Mind Care offers marriage, couple and family counselling in {loc}, with a neutral, confidential space to understand patterns and rebuild connection.',
    signsTitle: 'When couples or families seek counselling',
    signs: [
      'Arguments that repeat without resolution',
      'Loss of trust, intimacy or emotional closeness',
      'Differences about money, in-laws, parenting or life goals',
      'Stress from infidelity, illness or major life changes',
      'Preparing for marriage or a new phase in life',
    ],
    approach: [
      'Joint and individual sessions where useful',
      'Communication and conflict-resolution skills',
      'Support for individual issues such as anxiety or depression that affect the relationship',
      'Pre-marital counselling and family sessions',
      'In-person or online sessions',
    ],
    faqs: [
      { q: 'Can we come if only one partner is willing?', a: 'Yes. Individual sessions can still help you understand patterns and your options.' },
      { q: 'Is it confidential?', a: 'Yes. What is shared stays private, within the limits of the law.' },
    ],
    related: ['counselling', 'psychologist', 'stress-management', 'depression-treatment'],
  },
  {
    slug: 'mental-health-clinic',
    name: 'Mental Health Clinic',
    noun: 'mental health care',
    variants: ['Best Mental Health Clinic in {loc}', 'Mental Health Centre in {loc}', 'Psychiatric Clinic in {loc}', 'Mental Health Care in {loc}', 'Mental Wellness Centre in {loc}'],
    intro:
      'Positive Mind Care is a dedicated mental health clinic serving {loc} and the wider Delhi NCR. Under one roof you get psychiatrists, clinical psychologists, counsellors and Deep TMS, with treatment for anxiety, depression, OCD, bipolar disorder, ADHD, addiction, sleep problems and more - in a calm, private, stigma-free setting.',
    signsTitle: 'Why people choose a specialist clinic',
    signs: [
      'You want a psychiatrist and therapist who coordinate your care',
      'Earlier treatment has not worked well enough and you need a second opinion',
      'You are looking for advanced options such as Deep TMS',
      'You value privacy and short waiting times',
      'You want both in-person and online follow-up',
    ],
    approach: [
      'Integrated team: psychiatrists, clinical psychologists and counsellors',
      'Advanced treatment: BrainsWay Deep TMS',
      'Assessments for ADHD, autism, IQ and personality',
      'Online consultations for patients across NCR',
      'Free self-screening tools and educational content on the website',
    ],
    faqs: [
      { q: 'What conditions do you treat?', a: 'Anxiety, depression, OCD, bipolar disorder, ADHD, autism, panic attacks, schizophrenia, PTSD, addiction, sleep and stress disorders, and relationship and child mental health concerns.' },
      { q: 'Where is the clinic and what are the timings?', a: 'We are at GF-43, M2K Corporate Park, N Block, Mayfield Garden, Sector 51, Gurugram 122018. Call +91 89205 30832 to confirm current timings and book.' },
      { q: 'Do you offer online appointments?', a: 'Yes. You can consult online from anywhere in Delhi NCR and beyond.' },
    ],
    related: ['psychiatrist', 'psychologist', 'deep-tms-treatment', 'counselling'],
  },
]

export const TOPIC_MAP = Object.fromEntries(TOPICS.map((t) => [t.slug, t])) as Record<string, SeoTopic>
