/**
 * Draws public/portfolio/projects/<slug>/architecture.webp.
 * The numbers match the steps in src/lib/portfolio/projects/orbit-dossiers.ts:
 * change both together, then run: node scripts/build-architecture-pictures.mjs
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WIDTH = 1600;
const HEIGHT = 900;
/** Twice the drawing size, so text stays sharp on dense screens and in the large view. */
const SCALE = 2;
const MARGIN = 48;
const LANE_GAP = 36;
const LANE_TOP = 158;
const LANE_HEIGHT = 610;
const CARD_GAP = 16;
const LANE_COLOURS = ["#5b8cff", "#a06bff", "#2ed8d0", "#f2b84b"];
const FONT = "Segoe UI, Inter, Arial, sans-serif";

/** Cards are [step number or null, title, text]. */
const PICTURES = {
  "warqah-store": {
    title: "Warqah Store",
    line: "How an order moves from the store to the courier",
    tech: "Laravel 12, PHP 8.2, Sanctum, Redis, MySQL, Bosta, Fawaterk",
    credit: "Built with a team",
    lanes: [
      ["Store", [
        [1, "Order placed", "The storefront sends it to the backend. Storefront built by others."],
        [null, "Operations team", "Works with the same orders and stock."],
      ]],
      ["Laravel backend", [
        [2, "Stock reserved", "Held stock is counted apart from stock already sold."],
        [4, "Stock updated", "The product row is locked while the number changes."],
        [null, "Stock movements", "Every change is saved, so the number can be explained."],
      ]],
      ["Background work", [
        [5, "Redis queue", "Slow work runs here and is tried again if it fails."],
        [7, "Failures recorded", "Shipping errors go to the log and an error table."],
      ]],
      ["Outside services", [
        [3, "Fawaterk", "Payment result, checked before anything else runs."],
        [6, "Bosta", "One shipment per order. A tracking number stops a repeat."],
      ]],
    ],
  },
  "smart-lockers-platform": {
    title: "Smart Lockers Platform",
    line: "How a business app opens a door on a locker",
    tech: "Laravel 11, PHP 8.2, Filament 4, Redis, MQTT, Python, Raspberry Pi, Supervisor",
    credit: "Built at Theqah.sa",
    lanes: [
      ["Business app", [
        [1, "Calls the API", "Asks for one door on one machine."],
        [8, "Webhook", "The app is told what happened."],
      ]],
      ["Laravel platform", [
        [2, "Signature check", "The signature, the time and a one-time code must be right."],
        [null, "Command states", "Each request is followed until it is answered or fails."],
        [null, "Admin panel", "A new device is approved here before it can work."],
      ]],
      ["Delivery", [
        [3, "Redis queue", "Commands wait here and are tried again."],
        [4, "MQTT broker", "Carries commands from the cloud to the machine."],
        [7, "Status listener", "Saves the answer that comes back."],
      ]],
      ["Locker", [
        [5, "Raspberry Pi agent", "A Python program receives the command."],
        [6, "Door opens", "The agent reports the result."],
        [null, "Online signal", "Sent regularly, so a silent machine is noticed."],
      ]],
    ],
  },
  "autopay-eg": {
    title: "Autopay EG",
    line: "How a wallet transfer finds its invoice",
    tech: "Laravel 13, PHP 8.3, Vue 3, Inertia, PostgreSQL, Redis, Filament, Kotlin",
    credit: "My own product",
    lanes: [
      ["Buyer", [
        [null, "Invoice page", "Shows the amount and where to send it."],
        [1, "Pays in the wallet", "Vodafone Cash or InstaPay. Autopay never holds the money."],
      ]],
      ["Merchant's phone", [
        [2, "Reads the alert", "The Android app, on a phone the merchant registered."],
        [3, "Signs the event", "Changed, old or repeated events are refused."],
        [null, "Works offline", "Events wait on the phone and are sent later."],
      ]],
      ["Laravel backend", [
        [4, "Laravel API", "Reads the amount, sender, method and time."],
        [5, "Matching", "Compares the transfer with the open invoices."],
        [6, "Confirmed once", "The PostgreSQL row is locked during the change."],
      ]],
      ["Merchant", [
        [7, "Store notified", "WooCommerce, Shopify or the merchant's own system."],
        [null, "Dashboard", "Unclear transfers wait here for a decision."],
      ]],
    ],
  },
  "your-obour-guide": {
    title: "Your Obour Guide",
    line: "How raw map data becomes a place in the app",
    tech: "Laravel 10, Flutter, Next.js, MySQL, Bunny CDN, Sentry",
    credit: "My own product",
    lanes: [
      ["Place data", [
        [1, "Collected", "Raw records from map data."],
        [2, "Sorted, translated", "Area, category and text in Arabic and English."],
      ]],
      ["Checks", [
        [3, "Reviewed", "Compared with existing places to remove duplicates."],
        [4, "Imported", "Goes live after approval. An import can be undone."],
      ]],
      ["Backend", [
        [5, "Laravel API", "One backend and one MySQL database for every screen."],
        [6, "Bunny CDN", "Photo links are signed and work for a limited time."],
        [null, "Admin panel", "Reads the same data as the app."],
      ]],
      ["People", [
        [7, "Flutter app", "App Store, Google Play and AppGallery."],
        [7, "Next.js website", "The same places on the web."],
      ]],
    ],
  },
  nabd: {
    title: "NABD",
    line: "How a store event becomes a message",
    tech: "Laravel 12, PHP 8.2, Node.js, Express, Redis, MySQL, Baileys, MadelineProto, Supervisor",
    credit: "My own product, built with other developers",
    lanes: [
      ["Stores", [
        [1, "Event or API call", "From Salla, Zid or a website that uses the API."],
        [null, "Dashboard", "Merchants manage templates and campaigns."],
      ]],
      ["Laravel platform", [
        [2, "Signature check", "A store event is verified before it is used."],
        [3, "Merchant found", "Loads that store's sender, templates and settings."],
        [4, "Message prepared", "The template gets the order or cart details."],
      ]],
      ["Sending", [
        [5, "Redis queue", "Sending, schedules and retries run in the background."],
        [7, "Status saved", "Failed messages are tried again."],
        [null, "Supervisor", "Starts a worker again if it stops."],
      ]],
      ["Channels", [
        [6, "WhatsApp service", "Node.js and Baileys, separate from the platform."],
        [6, "Telegram service", "MadelineProto, also a separate service."],
      ]],
    ],
  },
  "alzahaby-loyalty-app": {
    title: "Elzahaby Loyalty App",
    line: "How a scan turns into points",
    tech: "Flutter, Provider, Dio, mobile_scanner, Secure storage",
    credit: "I built the app. The backend belongs to the client.",
    lanes: [
      ["Customer", [
        [1, "Scans a product", "With the phone camera."],
        [6, "Sees the points", "Then chooses a gift or sends points to someone."],
      ]],
      ["Flutter app", [
        [2, "Reads the code type", "A points code, a link or a plain product label."],
        [5, "Updates the app", "Uses the answer from the server."],
        [null, "Works offline", "The last profile and dashboard stay on the phone."],
      ]],
      ["Connection", [
        [3, "API client", "Sends points codes to the server."],
        [null, "Secure storage", "Sign-in tokens are kept apart on the phone."],
      ]],
      ["Client's backend", [
        [4, "Decides the points", "Checks the code. The app never sets the points. Built by others."],
      ]],
    ],
  },
  "wasfaty-smart-vending": {
    title: "Wasfaty Smart Vending",
    line: "How a prescription became a dispensed medicine",
    tech: "Laravel 11, PHP 8.2, Filament, MySQL",
    credit: "Built at Theqah.sa. Ran in Hajj season.",
    lanes: [
      ["Prescription", [
        [1, "Loaded", "Read from the Wasfaty service."],
        [2, "Patient confirmed", "The right person for this prescription."],
        [3, "Authorised", "Only then could the machine continue."],
      ]],
      ["Stock and machine", [
        [4, "Stock reserved", "Held in the machine before dispensing began."],
        [5, "Dispensed", "The machine released the medicine."],
      ]],
      ["Claim", [
        [6, "Sent from a queue", "Tried again when the service did not answer."],
        [null, "Mock mode", "Tested the whole flow without real prescriptions."],
      ]],
      ["Staff", [
        [7, "Result recorded", "Completed or failed. Failures were raised as alerts."],
        [null, "Admin panel", "Machines, stock and alerts in one place."],
      ]],
    ],
  },
  "sim-express": {
    title: "SIM Express",
    line: "How a kiosk was built to sell and activate a SIM",
    tech: "Laravel 11, Filament, Redis, Horizon, Sanctum, Docker",
    credit: "Built with the team at Theqah.sa. Handed over before launch.",
    lanes: [
      ["Kiosk", [
        [1, "Customer starts", "For a physical SIM or an eSIM."],
        [3, "Identity step", "Identity reader and fingerprint scanner."],
        [4, "Payment", "On the kiosk's terminal, when the package needs it."],
      ]],
      ["Laravel API", [
        [2, "Package chosen", "The kiosk reads packages and stock from here."],
        [null, "Kiosk keys", "Each kiosk signs in with its own key."],
        [null, "Step results", "Each step is saved apart from the others."],
      ]],
      ["Activation", [
        [5, "Activation queue", "Redis and Horizon run it and try again."],
        [null, "stc connection", "Activates the line."],
        [null, "Recovery jobs", "Find sessions that stopped halfway."],
      ]],
      ["Delivery and staff", [
        [6, "SIM or eSIM", "The dispenser releases the card, or the eSIM is issued."],
        [7, "Result recorded", "Staff can recover a stuck session."],
      ]],
    ],
  },
  "chocolate-smart-vending": {
    title: "Chocolate Smart Vending",
    line: "From a QR code on a door to the chocolate behind it",
    tech: "Laravel 10, Filament, Sanctum, MySQL, Redis, Moyasar, MQTT, Raspberry Pi",
    credit: "Built at Theqah.sa",
    lanes: [
      ["Customer", [
        [1, "Scan the QR code", "Each door has its own code."],
        [2, "See the product", "The page shows the item and its price."],
      ]],
      ["Sales app", [
        [3, "Pay with Moyasar", "The result is checked before anything opens."],
        [4, "Ask for the door", "A signed request goes to the lockers service."],
        [null, "Admin panel", "Products, orders and machines."],
      ]],
      ["Lockers service", [
        [5, "MQTT command", "Carries the command to the machine."],
        [7, "Result recorded", "The machine reports success or failure."],
      ]],
      ["Machine", [
        [null, "Raspberry Pi", "Receives the command inside the machine."],
        [6, "Door opens", "The customer takes the box."],
      ]],
    ],
  },
  "smart-analyst": {
    title: "Smart Analyst",
    line: "From an Arabic question to a grounded, streamed answer",
    tech: "OpenAI, Gemini, prompt engineering, context engineering, Server-Sent Events, Laravel",
    credit: "Built at Mohssilh, with the front-end team on the chat",
    lanes: [
      ["Merchant", [
        [1, "Opens the chat", "From inside the Mohssilh dashboard."],
        [3, "Asks in Arabic", "Typed, or picked from suggested topics."],
      ]],
      ["Tenant isolation", [
        [2, "Scoped session", "A token tied to one user and one store."],
        [4, "Rate limit", "Each store has its own limit."],
      ]],
      ["Context engineering", [
        [5, "Context selected", "Only the KPIs, orders, products or customers the question needs."],
        [6, "Prompt assembled", "Instructions, the selected store data and the question."],
      ]],
      ["Inference", [
        [7, "LLM", "The prompt runs on OpenAI or Gemini."],
        [8, "Token streaming", "Text chunks and typed JSON cards, sent over SSE."],
      ]],
    ],
  },
  tawfir: {
    title: "Tawfir",
    line: "How surplus food goes from a restaurant to a customer",
    tech: "Laravel 10, PHP 8.1, Filament 3, Sanctum, Stripe Connect, OneSignal, MySQL",
    credit: "I built the backend and web. Another developer built the Flutter app.",
    lanes: [
      ["Restaurant", [
        [1, "Lists a dish", "With a price, a quantity and a pickup time."],
        [5, "Prepares it", "The order appears in the restaurant dashboard."],
      ]],
      ["Customer app", [
        [2, "Finds the dish", "The Flutter app reads offers from the API."],
        [6, "Collects it", "During the pickup time the restaurant set."],
      ]],
      ["Laravel backend", [
        [3, "Cart checked", "The restaurant and the quantity left are checked."],
        [null, "Admin panel", "Restaurants, users and orders."],
      ]],
      ["Outside services", [
        [4, "Stripe Connect", "Keeps the restaurant's share of the payment apart."],
        [7, "OneSignal", "Tells the customer when the status changes."],
      ]],
    ],
  },
  "pdf-extractor": {
    title: "PDF Extractor",
    line: "How a PDF or Word file becomes clean text",
    tech: "Laravel 10, PHP 8.1, Vue 3, Inertia, Tesseract OCR, LibreOffice, Server-Sent Events, OpenAI, MySQL",
    credit: "Private internal tool",
    lanes: [
      ["Browser", [
        [1, "File uploaded", "PDF, DOC or DOCX, up to 45 MB."],
        [7, "Live progress", "Server-Sent Events show each step as it runs."],
      ]],
      ["Laravel app", [
        [2, "Word to PDF", "LibreOffice converts DOC and DOCX files."],
        [3, "Queued by page", "The work runs in the background."],
      ]],
      ["Reading the page", [
        [4, "Text in the file", "Text that is already there is used first."],
        [5, "OCR for scans", "Tesseract reads only the pages with no text."],
      ]],
      ["Result", [
        [6, "AI correction", "Optional. The original text stays if this step fails."],
        [8, "Clean text", "Organised by page, ready to review and download."],
      ]],
    ],
  },
  pinoyaid: {
    title: "PinoyAid",
    line: "How a campaign gets approved, funded and paid out",
    tech: "Laravel 11, PHP 8.3, Blade, MySQL, Stripe, PayPal",
    credit: "Client project, rebuilt from an existing base script",
    lanes: [
      ["Campaign owner", [
        [1, "Campaign submitted", "The owner creates it and sends it for review."],
        [null, "Asks for a withdrawal", "From the balance the campaign has raised."],
      ]],
      ["Administrator", [
        [2, "Campaign reviewed", "Only approved campaigns become public."],
        [7, "Withdrawal reviewed", "An administrator completes or cancels it."],
      ]],
      ["Donor", [
        [3, "Chooses an amount", "And one of several payment gateways."],
        [4, "Pays at the gateway", "Each gateway confirms in its own way."],
      ]],
      ["Laravel backend", [
        [5, "Result checked", "A repeated confirmation is ignored."],
        [6, "Totals updated", "The donation, the campaign total and the owner's balance."],
      ]],
    ],
  },
};

