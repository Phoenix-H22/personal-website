import type { CanonicalProjectSlug } from "@/lib/portfolio/projects/canonical-projects";
import type { OrbitSystem } from "@/lib/portfolio/projects/orbit-systems";
import { publicProjectRole } from "@/lib/portfolio/projects/public-roles";
import type {
  ArchitectureStep,
  ProjectFacts,
  ProjectMechanism,
} from "@/types/portfolio-ui";

/**
 * Case-study text for all 16 projects. The short facts (name, status, stack,
 * links, results) are in `orbit-systems.ts`; this file holds only what the case
 * study adds. A fact nobody could confirm is left out, never explained.
 *
 * `code` on a mechanism is the key of its animated diagram, `<slug>:<code>`.
 */

interface DossierContent {
  madeFor?: string;
  /** Set only when other people worked on it too. */
  team?: string;
  period?: string;
  problem: string;
  built: string;
  mechanisms: readonly [ProjectMechanism, ProjectMechanism, ProjectMechanism];
  /** 5 to 8 steps, in the order they happen. */
  architecture: readonly ArchitectureStep[];
}

export interface ResolvedDossier {
  facts: ProjectFacts;
  problem: string;
  built: string;
  mechanisms: readonly ProjectMechanism[];
  architecture: readonly ArchitectureStep[];
}

