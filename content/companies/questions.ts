// Reported interview questions per company (session 11, researched 2026-12-01; notes in research_notes/company-questions).
// Each entry points at a portal page: a design question id (HLD, LLD, AI), a LeetCode number ("lc1249") or a company
// coding problem ("c-..."). Labels say how much to trust it:
//   reported: a candidate's own account (LeetCode Discuss, Glassdoor, Medium, Blind, interview-experience sites)
//   prep:     a prep site's aggregated list ("most commonly asked"), built from candidate reports but not one account
//   official: the company's own material
// The LeetCode company-tag lists (how often and how recently) are separate: content/companies/lc.json.

export type QLabel = "reported" | "prep" | "official";
export interface CoQ {
  ref: string; // design id, "lc<number>" or "c-<id>"
  as?: string; // how the company phrased it, when it differs from the portal title
  label: QLabel;
  when?: string; // when it was reported, e.g. "2025", "Nov 2025"
  level?: string; // e.g. "L5", "SDE-2"
  src: string[];
}
export interface CoBank { hld?: CoQ[]; lld?: CoQ[]; ai?: CoQ[]; code?: CoQ[] }

const HI = (co: string, lvl: string) => `https://www.hellointerview.com/guides/${co}/${lvl}`;
const q = (ref: string, label: QLabel, src: string | string[], extra: Partial<CoQ> = {}): CoQ => ({ ref, label, src: Array.isArray(src) ? src : [src], ...extra });
const p = (ref: string, src: string | string[], extra: Partial<CoQ> = {}) => q(ref, "prep", src, extra);
const r = (ref: string, src: string | string[], extra: Partial<CoQ> = {}) => q(ref, "reported", src, extra);

const AMZ = ["https://leetcode.com/discuss/post/6403370/amazon-sde-2-interview-experience-by-ano-d6hk/", "https://leetcode.com/discuss/post/6706138/amazon-sde-ii-final-loop-experience-by-a-svnh/", "https://medium.com/@harinera3691/amazon-sde-ii-interview-experience-2025-usa-8b6d8c8abc14", "https://medium.com/@saiteja.dasari123/interview-experience-sde-2-at-amazon-accepted-offer-57655fab76b8"];
const META = ["https://roundz.substack.com/p/interview-experience-53-meta-software-engineer-e5", "https://www.interviewskool.com/blog/meta-e5-interview-questions", "https://igotanoffer.com/en/advice/meta-e5-interview"];
const MSFT = ["https://leetcode.com/discuss/post/7541629/interview-experience-microsoft-sde-2l61-qvanx/", "https://leetcode.com/discuss/post/7545165/microsoft-sde-2-l6162-interview-experien-e5q7/", "https://medium.com/@imran2018wahid/microsoft-sde-2-interview-experience-40fb0a4f41c0", "https://interviewexperiences.in/experience/microsoft/microsoft-interview-experience-for-l61-sse-sde2"];
const UBER = ["https://roundz.substack.com/p/interview-experience-65-uber-sde2-l4", "https://roundz.substack.com/p/interview-experience-169-uber-sde2", "https://interviewexperiences.in/experience/uber/uber-l4sde-2-interview-experience"];
const INTU = ["https://roundz.substack.com/p/interview-experience-80-intuit-software-development-engineer-sde2", "https://medium.com/@garg22neha1999/intuit-software-engineer-2-interview-experience-2025-complete-round-by-round-breakdown-36a126d29e1b"];
const WMT = ["https://www.glassdoor.co.in/Interview/Walmart-Global-Tech-Interview-E3293060-RVW89830168.htm", "https://www.glassdoor.com.au/Interview/Walmart-Global-Tech-Interview-E3293060-RVW96900955.htm", "https://www.glassdoor.com/Interview/Walmart-Global-Tech-Interview-E3293060-RVW86666962.htm"];
const RZP = ["https://leetcode.com/discuss/post/6180241/", "https://leetcode.com/discuss/post/6179716/razorpay-sse-bangalore-dec-2024-intervie-37t5/"];
const RZPG = ["https://www.glassdoor.com/Interview/Razorpay-Interview-E1146550-RVW86702348.htm", "https://www.glassdoor.com/Interview/Razorpay-Interview-E1146550-RVW85483249.htm", "https://www.glassdoor.ca/Interview/Razorpay-Interview-E1146550-RVW87144782.htm"];
const PHP = ["https://leetcode.com/discuss/post/8547106/phonepe-sde-2-backend-interview-experien-vcqt/", "https://roundz.substack.com/p/interview-experience-130-phonepe-sde2", "https://roundz.substack.com/p/interview-experience-174-phonepe-sde2", "https://leetcode.com/discuss/post/5241117/phonepe-machine-coding-round-sde-2-by-an-qzr7/", "https://leetcode.com/discuss/post/8538192/phonepe-backend-3-5-years-interview-expe-lrdd/"];
const OPT = "https://www.glassdoor.co.in/Interview/Optiver-New-Grad-Software-Engineer-Interview-Questions-EI_IE243355.0,7_KO8,34.htm";
const DI = "https://www.datainterview.com/blog/ml-system-design-interview-questions";
const G4 = "https://www.hellointerview.com/guides/google", G5 = HI("google", "l5"), G6 = HI("google", "l6");
const M4 = HI("meta", "e4"), M5 = HI("meta", "e5"), M6 = HI("meta", "e6");
const A4 = HI("amazon", "l4"), A5 = HI("amazon", "l5"), A6 = HI("amazon", "l6");
const MS = HI("microsoft", "senior"), OA4 = HI("openai", "l4"), OA5 = HI("openai", "l5");
const AN = HI("anthropic", "swe"), ANS = HI("anthropic", "senior"), AB8 = HI("airbnb", "g8"), AB9 = HI("airbnb", "g9");

