// Everything you are likely to edit lives in this file.
// The facts come from Afiq, his résumé and the products' own pages. No guessed numbers.

export const site = {
  name: "Afiq",
  fullName: "Afiq Danial bin Noorazam",
  // Browser tab, search results and shared links. Project pages show "Project, tabName".
  tabName: "Afiq Danial",
  tabTitle: "Afiq Danial, software engineer",
  role: "Senior software engineer",
  intro:
    "I’m Afiq, Tech Lead at Cult Creative in Kuala Lumpur. I build web, mobile and backend products in TypeScript. Write to me about a role or a contract project.",
  description:
    "Afiq Danial builds web, mobile and backend products in TypeScript. Tech Lead at Cult Creative in Kuala Lumpur, Malaysia.",
  email: "afiqnrzm@hotmail.com",
  // Links set to null are left off the page.
  links: {
    linkedin: "https://www.linkedin.com/in/afiqnoorazam" as string | null,
    github: null as string | null,
    // Put the file in /public and set this to "/resume.pdf".
    resume: null as string | null,
  },
};

export type Project = {
  slug: string;
  title: string;
  company: string;
  period: string;
  surface: { shader: "material" | "copper"; kind?: number };
  problem: string;
  decision: string;
  result: string;
  role: string;
  /** Leave empty to hide it. */
  stack: string[];
  /** Shown only on the project's own page. */
  details: string[];
  /** A short silent loop for the project's own page. Keep the files in /public/films. */
  film?: { src: string; poster: string; label: string; caption: string };
};