const ORBIT_DOSSIERS: Record<CanonicalProjectSlug, DossierContent> = {
  "warqah-store": {
    madeFor: "The store's customers and its operations team",
    team: "Built with a team",
    problem:
      "The store takes real orders every day. An order, its payment, the stock and the shipment have to agree, even when the payment or shipping company answers late. A mistake means selling something that is gone, or a paid order that never ships.",
    built:
      "I joined before the public launch and worked on the Laravel backend and the production server. I reworked the queues on Redis, worked on the stock and payment steps, connected Fawaterk for payments and Bosta for shipping, and set up the server and the deployments.",
    mechanisms: [
      {
        code: "0x01",
        title: "Orders finish in the background",
        front: "The customer does not wait for the shipping company.",
        how: "When Fawaterk says an order is paid, the message is checked before anything else runs. The remaining work, such as updating stock and creating the shipment, goes to a Redis queue and runs in the background. A job that fails is tried again, and one that keeps failing is stored so it can be found and run later.",
      },
      {
        code: "0x02",
        title: "Stock stays correct",
        front: "Two people cannot buy the last copy.",
        how: "Stock held for an open order is counted apart from stock that has been sold. When a payment is confirmed, the product row is locked while the number changes, so two orders arriving together are handled one after the other. Every change is saved as a movement, which shows how the current number was reached.",
      },
      {
        code: "0x03",
        title: "One shipment per order",
        front: "A retry never creates a second delivery.",
        how: "Before asking Bosta for a delivery, the job checks whether the order already has a tracking number, and stops if it does. If the call to Bosta fails, the job tries again by itself. Each error is written to the application log and to an error table, so a stuck order can be found.",
      },
    ],
    architecture: [
      {
        id: "order",
        label: "Order placed in the store",
        detail: "The storefront sends it to the Laravel backend.",
        owner: "other",
      },
      {
        id: "reserve",
        label: "Stock reserved",
        detail: "Held stock is counted apart from stock already sold.",
      },
      {
        id: "payment",
        label: "Payment confirmed",
        detail: "The message from Fawaterk is checked before anything else runs.",
      },
      {
        id: "stock",
        label: "Stock updated",
        detail: "The product row is locked while the number changes.",
      },
      {
        id: "queue",
        label: "Redis queue",
        detail: "Slow work runs in the background and is tried again if it fails.",
      },
      {
        id: "shipment",
        label: "Shipment created",
        detail: "Sent to Bosta once. An order with a tracking number is skipped.",
      },
      {
        id: "errors",
        label: "Failures recorded",
        detail: "Shipping errors go to the log and to an error table.",
      },
    ],
  },
  "smart-lockers-platform": {
    madeFor: "Businesses that run lockers",
    problem:
      "A business app needed to open locker doors in another place. Building that straight into the app would tie it to one machine, and the next app would have to solve the same device problems again: signing, delivery, retries and knowing whether the door really opened.",
    built:
      "I built a separate platform that sits between business apps and lockers. Apps call a signed API, commands wait in a queue, MQTT carries them to a Python agent on the locker's Raspberry Pi, and a webhook tells the app what happened. Each business sees only its own devices.",
    mechanisms: [
      {
        code: "0x01",
        title: "Every command has a state",
        front: "You can always see where a door request is.",
        how: "A request to open a door is saved first, then moves through named states as it is queued, sent, answered or failed. If the locker does not answer in time, the command is tried again with a longer wait each time. A repeated request is recognised, so the same command is not carried out twice.",
      },
      {
        code: "0x02",
        title: "Signed requests",
        front: "An app proves who it is on every call.",
        how: "The app signs each request with its own secret key and adds the time and a one-time code. The platform calculates the signature again and compares the two. A request that was changed, is too old, or repeats a code is refused. The app never needs to know how the locker itself works.",
      },
      {
        code: "0x03",
        title: "A small agent on the locker",
        front: "A Python program on a Raspberry Pi opens the door.",
        how: "The agent connects over MQTT, a light messaging protocol, and asks to be delivered each command at least once. A new device has to be approved by an administrator before it can work. The agent sends regular signals so the platform knows it is online, and it reconnects by itself when the network drops.",
      },
    ],
    architecture: [
      {
        id: "app",
        label: "Business app calls the API",
        detail: "It asks for one door on one machine.",
      },
      {
        id: "signature",
        label: "Signature checked",
        detail: "The signature, the time and a one-time code must all be right.",
      },
      {
        id: "queue",
        label: "Redis queue",
        detail: "The command waits here and is tried again if sending fails.",
      },
      {
        id: "broker",
        label: "MQTT broker",
        detail: "Carries the command from the cloud to the machine.",
      },
      {
        id: "agent",
        label: "Raspberry Pi agent",
        detail: "A Python program on the locker receives the command.",
      },
      { id: "door", label: "Door opens" },
      {
        id: "listener",
        label: "Status listener",
        detail: "The agent reports the result and the command is updated.",
      },
      {
        id: "webhook",
        label: "Webhook to the app",
        detail: "The business app is told what happened.",
      },
    ],
  },
  "autopay-eg": {
    madeFor: "Egyptian merchants who accept wallet transfers",
    period: "2026",
    problem:
      "Many buyers in Egypt pay by Vodafone Cash or InstaPay. The money arrives, but the shop does not know which order it belongs to. Someone has to read each message and match it by hand, which delays orders and leads to mistakes.",
    built:
      "I built the invoice pages, the Android app that reads payment alerts on the merchant's phone, the matching logic, the merchant dashboard and API, and the WooCommerce and Shopify integrations. Buyers pay in their own wallet app. Autopay confirms the payment and never holds the money.",
    mechanisms: [
      {
        code: "0x01",
        title: "Matching a transfer to an invoice",
        front: "The right invoice, or a person decides.",
        how: "Each detected transfer is compared with the open invoices by payment method, receiving account, amount, sender, reference and time. An exact match is confirmed. Small differences caused by transfer fees are recognised as well. When more than one invoice could fit, or none does, the transfer waits for the merchant to review it.",
      },
      {
        code: "0x02",
        title: "No payment counted twice",
        front: "The same alert can arrive again without harm.",
        how: "A payment can reach the server twice, for example as an SMS and as a notification. Each event gets a fingerprint, so a copy is recognised. While an invoice is being confirmed its database row is locked, and the change either happens completely or not at all. Two events cannot confirm the same invoice.",
      },
      {
        code: "0x03",
        title: "Signed events from the phone",
        front: "Only the merchant's registered phone can report a payment.",
        how: "The Android app reads payment messages and notifications on a phone the merchant has registered. It signs each event and adds the time, and the server refuses events that are changed, old or repeated. Without a connection, events wait on the phone and are sent later. A lost phone can be blocked.",
      },
    ],
    architecture: [
      {
        id: "transfer",
        label: "Buyer pays in their wallet",
        detail: "Vodafone Cash or InstaPay. The money never passes through Autopay.",
      },
      {
        id: "alert",
        label: "Android app reads the alert",
        detail: "On the phone the merchant registered.",
      },
      {
        id: "signed",
        label: "Signed request",
        detail: "Events that are changed, old or repeated are refused.",
      },
      {
        id: "api",
        label: "Laravel API",
        detail: "Reads the amount, sender, method and time from the event.",
      },
      {
        id: "matching",
        label: "Matched to an invoice",
        detail: "Unclear transfers wait for the merchant to review.",
      },
      {
        id: "confirmed",
        label: "Invoice confirmed",
        detail: "Updated once in PostgreSQL, with the row locked.",
      },
      {
        id: "notify",
        label: "Store notified",
        detail: "Signed webhooks update WooCommerce, Shopify or the merchant's own system.",
      },
    ],
  },
  "your-obour-guide": {
    madeFor: "People living in Obour and New Obour",
    period: "2026",
    problem:
      "Information about Obour and New Obour is scattered, and business listings are often wrong or out of date. People need to find a nearby service quickly, in Arabic or English. A national directory does not know these cities well enough.",
    built:
      "I built the Laravel API and admin panel, the Flutter app and the Next.js website. I also built the steps that turn raw map data into checked places, and the photo storage behind them. The app and the website work in Arabic and English.",
    mechanisms: [
      {
        code: "0x01",
        title: "From raw map data to a real place",
        front: "Nothing goes live before it is checked.",
        how: "Raw records go through fixed steps. Each one is assigned to an area, given a category and prepared in Arabic and English. Then it is reviewed, compared with existing places to remove duplicates, and imported. New records stay apart from live places until they are approved, and an import can be undone if something is wrong.",
      },
      {
        code: "0x02",
        title: "Photos from a CDN",
        front: "Photos load quickly and the links expire.",
        how: "The database keeps only the name of each photo, not its full address. When the app asks for a place, the API creates a signed Bunny CDN link that works for a limited time. Because no address is stored, the photos could move from the server's disk to the CDN without changing the records.",
      },
      {
        code: "0x03",
        title: "One API for app, website and admin",
        front: "Every screen reads the same data.",
        how: "The Flutter app, the website and the admin panel share one Laravel backend. Answers have a fixed, versioned shape that the app can rely on. Requests are checked and limited, signed-in users have a token, and anything a user writes is approved before other people see it.",
      },
    ],
    architecture: [
      {
        id: "collect",
        label: "Place data collected",
        detail: "Raw records from map data.",
      },
      {
        id: "prepare",
        label: "Sorted and translated",
        detail: "Each record gets an area, a category and text in Arabic and English.",
      },
      {
        id: "review",
        label: "Reviewed, duplicates removed",
        detail: "New records stay apart from live places until approved.",
      },
      {
        id: "import",
        label: "Imported as live places",
        detail: "An import can be undone if something is wrong.",
      },
      {
        id: "api",
        label: "Laravel API",
        detail: "One backend and one MySQL database for every screen.",
      },
      {
        id: "media",
        label: "Photos from Bunny CDN",
        detail: "Signed links that work for a limited time.",
      },
      {
        id: "clients",
        label: "App and website",
        detail: "Flutter on phones and Next.js on the web.",
      },
    ],
  },
  cashly: {
    madeFor: "People in Egypt managing personal or household money",
    period: "2026",
    problem:
      "Spending in Egypt is spread over cash, bank cards and mobile wallets. The bank balance does not tell you what is already promised to rent, installments, a card bill or a savings circle, and typing every purchase by hand rarely lasts.",
    built:
      "I built the web app, the API, the admin panel and the phone apps. You can add a purchase by hand, or on Android let the app read the bank and wallet alerts you choose to share. It suggests each transaction and you confirm it. Bills, subscriptions, installments and savings circles are planned ahead, so the home screen shows what is left after them.",
    mechanisms: [
      {
        code: "0x01",
        title: "One ledger for every movement",
        front: "Every pound that moves is recorded on both sides.",
        how: "All money changes go through a single ledger service. Each entry has at least two sides that must add up to zero in the same currency, and amounts are stored as whole numbers, so there are no rounding errors. Balances come from these entries. A mistake is fixed by adding a linked reversal, so the history stays intact. Moving money between your own accounts or paying a card bill is not counted as spending. A repeated request does not create the entry twice.",
      },
      {
        code: "0x02",
        title: "Alerts become suggestions, not entries",
        front: "The app reads the alert. You decide if it counts.",
        how: "On Android, the phone itself filters messages first. Only known bank and wallet senders pass, and one-time codes and promotions are dropped there. What remains waits in an encrypted queue and is sent in batches, with retries when the connection returns. The server reads the amount, the account and the merchant, checks whether the same payment already arrived as an SMS or an app notification, and creates a suggestion. The original text is not stored, and no balance changes until you confirm.",
      },
      {
        code: "0x03",
        title: "What is left after commitments",
        front: "The main number already has your bills taken out.",
        how: "Bills, subscriptions, installments and savings circles are stored as plans with repeat rules. Each plan creates its upcoming payments, and a plan never touches a balance by itself. The app takes the money you have now, subtracts the payments due in the coming period and what is still owed on card statements, and shows the rest. When the real payment happens, it is matched to the plan so it is not counted twice.",
      },
    ],
    architecture: [
      {
        id: "entry",
        label: "Alert or manual entry",
        detail: "Type a purchase, or on Android share bank and wallet alerts.",
      },
      {
        id: "filter",
        label: "Filter on the phone",
        detail: "One-time codes and promotions are dropped before anything is sent.",
      },
      {
        id: "queue",
        label: "Encrypted queue",
        detail: "Waits for a connection, then sends in batches.",
      },
      { id: "api", label: "Laravel API" },
      {
        id: "read",
        label: "Read and check for duplicates",
        detail: "A payment that arrives as an SMS and a notification counts once.",
      },
      {
        id: "confirm",
        label: "You confirm",
        detail: "No balance changes before this step.",
      },
      {
        id: "ledger",
        label: "Ledger",
        detail: "Each movement has at least two sides that add up to zero.",
      },
      {
        id: "available",
        label: "Available after commitments",
        detail: "The money you have now, minus what is already promised.",
      },
    ],
  },
  nabd: {
    madeFor: "Online stores, including Salla and Zid merchants",
    team: "Built with other developers",
    period: "Since 2024",
    problem:
      "Stores want to tell customers about orders, remind them about carts and send campaigns. WhatsApp and Telegram connect in different ways, and each store platform reports orders differently. Without one place for this, every store has to build its own messaging, retries and delivery tracking.",
    built:
      "NABD is my own messaging product. It started as an API that websites could call, then grew into a platform with a dashboard, templates, campaigns and subscriptions. It has separate services for WhatsApp and Telegram, and it connects to Salla and Zid stores. Other developers work on it with me.",
    mechanisms: [
      {
        code: "0x01",
        title: "A separate service per channel",
        front: "WhatsApp and Telegram run apart from the main platform.",
        how: "The Laravel platform decides what to send and to whom. A Node.js service sends WhatsApp messages through Baileys, and another service sends Telegram messages through MadelineProto. The platform passes work to them through queues and gets the result back. Each channel can be updated or restarted without stopping the rest.",
      },
      {
        code: "0x02",
        title: "Queues that recover",
        front: "A failed message is tried again, not lost.",
        how: "Messages and store events go into Redis queues, so nobody waits for them to be sent. Separate workers handle different kinds of work, and Supervisor starts them again if they stop. A failed message is tried again and its state is saved. Scheduled commands look for work that got stuck and send it back to the queue.",
      },
      {
        code: "0x03",
        title: "Salla and Zid, handled the same way",
        front: "Different platforms, one message flow.",
        how: "A merchant installs NABD from their store and gives it permission. When an order changes or a cart is left behind, the platform sends a signed event, and NABD checks the signature before using it. It then finds the right merchant, sender and template. Each store keeps its own settings and its own data.",
      },
    ],
    architecture: [
      {
        id: "event",
        label: "Store event or API call",
        detail: "From Salla, Zid or a website that uses the API.",
      },
      {
        id: "check",
        label: "Signature checked",
        detail: "A store event is verified before it is used.",
      },
      {
        id: "merchant",
        label: "Merchant found",
        detail: "Loads that store's sender, templates and settings.",
      },
      {
        id: "message",
        label: "Message prepared",
        detail: "The template is filled with the order or cart details.",
      },
      {
        id: "queue",
        label: "Redis queue",
        detail: "Sending, schedules and retries run in the background.",
      },
      {
        id: "channel",
        label: "WhatsApp or Telegram service",
        detail: "Each channel runs as its own service.",
        owner: "team",
      },
      {
        id: "status",
        label: "Delivery status saved",
        detail: "Failed messages are tried again.",
      },
    ],
  },
  "atlas-med": {
    madeFor: "Medical students",
    period: "2026",
    problem:
      "Medical students revise from scattered files and question sheets. It is hard to know why an answer is wrong, what to repeat, and whether the plan still fits before the exam.",
    built:
      "A Flutter app, the API behind it and the public website. Students pick their year and see only their subjects. They can practise question by question, sit a timed exam, review flashcards and follow a plan up to the exam date.",
    mechanisms: [
      {
        code: "0x01",
        title: "Two ways to answer",
        front: "Learn from each question, or sit it like an exam.",
        how: "In tutor mode, the answer and its explanation appear after each question, with the share of students who got it right. In exam mode there is a set time and explanations wait until the end. Each session ends with a clear result.",
      },
      {
        code: "0x02",
        title: "Flashcards that come back in time",
        front: "Cards return before you forget them.",
        how: "After each card the student chooses Again, Hard, Good or Easy. That choice sets when the card comes back. Mistakes and saved questions are kept in one place for another round.",
      },
      {
        code: "0x03",
        title: "A plan that ends on exam day",
        front: "Set the exam date and get a daily goal.",
        how: "The student enters the exam date, and the app spreads the work over the days left. A map of study days shows the streak. The weekly board is optional, and students choose to appear by name, by number or not at all.",
      },
    ],
    architecture: [
      { id: "sign-in", label: "Sign in" },
      { id: "year", label: "Choose your year" },
      {
        id: "subjects",
        label: "See your subjects",
        detail: "Only the subjects of that year are shown.",
      },
      {
        id: "practise",
        label: "Practise or timed exam",
        detail: "One question at a time, or a full exam with a set time.",
      },
      { id: "answers", label: "Answers saved by the API" },
      {
        id: "explanation",
        label: "Explanation",
        detail: "After each question in practice, at the end in an exam.",
      },
      {
        id: "plan",
        label: "Flashcards and plan updated",
        detail: "Mistakes are kept for another round.",
      },
    ],
  },
  "alzahaby-loyalty-app": {
    madeFor: "Customers of an Egyptian electrical-cable manufacturer",
    team: "App only",
    period: "2026",
    problem:
      "A cable manufacturer wanted to stay in touch with the people who buy its products. The code on the package was only a label. The company wanted a scan to give the customer points, and the points to become gifts.",
    built:
      "I built the Flutter app for iPhone and Android, in Arabic and English. Customers scan a product code, see their points, choose gifts and send points to someone else. The app talks to the client's backend, which checks each code and decides the points.",
    mechanisms: [
      {
        code: "0x01",
        title: "Reading any code correctly",
        front: "One scanner handles product codes, links and plain labels.",
        how: "The app checks what was scanned. A points code goes to the server, a link to another site opens in the browser, and a product label shows its information instead of an error. The same code is ignored if it is scanned again within two seconds. The server decides the points, never the app.",
      },
      {
        code: "0x02",
        title: "Opens without a connection",
        front: "The home screen still opens when the network does not.",
        how: "The last profile and dashboard are saved on the phone with the time they were updated, so the app can show them offline. They are replaced when fresh data arrives. Sign-in tokens are kept apart in the phone's secure storage.",
      },
      {
        code: "0x03",
        title: "Sending points to someone else",
        front: "Customers can send points to another phone number.",
        how: "The app sends the number and the amount, then shows the new balance the server returns. Sent and received transfers load page by page, and server errors are shown as readable messages.",
      },
    ],
    architecture: [
      { id: "scan", label: "Scan", detail: "The customer scans the code on a product." },
      {
        id: "type",
        label: "Read the code type",
        detail: "A points code, a link or a plain product label.",
      },
      {
        id: "client",
        label: "API client",
        detail: "Sends points codes to the server.",
      },
      {
        id: "backend",
        label: "Client's backend decides",
        detail: "Checks the code and sets the points.",
        owner: "other",
      },
      { id: "state", label: "App state updates" },
      { id: "screen", label: "Screen shows points" },
    ],
  },
  "chocolate-smart-vending": {
    madeFor: "Aani & Dani",
    problem:
      "Aani & Dani wanted to sell chocolate from locker doors with no cashier. The customer has to find the product, pay and collect it without help, and the right door must open only after the payment is real.",
    built:
      "I worked on the backend of a shop with no staff. The customer scans the QR code on a door, sees the product and pays through Moyasar, and that door opens. The sales app handles products, orders, payments and stock. A separate lockers service talks to the machine.",
    mechanisms: [
      {
        code: "0x01",
        title: "Payment opens the door",
        front: "No confirmed payment, no open door.",
        how: "Moyasar handles the payment, and the sales app checks the result before it does anything else. If the payment is good, the app asks the lockers service to open the one door that belongs to that product. The sale is marked as finished only after the machine reports what happened to the door.",
      },
      {
        code: "0x02",
        title: "From the cloud to the machine",
        front: "The command reaches a Raspberry Pi inside the machine.",
        how: "The sales app calls the lockers service with a signed request. The service sends the command over MQTT, a light messaging protocol, to the Raspberry Pi that controls the doors. It follows the command until the machine answers, then tells the sales app whether the door opened or failed.",
      },
      {
        code: "0x03",
        title: "The shop and the machine are separate",
        front: "Two apps, each with one job.",
        how: "The sales app knows about products, QR codes, payments and stock. The lockers service knows about doors and devices, and nothing about chocolate. Each one can change without breaking the other, and the same lockers service can run a different kind of machine later.",
      },
    ],
    architecture: [
      {
        id: "scan",
        label: "Scan the QR code",
        detail: "Each door has its own code.",
      },
      {
        id: "product",
        label: "See the product",
        detail: "The sales app shows the item and its price.",
      },
      {
        id: "pay",
        label: "Pay with Moyasar",
        detail: "The result is checked before anything opens.",
      },
      {
        id: "request",
        label: "Ask for the door",
        detail: "A signed request goes to the lockers service.",
      },
      {
        id: "mqtt",
        label: "MQTT to the Raspberry Pi",
        detail: "Carries the command to the machine.",
      },
      { id: "door", label: "Door opens" },
      {
        id: "result",
        label: "Result recorded",
        detail: "The machine reports success or failure.",
      },
    ],
  },
  "smart-analyst": {
    madeFor: "Merchants who use Mohssilh",
    team: "Worked with the front-end team",
    problem:
      "Finding out why a month was weak means opening several reports and comparing them. An LLM can answer that question in Arabic, but on its own it knows nothing about the store. Sending it everything is slow and expensive, and one store's data must never reach another store's answer.",
    built:
      "I built the LLM backend of Smart Analyst inside Mohssilh, a reporting platform for online stores on Salla. It turns an Arabic question into a prompt grounded in that store's figures, runs it on OpenAI or Gemini, and streams back text and typed JSON cards.",
    mechanisms: [
      {
        code: "0x01",
        title: "Token streaming",
        front: "Time to first token is under two seconds.",
        how: "The model's output is streamed over Server-Sent Events, so the merchant starts reading while the rest is still being generated. The stream is typed. It carries status updates, text chunks and JSON cards for KPIs, comparisons, alerts and recommendations, then a final done or error event, so the interface always knows what it has received.",
      },
      {
        code: "0x02",
        title: "Tenant isolation",
        front: "One scoped session, one store's context.",
        how: "Opening the chat issues a session token scoped to one user and one store. Every question carries it, so the context given to the model is built from that tenant's data and no other. Calls between the internal services are signed, and each store has its own rate limit, which keeps model usage under control.",
      },
      {
        code: "0x03",
        title: "Context engineering",
        front: "Fewer tokens in, a grounded answer out.",
        how: "The context window is treated as a budget. The assistant does not send a store's whole history. It selects the KPIs, orders, products or customers that fit the question and puts them in the prompt, so the answer is grounded in real figures. I kept refining the prompts and the selection, which cut inference cost and improved the answers.",
      },
    ],
    architecture: [
      {
        id: "open",
        label: "Chat opened",
        detail: "From inside the merchant's Mohssilh dashboard.",
      },
      {
        id: "session",
        label: "Scoped session token issued",
        detail: "Tied to one user and one store.",
      },
      {
        id: "ask",
        label: "Question asked in Arabic",
        detail: "Typed, or picked from suggested topics.",
      },
      {
        id: "limit",
        label: "Rate limit checked",
        detail: "Each store has its own limit.",
      },
      {
        id: "context",
        label: "Context selected",
        detail: "Only the KPIs, orders, products or customers the question needs.",
      },
      {
        id: "prompt",
        label: "Prompt assembled",
        detail: "Instructions, the selected store data and the question.",
      },
      {
        id: "inference",
        label: "LLM inference",
        detail: "The prompt runs on OpenAI or Gemini.",
      },
      {
        id: "stream",
        label: "Tokens streamed over SSE",
        detail: "Text chunks and typed JSON cards, as they are generated.",
      },
    ],
  },
  "wasfaty-smart-vending": {
    problem:
      "Patients needed a way to collect prescribed medicine from a machine during Hajj season. The machine had to give the right medicine to the right person, only for a valid prescription, and leave a clear record of what came out.",
    built:
      "I built the Laravel backend that connected the Wasfaty prescription service to the machines. It loaded the prescription, confirmed the patient, checked and reserved stock, recorded each dispense and sent the claim. Staff followed machines, stock and alerts from an admin panel.",
    mechanisms: [
      {
        code: "0x01",
        title: "Every dispense had a state",
        front: "Staff could see exactly where each request stopped.",
        how: "A dispense moved through named states, in order. The prescription was loaded, the patient was confirmed, the request was authorised, the medicine was dispensed and the claim was submitted. It then ended as completed or failed. Because each step was saved, a request that stopped halfway showed where it stopped and why.",
      },
      {
        code: "0x02",
        title: "Stock reserved before dispensing",
        front: "The machine did not promise what it did not have.",
        how: "The medicine was reserved in the machine's stock before dispensing began, so two patients could not be given the same item. If something went wrong, the failure was recorded against that request and raised as an alert for the staff. The record showed which request had failed and at which step.",
      },
      {
        code: "0x03",
        title: "Claims sent from a queue",
        front: "A slow outside service did not hold up the patient.",
        how: "After the medicine came out, the claim to the Wasfaty service went into a queue and was sent in the background. If the service was slow or did not answer, the claim was tried again. A mock mode copied the real service, so the team could test the whole flow without real prescriptions.",
      },
    ],
    architecture: [
      {
        id: "prescription",
        label: "Prescription loaded",
        detail: "Read from the Wasfaty service.",
      },
      { id: "patient", label: "Patient confirmed" },
      { id: "authorised", label: "Authorised" },
      {
        id: "reserved",
        label: "Stock reserved",
        detail: "Held in the machine before dispensing began.",
      },
      { id: "dispensed", label: "Medicine dispensed" },
      {
        id: "claim",
        label: "Claim sent from a queue",
        detail: "Tried again when the service did not answer.",
      },
      {
        id: "result",
        label: "Completed or failure recorded",
        detail: "Failures were raised as alerts.",
      },
    ],
  },
  "riders-shopify-wordpress": {
    madeFor: "Riders, a delivery company in Kuwait",
    period: "2026",
    problem:
      "Merchants in Kuwait manage orders in Shopify or WooCommerce, while Riders delivers them from its own system. Copying orders by hand is slow and causes mistakes. The store also needs the tracking back, and an order must never be sent twice.",
    built:
      "I built two separate integrations: a Shopify app on Laravel and a WooCommerce plugin. Both send store orders to Riders and bring the delivery status back. Shopify and WooCommerce work differently, so each integration follows the rules of its own platform.",
    mechanisms: [
      {
        code: "0x01",
        title: "From a store order to a delivery",
        front: "The order arrives in the format Riders expects.",
        how: "In Shopify, a Laravel app reads the order through the Shopify API. In WooCommerce, the plugin reads it when the customer checks out or the order changes. Both turn the customer, the Kuwait address and the parcel details into the request that Riders accepts, so the merchant does not type anything again.",
      },
      {
        code: "0x02",
        title: "Retries without duplicates",
        front: "A failed order is sent again, once.",
        how: "Each order remembers whether it has already been sent, so a repeated event does not create a second delivery. Sending happens in the background. If Riders or Shopify is slow, the job waits and tries again, and in WooCommerce the Action Scheduler does the same. Tracking is checked at regular intervals.",
      },
      {
        code: "0x03",
        title: "Checked messages from outside",
        front: "Only real updates change an order.",
        how: "Shopify signs its messages, and the app checks the signature before it uses one. The WooCommerce plugin has its own address for updates from Riders, which are checked the same way. Settings pages can be changed only by store staff with the right permission. Requests to delete customer data are handled too.",
      },
    ],
    architecture: [
      {
        id: "order",
        label: "Order placed in the store",
        detail: "A Shopify or WooCommerce store in Kuwait.",
      },
      {
        id: "received",
        label: "Order received",
        detail: "From a signed Shopify webhook or inside WooCommerce.",
      },
      {
        id: "duplicate",
        label: "Duplicate check",
        detail: "An order that was already sent is skipped.",
      },
      {
        id: "mapped",
        label: "Address and parcel prepared",
        detail: "Put in the format Riders expects.",
      },
      {
        id: "sent",
        label: "Sent to Riders",
        detail: "A background job sends it and tries again if it fails.",
      },
      {
        id: "tracking",
        label: "Tracking returns to the store",
        detail: "Status updates are checked before they change an order.",
      },
    ],
  },
  "sim-express": {
    team: "Part of a team at Theqah.sa",
    period: "2026",
    problem:
      "Selling a SIM from a kiosk joins many steps that can fail on their own: checking identity, taking payment, activating the line and releasing the card. If one step fails after the customer has paid, the system has to know and recover.",
    built:
      "I worked on the Laravel backend with the team: the API the kiosks call, the Filament admin panel, the activation queue, and the connection to stc. The kiosk used seven kinds of hardware: SIM dispenser, fingerprint scanner, identity reader, payment terminal, printer, camera and touchscreen. We completed it and handed it over before launch.",
    mechanisms: [
      {
        code: "0x01",
        title: "Activation runs in a queue",
        front: "A slow activation does not freeze the kiosk.",
        how: "Activating a line can take time, so the kiosk does not wait on one long request. The backend puts the activation in a Redis queue managed by Laravel Horizon. A failed activation is tried again after a pause. Jobs that keep failing stay visible to the staff, and scheduled checks pick up anything that was left behind.",
      },
      {
        code: "0x02",
        title: "Recovery when one step fails",
        front: "Paid but not activated is a state, not a mystery.",
        how: "A payment can succeed while the activation fails, and an activation can succeed while the SIM gets stuck in the dispenser. The backend saves the result of each step apart from the others. Scheduled jobs find sessions that stopped halfway and close or retry them, and staff can review the cases that need a person.",
      },
      {
        code: "0x03",
        title: "Every connection is checked",
        front: "Kiosks and workers prove who they are.",
        how: "Each kiosk signs in with its own key before it can call the API. The workers that report activation results sign their messages, and the backend refuses a message that was changed or sent a second time. In the admin panel, staff see and do only what their role allows.",
      },
    ],
    architecture: [
      {
        id: "start",
        label: "Customer starts at the kiosk",
        detail: "For a physical SIM or an eSIM.",
      },
      {
        id: "package",
        label: "Package chosen",
        detail: "The kiosk reads packages and stock from the Laravel API.",
      },
      {
        id: "identity",
        label: "Identity step",
        detail: "Uses the identity reader and the fingerprint scanner.",
      },
      {
        id: "payment",
        label: "Payment",
        detail: "On the kiosk's terminal, when the package needs it.",
      },
      {
        id: "activation",
        label: "Activation queue",
        detail: "Redis and Horizon run it and try again after a failure.",
      },
      {
        id: "delivery",
        label: "SIM or eSIM delivered",
        detail: "The dispenser releases the card, or the eSIM is issued.",
      },
      {
        id: "result",
        label: "Result recorded",
        detail: "Staff see it in the admin panel and can recover a stuck session.",
      },
    ],
  },
  tawfir: {
    madeFor: "Restaurants and customers in the UAE",
    team: "Another developer built the customer app",
    period: "2025",
    problem:
      "Restaurants often end the day with good food they did not sell. Customers would buy it for less, but the offer is short: a few portions, at a lower price, to collect at a set time. Restaurants need to control all of that easily.",
    built:
      "I built the Laravel backend and the web dashboards for administrators and restaurants. Restaurants list dishes with a price, a quantity and a pickup time. Customers order in a Flutter app made by another developer, which uses my API. I also built payments, notifications and access rules.",
    mechanisms: [
      {
        code: "0x01",
        title: "Six modules",
        front: "Each part of the marketplace has its own place in the code.",
        how: "The backend is split into six modules: Admin, Auth, Notifications, Payment, Restaurant and User. Each one keeps its own routes, controllers, services and models. A change to payments stays inside the payment module, and a developer who is new to the project can read one part without having to learn all of it first.",
      },
      {
        code: "0x02",
        title: "Paying the restaurants",
        front: "The restaurant's share goes to the restaurant.",
        how: "Each restaurant connects its own account through Stripe Connect. When a customer pays, Stripe keeps the restaurant's share apart from the platform's share. Stripe then sends an update to the backend, which changes the state of the order and the payment, so nobody has to compare the two by hand.",
      },
      {
        code: "0x03",
        title: "Everyone sees only their own part",
        front: "One restaurant cannot open another one's orders.",
        how: "Customers and staff sign in through Laravel Sanctum, and Laratrust holds the roles and permissions. The backend checks the role on every request, then limits the data to the right owner. A restaurant sees its own dishes and orders, a customer sees their own orders, and an administrator can look after the whole marketplace.",
      },
    ],
    architecture: [
      {
        id: "list",
        label: "Restaurant lists a dish",
        detail: "With a price, a quantity and a pickup time.",
      },
      {
        id: "find",
        label: "Customer finds it in the app",
        detail: "The Flutter app reads offers from the Laravel API.",
        owner: "other",
      },
      {
        id: "cart",
        label: "Cart checked",
        detail: "The backend checks the restaurant and the quantity left.",
      },
      {
        id: "payment",
        label: "Payment",
        detail: "Stripe Connect keeps the restaurant's share apart.",
      },
      {
        id: "prepare",
        label: "Restaurant prepares it",
        detail: "The order appears in the restaurant dashboard.",
      },
      {
        id: "collect",
        label: "Customer collects it",
        detail: "During the pickup time the restaurant set.",
      },
      {
        id: "notify",
        label: "Status updated",
        detail: "The customer is told through OneSignal.",
      },
    ],
  },
  "pdf-extractor": {
    madeFor: "A client's internal team",
    period: "2024 to 2026",
    problem:
      "Some business documents contain real text and others are only pictures of pages. Copying the text by hand is slow and full of mistakes. A large file also takes too long for one web request, and one failure should not lose the pages that are already done.",
    built:
      "I built the Laravel backend and the Vue interface. It takes PDF and Word files up to 45 MB, reads the text that is already there and uses OCR for scanned pages. The work runs in the background while the browser shows progress. An optional AI step can correct the text.",
    mechanisms: [
      {
        code: "0x01",
        title: "OCR only when it is needed",
        front: "Real text is read first. Scanned pages go to OCR.",
        how: "The tool goes through the file page by page and tries to read the text that is already inside it. If a page has no text, it is turned into an image and read with Tesseract OCR. OCR is slow and can make mistakes, so pages that already have real text never go through it.",
      },
      {
        code: "0x02",
        title: "Large files run in the background",
        front: "The page stays usable while the file is processed.",
        how: "The upload starts a chain of small jobs: one for the document, one for each page and one for each paragraph that needs correcting. The jobs keep the pages in order and save their progress as they go. If one page fails, the text that was already read is kept, and the browser never waits on one long request.",
      },
      {
        code: "0x03",
        title: "Progress as it happens",
        front: "You see each step while it runs.",
        how: "The browser opens one connection and the server sends updates through it, using Server-Sent Events. The status and the work log appear on the page as each step finishes, without a refresh. When the file is done, the server sends the last update, the browser closes the connection and the final text is shown.",
      },
    ],
    architecture: [
      {
        id: "upload",
        label: "File uploaded",
        detail: "PDF, DOC or DOCX, up to 45 MB.",
      },
      {
        id: "convert",
        label: "Word turned into PDF",
        detail: "LibreOffice converts DOC and DOCX files.",
      },
      {
        id: "queue",
        label: "Queued page by page",
        detail: "The work runs in the background.",
      },
      {
        id: "native",
        label: "Text read from the page",
        detail: "Text that is already in the file is used first.",
      },
      {
        id: "ocr",
        label: "OCR for scanned pages",
        detail: "Tesseract reads only the pages with no text.",
      },
      {
        id: "cleanup",
        label: "Optional AI correction",
        detail: "The original text stays if this step fails.",
      },
      {
        id: "progress",
        label: "Progress in the browser",
        detail: "Server-Sent Events show each step as it runs.",
      },
      {
        id: "result",
        label: "Clean text",
        detail: "Organised by page, ready to review and download.",
      },
    ],
  },
  pinoyaid: {
    period: "2024",
    problem:
      "The client wanted to run a crowdfunding site from an existing script. The script did not cover what they needed: reviewing campaigns, taking donations through different payment companies, keeping totals correct and paying campaign owners.",
    built:
      "I rebuilt the platform on Laravel, starting from the existing script. The work covered creating and reviewing campaigns, donations through several payment gateways, campaign totals and balances, withdrawals, the admin area and changes the client asked for.",
    mechanisms: [
      {
        code: "0x01",
        title: "Several gateways, one donation flow",
        front: "Each payment company works differently. The donation does not.",
        how: "Gateways such as Stripe and PayPal differ in how they send the donor to pay, how they confirm the payment and how they sign their messages. Each gateway has its own code for that part. After a payment is confirmed, they all lead to the same donation step, so the rest of the platform does not need to know which one was used.",
      },
      {
        code: "0x02",
        title: "Totals that match the payments",
        front: "The donation, the campaign and the balance change together.",
        how: "When a gateway confirms a payment, the platform marks the donation as paid, adds the amount to the campaign total and updates the owner's balance. If the same confirmation arrives again, it is ignored. Payments that are pending, failed or cancelled keep their own state and do not change any total.",
      },
      {
        code: "0x03",
        title: "Review before money moves",
        front: "An administrator approves campaigns and withdrawals.",
        how: "A new campaign is sent for review and becomes public only after an administrator approves it. Only its owner can edit it. Donations build up a balance, and the owner asks to withdraw from it. Each withdrawal waits as pending until an administrator completes or cancels it.",
      },
    ],
    architecture: [
      {
        id: "submit",
        label: "Campaign submitted",
        detail: "The owner creates it and sends it for review.",
      },
      {
        id: "review",
        label: "Reviewed by an administrator",
        detail: "Only approved campaigns become public.",
      },
      {
        id: "donate",
        label: "Donor chooses an amount",
        detail: "And one of several payment gateways.",
      },
      {
        id: "gateway",
        label: "Payment at the gateway",
        detail: "Each gateway confirms in its own way.",
      },
      {
        id: "confirm",
        label: "Result checked",
        detail: "A repeated confirmation is ignored.",
      },
      {
        id: "totals",
        label: "Totals updated",
        detail: "The donation, the campaign total and the owner's balance.",
      },
      {
        id: "withdraw",
        label: "Withdrawal reviewed",
        detail: "An administrator completes or cancels it.",
      },
    ],
  },
};

