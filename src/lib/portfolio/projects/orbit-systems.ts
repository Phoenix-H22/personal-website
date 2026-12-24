import type { CanonicalProjectSlug } from "@/lib/portfolio/projects/canonical-projects";
import type {
  ProjectCounts,
  ProjectImage,
  ProjectLink,
  ProjectOwnershipLabel,
  ProjectResult,
  ProjectStatusLabel,
} from "@/types/portfolio-ui";

/**
 * The one project list the interface reads: home, `/projects`, case studies,
 * metadata and share cards. Counts, neighbours and the live list are derived
 * from it, so nobody types them by hand. Longer case-study text is in
 * `orbit-dossiers.ts`. A parity test compares this list with
 * `data/public-projects.snapshot.json`.
 */

export type OrbitDomainKey =
  | "Commerce"
  | "Fintech & Payments"
  | "IoT & Connected Hardware"
  | "Healthcare"
  | "Messaging & SaaS"
  | "Mobile Products"
  | "AI & Data"
  | "Integrations";

/** Ring on the map: 0 his own products, 1 other live projects, 2 completed. */
export type OrbitTier = 0 | 1 | 2;

export interface OrbitDomain {
  key: OrbitDomainKey;
  /** Short label used around the rim of the map. */
  short: string;
}

export interface OrbitSystem {
  slug: CanonicalProjectSlug;
  name: string;
  /** Plain kind of product, for example "Online store". */
  systemType: string;
  /** What it is, in one sentence. */
  summary: string;
  /** What he did on it. */
  myPart: string;
  ownership: ProjectOwnershipLabel;
  status: ProjectStatusLabel;
  /** Shown after the status when the status alone would mislead. */
  statusNote?: string;
  /** Real results only. Empty when there is no source for one. */
  results: readonly ProjectResult[];
  tech: readonly string[];
  /** First entry is the primary domain: it decides the sector on the map. */
  domains: readonly OrbitDomainKey[];
  /** First entry is the main link. Empty when nothing public exists. */
  links: readonly ProjectLink[];
  /** 16:9 picture. */
  cover: ProjectImage;
  /** Small picture for lists. */
  thumb: ProjectImage;
}

/** Sector order around the map, starting at the top and going clockwise. */
export const ORBIT_DOMAINS: readonly OrbitDomain[] = [
  { key: "Commerce", short: "Commerce" },
  { key: "Fintech & Payments", short: "Fintech" },
  { key: "IoT & Connected Hardware", short: "IoT" },
  { key: "Healthcare", short: "Health" },
  { key: "Messaging & SaaS", short: "Messaging" },
  { key: "Mobile Products", short: "Mobile" },
  { key: "AI & Data", short: "AI and data" },
  { key: "Integrations", short: "Integrations" },
];

/** Ring radius for each tier, in the 0 to 100 space of the map. */
export const ORBIT_TIER_RADII: readonly [number, number, number] = [24, 33, 41];

const APP_STORE = "App Store";
const GOOGLE_PLAY = "Google Play";

/** Both files are made to these sizes; the media test checks them. */
function pictures(
  slug: CanonicalProjectSlug,
  picture: Pick<ProjectImage, "alt" | "kind" | "caption">,
): Pick<OrbitSystem, "cover" | "thumb"> {
  const root = `/portfolio/projects/${slug}`;
  const { alt, kind } = picture;
  return {
    cover: { src: `${root}/card.webp`, width: 1600, height: 900, fit: "cover", ...picture },
    thumb: { src: `${root}/thumb.webp`, width: 640, height: 400, fit: "cover", alt, kind },
  };
}

