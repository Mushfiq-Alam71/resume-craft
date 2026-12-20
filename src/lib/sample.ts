import type { Resume } from './schema'
import { parseResume } from './schema'

/**
 * A believable starting point. This is what a first-time visitor sees, so it
 * doubles as documentation of how much content a one-page resume should hold.
 */
export const sampleResume = parseResume({
  basics: {
    fullName: 'Alex Morgan',
    headline: 'Senior Frontend Engineer',
    email: 'alex.morgan@hey.com',
    phone: '+1 (415) 555-0148',
    location: 'San Francisco, CA',
    website: 'alexmorgan.dev',
    linkedin: 'linkedin.com/in/alexmorgan',
    github: 'github.com/alexmorgan',
  },
  summary:
    'Frontend engineer with 8 years building products used by millions. I care about performance budgets, accessible interfaces, and design systems that stay maintainable after the launch excitement wears off.',
  experience: [
    {
      id: 'exp_linear',
      role: 'Senior Frontend Engineer',
      company: 'Linear',
      location: 'Remote',
      start: '2022-03',
      end: '',
      current: true,
      summary: '',
      bullets: [
        'Led the rebuild of the issue board renderer, cutting interaction latency from 180 ms to 40 ms at 5,000 issues.',
        'Designed the component primitives behind Linear’s 2023 redesign — adopted by 40+ engineers across 3 product areas.',
        'Introduced a visual regression suite that catches 92% of styling bugs before review.',
      ],
    },
    {
      id: 'exp_stripe',
      role: 'Frontend Engineer',
      company: 'Stripe',
      location: 'San Francisco, CA',
      start: '2019-08',
      end: '2022-02',
      current: false,
      summary: '',
      bullets: [
        'Owned the checkout UI used by 1.2M merchants; improved conversion 4.1% by rewriting the address form.',
        'Built an internal playground that reduced design QA time from two days to under an hour.',
        'Mentored 4 engineers through their first production launches.',
      ],
    },
    {
      id: 'exp_phq',
      role: 'Software Engineer',
      company: 'PostHog',
      location: 'Remote',
      start: '2017-06',
      end: '2019-07',
      current: false,
      summary: '',
      bullets: [
        'Shipped the first version of session replay, from prototype to 800 paying teams in six months.',
        'Cut the JS bundle by 38% by removing a legacy analytics dependency.',
      ],
    },
  ],
  education: [
    {
      id: 'edu_uw',
      school: 'University of Washington',
      degree: 'B.S.',
      field: 'Computer Science',
      location: 'Seattle, WA',
      start: '2013-09',
      end: '2017-06',
      details: 'Minor in Human–Computer Interaction. Graduated cum laude.',
    },
  ],
  skills: [
    {
      id: 'skl_lang',
      group: 'Languages',
      items: ['TypeScript', 'JavaScript', 'Rust', 'SQL', 'HTML/CSS'],
    },
    {
      id: 'skl_fw',
      group: 'Frameworks & Tools',
      items: ['React', 'Next.js', 'Vite', 'Tailwind CSS', 'Playwright', 'Vitest'],
    },
    {
      id: 'skl_prac',
      group: 'Practices',
      items: ['Design systems', 'Accessibility (WCAG 2.2)', 'Performance budgets', 'A/B testing'],
    },
  ],
  projects: [
    {
      id: 'prj_down',
      name: 'downshift-lab',
      url: 'github.com/alexmorgan/downshift-lab',
      tech: ['TypeScript', 'React'],
      bullets: [
        'An accessible combobox primitive with 2.4k GitHub stars and zero runtime dependencies.',
      ],
    },
  ],
  certifications: [
    {
      id: 'crt_a11y',
      name: 'Certified Professional in Accessibility Core Competencies',
      issuer: 'IAAP',
      date: '2021-05',
      url: '',
    },
  ],
  languages: [
    { id: 'lng_en', name: 'English', level: 'Native' },
    { id: 'lng_es', name: 'Spanish', level: 'Professional' },
  ],
  custom: [],
  meta: {
    title: 'Alex Morgan — Resume',
    templateId: 'classic',
    theme: {
      font: 'inter',
      fontSize: 10.5,
      lineHeight: 1.45,
      accent: '#4f46e5',
      margin: 14,
    },
    sectionOrder: [
      'summary',
      'experience',
      'projects',
      'education',
      'skills',
      'certifications',
      'languages',
      'custom',
    ],
    hiddenSections: [],
    sidebarSections: [],
    updatedAt: new Date().toISOString(),
  },
})
