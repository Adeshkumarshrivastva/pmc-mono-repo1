import {
  Book,
  ChartPie,
  ClipboardIcon,
  HeartHandshake,
  School,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  Users,
} from 'lucide-react'

export const ELIGIBLE_CANDIDATES = [
  {
    icon: <School />,
    title: 'Graduate or Postgraduate students of Psychology',
  },
  {
    icon: <School />,
    title:
      'Students pursuing psychology graduation and have completed the final exam of 1st year',
  },
  {
    icon: <School />,
    title: '2nd year and 3rd year students of psychology graduation',
  },
  {
    icon: <School />,
    title: 'Students pursuing Post Graduation/PhD in psychology',
  },
  {
    icon: <Stethoscope />,
    title: 'Qualified working professionals in the Psychology field',
  },
]

type Feature = {
  title: string
  description: string
  icon: React.ReactElement<{ className?: string; strokeWidth: number }>
}

export const FEATURES: Feature[] = [
  {
    title: 'Analyze Results and Contribute to Research Processes',
    description:
      'Play a crucial role in analyzing research results and setting up processes that drive breakthroughs in mental health care.',
    icon: <ClipboardIcon />,
  },
  {
    title: 'Assist in Understanding Mental Illness and Connecting with Experts',
    description:
      "Support individuals who need help by facilitating their connection with mental health experts. Using the Positive Mind Care Mobile Applications and Digital Platform, you'll help guide them toward professional care and support",
    icon: <HeartHandshake />,
  },
  {
    title: 'Participate in Periodic Research Reviews',
    description:
      'Engage in the ongoing evaluation of mental health research studies. Your involvement will ensure that research remains relevant and up-to-date, leading to improved strategies and solutions for mental health care.',
    icon: <ChartPie />,
  },
  {
    title: 'Uphold Ethical Guidelines and Confidentiality',
    description:
      'Learn and adhere to the highest standards of ethics and confidentiality in your work. You’ll document and report mental health cases with integrity, ensuring the protection of sensitive information and the well-being of individuals.',
    icon: <ShieldCheck />,
  },
  {
    title: 'Enhance Knowledge Through Training and Conferences',
    description:
      'Expand your expertise by attending workshops, seminars, and conferences. These training opportunities will help you build a deeper understanding of mental health issues and equip you with the tools to become a more effective advocate.',
    icon: <Book />,
  },
  {
    title: 'Pursue Additional Learning Opportunities',
    description:
      'Take the initiative to seek out new learning experiences that will enhance your skills. This program encourages ongoing education, helping you stay informed and relevant in the field of mental health advocacy.',
    icon: <TrendingUp />,
  },
  {
    title: 'Receive Mentorship and Regular Feedback',
    description:
      'Benefit from continuous supervision and feedback from experienced mentors. This guidance will help you grow in your role, sharpen your skills, and ensure you’re making a lasting impact in the community.',
    icon: <Users />,
  },
  {
    title: 'Contribute to Team Discussions',
    description:
      'Share your ideas and collaborate with fellow ambassadors and experts. Your contributions will help shape the future of mental health care, making you a valued member of the team working toward meaningful change.',
    icon: <Users />,
  },
]

export const REASONS = [
  {
    title: 'Certificate of Excellence and a Letter of Recommendation',
    description:
      'Boost your professional profile with a highly esteemed Certificate of Excellence and a personalized Letter of Recommendation from the Positive Mind Care and Research Center.',
    points: [
      'Gain a prestigious Certificate of Excellence, validating your contributions.',
      'Receive a personalized Letter of Recommendation from Positive Mind Care and Research Center.',
      'Enhance your professional resume with esteemed recognition.',
      'Showcase your commitment and skills in mental health.',
      'Open doors to new career opportunities.',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1517048676732-d65bc937f952?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
  },
  {
    title: 'Appreciation Letter from the CEO',
    description:
      'Be recognized by the leadership of Positive Mind Care and Research Center',
    points: [
      'Be recognized with a personal Appreciation Letter from the CEO.',
      'Acknowledgement directly from the leadership of Positive Mind Care and Research Center.',
      'Highlight your valuable contributions and dedication.',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1519389950473-47ba0277781c?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
  },

  {
    title: 'Hands-on Experience in Human Psychology with Financial Rewards',
    description:
      'Immerse yourself in the fascinating world of human psychology through real-world research and clinical practice.',
    points: [
      'Immerse yourself in real-world research and clinical practice in human psychology.',
      'Deepen your understanding of mental health alongside experienced professionals.',
      'Contribute to critical research and patient care initiatives.',
      'Earn competitive financial incentives while gaining practical experience.',
      'A perfect balance of professional growth and financial benefits, paving the way for a career in mental health.',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1522134239946-03d8c105a0ba?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
  },
]