const escape = (value) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function text(x, y, value, { size, fill, weight = 400, anchor = "start" }) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${escape(value)}</text>`;
}

/** Greedy wrap. Segoe UI averages a little over half its size per character. */
function wrap(value, width, size) {
  const limit = Math.floor(width / (size * 0.505));
  const lines = [""];
  for (const word of value.split(" ")) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (next.length > limit) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

function drawCard([step, title, detail], x, y, width, height, colour) {
  const badge = step === null
    ? ""
    : `<circle cx="${x + 34}" cy="${y + 34}" r="17" fill="${colour}"/>${text(x + 34, y + 41, String(step), { size: 20, weight: 700, fill: "#04080f", anchor: "middle" })}`;
  const titleX = step === null ? x + 20 : x + 62;
  const size = height > 230 ? 23 : 20;
  const leading = size + 7;
  const lines = wrap(detail, width - 40, size);
  if (78 + lines.length * leading > height + 8) throw new Error(`Text too long: ${title}`);
  return [
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="14" fill="#0b1522" stroke="${colour}" stroke-opacity="${step === null ? 0.3 : 0.75}" stroke-width="2"${step === null ? ' stroke-dasharray="7 6"' : ""}/>`,
    badge,
    text(titleX, y + 42, title, { size: 24, weight: 700, fill: "#f4f8fc" }),
    ...lines.map((line, index) =>
      text(x + 20, y + size + 62 + index * leading, line, { size, fill: "#b9c8d6" }),
    ),
  ].join("");
}