export const CO_QS: Record<string, CoBank> = {
  google: {
    hld: [
      p("d-denylist", [G5, G6], { as: "Design a distributed blocking / denylist system", level: "L5–L6" }),
      p("d-distributed-cache", [G5, G6], { level: "L5–L6" }),
      p("d-metrics", [G5, G6], { as: "Design a global VM monitoring system / server health monitoring", level: "L5–L6" }),
      p("d-trending", [G5, G6], { as: "Design a trending hashtags system", level: "L5–L6" }),
      p("d-ticketing", [G5, G6], { level: "L5–L6" }),
      p("d-url-shortener", "https://codemia.io/guides/google-software-engineer", { as: "Global URL shortener", level: "L5" }),
      p("d-rate-limiter", "https://codemia.io/guides/google-software-engineer", { level: "L5" }),
      p("d-web-crawler", "https://codemia.io/guides/google-software-engineer", { level: "L5" }),
      p("d-collab-docs", "https://codemia.io/guides/google-software-engineer", { level: "L5" }),
      p("d-notification", "https://codemia.io/guides/google-software-engineer", { level: "L5" }),
    ],
    lld: [
      r("d-lld-lru-concurrent", "https://leetcode.com/discuss/post/8301524/", { as: "Implementation-heavy design round, LRU/LFU-flavoured (a fourth L4 round)", level: "L4", when: "May 2026" }),
    ],
    ai: [
      r("d-ml-video-dedup", "https://www.glassdoor.com/Interview/Google-Interview-E9079-RVW99067114.htm", { as: "Detect copyright violations on YouTube", level: "MLE" }),
      r("d-ml-indoor-nav", "https://www.glassdoor.com/Interview/Google-Interview-E9079-RVW101850421.htm", { as: "An app that helps blind people navigate an indoor space", level: "MLE" }),
      r("d-gen-chat-assistant", "https://www.glassdoor.com/Interview/Google-Interview-E9079-RVW101850421.htm", { as: "A generative-AI system design question", level: "MLE" }),
    ],
    code: [
      p("lc56", [G4, G5, G6]), p("lc1254", [G5, G6]), p("lc269", G6), p("lc359", G5, { as: "Logger rate limiter" }), p("lc2475", G4), p("lc755", G4),
      p("c-http-route-matching", [G4, G6]), p("c-car-rental-assignment", [G5, G6]), p("c-template-substitution", G5), p("c-count-tree-islands", G4),
    ],
  },
  amazon: {
    hld: [
      p("d-lockers", [A5, A6], { as: "Design Amazon Lockers", level: "L5–L6" }),
      p("d-url-shortener", A6, { level: "L6" }), p("d-collab-docs", A6, { level: "L6" }), p("d-ticketing", A6, { level: "L6" }), p("d-chat", A6, { level: "L6" }),
      p("d-ride-hailing", A5, { level: "L5" }), p("d-youtube", A5, { level: "L5" }), p("d-notification", A5, { level: "L5" }),
      p("d-parking-reservation", A5, { as: "Design a parking lot management and rental system", level: "L5" }),
      r("d-brokerage", AMZ, { as: "A stock-trading app that must survive heavy traffic", level: "SDE-2", when: "2025" }),
      r("d-ad-serving", AMZ, { as: "Amazon Ads server", level: "SDE-2", when: "May 2025" }),
      r("d-device-sync", AMZ, { as: "Sync configuration from an old device to a new one", level: "SDE-2", when: "Feb 2025" }),
    ],
    lld: [
      p("d-lld-find-command", [A4, A5, A6], { as: "Design a Linux find command API" }),
      p("d-lld-parking-lot", [A4, A5, A6]), p("d-lld-pizza-billing", [A4, A5, A6], { as: "Design a pizza billing system" }),
      p("d-lld-package-manager", [A4, A6], { as: "Design a package system with dependencies" }),
      p("d-lld-battleship", A4), p("d-lld-amazon-locker", A5, { as: "Design and implement the Amazon Locker system" }),
      p("d-lld-music-player", A5, { as: "Design Amazon Music" }), p("d-lld-splitwise", A6),
      r("d-lld-qa-site", AMZ, { as: "Design Stack Overflow in 30 minutes", level: "SDE-2", when: "2025" }),
      r("d-lld-meeting-scheduler", AMZ, { as: "Meeting and room reservation system", level: "SDE-2" }),
    ],
    ai: [
      r("d-gen-agentic-recs", "https://www.glassdoor.co.uk/Interview/Amazon-Interview-E6036-RVW102987402.htm", { as: "Design an agentic recommendation system", level: "Applied Scientist II", when: "2026" }),
      r("d-gen-coding-assistant", "https://www.glassdoor.co.uk/Interview/Amazon-Interview-E6036-RVW102987402.htm", { as: "Design a GitHub Copilot agent", level: "Senior Applied Scientist" }),
      r("d-ml-harmful-content", "https://www.glassdoor.co.uk/Interview/Amazon-Interview-E6036-RVW102987402.htm", { as: "Design an ML algorithm to classify tweets (older report)" }),
      p("d-ml-search-ranking", "https://www.datainterview.com/blog/ml-system-design-interview-questions", { as: "Product search ranking" }),
    ],
    code: [p("lc56", A4), p("lc3413", [A4, A5]), p("lc253", A4), p("lc146", A5), p("lc207", [A5, A6]), p("lc1482", A6), p("lc230", A6), p("lc347", A6)],
  },
  meta: {
    hld: [
      p("d-online-judge", [M4, M5, M6], { as: "Design LeetCode" }), p("d-ticketing", [M4, M5, M6]), p("d-ad-click", [M4, M5, M6]),
      p("d-leaderboard", [M4, M5, M6], { as: "Design an online game leaderboard" }), p("d-trending", [M5], { as: "Design a top-K system" }),
      p("d-news-feed", [M4, M6], { as: "Design Instagram" }), p("d-chat", M6),
      p("d-live-auction", [M4, M5, M6], { as: "Design an Instagram auction system (product architecture)" }),
      p("d-price-tracker", [M4, M5], { as: "Design a price-drop tracker like CamelCamelCamel (product architecture)" }),
      p("d-online-chess", M6, { as: "Design online chess (product architecture)" }),
      r("d-load-balancer", "https://roundz.substack.com/p/interview-experience-53-meta-software-engineer-e5", { as: "Deep dive: design a load balancer", level: "E5" }),
      r("d-drive", "https://roundz.substack.com/p/interview-experience-53-meta-software-engineer-e5", { as: "A mobile client library that downloads media files (product design)", level: "E5" }),
      r("d-comments", META, { as: "Comments for a social app at high scale", level: "E5" }),
      r("d-metrics", META, { as: "A metrics system storing millions of client metrics with a dashboard" }),
    ],
    ai: [
      r("d-ml-video-recs", "https://www.glassdoor.com/Interview/Meta-Interview-E40772-RVW99251955.htm", { as: "A recommender system for Instagram", level: "MLE" }),
      r("d-ml-feed", "https://www.1point3acres.com/interview/company/meta/machine-learning-engineer", { as: "News feed ranking", level: "MLE" }),
      r("d-ml-feature-store", "https://www.glassdoor.com/Interview/Meta-Interview-E40772-RVW99251955.htm", { as: "Design a feature store for an ML system", level: "MLE" }),
      r("d-ml-scene-text", "https://www.glassdoor.com/Interview/Meta-Interview-E40772-RVW99251955.htm", { as: "Extract semi-structured text such as street signs and licence plates from photos", level: "Senior MLE" }),
      p("d-ml-video-recs", DI, { as: "Instagram Reels recommendations" }),
    ],
    code: [p("lc1249", [M4, M5, M6]), p("lc227", [M4, M5, M6]), p("lc314", [M4, M5, M6]), p("lc236", [M4, M6]), p("lc680", M4), p("lc215", M5), p("lc408", M5), p("lc528", M6)],
  },
  microsoft: {
    hld: [
      p("d-rate-limiter", MS), p("d-distributed-cache", MS), p("d-presence", MS, { as: "Design a presence service API" }), p("d-chat", MS), p("d-trending", MS, { as: "Design a top-K system" }),
      r("d-url-shortener", MSFT, { as: "URL shortener with ID generation and multi-region", level: "SDE-2 (61)" }),
      r("d-kv-store", MSFT, { as: "Distributed key-value store", level: "SDE-2" }),
      r("d-lld-flight-booking", MSFT, { as: "Flight booking system", level: "SDE-2" }),
    ],
    lld: [
      r("d-lld-parking-lot", MSFT, { level: "SDE-2" }),
      r("d-lld-vending-machine", MSFT, { level: "SDE-2" }),
      r("d-lld-music-player", MSFT, { as: "A music app like Spotify (pseudocode)", level: "SDE-2" }),
      r("d-lld-snake-ladder", MSFT, { level: "SDE-2" }),
      r("d-lld-leave-manager", MSFT, { as: "Leave manager application", level: "SDE-2" }),
    ],
    code: [p("lc146", MS), p("lc273", MS), p("lc297", MS), p("lc2858", MS), p("lc88", MS)],
  },
  apple: {
    hld: [
      p("d-device-sync", ["https://www.onsites.fyi/blog/article/apple-ict4-software-engineer-interview-questions", "https://www.onsites.fyi/blog/article/apple-ict3-software-engineer-interview-questions"], { as: "Universal Clipboard / globally consistent Keychain sync / AirDrop-style transfer", level: "ICT3–ICT4" }),
    ],
  },
  netflix: {
    hld: [
      r("d-url-shortener", "https://www.glassdoor.com/Interview/Netflix-Senior-Software-Engineer-Interview-Questions-EI_IE11891.0,7_KO8,32.htm", { level: "Senior" }),
      p("d-drm-license", "https://getsdeready.com/netflix-interview-questions-2025-coding-design/", { as: "Playback licensing service, 99.99% available" }),
      p("d-youtube", "https://getsdeready.com/netflix-interview-questions-2025-coding-design/", { as: "Handle traffic spikes when a popular show is released" }),
      p("d-ab-testing", "https://getsdeready.com/netflix-interview-questions-2025-coding-design/", { as: "A real-time A/B experimentation platform" }),
      p("d-notification", "https://getsdeready.com/netflix-interview-questions-2025-coding-design/", { as: "Push notification fan-out" }),
      r("d-realtime-dashboard", "https://www.aced.io/experiences/netflix-senior-software-engineer-interview-de66d8", { as: "A real unsolved team problem, discussed like a product manager (full-stack)", level: "Senior" }),
    ],
    lld: [p("d-lld-resilient-client", "https://getsdeready.com/netflix-interview-questions-2025-coding-design/", { as: "Circuit breaker library" })],
    ai: [p("d-ml-video-recs", DI, { as: "Netflix movie recommendations" })],
  },
  uber: {
    hld: [
      r("d-chat", UBER, { as: "Design Facebook Messenger", level: "SDE-2" }),
      r("d-splitwise-hld", "https://leetcode.com/discuss/post/7672800/interview-experience-sde2-uber-nov-2025-v0b3r/", { as: "Design Splitwise (HLD)", level: "SDE-2", when: "Nov 2025" }),
      r("d-order-management", UBER, { as: "Order processing with top-K items; partition rebalancing", level: "SDE-2" }),
    ],
    lld: [
      r("d-lld-file-system", "https://interviewexperiences.in/experience/uber/interview-experience-sde2-uber-nov-2025", { as: "Linux file system commands: mkdir, cd, ls, pwd (machine coding)", level: "SDE-2", when: "Nov 2025" }),
      r("d-lld-task-scheduler-lld", UBER, { as: "A concurrency-based machine-coding task", level: "SDE-2" }),
      p("d-lld-ride-matching", "https://interviewexperiences.in/company/uber"),
    ],
    ai: [
      r("d-ml-eta", "https://www.1point3acres.com/interview/thread/1102704", { as: "Real-time updates to the remaining ETA of every driver in a grid", level: "MLE" }),
      r("d-ml-event-recs", "https://www.glassdoor.com/Interview/Uber-Interview-E575263-RVW100743825.htm", { as: "Restaurant recommendations for Uber Eats", level: "MLE", when: "Oct 2025" }),
      p("d-ml-surge-pricing", "https://prachub.com/interview-guide/uber-machine-learning-engineer-interview-questions-guide-2026", { as: "An ML system for real-time surge pricing prediction" }),
      p("d-ml-fraud", "https://prachub.com/interview-guide/uber-machine-learning-engineer-interview-questions-guide-2026", { as: "Fraud detection for fake driver accounts" }),
    ],
  },
  adobe: {
    hld: [
      r("d-typeahead", "https://interviewexperiences.in/experience/adobe/adobe-interview-experience-mts-2", { as: "Autocomplete search with top-K predictions", level: "MTS-2", when: "Nov 2025" }),
      r("d-config-service", "https://interviewexperiences.in/experience/adobe/adobe-interview-experience-mts-2", { as: "Configuration management service", level: "MTS-2", when: "Nov 2025" }),
      r("d-realtime-dashboard", "https://leetcode.com/discuss/post/6938276/adobe-mts-2-interview-experience-fe-by-a-5h33/", { as: "Content management dashboard with real-time updates and access control (frontend)", level: "MTS-2 FE", when: "2025" }),
    ],
    lld: [
      r("d-lld-notification", "https://leetcode.com/discuss/interview-experience/6789642/", { as: "LLD of a notification service", level: "MTS-2", when: "May 2025" }),
      r("d-lld-file-system", "https://leetcode.com/discuss/post/6805427/", { as: "Design the Acrobat desktop file system", level: "MTS-2", when: "Jun 2025" }),
      r("d-lld-file-system", "https://interviewexperiences.in/experience/adobe/adobe-interview-experience-mts-2", { as: "Linux file system commands in Java", level: "MTS-2", when: "Nov 2025" }),
    ],
  },
  intuit: {
    hld: [
      r("d-authz", INTU, { as: "Role-based access control system", level: "SDE-2" }),
      r("d-notification", INTU, { as: "Notification management system (HLD + LLD)", level: "SWE-2", when: "2025" }),
    ],
    lld: [r("d-lld-music-player", INTU, { as: "Music management system (machine coding)", level: "SWE-2", when: "2025" })],
  },
  goldman: {
    hld: [
      r("d-news-feed", "https://leetcode.com/discuss/post/7239858/goldman-sachs-interview-experience-assoc-btc7/", { as: "A Twitter clone: queues, caching, Kafka, scaling", level: "Associate", when: "mid-2025" }),
      r("d-url-shortener", "https://medium.com/@amanchowdhuryaa/goldman-sachs-recent-interview-experiences-consolidated-0cdc61f7cbde", { as: "TinyURL", level: "Associate (London)" }),
      r("d-rate-limiter", "https://medium.com/@amanchowdhuryaa/goldman-sachs-recent-interview-experiences-consolidated-0cdc61f7cbde", { level: "Associate" }),
      p("d-flash-sale", "https://spacecomplexity.ai/blog/goldman-sachs-software-engineer-interview", { as: "A flash-sale backend" }),
      p("d-price-alerts", "https://spacecomplexity.ai/blog/goldman-sachs-software-engineer-interview", { as: "A real-time alerting system for trading signals" }),
      p("d-trade-feed", "https://spacecomplexity.ai/blog/goldman-sachs-software-engineer-interview", { as: "A simple event pipeline" }),
    ],
  },
  "morgan-stanley": {
    hld: [r("d-rate-limiter", "https://interviewexperiences.in/company/morgan-stanley", { level: "SDE (Bengaluru)" })],
    lld: [r("d-lld-parking-lot", "https://www.jointaro.com/interviews/companies/morgan-stanley/experiences/software-engineer-bengaluru-september-10-2025-no-offer-positive-bbe6c866/", { as: "Design a parking lot (round 2)", level: "SE (Bengaluru)", when: "2025" })],
    code: [r("lc146", "https://www.glassdoor.co.in/Interview/Morgan-Stanley-Software-Engineer-Interview-Questions-EI_IE2282.0,14_KO15,32.htm", { as: "LRU cache" })],
  },
  deshaw: {
    hld: [
      p("d-trade-feed", "https://spacecomplexity.ai/blog/de-shaw-system-design-interview", { as: "How trade messages travel from producers to consumers without loss, in order, with replay" }),
      p("d-lld-qa-site", "https://spacecomplexity.ai/blog/de-shaw-system-design-interview", { as: "Stack Overflow (caching, search, schema)" }),
      p("d-chat", "https://crackthatoffer.com/companies/de-shaw", { as: "Chat" }), p("d-job-scheduler", "https://crackthatoffer.com/companies/de-shaw"),
    ],
    lld: [
      p("d-lld-parking-lot", "https://crackthatoffer.com/companies/de-shaw"), p("d-lld-air-traffic", "https://crackthatoffer.com/companies/de-shaw", { as: "Air traffic control" }),
      r("d-lld-shell", "https://www.glassdoor.com/Interview/D-E-Shaw-India-Interview-Questions-E351722.htm?filter.jobTitleExact=Software+Development+Engineer+%28SDE%29#InterviewReview_96643839", { as: "Design a zsh-like shell using system calls; design a singleton class", level: "SDE (India)" }),
    ],
    code: [r("lc380", "https://www.geeksforgeeks.org/interview-experiences/de-shaw-interview-experience-sde-internship/", { as: "Add, delete, search and get-random in O(1)", level: "Intern" })],
  },
  nvidia: {
    hld: [r("d-ride-hailing", "https://www.glassdoor.com/Interview/NVIDIA-Interview-E7633-RVW95747873.htm", { as: "An Uber-style system", when: "Apr 2025" })],
    ai: [r("d-ml-hw-failure", "https://www.glassdoor.com/Interview/NVIDIA-Interview-E7633-RVW95747873.htm", { as: "A real-time predictor for GPU server failures (final round)", when: "Apr 2025 (Taipei)" })],
  },
  linkedin: {
    hld: [
      r("d-typeahead", "https://www.glassdoor.co.in/Interview/LinkedIn-Interview-E34865-RVW104411233.htm", { as: "Typeahead (autocomplete)" }),
      r("d-notification", "https://www.glassdoor.co.in/Interview/LinkedIn-Interview-E34865-RVW104411233.htm", { as: "Notification delivery service" }),
      r("d-trending", "https://www.glassdoor.co.in/Interview/LinkedIn-Interview-E34865-RVW104411233.htm", { as: "Trending posts for the last 10 minutes, 1 hour and 24 hours" }),
    ],
    ai: [p("d-ml-pymk", DI, { as: "People you may know" }), p("d-ml-job-recs", DI, { as: "Job search / job recommendations" }), p("d-ml-feed", "https://www.educative.io/blog/meta-ml-system-design-interview", { as: "LinkedIn feed ranking" })],
  },
  salesforce: {
    hld: [
      r("d-ticketing", "https://www.glassdoor.com/Interview/Salesforce-Interview-E11159-RVW104471388.htm", { as: "A booking problem (HLD round)", level: "MTS", when: "Oct 2025" }),
      r("d-quick-commerce", "https://www.glassdoor.co.in/Interview/Salesforce-Interview-E11159-RVW97672101.htm", { as: "Quick-commerce app" }),
      r("d-order-management", "https://leetcode.com/discuss/post/8461169/salesforce-mts-interview-experience-aug-uxjdp/", { as: "Saga pattern and non-functional requirements (hiring manager round)", level: "MTS", when: "Aug 2026" }),
    ],
    lld: [
      r("d-lld-task-scheduler-lld", "https://leetcode.com/discuss/post/6857467/salesforce-interview-experience-lmts-apr-a9rw/", { as: "Job scheduler LLD: creation, persistence, dispatching", level: "LMTS", when: "Apr 2025" }),
      r("d-lld-snake-ladder", "https://leetcode.com/discuss/post/8508596/salesforce-mts-interview-experience-indi-dcdb/", { as: "Ludo class design", level: "MTS", when: "Aug 2026" }),
      r("d-lld-parking-lot", "https://www.glassdoor.co.in/Interview/Salesforce-Interview-E11159-RVW97672101.htm", { as: "Car parking system (LLD + HLD)" }),
      r("d-lld-movie-booking", "https://www.glassdoor.co.in/Interview/Salesforce-Interview-E11159-RVW97672101.htm", { as: "BookMyShow-style design" }),
    ],
  },
  oracle: {
    hld: [r("d-ticketing", "https://www.glassdoor.com/Interview/Oracle-Interview-E1737-RVW95705891.htm", { as: "Design IRCTC (older report)", level: "IC3" }), r("d-lld-train-reservation", "https://www.glassdoor.com/Interview/Oracle-Interview-E1737-RVW95705891.htm", { as: "Design IRCTC (train seat booking)", level: "IC3" })],
  },
  atlassian: {
    hld: [
      r("d-rate-limiter", ["https://leetcode.com/discuss/post/8585621/atlassian-backend-engineer-ii-interview-uqrkz/", "https://leetcode.com/discuss/interview-experience/5185865/"], { as: "Rate limiter: an object-oriented single-client limiter, then placement, config storage and algorithms", level: "Backend II / P50" }),
      r("d-web-crawler", "https://leetcode.com/discuss/post/8293408/atlassian-interview-experience-p50p40-by-21ky/", { as: "Web crawler (hired at P40)", level: "P50/P40" }),
      r("d-tagging", "https://www.glassdoor.co.in/Interview/Atlassian-Interview-E115699-RVW54848225.htm", { as: "Let Atlassian apply tags to content across its products" }),
      r("d-url-shortener", "https://www.glassdoor.com.au/Interview/Atlassian-Interview-E115699-RVW76963219.htm"),
    ],
    lld: [r("d-lld-rate-limiter-lld", "https://leetcode.com/discuss/post/8585621/atlassian-backend-engineer-ii-interview-uqrkz/", { as: "Sliding-window or token-bucket limiter in code" })],
  },
  walmart: {
    hld: [
      r("d-news-feed", WMT, { as: "Twitter, read-heavy across regions; Instagram feed" }),
      r("d-payment", WMT, { as: "E-commerce payment system" }),
    ],
    lld: [
      r("d-lld-board-game", WMT, { as: "Validate a tic-tac-toe board", level: "SDE-3", when: "Dec 2024" }),
      r("d-lld-lru-concurrent", WMT, { as: "LFU cache" }),
    ],
    ai: [r("d-ml-video-recs", "https://leetcode.com/discuss/post/7008972/", { as: "YouTube ranking system", level: "SSE" })],
  },
  rubrik: {
    hld: [
      r("d-social-graph", "https://leetcode.com/discuss/post/6730864/", { as: "LinkedIn connections: how many degrees apart are two users", level: "L4", when: "2025" }),
      r("d-order-management", "https://www.1point3acres.com/interview/thread/1097042", { as: "Distributed checkout system", level: "SDE-2" }),
    ],
    lld: [
      r("d-lld-virtual-memory", "https://leetcode.com/discuss/interview-experience/6794886", { as: "A logical memory unit: the CPU requests pages, misses fall back to physical memory (concurrency)", level: "G5" }),
      r("d-lld-parking-lot", "https://www.1point3acres.com/interview/thread/1097042", { as: "Thread-safe parking lot", level: "SDE-2" }),
      r("d-lld-kv-transactions", "https://www.1point3acres.com/interview/thread/1097042", { as: "Many readers and writers on a shared resource (system coding)" }),
    ],
  },
  rippling: {
    hld: [
      r("d-ad-click", "https://roundz.substack.com/p/interview-experience-154-rippling-sde", { as: "A roll-up aggregation system for events" }),
      r("d-metrics", "https://www.1point3acres.com/interview/thread/1158885", { as: "Metrics monitoring for an internal dashboard" }),
      r("d-log-aggregation", "https://www.1point3acres.com/interview/thread/1158885", { as: "Log aggregation for real-time events with enrichment" }),
    ],
  },
  stripe: {
    hld: [
      p("d-webhooks", ["https://igotanoffer.com/en/advice/stripe-software-engineer-interview", "https://interviewing.io/stripe-interview-questions"], { as: "Webhook delivery with retries, deduplication and failure logging" }),
      p("d-rate-limiter", "https://interviewing.io/stripe-interview-questions", { as: "Detect and enforce API rate limits" }),
      p("d-payment", "https://igotanoffer.com/en/advice/stripe-software-engineer-interview", { as: "Payment processing with idempotency (no duplicate charges)" }),
      r("d-subscriptions", "https://www.linkjob.ai/interview-questions/stripe-interview-questions/", { as: "A recurring-payments scheduler" }),
      r("d-wallet-ledger", "https://www.linkjob.ai/interview-questions/stripe-interview-questions/", { as: "A running balance of payments per vendor; invoice notifications" }),
    ],
  },
  databricks: {
    hld: [
      p("d-dfs", "https://www.aced.io/blog/databricks-system-design-interview", { as: "A distributed file system" }),
      p("d-embedded-kv", "https://prachub.com/companies/databricks/categories/system-design", { as: "A durable single-node key-value store that survives crashes" }),
      p("d-rate-limiter", "https://prachub.com/companies/databricks/categories/system-design", { as: "Distributed sliding-window rate limiter" }),
      p("d-order-management", "https://prachub.com/companies/databricks/categories/system-design", { as: "Online bookstore: write the order and publish to a queue without losing either" }),
      p("d-metrics", "https://www.aced.io/blog/databricks-system-design-interview", { as: "Metrics ingestion and aggregation" }),
    ],
    lld: [p("d-lld-task-scheduler-lld", "https://www.aced.io/blog/databricks-system-design-interview", { as: "Producer/consumer system with a thread pool" })],
  },
  airbnb: {
    hld: [
      p("d-stay-booking", [AB8, AB9], { as: "Design a reservation system for Airbnb" }), p("d-chat", [AB8, AB9]), p("d-job-scheduler", [AB8, AB9]),
      p("d-notification", [AB8, AB9]), p("d-support-platform", AB8, { as: "Design a customer support platform" }), p("d-waitlist", AB9, { as: "Design a booking waitlist system" }),
    ],
    ai: [p("d-ml-search-ranking", DI, { as: "Airbnb search ranking" })],
    code: [p("lc631", [AB8, AB9], { as: "Design Excel sum formula" }), p("lc721", AB8), p("lc1298", AB9), p("lc1235", AB9), p("c-query-string-parser", [AB8, AB9]), p("c-kv-ttl", AB8)],
  },
  coinbase: {
    hld: [
      q("d-news-feed", "official", "https://www.coinbase.com/blog/how-coinbase-interviews-for-engineering-roles", { as: "Coinbase's own example: design a Twitter feed" }),
      r("d-order-gateway", "https://www.glassdoor.co.in/Interview/Coinbase-Interview-E779622-RVW95945035.htm", { as: "A low-latency, large-scale financial system (crypto abstracted away)", level: "Staff", when: "Oct 2025" }),
      r("d-big-table-viewer", "https://www.glassdoor.com/Interview/Coinbase-Interview-E779622-RVW95021417.htm", { as: "Fetch millions of database records and show them in a UI", level: "SDE II" }),
      p("d-wallet-ledger", "https://www.tryexponent.com/guides/coinbase-software-engineer-interview", { as: "A cryptocurrency wallet" }),
      p("d-brokerage", "https://www.tryexponent.com/guides/coinbase-software-engineer-interview", { as: "A trading platform like Robinhood" }),
      p("d-stock-exchange", "https://www.tryexponent.com/guides/coinbase-software-engineer-interview"),
    ],
  },
  openai: {
    hld: [p("d-payment", [OA4, OA5]), p("d-online-chess", [OA4, OA5]), p("d-ci-cd", [OA4, OA5], { as: "Design GitHub Actions" }), p("d-chat", [OA4, OA5], { as: "Design Slack" })],
    ai: [p("d-gen-chat-assistant", [OA4, OA5], { as: "Design ChatGPT" })],
    code: [p("c-kv-serialize", [OA4, OA5]), p("c-credit-tracker", [OA4, OA5]), p("c-follow-graph-snapshots", [OA4, OA5]), p("c-mini-sql", OA5)],
  },
  anthropic: {
    hld: [p("d-chat", [AN, ANS]), p("d-model-distribution", ANS, { as: "Design a large model file distribution system" })],
    ai: [p("d-gen-batch-inference", ANS, { as: "Batched model runs" }), p("d-gen-prompt-playground", ANS, { as: "Design a prompt playground" }), p("d-gen-chat-analytics", ANS, { as: "An analytics dashboard for an AI chat app" })],
    code: [p("lc1242", [AN, ANS], { as: "Web crawler, multithreaded" }), p("lc609", [AN, ANS], { as: "Find duplicated files" }), p("c-mini-sql", ANS)],
  },
  flipkart: {
    hld: [
      r("d-support-platform", "https://leetcode.com/discuss/post/7560534/", { as: "Customer care issue resolution system (schema had to be extensible)", level: "SDE-2", when: "Jul 2025" }),
      r("d-calendar", "https://interviewrecap.com/experiences/flipkart-software-development-engineer-2-interview-experience-mbrgxgma-dg", { as: "Conference room booking (HLD)", level: "SDE-2" }),
    ],
    lld: [
      r("d-lld-flight-booking", "https://medium.com/@shbhggrwl/%EF%B8%8F-machine-coding-round-flipkart-sde-ii-interview-f8b9475330c4", { as: "Flight booking: cheapest and fewest-hop routes, meal filter (machine coding)", level: "SDE-2", when: "Apr 2025" }),
      r("d-lld-meeting-scheduler", "https://leetcode.com/discuss/post/7560534/", { as: "Conference room booking with working code (machine coding)", level: "SDE-2", when: "Jul 2025" }),
      r("d-lld-movie-booking", "https://interviewrecap.com/experiences/flipkart-software-development-engineer-2-interview-experience-mbrgxgma-dg", { as: "Event / show ticket booking (machine coding)", level: "SDE-2", when: "Jun 2025" }),
      r("d-lld-food-ordering", "https://interviewexperiences.in/company/flipkart/sde-2", { as: "FoodKart: an in-memory food ordering system", level: "SDE-2" }),
      r("d-lld-library", "https://interviewexperiences.in/company/flipkart/sde-2", { level: "SDE-2" }),
      r("d-lld-cart-coupons", "https://interviewexperiences.in/company/flipkart/sde-2", { as: "E-commerce billing system", level: "SDE-2" }),
      r("d-lld-issue-resolution", "https://leetcode.com/discuss/post/7560534/", { as: "Customer issue resolution: requirements, schema, interfaces", level: "SDE-2", when: "Jul 2025" }),
    ],
  },
  phonepe: {
    hld: [
      r("d-quick-commerce", "https://www.glassdoor.co.in/Interview/PhonePe-Interview-E2289138-RVW92916632.htm", { as: "Design a quick-commerce app", when: "Jun 2025" }),
      r("d-news-feed", PHP, { as: "A social network with posts and connections" }),
      r("d-lld-pendency", PHP, { as: "Pendency system" }),
    ],
    lld: [
      r("d-lld-todo", "https://leetcode.com/discuss/post/8547106/phonepe-sde-2-backend-interview-experien-vcqt/", { as: "To-do list app (machine coding)", level: "SDE-2" }),
      r("d-lld-splitwise", PHP, { as: "Splitwise clone (machine coding)" }),
      r("d-lld-product-search", PHP, { as: "Product search for e-commerce (machine coding)" }),
      r("d-lld-battleship", PHP, { as: "Battleship (machine coding)" }),
      r("d-lld-issue-resolution", PHP, { as: "Issue management system (machine coding)" }),
      r("d-lld-notification", PHP, { as: "Notification system (machine coding)" }),
      r("d-lld-train-reservation", PHP, { as: "DB schema for IRCTC-style seat booking" }),
    ],
  },
  razorpay: {
    hld: [
      r("d-notification", RZP, { as: "Notification service handling many kinds of traffic", level: "SSE", when: "Dec 2024" }),
      r("d-subscriptions", RZP, { as: "A subscriptions platform on top of Razorpay payments (recurring billing for a fitness app)", level: "SSE", when: "Dec 2024" }),
      r("d-job-scheduler", RZPG, { as: "Scheduler service: run at a timestamp, then call back" }),
      r("d-quick-commerce", RZPG, { as: "Design Zepto" }),
    ],
    lld: [
      r("d-lld-splitwise", RZPG, { as: "In-memory Splitwise" }),
      r("d-lld-product-search", RZPG, { as: "Survey / document search service in Java" }),
      r("d-lld-atm", "https://medium.com/frontend-army/razorpay-frontend-interview-experience-sde-2-c8281db61ed5", { as: "ATM (LLD with code)" }),
      r("d-lld-ratings", RZPG, { as: "Rating system" }),
    ],
  },
  swiggy: {
    hld: [r("d-lld-train-reservation", "https://leetcode.com/discuss/post/7383296/swiggy-sde-2-backend-interview-experienc-ic7h/", { as: "Train ticket booking (LLD + HLD, 60 minutes)", level: "SDE-2" })],
    lld: [
      r("d-lld-parking-lot", "https://leetcode.com/discuss/post/7383296/swiggy-sde-2-backend-interview-experienc-ic7h/", { level: "SDE-2" }),
      r("d-lld-car-rental", "https://leetcode.com/discuss/interview-experience/6836296", { as: "Vehicle rental system", level: "SDE-2" }),
      r("d-lld-product-search", "https://leetcode.com/discuss/post/7143750/", { as: "Book search (HLD + LLD)", level: "SDE-2 full stack" }),
      r("d-lld-splitwise", "https://leetcode.com/discuss/interview-experience/7278246", { as: "A working Splitwise with UML in 45 minutes", level: "SDE-1", when: "Oct 2025" }),
    ],
  },
  meesho: {
    lld: [
      r("d-lld-cart-coupons", "https://www.naukri.com/code360/interview-experiences/meesho/meesho-interview-experience-off-campus-mar-2025", { as: "Four cart features from scratch in 60 minutes", when: "Mar 2025" }),
      r("d-lld-pub-sub", ["https://www.glassdoor.com/Interview/Meesho-Interview-E1503776-RVW64302769.htm", "https://www.glassdoor.co.in/Interview/Meesho-Interview-E1503776-RVW97360965.htm"], { as: "Facebook message system (machine coding)", level: "SDE-2" }),
    ],
  },
  cred: {
    hld: [r("d-payment", "https://leetcode.com/discuss/post/7463243/sde-2-interview-experience-at-cred-rejec-f9vq/", { as: "Design + LLD round, about 2 hours onsite (problem not named in the post)", level: "SDE-2", when: "Dec 2025" })],
  },
  groww: {
    lld: [r("d-lld-order-matching", "https://leetcode.com/discuss/post/8021077/", { as: "Stock broker with buy/sell order matching and partial fills (machine coding)", level: "SDE-2" }), r("d-lld-splitwise", "https://www.naukri.com/code360/interview-experiences/groww/groww-interview-experience-dec-2021-exp-0-2-years-1513", { as: "Splitwise (2021 report)" })]
  },
  dream11: {
    hld: [r("d-fantasy-sports", "https://www.geeksforgeeks.org/dream11-interview-experience-for-sde-2/amp/", { as: "Lineup notifications sent 30 minutes before a match; leaderboard; digital wallet", level: "SDE-2" }), r("d-leaderboard", "https://www.geeksforgeeks.org/dream11-interview-experience-for-sde-2/amp/", { as: "Dream11 leaderboard" }), r("d-wallet-ledger", "https://www.geeksforgeeks.org/dream11-interview-experience-for-sde-2/amp/", { as: "Dream11 digital wallet" })],
  },
  citadel: {
    hld: [r("d-order-gateway", "https://dev.to/interviewshow-cs/how-we-helped-a-candidate-land-a-citadel-sde-offer-full-interview-breakdown-2026-aam", { as: "A pricing engine (after the matching engine)" }), r("d-stock-exchange", "https://dev.to/interviewshow-cs/how-we-helped-a-candidate-land-a-citadel-sde-offer-full-interview-breakdown-2026-aam", { as: "A real-time order book matching engine, then a pricing engine" })],
  },
  optiver: {
    hld: [r("d-order-gateway", OPT, { as: "A trading system spanning continents with minimal latency" }), r("d-brokerage", OPT, { as: "A simplified single-user brokerage system; TCP, UDP and multicast" })],
    code: [r("c-lazy-heap", OPT, { as: "Min/max heap with lazy deletion; implement a queue from scratch" })],
  },
  tower: { hld: [p("d-trade-feed", "https://www.techinterview.org/post/3233476792/how-tower-research-capital-interviews-engineers/", { as: "A market-data feed handler" })] },
  hrt: { hld: [p("d-order-gateway", "https://www.techinterview.org/companies/hudson-river-trading/?format=md", { as: "A low-latency component (senior)" })] },
};

/** Every company that lists a reference, for "Asked at" chips. */
export function companiesFor(ref: string): string[] {
  return Object.entries(CO_QS).filter(([, b]) => [b.hld, b.lld, b.ai, b.code].some((l) => l?.some((x) => x.ref === ref))).map(([c]) => c);
}