export const ORBIT_SYSTEMS: readonly OrbitSystem[] = [
  {
    slug: "warqah-store",
    name: "Warqah Store",
    systemType: "Online store",
    summary: "An Egyptian online store for school books and supplies.",
    myPart:
      "Queues, payments, stock, shipping, the production server and deployments, as part of a team.",
    ownership: "Client project",
    status: "Live",
    results: [
      { value: "EGP 21M+", label: "sales" },
      { value: "100K+", label: "orders" },
      { value: "90K+", label: "customers" },
    ],
    tech: ["Laravel 12", "PHP 8.2", "Sanctum", "Redis", "MySQL", "Bosta", "Fawaterk"],
    domains: ["Commerce"],
    links: [
      {
        kind: "site",
        label: "Visit waraqah-store.com",
        href: "https://www.waraqah-store.com/",
      },
    ],
    ...pictures("warqah-store", {
      kind: "screenshot",
      alt: "The Warqah Store home page in Arabic, with school supplies, study notes and gifts",
      caption: "The storefront.",
    }),
  },
  {
    slug: "smart-lockers-platform",
    name: "Smart Lockers Platform",
    systemType: "Connected lockers",
    summary:
      "A platform that lets business apps open and monitor locker doors through one signed API.",
    myPart: "The backend, from the API to the agent that runs on the locker.",
    ownership: "Built at Theqah.sa",
    status: "Live",
    results: [],
    tech: [
      "Laravel 11",
      "PHP 8.2",
      "Filament 4",
      "Redis",
      "MQTT",
      "Python",
      "Raspberry Pi",
      "Supervisor",
    ],
    domains: ["IoT & Connected Hardware"],
    links: [
      { kind: "site", label: "Visit smartlockers.tech", href: "https://smartlockers.tech/" },
    ],
    ...pictures("smart-lockers-platform", {
      kind: "photo",
      alt: "A wall of smart lockers with clear doors under a lit sign",
    }),
  },
  {
    slug: "autopay-eg",
    name: "Autopay EG",
    systemType: "Payment confirmation",
    summary:
      "Confirms Vodafone Cash and InstaPay transfers and matches each one to the right invoice.",
    myPart:
      "My own product. I built the backend, web app, Android app and store integrations.",
    ownership: "My own product",
    status: "Live",
    results: [],
    tech: [
      "Laravel 13",
      "PHP 8.3",
      "Vue 3",
      "Inertia",
      "PostgreSQL",
      "Redis",
      "Filament",
      "Kotlin",
      "WooCommerce",
      "Shopify",
    ],
    domains: ["Fintech & Payments"],
    links: [{ kind: "site", label: "Visit autopayeg.com", href: "https://autopayeg.com/" }],
    ...pictures("autopay-eg", {
      kind: "screenshot",
      alt: "The Autopay EG home page in Arabic, with an example invoice paid from a phone wallet",
      caption: "The website, with an example invoice.",
    }),
  },
  {
    slug: "your-obour-guide",
    name: "Your Obour Guide",
    systemType: "City guide app",
    summary: "A city guide app for Obour and New Obour, in Arabic and English.",
    myPart: "My own product. I built the API, admin panel, Flutter app and website.",
    ownership: "My own product",
    status: "Live",
    results: [{ value: "3 stores", label: "App Store, Google Play and AppGallery" }],
    tech: ["Laravel 10", "Flutter", "Next.js", "MySQL", "Bunny CDN", "Sentry"],
    domains: ["Mobile Products"],
    links: [
      { kind: "site", label: "Visit yourobour.guide", href: "https://yourobour.guide/" },
      {
        kind: "app-store",
        label: APP_STORE,
        href: "https://apps.apple.com/app/id6801537631",
      },
      {
        kind: "google-play",
        label: GOOGLE_PLAY,
        href: "https://play.google.com/store/apps/details?id=com.yourobour.guide",
      },
      {
        kind: "appgallery",
        label: "AppGallery",
        href: "https://appgallery.huawei.com/app/C118675069",
      },
    ],
    ...pictures("your-obour-guide", {
      kind: "screenshot",
      alt: "Your Obour Guide home screen in Arabic, with search, quick filters and the places map",
      caption: "The Arabic home screen.",
    }),
  },
  {
    slug: "cashly",
    name: "Cashly",
    systemType: "Personal finance app",
    summary:
      "An Arabic-first money app for Egypt that shows what you can really spend after bills.",
    myPart: "My own product. I built the web app, API, admin panel and phone apps.",
    ownership: "My own product",
    status: "Live",
    results: [{ value: "2 stores", label: "App Store and Google Play" }],
    tech: [
      "Next.js",
      "TypeScript",
      "TanStack Query",
      "Laravel 12",
      "PHP 8.2",
      "MySQL",
      "Filament",
      "Capacitor",
      "Gemini",
    ],
    domains: ["Fintech & Payments", "Mobile Products"],
    links: [
      { kind: "site", label: "Visit cashly.life", href: "https://cashly.life/" },
      {
        kind: "app-store",
        label: APP_STORE,
        href: "https://apps.apple.com/app/id6821726627",
      },
      {
        kind: "google-play",
        label: GOOGLE_PLAY,
        href: "https://play.google.com/store/apps/details?id=life.cashly.app",
      },
    ],
    ...pictures("cashly", {
      kind: "screenshot",
      alt: "Cashly home screens in English and Arabic, showing the money left after commitments",
      caption: "English and Arabic home screens with sample data.",
    }),
  },
  {
    slug: "nabd",
    name: "NABD",
    systemType: "Messaging platform",
    summary:
      "Sends order updates, cart reminders and campaigns for online stores on WhatsApp and Telegram.",
    myPart:
      "My own messaging product. I work on the platform and its integrations with others.",
    ownership: "My own product",
    status: "Live",
    results: [{ value: "5,000+", label: "messages a week" }],
    tech: [
      "Laravel 12",
      "PHP 8.2",
      "Node.js",
      "Express",
      "Redis",
      "MySQL",
      "Baileys",
      "MadelineProto",
      "Supervisor",
    ],
    domains: ["Messaging & SaaS"],
    links: [
      { kind: "site", label: "Visit nabdmessaging.com", href: "https://nabdmessaging.com/" },
    ],
    ...pictures("nabd", {
      kind: "illustration",
      alt: "A store event goes through NABD and out to WhatsApp and Telegram",
      caption: "Illustration.",
    }),
  },
  {
    slug: "atlas-med",
    name: "Atlas Med",
    systemType: "Medical study app",
    summary:
      "A study app for medical students, with a question bank, timed exams, flashcards and a study plan.",
    myPart: "I built the app, the API and the website.",
    ownership: "Client project",
    status: "Live",
    results: [{ value: "2 stores", label: "App Store and Google Play" }],
    tech: ["Flutter", "Laravel", "PostgreSQL", "Redis", "Next.js"],
    domains: ["Mobile Products"],
    links: [
      { kind: "site", label: "Visit atlasmedeg.com", href: "https://atlasmedeg.com/" },
      {
        kind: "app-store",
        label: APP_STORE,
        href: "https://apps.apple.com/eg/app/id6827540032",
      },
      {
        kind: "google-play",
        label: GOOGLE_PLAY,
        href: "https://play.google.com/store/apps/details?id=com.atlasmedeg.app",
      },
    ],
    ...pictures("atlas-med", {
      kind: "illustration",
      alt: "The Atlas Med logo with its line, Your map to excellence",
    }),
  },
  {
    slug: "alzahaby-loyalty-app",
    name: "Alzahaby Loyalty App",
    systemType: "Loyalty app",
    summary:
      "A loyalty app for cable customers: scan a code, collect points, redeem gifts.",
    myPart: "I built the app. The client's backend decides the points.",
    ownership: "Client project",
    status: "Live",
    results: [{ value: "2 stores", label: "App Store and Google Play" }],
    tech: ["Flutter", "Provider", "Dio", "mobile_scanner", "Secure storage"],
    domains: ["Mobile Products"],
    links: [
      {
        kind: "app-store",
        label: APP_STORE,
        href: "https://apps.apple.com/eg/app/id6773412098",
      },
      {
        kind: "google-play",
        label: GOOGLE_PLAY,
        href: "https://play.google.com/store/apps/details?id=com.elzahaby.elzahaby_rewards",
      },
    ],
    ...pictures("alzahaby-loyalty-app", {
      kind: "illustration",
      alt: "The Alzahaby loyalty app on a phone beside a member card with a code to scan",
      caption: "Illustration.",
    }),
  },
  {
    slug: "chocolate-smart-vending",
    name: "Chocolate Smart Vending",
    systemType: "Smart vending",
    summary: "Scan a QR code, pay, and the locker with your chocolate opens.",
    myPart: "Backend work while at Theqah.sa.",
    ownership: "Built at Theqah.sa",
    status: "Live",
    results: [{ value: "1 machine", label: "taking real payments" }],
    tech: [
      "Laravel 10",
      "Filament",
      "Sanctum",
      "MySQL",
      "Redis",
      "Moyasar",
      "MQTT",
      "Raspberry Pi",
    ],
    domains: ["IoT & Connected Hardware", "Commerce"],
    links: [],
    ...pictures("chocolate-smart-vending", {
      kind: "illustration",
      alt: "A phone with a chocolate order, an open gift box and a locker that is ready to collect from",
      caption: "Illustration.",
    }),
  },
  {
    slug: "smart-analyst",
    name: "Smart Analyst",
    systemType: "LLM analytics assistant",
    summary:
      "An Arabic LLM assistant that answers a merchant's questions, grounded in the store's own data.",
    myPart:
      "I built the LLM backend: prompts, context, token streaming and store isolation. I worked with the front-end team on the chat.",
    ownership: "Built at Mohssilh",
    status: "Completed",
    statusNote: "My work ended in April 2026",
    results: [
      { value: "Under 2 s", label: "time to first token" },
      { value: "Dozens", label: "of merchants used it" },
    ],
    tech: [
      "OpenAI",
      "Gemini",
      "Prompt engineering",
      "Context engineering",
      "Server-Sent Events",
      "Laravel",
    ],
    domains: ["AI & Data", "Commerce"],
    links: [],
    ...pictures("smart-analyst", {
      kind: "illustration",
      alt: "A merchant asks in Arabic why sales fell this month, and the assistant answers with text and a chart drawn from orders, products and customers",
      caption: "Illustration, not a real screen.",
    }),
  },
  {
    slug: "wasfaty-smart-vending",
    name: "Wasfaty Smart Vending",
    systemType: "Medicine vending",
    summary:
      "Machines that dispensed prescribed medicine after checking the prescription with Wasfaty.",
    myPart: "The backend, while at Theqah.sa.",
    ownership: "Built at Theqah.sa",
    status: "Completed",
    statusNote: "Ran in Hajj season",
    results: [],
    tech: ["Laravel 11", "PHP 8.2", "Filament", "MySQL"],
    domains: ["Healthcare", "IoT & Connected Hardware"],
    links: [],
    ...pictures("wasfaty-smart-vending", {
      kind: "illustration",
      alt: "A prescription is loaded and authorised, a vending machine dispenses the medicine, then the claim is sent",
      caption: "Illustration.",
    }),
  },
  {
    slug: "riders-shopify-wordpress",
    name: "Riders Integrations",
    systemType: "Store integrations",
    summary:
      "A Shopify app and a WooCommerce plugin that send store orders in Kuwait to Riders for delivery.",
    myPart: "I built both integrations.",
    ownership: "Client project",
    status: "Completed",
    results: [{ value: "2 integrations", label: "Shopify and WooCommerce" }],
    tech: [
      "Laravel 12",
      "PHP 8.2",
      "Shopify GraphQL Admin API",
      "Webhooks",
      "WooCommerce",
      "Action Scheduler",
    ],
    domains: ["Integrations"],
    links: [
      {
        kind: "listing",
        label: "WordPress.org listing",
        href: "https://wordpress.org/plugins/riders-delivery-for-woocommerce/",
      },
      {
        kind: "code",
        label: "Plugin code on GitHub",
        href: "https://github.com/Phoenix-H22/riders-woocommerce-plugin",
      },
      { kind: "client-site", label: "Client site", href: "https://tryriders.com/" },
    ],
    ...pictures("riders-shopify-wordpress", {
      kind: "illustration",
      alt: "Riders sits between an online store and a delivery route across Kuwait",
      caption: "Illustration.",
    }),
  },
  {
    slug: "sim-express",
    name: "SIM Express",
    systemType: "Telecom kiosks",
    summary: "Self-service kiosks to sell and activate stc SIM and eSIM.",
    myPart: "Backend work as part of a team at Theqah.sa.",
    ownership: "Built at Theqah.sa",
    status: "Completed",
    statusNote: "Handed over before launch",
    results: [],
    tech: ["Laravel 11", "Filament", "Redis", "Horizon", "Sanctum", "Docker"],
    domains: ["IoT & Connected Hardware"],
    links: [{ kind: "client-site", label: "Company site", href: "https://simexpress.sa/" }],
    ...pictures("sim-express", {
      kind: "illustration",
      alt: "A self-service kiosk with four steps: choose a package, identity step, activate, SIM or eSIM",
      caption: "Illustration.",
    }),
  },
  {
    slug: "tawfir",
    name: "Tawfir",
    systemType: "Food marketplace",
    summary: "A UAE marketplace where restaurants sell surplus food at a discount.",
    myPart: "The backend and the web. Another developer built the customer app.",
    ownership: "Client project",
    status: "Completed",
    statusNote: "Never launched publicly",
    results: [],
    tech: [
      "Laravel 10",
      "PHP 8.1",
      "Filament 3",
      "Sanctum",
      "Laratrust",
      "Laravel Modules",
      "Stripe Connect",
      "OneSignal",
      "MySQL",
    ],
    domains: ["Commerce"],
    links: [],
    ...pictures("tawfir", {
      kind: "screenshot",
      alt: "Two Tawfir customer app screens: the opening screen and the list of food categories",
      caption:
        "Customer app screens. Another developer built the app; I built the backend and web.",
    }),
  },
  {
    slug: "pdf-extractor",
    name: "PDF Extractor",
    systemType: "Document tool",
    summary:
      "An internal tool that turns PDF and Word files into clean text, using OCR for scanned pages.",
    myPart: "I built the backend and the web interface.",
    ownership: "Client project",
    status: "Completed",
    statusNote: "Private internal tool",
    results: [],
    tech: [
      "Laravel 10",
      "PHP 8.1",
      "Vue 3",
      "Inertia",
      "Tesseract OCR",
      "LibreOffice",
      "Server-Sent Events",
      "OpenAI",
      "MySQL",
    ],
    domains: ["AI & Data"],
    links: [],
    ...pictures("pdf-extractor", {
      kind: "illustration",
      alt: "A PDF or Word file is read directly, or with OCR when it is a scan, and becomes clean text",
      caption: "Illustration.",
    }),
  },
  {
    slug: "pinoyaid",
    name: "PinoyAid",
    systemType: "Crowdfunding platform",
    summary:
      "A crowdfunding platform for campaigns, donations and withdrawals, rebuilt from an existing script.",
    myPart: "I rebuilt the platform from the existing script.",
    ownership: "Client project",
    status: "Completed",
    results: [],
    tech: ["Laravel 11", "PHP 8.3", "Blade", "MySQL", "Stripe", "PayPal"],
    domains: ["Fintech & Payments"],
    links: [],
    ...pictures("pinoyaid", {
      kind: "illustration",
      alt: "A campaign is submitted, reviewed and published, then receives a donation and a withdrawal",
      caption: "Illustration.",
    }),
  },
];