// Shown in this order, with a row for each company. Keep each company together, four at most.
export const projects: Project[] = [
  {
    slug: "cult-creative-platform",
    title: "Cult Creative platform",
    company: "Cult Creative",
    period: "2024 to 2025",
    surface: { shader: "material", kind: 5 },
    problem:
      "Creators, brands and the Cult Creative team ran campaigns across WhatsApp chats and spreadsheets, so work was hard to find and hard to follow.",
    decision:
      "I led the build of one web platform for the whole campaign, from finding the job to getting paid.",
    result:
      "Creators find campaigns, get drafts approved and get paid in one place. It has grown to 4,000+ active creators and 150+ registered brands.",
    role: "Project lead at NEXEA, with Cult Creative as the client.",
    stack: ["React", "TypeScript", "Express", "PostgreSQL", "Prisma", "Socket.IO", "BullMQ", "Redis"],
    details: [
      "Creators browse campaigns from different brands and pitch for the ones they want.",
      "They submit draft videos for approval, post the final version on social media, and are paid on a set deadline after posting.",
      "The platform took ten months to build and was in beta by November 2024.",
      "I joined Cult Creative as Tech Lead in 2026, and Cult App, its mobile app, runs on the same backend.",
      "I set up its deployment on Google Cloud: Docker containers on Compute Engine behind a load balancer with SSL, media in Cloud Storage, a Google Cloud database, and firewalls. GitHub Actions builds and deploys new versions.",
      "Background jobs first ran on RabbitMQ. I’m now moving them to BullMQ and Redis, with invoicing and video compression already moved.",
    ],
    film: {
      src: "/films/cult-creative-platform-3.mp4",
      poster: "/films/cult-creative-platform.webp",
      label:
        "Animation of one campaign: scattered messages and a spreadsheet become a page of campaigns, a creator scrolls through it, opens one and pitches for it, the video is approved and the payment arrives.",
      caption:
        "One campaign, from scattered messages to getting paid. The screens are redrawn, and the names and amounts are made up.",
    },
  },
  {
    slug: "cult-app",
    title: "Cult App",
    company: "Cult Creative",
    period: "2026",
    surface: { shader: "copper" },
    problem:
      "Creators only found out something needed their attention if they logged in to the web app and checked. Connecting social media accounts there was hard, and the overall experience needed work.",
    decision:
      "We tested a prototype with real creators before building the app, and refined the design from their feedback. I then chose the tech stack, from the framework to the design and animation libraries.",
    result:
      "Cult App launched in October 2026. By December it had 654 downloads on iOS and about 40 on Android.",
    role: "Tech lead, from development through launch.",
    stack: ["React Native", "Expo", "NativeWind", "Reanimated"],
    details: [
      "Push notifications tell creators when they need to act, so they no longer have to keep checking the web app.",
      "The app covers multi-step onboarding, campaign discovery, media kits and submissions.",
      "One backend handles both kinds of sign-in: sessions on the web, and rotating JWT tokens on mobile.",
      "Instagram and Facebook sign-in use signed, single-use requests, and a scheduled worker keeps creators’ Instagram numbers current without hitting API limits.",
      "Playwright tests cover sign-in and the creator campaign flow, which cut manual testing before each release.",
    ],
    film: {
      src: "/films/cult-app-2.mp4",
      poster: "/films/cult-app-2.webp",
      label:
        "Animation of Cult App on a phone: a notification wakes the phone and says the creator is in for a campaign, she signs the agreement with her finger, the app’s screens lift out of the phone and line up side by side, she scrolls through the campaigns and saves one, she connects Instagram and her media kit fills with numbers, and a last notification says she has been paid.",
      caption:
        "The app tells creators when something needs them, from signing an agreement to getting paid, and lets them find their next campaign. The screens are redrawn, and the names and numbers are made up.",
    },
  },
  {
    slug: "resumable-uploads",
    title: "Resumable uploads",
    company: "Cult Creative",
    period: "2026",
    surface: { shader: "material", kind: 1 },
    problem:
      "Creators on unstable mobile connections were blocked when their uploads failed partway through.",
    decision:
      "I split uploads into chunks that can resume, and moved video compression to background workers.",
    result: "The mid-upload failures that used to block creators are gone.",
    role: "Designed and built the pipeline.",
    stack: ["Google Cloud Storage", "BullMQ", "Socket.IO"],
    details: [
      "Progress updates arrive in real time. If the connection drops, the app reconnects and catches up, so the status people see stays accurate.",
      "The queue workers run on Google Cloud with Docker and PM2.",
    ],
    film: {
      src: "/films/resumable-uploads-3d.mp4",
      poster: "/films/resumable-uploads-3d.webp",
      label:
        "Animation of one upload: a video breaks into hundreds of pieces that stream along a ribbon of light. At 62% the signal drops, the light goes out and the pieces hang still. The creator taps Resume Upload, the light returns, and the pieces carry on until the video is whole again.",
      caption:
        "Each video is sent in pieces. When the connection drops at 62%, the pieces already sent are safe, and the upload carries on from there instead of starting again. An artistic take, with made-up names.",
    },
  },
  {
    slug: "cipta-ai-agent",
    title: "Cipta AI agent",
    company: "Cult Creative",
    period: "2026",
    surface: { shader: "material", kind: 2 },
    problem: "The campaigns team put together analytics reports by hand after campaigns ended.",
    decision:
      "I built Cipta, an internal AI agent that learns about a campaign and its data, then generates the campaign analytics automatically.",
    result: "Cipta’s reports replaced the manual reporting work.",
    role: "Built the agent.",
    stack: ["LangChain.js", "LangGraph", "Gemini", "Node.js"],
    details: [],
  },
  {
    slug: "hypercoach",
    title: "HyperCoach",
    company: "NEXEA",
    period: "2025",
    surface: { shader: "material", kind: 4 },
    problem:
      "Personal coaching costs too much to give every manager, so it usually stops at the top team.",
    decision:
      "I led the build of an AI coach, using a language model fine-tuned on the client’s own material, so people could talk through problems at work.",
    result: "The coach is live on Google Play as CoachM.",
    role: "Led it from start to finish: planning, system and database design, development and deployment.",
    stack: ["React Native", "Expo", "Express", "Prisma"],
    details: [
      "HyperCoach was a client of NEXEA’s tech team.",
      "Managers and employees talk to the coach in a mobile app. HR teams get an admin dashboard.",
    ],
  },
  {
    slug: "deuce-league",
    title: "Deuce League",
    company: "NEXEA",
    period: "2025",
    surface: { shader: "material", kind: 3 },
    problem:
      "Casual tennis, padel and pickleball players struggle to find opponents at their level, and fixed league nights don’t suit people with jobs.",
    decision:
      "I made the technical decisions, from system design to deployment, for an app that groups players by skill and lets them arrange their own matches.",
    result: "The app is live on the App Store, with leagues in Kuala Lumpur and Selangor.",
    role: "Technical decision maker and reviewer. I assigned a teammate to lead the development.",
    stack: ["React Native", "Expo", "Express", "Prisma", "Socket.IO"],
    details: [
      "Players agree a time and court in chat, submit scores that both sides confirm, and follow live standings.",
      "A skill rating updates after every match and decides which division a player joins.",
    ],
  },
  {
    slug: "gettix",
    title: "Gettix",
    company: "NEXEA",
    period: "2023 to 2025",
    surface: { shader: "material", kind: 0 },
    problem:
      "NEXEA wanted to sell tickets to its own events, but its requirements went beyond what WordPress could do.",
    decision: "I built a custom platform for publishing events and selling tickets.",
    result: "NEXEA could publish its own events and sell tickets directly.",
    role: "Senior software engineer.",
    stack: [],
    details: [
      "NEXEA is a venture capital firm and startup accelerator in Kuala Lumpur. Events are a core part of its work with startups.",
    ],
  },
];