function draw({ title, line, tech, credit, lanes }) {
  const laneWidth = (WIDTH - MARGIN * 2 - LANE_GAP * (lanes.length - 1)) / lanes.length;
  const body = lanes.map(([name, cards], index) => {
    const colour = LANE_COLOURS[index];
    const x = MARGIN + index * (laneWidth + LANE_GAP);
    const top = LANE_TOP + 62;
    const cardHeight = Math.min(
      (LANE_HEIGHT - 62 - 18 - CARD_GAP * (cards.length - 1)) / cards.length,
      260,
    );
    const middle = LANE_TOP + 34;
    const arrow = index === lanes.length - 1
      ? ""
      : `<path d="M${x + laneWidth + 6} ${middle}h${LANE_GAP - 16}m-8 -8l8 8l-8 8" fill="none" stroke="#8ea6b4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    return [
      `<rect x="${x}" y="${LANE_TOP}" width="${laneWidth}" height="${LANE_HEIGHT}" rx="20" fill="${colour}" fill-opacity="0.06" stroke="${colour}" stroke-opacity="0.55" stroke-width="2"/>`,
      text(x + 20, LANE_TOP + 42, name, { size: 26, weight: 700, fill: colour }),
      ...cards.map((card, position) =>
        drawCard(card, x + 14, top + position * (cardHeight + CARD_GAP), laneWidth - 28, cardHeight, colour),
      ),
      arrow,
    ].join("");
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
<defs><linearGradient id="bg" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#03060b"/><stop offset="1" stop-color="#081626"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#bg)"/>
${text(MARGIN, 74, title, { size: 46, weight: 700, fill: "#f4f8fc" })}
${text(MARGIN, 118, line, { size: 25, fill: "#a9bbcc" })}
${text(WIDTH - MARGIN, 74, "Numbers show the order", { size: 20, fill: "#a9bbcc", anchor: "end" })}
${body.join("\n")}
${text(MARGIN, 818, tech, { size: 22, weight: 600, fill: "#dce8f2" })}
${text(MARGIN, 856, credit, { size: 21, fill: "#a9bbcc" })}
</svg>`;
}

/** Drawn again after it was published: see `orbit-dossiers.ts`. */
const FILE_NAMES = { "alzahaby-loyalty-app": "system-map-2.webp" };

await Promise.all(
  Object.entries(PICTURES).map(([slug, picture]) =>
    sharp(Buffer.from(draw(picture)), { density: 72 * SCALE })
      .webp({ quality: 92, smartSubsample: true })
      .toFile(path.join(ROOT, "public/portfolio/projects", slug, FILE_NAMES[slug] ?? "system-map.webp")),
  ),
);
console.log(`Drew ${Object.keys(PICTURES).length} pictures.`);
