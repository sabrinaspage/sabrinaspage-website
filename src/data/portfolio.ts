export type CastleArch = 'nautilus' | 'castle' | 'terraces' | 'ziggurat' | 'courtyard' | 'beacon';

export interface Vec2Pos {
  x: number;
  z: number;
}

export interface SectionChild {
  id: string;
  label: string;
  pin: [number, number, number];
  title: string;
  meta: string;
  desc: string;
  tags: string[];
  linkText: string;
  linkUrl: string;
}

export interface PortfolioSection {
  id: string;
  label: string;
  arch: CastleArch;
  color: string;
  isCrow?: boolean;
  pos: Vec2Pos;
  mobilePos?: Vec2Pos;
  children: SectionChild[];
}

export const PORTFOLIO_META = {
  name: 'Sabrina Reyes',
  roleLine: 'Senior Software Engineer · NYC · Drawn in Sand',
  resumeSub: 'Senior Software Engineer · New York, NY · sabrinaspage.com',
  siteTag: 'SABRINASPAGE.COM // SANDCASTLES',
};

export const RESUME_SECTION_ORDER = [
  'about',
  'experience',
  'projects',
  'education',
  'community',
  'crowtide',
] as const;

export const SECTIONS: PortfolioSection[] = [
  {
    id: 'about',
    label: 'About',
    arch: 'nautilus',
    color: '#f2a6b8',
    pos: { x: -7.8, z: -1.0 },
    mobilePos: { x: -2.1, z: -4.2 },
    children: [
      {
        id: 'story',
        label: 'Story',
        pin: [-1.4, 1.6, -0.8],
        title: "Hi stranger! I'm Sabrina.",
        meta: 'Software Engineer 2 @ Hiscox Insurance · NYC',
        desc: 'Building accessible, human-centered products for the web. First fell in love with coding in middle school customizing HTML & CSS Neopets pet pages and experimenting in Photoshop.',
        tags: ['React.js', 'TypeScript', 'NestJS', 'PostgreSQL', 'Python'],
        linkText: 'Visit Neopets ↗',
        linkUrl: 'https://www.neopets.com/',
      },
      {
        id: 'skills',
        label: 'Skills',
        pin: [0.0, 2.25, 0.0],
        title: 'Core Stack & Craft',
        meta: 'Full-Stack Engineering & AI Workflows',
        desc: 'End-to-end TypeScript web applications, distributed event pipelines, data modeling, and AI-assisted pair programming.',
        tags: ['React.js', 'Next.js', 'NestJS', 'Prisma ORM', 'Kafka', 'AWS', 'Rails'],
        linkText: '',
        linkUrl: '',
      },
      {
        id: 'github',
        label: 'GitHub',
        pin: [-1.2, 1.25, 1.4],
        title: 'GitHub · sabrinaspage',
        meta: 'Open-source & personal builds',
        desc: 'Code, experiments, web apps, and ongoing side projects.',
        tags: ['GitHub'],
        linkText: 'Open github.com/sabrinaspage ↗',
        linkUrl: 'https://github.com/sabrinaspage',
      },
      {
        id: 'linkedin',
        label: 'LinkedIn',
        pin: [1.5, 1.4, 0.6],
        title: 'LinkedIn',
        meta: 'Sabrina Reyes · NYC',
        desc: 'Career history, mentorship, and professional connections.',
        tags: ['LinkedIn'],
        linkText: 'Open LinkedIn profile ↗',
        linkUrl: 'https://www.linkedin.com/in/sab-reyes',
      },
    ],
  },
  {
    id: 'projects',
    label: 'Projects',
    arch: 'castle',
    color: '#8ecae6',
    pos: { x: -0.2, z: 1.8 },
    mobilePos: { x: 0.2, z: -0.4 },
    children: [
      {
        id: 'robota',
        label: 'Robota',
        pin: [0.0, 2.85, 0.0],
        title: 'Robota',
        meta: 'Jun — Aug 2022',
        desc: 'Platform connecting Ukrainians with employment opportunities and simplifying the recruitment process.',
        tags: ['React.js'],
        linkText: 'Open on Devpost ↗',
        linkUrl: 'https://devpost.com/software/robota-bs2pay',
      },
      {
        id: 'skript',
        label: 'Skript',
        pin: [-2.1, 2.05, -1.7],
        title: 'Skript',
        meta: 'Selected Project',
        desc: 'Distraction-aware Zoom web app with real-time facial sentiment analysis, automated recording, transcription, and intelligent Q&A.',
        tags: ['Full Stack', 'Computer Vision'],
        linkText: 'Open on Devpost ↗',
        linkUrl: 'https://devpost.com/software/skript',
      },
      {
        id: 'futerview',
        label: 'Futerview',
        pin: [2.1, 2.05, -1.7],
        title: 'Futerview',
        meta: 'Jun 2022',
        desc: 'Interview preparation web app built to help students improve their performance in technical and behavioral interviews.',
        tags: ['React.js', 'Material-UI'],
        linkText: 'Open on Devpost ↗',
        linkUrl: 'https://devpost.com/software/futerview-lxowmr',
      },
      {
        id: 'landlorde',
        label: 'Landlorde',
        pin: [-2.1, 1.95, 1.7],
        title: 'Landlorde',
        meta: 'Apr — Jun 2023 · Out in Tech Mentorship',
        desc: 'Production-ready REST microservice for landlord-tenant maintenance tracking, designed with mentorship from a Strava engineering manager.',
        tags: ['TypeScript', 'Next.js', 'PostgreSQL'],
        linkText: '',
        linkUrl: '',
      },
      {
        id: 'creaitivity',
        label: 'CreAItivity',
        pin: [2.1, 1.95, 1.7],
        title: 'CreAItivity — AI Ethics Fellow',
        meta: "Mar — Apr 2021 · People's Choice Award",
        desc: "Researched misinformation with a cohort and built a Twitter bot educating users on how false information spreads. Won People's Choice among 16 cohorts.",
        tags: ['AI Ethics', 'Research'],
        linkText: '',
        linkUrl: '',
      },
    ],
  },
  {
    id: 'experience',
    label: 'Experience',
    arch: 'terraces',
    color: '#c8b6ff',
    pos: { x: -6.4, z: 6.0 },
    mobilePos: { x: -1.6, z: 6.2 },
    children: [
      {
        id: 'hiscox',
        label: 'Hiscox',
        pin: [0.0, 2.95, -0.35],
        title: 'Hiscox Insurance',
        meta: 'Software Engineer 2 · May 2026 — Present · Remote',
        desc: 'Building accessible, human-centered web products and engineering systems.',
        tags: ['Software Engineer 2', 'Remote'],
        linkText: 'hiscox.com ↗',
        linkUrl: 'https://www.hiscox.com',
      },
      {
        id: 'vouch',
        label: 'Vouch',
        pin: [-1.25, 2.05, 1.25],
        title: 'Vouch Insurance',
        meta: 'Software Engineer 2 & 1 · Jun 2021 — May 2026 · Remote',
        desc: 'Five years shipping full-stack insurance platform features across TypeScript, React, NestJS, Prisma, GraphQL, Kafka, and Rails.',
        tags: ['TypeScript', 'React', 'NestJS', 'Prisma', 'GraphQL', 'Kafka', 'AWS'],
        linkText: 'vouch.us ↗',
        linkUrl: 'https://www.vouch.us',
      },
      {
        id: 'beyond',
        label: 'Beyond',
        pin: [1.25, 2.05, 1.25],
        title: 'Full Stack Developer · Beyond',
        meta: 'Jun 2020 — Jan 2021 · Formerly Brooklyness',
        desc: 'Engineered an internal real-time electric scooter dashboard for a 10-engineer ops team and built a custom purchase/repair/upgrade workflow.',
        tags: ['React', 'Next.js', 'TypeScript', 'PostgreSQL', 'AWS'],
        linkText: 'bebeyond.co ↗',
        linkUrl: 'https://bebeyond.co',
      },
      {
        id: 'columbia',
        label: 'Columbia IT',
        pin: [-1.80, 1.92, -1.25],
        title: 'Systems Development Intern · Columbia IT',
        meta: 'Feb 2021 — Jun 2021',
        desc: 'Automated Confluence-to-Jira Epic migration with Python and JQL, and contributed to open-source Redivis CSV transfer software.',
        tags: ['Python', 'JQL', 'Jira', 'Confluence'],
        linkText: 'cuit.columbia.edu ↗',
        linkUrl: 'https://cuit.columbia.edu',
      },
      {
        id: 'dowjones',
        label: 'Dow Jones',
        pin: [1.80, 1.92, -1.25],
        title: 'Data Science & Analytics Intern · Dow Jones',
        meta: 'Jan 2020',
        desc: 'Data analysis internship focused on analytical tooling and insights.',
        tags: ['Data Analysis'],
        linkText: 'dowjones.com ↗',
        linkUrl: 'https://www.dowjones.com',
      },
    ],
  },
  {
    id: 'education',
    label: 'Education',
    arch: 'ziggurat',
    color: '#98e2c6',
    pos: { x: 6.2, z: 6.3 },
    mobilePos: { x: 0.8, z: 9.6 },
    children: [
      {
        id: 'ccny',
        label: 'CCNY',
        pin: [0.0, 2.92, 0.0],
        title: 'The City College of New York',
        meta: 'Computer Science',
        desc: 'Secretary of CCNY SWE (Fall 2022). Web Design and Social Media Chair of CCNY SWE (Fall 2021 — Spring 2022).',
        tags: ['Computer Science', 'CCNY SWE'],
        linkText: '',
        linkUrl: '',
      },
      {
        id: 'codepath',
        label: 'CodePath',
        pin: [-1.75, 1.85, 1.35],
        title: 'CodePath Cyber Security',
        meta: 'Passed with Honors (110%) · 2021',
        desc: 'Intro to Cyber Security, Computer & Information Systems Security / Information Assurance.',
        tags: ['Cyber Security', '110% Honors'],
        linkText: '',
        linkUrl: '',
      },
      {
        id: 'claudecode',
        label: 'Claude Code',
        pin: [1.75, 1.85, 1.35],
        title: 'Claude Code In Action',
        meta: 'Skilljar by Gainsight · Mar 2026',
        desc: 'Training on Claude Code for AI-assisted software development and coding assistant architecture.',
        tags: ['AI Engineering'],
        linkText: '',
        linkUrl: '',
      },
      {
        id: 'googleai',
        label: 'Google AI',
        pin: [-1.75, 1.98, -1.35],
        title: 'Google AI Fundamentals',
        meta: 'Google · Feb 2026 · Credential M3O4548DW6AB',
        desc: 'Foundational AI systems and practical applications certification.',
        tags: ['Google AI'],
        linkText: '',
        linkUrl: '',
      },
    ],
  },
  {
    id: 'community',
    label: 'Community',
    arch: 'courtyard',
    color: '#ffcaa6',
    pos: { x: 7.6, z: 0.6 },
    mobilePos: { x: 0.9, z: 2.9 },
    children: [
      {
        id: 'baruch',
        label: 'Baruch',
        pin: [-1.75, 1.85, -1.2],
        title: 'Mentor · Baruch College',
        meta: 'Mar 2026 — Present',
        desc: 'Career mentor at the Starr Career Development Center.',
        tags: ['Mentorship'],
        linkText: '',
        linkUrl: '',
      },
      {
        id: 'codeday',
        label: 'CodeDay',
        pin: [1.75, 1.85, -1.2],
        title: 'Software Engineer Mentor · CodeDay',
        meta: 'Jan — Feb 2026',
        desc: 'Mentored students building and shipping real-world software projects.',
        tags: ['Mentorship', 'Engineering'],
        linkText: '',
        linkUrl: '',
      },
      {
        id: 'ethicaltech',
        label: 'Ethical Tech',
        pin: [1.75, 1.75, 1.35],
        title: 'Fellow · The Ethical Tech Project',
        meta: 'Apr — Jun 2025',
        desc: 'Explored responsible and human-centered technology design.',
        tags: ['Fellowship', 'Ethics'],
        linkText: '',
        linkUrl: '',
      },
      {
        id: 'leopard',
        label: 'Leopard.FYI',
        pin: [-1.75, 1.75, 1.35],
        title: 'Community Member · Leopard.FYI',
        meta: 'Dec 2025 — Present',
        desc: 'Active community member supporting women & non-binary engineers.',
        tags: ['Community'],
        linkText: '',
        linkUrl: '',
      },
    ],
  },
  {
    id: 'crowtide',
    label: 'Crowtide',
    arch: 'beacon',
    color: '#f4b056',
    isCrow: true,
    pos: { x: 5.4, z: -4.4 },
    mobilePos: { x: 1.9, z: -7.0 },
    children: [
      {
        id: 'crowhome',
        label: 'crowtide.com',
        pin: [0.0, 2.75, 0.0],
        title: 'Crowtide',
        meta: 'Tide-line sand tower',
        desc: "Crow's midnight attic and Tidepool creative builds across the water.",
        tags: ['crowtide.com'],
        linkText: 'Visit crowtide.com ↗',
        linkUrl: 'https://crowtide.com',
      },
    ],
  },
];

export function buildResumePlainText(sections: PortfolioSection[] = SECTIONS): string {
  const lines = [
    PORTFOLIO_META.name.toUpperCase(),
    'Senior Software Engineer | New York, NY | sabrinaspage.com',
    '',
  ];
  const order = ['about', 'experience', 'projects', 'education', 'community'];
  for (const id of order) {
    const sec = sections.find((s) => s.id === id);
    if (!sec) continue;
    lines.push(sec.label.toUpperCase());
    lines.push('-'.repeat(sec.label.length));
    for (const ch of sec.children) {
      lines.push(ch.meta ? `${ch.title} — ${ch.meta}` : ch.title);
      lines.push(`  ${ch.desc}`);
      if (ch.linkUrl) lines.push(`  ${ch.linkUrl}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
