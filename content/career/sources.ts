// Where to find India software roles (req8 feature 10, the user's addition on 2026-12-17): job boards and the careers
// pages of companies that hire software engineers in India. Checked 2026-12-17:
//   - `board`: the company's public Greenhouse, Lever or Ashby board was fetched and listed India software roles in
//     the cities shown (taken from the board's own location names). These feed Up next when you follow the company.
//   - `careers`: the page answered (some big sites block scripts with 403/406/429 but open normally in a browser).
// Companies change their careers sites; the Find jobs tab shows a quiet line when a feed stops answering.

export type CompanyCat = "bigtech" | "india" | "saas" | "finance" | "trading" | "ai";

export const CAT_LABEL: Record<CompanyCat, string> = {
  bigtech: "Big tech", india: "Indian product", saas: "Global SaaS and infra", finance: "Banks and fintech", trading: "Trading firms", ai: "AI labs",
};

export interface CompanySource {
  id: string;
  name: string;
  cat: CompanyCat;
  cities: string[];
  careers: string;              // the careers page, filtered to India or software where the site allows it
  board?: { source: "greenhouse" | "lever" | "ashby"; token: string };
  registry?: string;            // id in content/companies/registry.ts (question bank and interview guide)
}

const C = (id: string, name: string, cat: CompanyCat, cities: string, careers: string, board?: CompanySource["board"], registry?: string): CompanySource =>
  ({ id, name, cat, cities: cities.split("·"), careers, board, registry });
const gh = (token: string) => ({ source: "greenhouse" as const, token });
const lv = (token: string) => ({ source: "lever" as const, token });
const ab = (token: string) => ({ source: "ashby" as const, token });