/** Joins the case-study text with the facts that live on the project itself. */
export function resolveDossier(system: OrbitSystem): ResolvedDossier {
  const { madeFor, team, period, ...story } = ORBIT_DOSSIERS[system.slug];
  return {
    facts: {
      role: publicProjectRole(system.slug),
      madeFor,
      team,
      period,
      stack: system.tech,
    },
    ...story,
  };
}

/**
 * Projects with an architecture picture. Most are drawn from the steps above by
 * scripts/build-architecture-pictures.mjs, so a changed step means a new picture.
 */
const ARCHITECTURE_PICTURES: ReadonlySet<CanonicalProjectSlug> = new Set([
  "warqah-store",
  "smart-lockers-platform",
  "autopay-eg",
  "your-obour-guide",
  "nabd",
  "alzahaby-loyalty-app",
  "chocolate-smart-vending",
  "smart-analyst",
  "wasfaty-smart-vending",
  "sim-express",
  "tawfir",
  "pdf-extractor",
  "pinoyaid",
]);

/** Browsers keep a picture for a month, so one that was drawn again has a new name. */
const REDRAWN_PICTURES: Readonly<Record<string, string>> = { "alzahaby-loyalty-app": "system-map-2.webp" };

export function architecturePicture(slug: CanonicalProjectSlug): string | null {
  return ARCHITECTURE_PICTURES.has(slug)
    ? `/portfolio/projects/${slug}/${REDRAWN_PICTURES[slug] ?? "system-map.webp"}`
    : null;
}