export function isFounderBuilt(system: OrbitSystem): boolean {
  return system.ownership === "My own product";
}

export function systemTier(system: OrbitSystem): OrbitTier {
  if (isFounderBuilt(system)) return 0;
  return system.status === "Live" ? 1 : 2;
}

/** Projects that are live today, in list order. */
export const LIVE_SYSTEMS: readonly OrbitSystem[] = ORBIT_SYSTEMS.filter(
  (system) => system.status === "Live",
);

/** Every count shown on the site comes from here. */
export const ORBIT_COUNTS: ProjectCounts = {
  total: ORBIT_SYSTEMS.length,
  live: LIVE_SYSTEMS.length,
  own: ORBIT_SYSTEMS.filter(isFounderBuilt).length,
  completed: ORBIT_SYSTEMS.filter((system) => system.status === "Completed").length,
};

/** Neighbours in list order. The ends wrap round. */
export function getAdjacentSystems(slug: string): {
  previous: OrbitSystem;
  next: OrbitSystem;
} {
  const index = ORBIT_SYSTEMS.findIndex((system) => system.slug === slug);
  if (index === -1) throw new Error(`Unknown project: ${slug}`);
  const { length } = ORBIT_SYSTEMS;
  return {
    previous: ORBIT_SYSTEMS[(index - 1 + length) % length],
    next: ORBIT_SYSTEMS[(index + 1) % length],
  };
}

export function getOrbitSystemBySlug(slug: string): OrbitSystem | undefined {
  return ORBIT_SYSTEMS.find((system) => system.slug === slug);
}