export const COMPANIES: CompanySource[] = [
  // big tech: own careers sites (open them; no feed)
  C("google", "Google", "bigtech", "Bengaluru·Hyderabad·Pune·Gurugram", "https://www.google.com/about/careers/applications/jobs/results/?location=India&q=software%20engineer", undefined, "google"),
  C("microsoft", "Microsoft", "bigtech", "Bengaluru·Hyderabad·Noida", "https://apply.careers.microsoft.com/careers?query=software%20engineer&location=India", undefined, "microsoft"),
  C("amazon", "Amazon", "bigtech", "Bengaluru·Hyderabad·Chennai·Pune", "https://www.amazon.jobs/en/search?base_query=software+development+engineer&country=IND", undefined, "amazon"),
  C("apple", "Apple", "bigtech", "Hyderabad·Bengaluru", "https://jobs.apple.com/en-in/search?location=india-INDC", undefined, "apple"),
  C("adobe", "Adobe", "bigtech", "Noida·Bengaluru", "https://careers.adobe.com/us/en/search-results?keywords=software%20engineer&location=India", undefined, "adobe"),
  C("salesforce", "Salesforce", "bigtech", "Hyderabad·Bengaluru", "https://careers.salesforce.com/en/jobs/?search=software+engineer&country=India", undefined, "salesforce"),
  C("oracle", "Oracle", "bigtech", "Bengaluru·Hyderabad", "https://careers.oracle.com/en/sites/jobsearch", undefined, "oracle"),
  C("intuit", "Intuit", "bigtech", "Bengaluru", "https://jobs.intuit.com/search-jobs/India", undefined, "intuit"),
  C("atlassian", "Atlassian", "bigtech", "Bengaluru·Remote", "https://www.atlassian.com/company/careers/all-jobs?team=Engineering&location=India", undefined, "atlassian"),
  C("uber", "Uber", "bigtech", "Bengaluru·Hyderabad", "https://www.uber.com/in/en/careers/list/?location=IND-Karnataka-Bangalore&department=Engineering", undefined, "uber"),
  C("linkedin", "LinkedIn", "bigtech", "Bengaluru", "https://careers.linkedin.com/", undefined, "linkedin"),
  C("walmart", "Walmart Global Tech", "bigtech", "Bengaluru·Chennai", "https://careers.walmart.com/results?q=software%20engineer&jobCountry=IN", undefined, "walmart"),
  C("nvidia", "Nvidia", "bigtech", "Bengaluru·Pune·Hyderabad", "https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite?q=India", undefined, "nvidia"),
  C("qualcomm", "Qualcomm", "bigtech", "Hyderabad·Bengaluru·Chennai", "https://careers.qualcomm.com/careers?location=India", undefined, "qualcomm"),
  C("cisco", "Cisco", "bigtech", "Bengaluru", "https://careers.cisco.com/global/en", undefined, "cisco"),
  C("sap", "SAP Labs", "bigtech", "Bengaluru·Gurugram·Pune", "https://jobs.sap.com/search/?q=&locationsearch=India"),
  C("servicenow", "ServiceNow", "bigtech", "Hyderabad", "https://careers.servicenow.com/jobs/?search=&country=India"),
  C("nutanix", "Nutanix", "bigtech", "Bengaluru·Pune", "https://careers.nutanix.com/"),
  C("target", "Target in India", "bigtech", "Bengaluru", "https://india.target.com/careers"),
  C("lowes", "Lowe's India", "bigtech", "Bengaluru", "https://talent.lowes.com/in/en"),
  C("expedia", "Expedia Group", "bigtech", "Gurugram·Bengaluru", "https://careers.expediagroup.com/jobs/?location=India"),
  C("agoda", "Agoda", "bigtech", "Gurugram·Pune", "https://careers.agoda.com/", gh("agoda")),

  // Indian product companies
  C("flipkart", "Flipkart", "india", "Bengaluru", "https://www.flipkartcareers.com/#!/joblist", undefined, "flipkart"),
  C("phonepe", "PhonePe", "india", "Bengaluru·Pune", "https://www.phonepe.com/careers/job-openings/", undefined, "phonepe"),
  C("razorpay", "Razorpay", "india", "Bengaluru", "https://razorpay.com/jobs/", undefined, "razorpay"),
  C("swiggy", "Swiggy", "india", "Bengaluru", "https://careers.swiggy.com/", undefined, "swiggy"),
  C("zomato", "Zomato (Eternal)", "india", "Gurugram", "https://www.eternal.com/careers/", undefined, "zomato"),
  C("meesho", "Meesho", "india", "Bengaluru", "https://meesho.io/jobs", lv("meesho"), "meesho"),
  C("cred", "CRED", "india", "Bengaluru", "https://careers.cred.club/", lv("cred"), "cred"),
  C("groww", "Groww", "india", "Bengaluru", "https://groww.in/careers", gh("groww"), "groww"),
  C("zepto", "Zepto", "india", "Bengaluru·Mumbai", "https://www.zepto.com/careers", undefined, "zepto"),
  C("dream11", "Dream11 (Dream Sports)", "india", "Mumbai·Bengaluru", "https://www.dreamsports.group/careers", undefined, "dream11"),
  C("juspay", "Juspay", "india", "Bengaluru", "https://juspay.io/careers", undefined, "juspay"),
  C("paytm", "Paytm", "india", "Noida·Bengaluru·Gurugram·Mumbai", "https://paytm.com/careers", lv("paytm")),
  C("zerodha", "Zerodha", "india", "Bengaluru", "https://careers.zerodha.com/"),
  C("zeta", "Zeta", "india", "Bengaluru·Hyderabad", "https://jobs.lever.co/zeta", lv("zeta")),
  C("freshworks", "Freshworks", "india", "Chennai·Bengaluru·Hyderabad", "https://www.freshworks.com/company/careers/"),
  C("zoho", "Zoho", "india", "Chennai", "https://www.zoho.com/careers/"),
  C("postman", "Postman", "india", "Bengaluru", "https://www.postman.com/company/careers/", undefined, "postman"),
  C("browserstack", "BrowserStack", "india", "Mumbai·Bengaluru", "https://www.browserstack.com/careers"),
  C("myntra", "Myntra", "india", "Bengaluru", "https://careers.myntra.com/"),
  C("sharechat", "ShareChat", "india", "Bengaluru", "https://sharechat.com/careers"),
  C("inmobi", "InMobi", "india", "Bengaluru", "https://www.inmobi.com/company/careers", gh("inmobi")),
  C("urbancompany", "Urban Company", "india", "Gurugram", "https://careers.urbancompany.com/"),
  C("makemytrip", "MakeMyTrip", "india", "Gurugram·Bengaluru", "https://careers.makemytrip.com/"),
  C("hotstar", "JioHotstar", "india", "Bengaluru·Mumbai", "https://www.hotstar.com/in/careers"),
  C("policybazaar", "Policybazaar", "india", "Gurugram", "https://www.policybazaar.com/careers/"),
  C("tekion", "Tekion", "india", "Bengaluru·Chennai", "https://jobs.ashbyhq.com/tekion", ab("tekion")),
  C("highradius", "HighRadius", "india", "Hyderabad", "https://www.highradius.com/careers/", gh("highradius")),
  C("mindtickle", "Mindtickle", "india", "Pune·Bengaluru", "https://jobs.lever.co/mindtickle", lv("mindtickle")),
  C("atlan", "Atlan", "india", "Remote", "https://atlan.com/careers/", ab("atlan")),
  C("druva", "Druva", "india", "Pune", "https://www.druva.com/about/careers", gh("druva")),
  C("hackerrank", "HackerRank", "india", "Bengaluru·Remote", "https://www.hackerrank.com/careers", gh("hackerrank")),
  C("fampay", "FamPay", "india", "Bengaluru", "https://jobs.lever.co/fampay", lv("fampay")),
  C("sprinklr", "Sprinklr", "india", "Gurugram·Bengaluru", "https://www.sprinklr.com/careers/"),
  C("thoughtspot", "ThoughtSpot", "india", "Bengaluru·Hyderabad", "https://www.thoughtspot.com/careers"),

  // global SaaS and infrastructure with engineering in India (public boards: these can feed Up next)
  C("stripe", "Stripe", "saas", "Bengaluru", "https://stripe.com/jobs/search?office_locations=Asia+Pacific--Bengaluru", gh("stripe"), "stripe"),
  C("databricks", "Databricks", "saas", "Bengaluru", "https://www.databricks.com/company/careers/open-positions?location=India", gh("databricks"), "databricks"),
  C("snowflake", "Snowflake", "saas", "Pune·Bengaluru", "https://careers.snowflake.com/", ab("snowflake"), "snowflake"),
  C("rubrik", "Rubrik", "saas", "Bengaluru·Pune", "https://www.rubrik.com/company/careers", gh("rubrik"), "rubrik"),
  C("okta", "Okta", "saas", "Bengaluru", "https://www.okta.com/company/careers/", gh("okta")),
  C("zscaler", "Zscaler", "saas", "Bengaluru·Pune·Hyderabad·Gurugram", "https://www.zscaler.com/careers", gh("zscaler")),
  C("mongodb", "MongoDB", "saas", "Gurugram·Bengaluru·Hyderabad", "https://www.mongodb.com/company/careers", gh("mongodb")),
  C("purestorage", "Pure Storage", "saas", "Bengaluru", "https://www.purestorage.com/company/careers.html", gh("purestorage")),
  C("twilio", "Twilio", "saas", "Bengaluru·Remote", "https://www.twilio.com/en-us/company/jobs", gh("twilio")),
  C("gitlab", "GitLab", "saas", "Remote", "https://about.gitlab.com/jobs/", gh("gitlab")),
  C("elastic", "Elastic", "saas", "Bengaluru·Remote", "https://jobs.elastic.co/", gh("elastic")),
  C("datadog", "Datadog", "saas", "Bengaluru", "https://careers.datadoghq.com/", gh("datadog")),
  C("netskope", "Netskope", "saas", "Bengaluru", "https://www.netskope.com/company/careers", gh("netskope")),
  C("fivetran", "Fivetran", "saas", "Bengaluru", "https://www.fivetran.com/careers", gh("fivetran")),
  C("clickhouse", "ClickHouse", "saas", "Remote", "https://clickhouse.com/company/careers", ab("clickhouse")),
  C("toast", "Toast", "saas", "Bengaluru·Chennai", "https://careers.toasttab.com/", gh("toast")),
  C("servicetitan", "ServiceTitan", "saas", "Bengaluru", "https://www.servicetitan.com/careers", ab("servicetitan")),
  C("samsara", "Samsara", "saas", "Bengaluru·Remote", "https://www.samsara.com/company/careers", gh("samsara")),
  C("newrelic", "New Relic", "saas", "Bengaluru·Hyderabad", "https://newrelic.com/careers", gh("newrelic")),
  C("sumologic", "Sumo Logic", "saas", "Noida·Bengaluru", "https://www.sumologic.com/company/careers", gh("sumologic")),
  C("harness", "Harness", "saas", "Bengaluru", "https://www.harness.io/company/careers", gh("harnessinc")),
  C("yugabyte", "Yugabyte", "saas", "Remote", "https://www.yugabyte.com/careers/", gh("yugabyte")),
  C("zoominfo", "ZoomInfo", "saas", "Bengaluru·Chennai", "https://www.zoominfo.com/careers", gh("zoominfo")),
  C("rippling", "Rippling", "saas", "Bengaluru", "https://www.rippling.com/careers/open-roles", undefined, "rippling"),
  C("glean", "Glean", "saas", "Bengaluru", "https://www.glean.com/careers", gh("gleanwork"), "glean"),
  C("coinbase", "Coinbase", "saas", "Remote", "https://www.coinbase.com/careers/positions", gh("coinbase"), "coinbase"),
  C("airbnb", "Airbnb", "saas", "Gurugram·Bengaluru", "https://careers.airbnb.com/", gh("airbnb"), "airbnb"),

  // banks and fintech
  C("goldman", "Goldman Sachs", "finance", "Bengaluru·Hyderabad", "https://higher.gs.com/results?LOCATION=Bengaluru|Hyderabad&page=1&sort=RELEVANCE", undefined, "goldman"),
  C("morgan-stanley", "Morgan Stanley", "finance", "Mumbai·Bengaluru", "https://morganstanley.eightfold.ai/careers?location=India", undefined, "morgan-stanley"),
  C("jpmorgan", "JPMorgan Chase", "finance", "Bengaluru·Hyderabad·Mumbai", "https://jpmc.fa.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/requisitions?location=India"),
  C("paypal", "PayPal", "finance", "Bengaluru·Chennai·Hyderabad", "https://paypal.eightfold.ai/careers?location=India"),
  C("visa", "Visa", "finance", "Bengaluru", "https://corporate.visa.com/en/jobs/?cities=Bangalore"),
  C("amex", "American Express", "finance", "Gurugram·Bengaluru", "https://careers.americanexpress.com/"),

  // trading firms
  C("deshaw", "D. E. Shaw India", "trading", "Hyderabad·Bengaluru·Gurugram", "https://www.deshawindia.com/careers", undefined, "deshaw"),
  C("tower", "Tower Research", "trading", "Gurugram", "https://www.tower-research.com/open-positions", undefined, "tower"),
  C("quadeye", "Quadeye", "trading", "Gurugram", "https://www.quadeye.com/careers", undefined, "quadeye"),
  C("imc", "IMC Trading", "trading", "Mumbai", "https://www.imc.com/ap/careers", gh("imc"), "imc"),
  C("worldquant", "WorldQuant", "trading", "Mumbai", "https://www.worldquant.com/career-listing/", gh("worldquant"), "worldquant"),

  // AI labs
  C("anthropic", "Anthropic", "ai", "Bengaluru", "https://www.anthropic.com/careers", gh("anthropic"), "anthropic"),
  C("openai", "OpenAI", "ai", "Delhi·Mumbai·Remote", "https://openai.com/careers/search/", ab("openai"), "openai"),
  C("sarvam", "Sarvam AI", "ai", "Bengaluru", "https://jobs.ashbyhq.com/sarvam", ab("sarvam"), "sarvam"),
];

export const companySourceById = new Map(COMPANIES.map((c) => [c.id, c]));