export const skills = [
  {
    name: "Interface",
    about: "Web apps in React and mobile apps in React Native.",
    tools: "React, Next.js, React Native, Expo",
  },
  {
    name: "API",
    about: "One backend for web and mobile, with real-time updates.",
    tools: "Node.js, Express, Socket.IO, Zod",
  },
  {
    name: "Services",
    about: "Queues, workers and AI agents that take on the slow work.",
    tools: "BullMQ, LangGraph, Gemini",
  },
  {
    name: "Data",
    about: "Safe transactions, and sync jobs that keep records current.",
    tools: "PostgreSQL, Prisma, Redis",
  },
  {
    name: "Platform",
    about: "Containers on Google Cloud behind load balancers and firewalls, and browser tests that catch problems early.",
    tools: "Compute Engine, Docker, GitHub Actions, Playwright",
  },
];

export const about = {
  lead: "I’ve spent more than three years building and shipping web, mobile and backend products. I led the first Cult Creative platform while the company was a client at NEXEA. Today I’m its Tech Lead, and I led the launch of its mobile app, Cult App.",
  paragraphs: [
    "Leading is part of the job too. I’ve run sprint planning, handled technical hiring, reviewed code and mentored junior developers one to one.",
    "I also set up the deployment for most of the apps I work on, running them in Docker on Google Cloud.",
    "I studied software engineering at Universiti Malaysia Pahang, and I’m based in Kuala Lumpur.",
  ],
  // Put a 4:5 photo in /public and set this to "/portrait.jpg".
  portrait: null as string | null,
};

export const experience = [
  {
    period: "2026 to now",
    title: "Tech lead",
    company: "Cult Creative",
    about: "Joined a former client. Led the mobile app launch, and built the upload, sign-in and AI reporting systems.",
  },
  {
    period: "2023 to 2025",
    title: "Senior software engineer",
    company: "NEXEA",
    about: "Led 3 junior engineers and 3 to 4 interns across client and internal projects, including the first Cult Creative platform.",
  },
  {
    period: "2023",
    title: "Junior software engineer",
    company: "NEXEA",
    about: "Turned client needs into clear specifications. Promoted to senior within six months.",
  },
];
