// Companies with question banks (session 11). Each one lives in an Interview Craft chapter; the 12 named companies
// get a questions page and a recent-experiences page, the others one combined page (some pages cover a group).
// Coding lists come from content/companies/lc.json (LeetCode company tags, built by scripts/company-lc-build.py).

export interface Company {
  id: string;
  name: string;
  chapter: string; // Craft chapter
  guide: string; // the existing Craft page about the company's process
  qpage: string; // page that shows the question bank
  xpage?: string; // separate recent-experiences page (the 12 named companies); otherwise experiences sit on qpage
  ml?: boolean; // hires ML / AI engineers in numbers worth listing ML questions for
}

const C = (id: string, name: string, chapter: string, guide: string, qpage: string, xpage?: string, ml = false): Company => ({ id, name, chapter, guide, qpage, xpage, ml });
const big = (id: string, name: string, chapter: string, guide: string, ml = true) => C(id, name, chapter, guide, `${id}-questions`, `${id}-experiences`, ml);

export const COMPANY_LIST: Company[] = [
  big("google", "Google", "google-loop", "google-process"),
  big("amazon", "Amazon", "craft-amazon", "amazon-process"),
  big("meta", "Meta", "craft-meta", "meta-process"),
  big("microsoft", "Microsoft", "craft-microsoft", "microsoft-process"),
  big("apple", "Apple", "craft-apple", "apple-process"),
  big("netflix", "Netflix", "craft-netflix", "netflix-process"),
  big("uber", "Uber", "craft-uber", "uber-process"),
  big("adobe", "Adobe", "craft-adobe", "adobe-guide"),
  big("intuit", "Intuit", "craft-intuit", "intuit-guide"),
  big("goldman", "Goldman Sachs", "craft-goldman", "goldman-process", false),
  big("morgan-stanley", "Morgan Stanley", "craft-morgan-stanley", "morgan-stanley-process", false),
  big("deshaw", "D. E. Shaw", "craft-deshaw", "deshaw-process", false),
  C("nvidia", "Nvidia", "craft-more-bigtech", "nvidia-guide", "nvidia-questions", undefined, true),
  C("linkedin", "LinkedIn", "craft-more-bigtech", "linkedin-guide", "linkedin-questions", undefined, true),
  C("salesforce", "Salesforce", "craft-more-bigtech", "salesforce-guide", "salesforce-questions"),
  C("oracle", "Oracle", "craft-more-bigtech", "oracle-guide", "oracle-questions"),
  C("atlassian", "Atlassian", "craft-more-bigtech", "atlassian-guide", "atlassian-questions"),
  C("walmart", "Walmart Global Tech", "craft-more-bigtech", "walmart-guide", "walmart-questions"),
  C("qualcomm", "Qualcomm", "craft-more-bigtech", "qualcomm-guide", "qualcomm-questions"),
  C("broadcom", "Broadcom (VMware)", "craft-more-bigtech", "broadcom-guide", "broadcom-questions"),
  C("vmware", "VMware", "craft-more-bigtech", "broadcom-guide", "broadcom-questions"),
  C("crowdstrike", "CrowdStrike", "craft-more-bigtech", "broadcom-guide", "broadcom-questions"),
  C("cisco", "Cisco", "craft-more-bigtech", "broadcom-guide", "broadcom-questions"),
  C("stripe", "Stripe", "craft-product-ai", "stripe-guide", "stripe-questions"),
  C("databricks", "Databricks", "craft-product-ai", "databricks-guide", "databricks-questions", undefined, true),
  C("airbnb", "Airbnb", "craft-product-ai", "airbnb-guide", "airbnb-questions", undefined, true),
  C("coinbase", "Coinbase", "craft-product-ai", "coinbase-guide", "coinbase-questions"),
  C("snowflake", "Snowflake", "craft-product-ai", "snowflake-guide", "snowflake-questions"),
  C("rubrik", "Rubrik", "craft-product-ai", "rubrik-guide", "rubrik-questions"),
  C("rippling", "Rippling", "craft-product-ai", "rippling-guide", "rippling-questions"),
  C("glean", "Glean", "craft-product-ai", "rippling-guide", "rippling-questions", undefined, true),
  C("deepmind", "Google DeepMind", "craft-product-ai", "rippling-guide", "rippling-questions", undefined, true),
  C("postman", "Postman", "craft-product-ai", "rippling-guide", "rippling-questions"),
  C("doordash", "DoorDash", "craft-product-ai", "rippling-guide", "rippling-questions"),
  C("openai", "OpenAI", "craft-product-ai", "openai-guide", "openai-questions", undefined, true),
  C("anthropic", "Anthropic", "craft-product-ai", "anthropic-guide", "anthropic-questions", undefined, true),
  C("flipkart", "Flipkart", "craft-india-product", "flipkart-guide", "flipkart-questions", undefined, true),
  C("phonepe", "PhonePe", "craft-india-product", "phonepe-guide", "phonepe-questions"),
  C("razorpay", "Razorpay", "craft-india-product", "razorpay-guide", "razorpay-questions"),
  C("swiggy", "Swiggy", "craft-india-product", "swiggy-guide", "swiggy-questions"),
  C("zomato", "Zomato (Eternal)", "craft-india-product", "zomato-guide", "zomato-questions"),
  C("meesho", "Meesho", "craft-india-product", "meesho-guide", "meesho-questions"),
  C("cred", "CRED", "craft-india-product", "cred-guide", "cred-questions"),
  C("groww", "Groww", "craft-india-product", "india-startups-guide", "india-startups-questions"),
  C("zepto", "Zepto", "craft-india-product", "india-startups-guide", "india-startups-questions"),
  C("dream11", "Dream11", "craft-india-product", "india-startups-guide", "india-startups-questions"),
  C("juspay", "Juspay", "craft-india-product", "india-startups-guide", "india-startups-questions"),
  C("sarvam", "Sarvam AI", "craft-india-product", "india-ai-labs", "india-ai-labs-questions", undefined, true),
  C("tower", "Tower Research", "craft-trading", "tower-guide", "tower-questions"),
  C("graviton", "Graviton", "craft-trading", "graviton-guide", "graviton-questions"),
  C("quadeye", "Quadeye", "craft-trading", "quadeye-guide", "quadeye-questions"),
  C("citadel", "Citadel / Citadel Securities", "craft-trading", "citadel-guide", "citadel-questions"),
  C("optiver", "Optiver", "craft-trading", "optiver-guide", "optiver-questions"),
  C("jane-street", "Jane Street", "craft-trading", "jane-street-guide", "jane-street-questions"),
  C("hrt", "Hudson River Trading", "craft-trading", "hrt-guide", "hrt-questions"),
  C("two-sigma", "Two Sigma", "craft-trading", "two-sigma-guide", "two-sigma-questions", undefined, true),
  C("imc", "IMC", "craft-trading", "trading-more-firms", "trading-more-questions"),
  C("jump", "Jump Trading", "craft-trading", "trading-more-firms", "trading-more-questions"),
  C("millennium", "Millennium", "craft-trading", "trading-more-firms", "trading-more-questions"),
  C("squarepoint", "Squarepoint", "craft-trading", "trading-more-firms", "trading-more-questions"),
  C("worldquant", "WorldQuant", "craft-trading", "trading-more-firms", "trading-more-questions"),
];
export const companyById = new Map(COMPANY_LIST.map((c) => [c.id, c]));
/** Companies shown on a questions page, in list order. */
export const companiesOnPage = (page: string) => COMPANY_LIST.filter((c) => c.qpage === page);
export const QUESTION_PAGES = new Set(COMPANY_LIST.map((c) => c.qpage));
export const EXPERIENCE_PAGES = new Set(COMPANY_LIST.flatMap((c) => (c.xpage ? [c.xpage] : [])));
