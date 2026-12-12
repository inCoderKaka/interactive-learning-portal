// Free keyword list for tech roles (req5 C12, "free word list" method): the terms recruiters and ATSs search for, each
// with its synonyms, so "k8s" and "Kubernetes" count as one keyword. One line per term: "Canonical|alias|alias:category".
// Tuned for software, data, ML and SRE roles (plan §8 Q8: tech roles, India first). Extend freely; order doesn't matter.

export type KwCategory = "language" | "frontend" | "backend" | "data" | "cloud" | "devops" | "ai" | "mobile" | "testing" | "concept" | "domain" | "practice";

const RAW = `
Java:language|Python|py:language|Go|Golang:language|JavaScript|JS|ECMAScript:language|TypeScript|TS:language|C++|CPP|Cplusplus:language|C#|CSharp|.NET C#:language
Rust:language|Kotlin:language|Swift:language|Scala:language|Ruby:language|PHP:language|Elixir:language|Haskell:language|SQL:language|Bash|Shell scripting:language|R language|R programming:language
React|React.js|ReactJS:frontend|Next.js|NextJS:frontend|Angular|AngularJS:frontend|Vue|Vue.js|VueJS:frontend|Svelte:frontend|Redux:frontend|HTML|HTML5:frontend|CSS|CSS3:frontend|Tailwind|Tailwind CSS:frontend|Webpack:frontend|Vite:frontend|Web performance|Core Web Vitals:frontend|Accessibility|a11y|WCAG:frontend
Node.js|Node|NodeJS:backend|Express|Express.js:backend|NestJS:backend|Django:backend|Flask:backend|FastAPI:backend|Spring|Spring Boot|SpringBoot:backend|Hibernate:backend|Ruby on Rails|Rails:backend|.NET|ASP.NET|dotnet:backend|gRPC:backend|GraphQL:backend|REST|REST API|RESTful|REST APIs:backend|Microservices|Micro-services|microservice:backend|Kafka|Apache Kafka:backend|RabbitMQ:backend|Redis:backend|Memcached:backend|Elasticsearch|Elastic Search|OpenSearch:backend|Nginx:backend|WebSockets|WebSocket:backend|Message queues|Message queue|Pub/Sub:backend
PostgreSQL|Postgres|psql:data|MySQL:data|MongoDB|Mongo:data|Cassandra:data|DynamoDB:data|Oracle Database|Oracle DB:data|SQL Server|MSSQL:data|SQLite:data|BigQuery:data|Snowflake:data|Redshift:data|ClickHouse:data|Spark|Apache Spark|PySpark:data|Hadoop:data|Airflow|Apache Airflow:data|dbt:data|ETL|ELT|Data pipelines|Data pipeline:data|Flink|Apache Flink:data|Data warehouse|Data warehousing:data|Data modeling|Data modelling:data|Pandas:data|NumPy:data|Tableau:data|Power BI|PowerBI:data
AWS|Amazon Web Services:cloud|GCP|Google Cloud|Google Cloud Platform:cloud|Azure|Microsoft Azure:cloud|EC2:cloud|S3|Amazon S3:cloud|Lambda|AWS Lambda:cloud|Serverless:cloud|CloudFront:cloud|Cloud Run:cloud|Firebase:cloud|Vercel:cloud
Docker|containers|containerization:devops|Kubernetes|k8s|K8s|EKS|GKE|AKS:devops|Terraform:devops|Ansible:devops|Helm:devops|CI/CD|CI CD|Continuous integration|Continuous delivery|Continuous deployment:devops|Jenkins:devops|GitHub Actions:devops|GitLab CI:devops|Linux|Unix:devops|Prometheus:devops|Grafana:devops|Datadog:devops|Observability|Monitoring:devops|SRE|Site reliability|Site Reliability Engineering:devops|Infrastructure as code|IaC:devops|Git|Version control:devops|On-call|Incident response|Incident management:devops
Machine learning|ML:ai|Deep learning|DL:ai|PyTorch:ai|TensorFlow:ai|scikit-learn|sklearn:ai|LLM|LLMs|Large language models|Large language model:ai|RAG|Retrieval-augmented generation|Retrieval augmented generation:ai|NLP|Natural language processing:ai|Computer vision|CV models:ai|MLOps:ai|Feature engineering:ai|Recommendation systems|Recommender systems|Recommendations:ai|Prompt engineering:ai|Fine-tuning|Fine tuning|Finetuning:ai|Embeddings|Vector database|Vector databases|Vector DB:ai|Hugging Face|HuggingFace:ai|LangChain:ai|Agents|AI agents|Agentic:ai|Generative AI|GenAI|Gen AI:ai|A/B testing|AB testing|Experimentation:ai
Android:mobile|iOS:mobile|React Native:mobile|Flutter:mobile|Jetpack Compose:mobile|SwiftUI:mobile
Unit testing|Unit tests:testing|Integration testing|Integration tests:testing|TDD|Test-driven development:testing|Jest:testing|JUnit:testing|PyTest|pytest:testing|Selenium:testing|Cypress:testing|Playwright:testing|End-to-end testing|E2E testing|e2e tests:testing
Distributed systems|Distributed system:concept|System design|Systems design:concept|Scalability|Scalable|Scale:concept|High availability|Highly available:concept|Low latency|Low-latency:concept|Fault tolerance|Fault-tolerant:concept|Concurrency|Multithreading|Multi-threading:concept|Caching|Cache:concept|Load balancing|Load balancer:concept|Sharding|Partitioning:concept|Replication:concept|Consistency|Eventual consistency:concept|Event-driven|Event driven|Event sourcing:concept|API design:concept|Data structures|Data Structures and Algorithms|DSA|Algorithms:concept|Object-oriented design|OOP|Object oriented programming|OOD:concept|Design patterns:concept|Performance optimization|Performance tuning|Optimization:concept|Security|Application security|AppSec:concept|OAuth|OAuth2|OIDC:concept|Authentication|Authorization|AuthN|AuthZ:concept|Networking|TCP/IP|HTTP:concept|Operating systems:concept|Rate limiting|Rate limiter:concept|Idempotency|Idempotent:concept
Payments|Payment systems|Payment gateway:domain|Fintech|FinTech|Financial services:domain|E-commerce|Ecommerce|eCommerce:domain|Ads|Advertising|Ad tech|Adtech:domain|Search|Search ranking|Information retrieval:domain|Logistics|Supply chain:domain|Healthcare|Healthtech:domain|EdTech|Edtech|Education technology:domain|Gaming:domain|Streaming|Video streaming:domain|Marketplace|Marketplaces:domain|SaaS|B2B SaaS:domain|Developer tools|Developer platform|DevTools:domain|Cybersecurity:domain|Telecom:domain|Banking:domain|Insurance|Insurtech:domain|Lending:domain|Trading|Stock trading:domain
Agile|Scrum|Kanban:practice|Code review|Code reviews:practice|Mentoring|Mentorship|Mentored:practice|Technical leadership|Tech lead|Led a team|Team lead:practice|Stakeholder management|Cross-functional|Cross functional:practice|Ownership|End-to-end ownership:practice|Product sense|Product thinking:practice|Documentation|Technical writing|Design docs:practice|Hiring|Interviewing:practice
`;

export interface KwEntry { term: string; aliases: string[]; category: KwCategory }

export const DICT: KwEntry[] = RAW.split(/\n/).flatMap((line) => line.trim() ? line.split(/(?<=:[a-z]+)\|/) : []).map((spec) => {
  const i = spec.lastIndexOf(":");
  const names = spec.slice(0, i).split("|").map((x) => x.trim()).filter(Boolean);
  return { term: names[0], aliases: names, category: spec.slice(i + 1).trim() as KwCategory };
}).filter((e) => e.term);

export const CATEGORY_LABEL: Record<KwCategory, string> = {
  language: "Languages", frontend: "Frontend", backend: "Backend", data: "Data", cloud: "Cloud", devops: "DevOps & SRE", ai: "AI & ML",
  mobile: "Mobile", testing: "Testing", concept: "Engineering concepts", domain: "Domain (team signal)", practice: "Ways of working",
};
