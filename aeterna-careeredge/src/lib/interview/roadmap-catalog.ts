// src/lib/interview/roadmap-catalog.ts
// Multi-Domain Data-Driven Roadmap Catalogue (130+ roadmaps across Tech, Business, Design & Academic)

import { ACADEMIC_DOMAINS, type AcademicDomain } from "@/lib/constants/domains";
import { getDomainRoadmapTemplate } from "@/lib/interview/templates/domain-roadmaps";
import { FULL_STACK_PHASES, FULL_STACK_ROADMAP_META } from "@/lib/interview/templates/full-stack-developer";

export type RoadmapAvailability = "AVAILABLE" | "COMING_SOON";
export type RoadmapDifficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export interface RoadmapCategoryGroup {
  id: string;
  label: string;
  categories: readonly string[];
}

export const ROADMAP_CATEGORY_GROUPS: readonly RoadmapCategoryGroup[] = [
  {
    id: "tech",
    label: "Technology & Software",
    categories: [
      "Web Development",
      "Frontend Development",
      "Backend Development",
      "Full Stack Development",
      "Programming Languages",
      "Frameworks",
      "Mobile Development",
      "DevOps & Cloud",
      "Databases",
      "Cyber Security",
      "AI & Machine Learning",
      "Data Science & Analytics",
      "Computer Science",
      "Software Architecture",
      "Software Testing",
    ],
  },
  {
    id: "business",
    label: "Business & Management",
    categories: [
      "Business Management",
      "Product Management",
      "Project Management",
      "Marketing",
      "Digital Marketing",
      "Finance",
      "Accounting",
      "Entrepreneurship",
      "Human Resources",
      "Operations Management",
      "Business Analytics",
      "Sales",
      "Strategy",
    ],
  },
  {
    id: "design",
    label: "Design & Creative",
    categories: [
      "UI Design",
      "UX Design",
      "Product Design",
      "Graphic Design",
      "Motion Design",
      "Video Editing",
      "Content Creation",
      "Digital Illustration",
    ],
  },
  {
    id: "academic",
    label: "Academic & Professional",
    categories: [
      "Mathematics",
      "Statistics",
      "Physics",
      "Chemistry",
      "Biology",
      "Economics",
      "Psychology",
      "Communication",
      "Research Skills",
      "Technical Writing",
      "Professional Development",
      "Interview Preparation",
      "Career Development",
    ],
  },
  {
    id: "tracks",
    label: "Learning Tracks",
    categories: [
      "Absolute Beginners",
      "Best Practices",
      "Career & Domain Prep",
    ],
  },
];

export interface RoadmapCatalogItem {
  slug: string;
  title: string;
  description: string;
  categories: string[];
  primaryDomain: AcademicDomain;
  difficulty?: RoadmapDifficulty;
  availability: RoadmapAvailability;
  topicCount: number;
  keywords: string[];
  relatedSlugs: string[];
  isStarterPathway?: boolean;
}

type SeedSpec = [
  slug: string,
  title: string,
  description: string,
  categories: string[],
  difficulty?: RoadmapDifficulty,
  availability?: RoadmapAvailability,
  topicCount?: number,
  relatedSlugs?: string[]
];

const TECH_SPECS: SeedSpec[] = [
  ["frontend-developer", "Frontend Developer", "Master HTML, CSS, JavaScript, React, accessibility, and modern browser performance.", ["Web Development", "Frontend Development", "Absolute Beginners"], "BEGINNER", "AVAILABLE", 21, ["react", "typescript", "javascript"]],
  ["backend-developer", "Backend Developer", "Build reliable APIs, relational and NoSQL databases, authentication, caching, architecture, and scalable distributed services.", ["Web Development", "Backend Development", "Software Architecture"], "INTERMEDIATE", "AVAILABLE", 43, ["postgresql", "nodejs", "system-design"]],
  ["full-stack-developer", "Full Stack Developer", FULL_STACK_ROADMAP_META.description, ["Web Development", "Full Stack Development", "Career & Domain Prep"], "INTERMEDIATE", "AVAILABLE", FULL_STACK_PHASES.reduce((s, p) => s + p.topics.length, 0), ["frontend-developer", "backend-developer"]],
  ["react", "React", "Component architecture, hooks, state management, rendering patterns, and testing in React.", ["Frontend Development", "Frameworks"], "INTERMEDIATE"],
  ["nextjs", "Next.js", "App Router, Server Components, streaming, caching, authentication, and full-stack deployment.", ["Full Stack Development", "Frameworks", "Frontend Development"], "INTERMEDIATE"],
  ["javascript", "JavaScript", "Core language mechanics, closures, async/await, event loop, DOM APIs, and ES modules.", ["Programming Languages", "Frontend Development", "Absolute Beginners"], "BEGINNER"],
  ["typescript", "TypeScript", "Static type systems, generics, discriminated unions, and type-safe API contracts.", ["Programming Languages", "Frontend Development", "Backend Development"], "INTERMEDIATE"],
  ["python", "Python", "Python fundamentals, data structures, virtual environments, testing, and automation.", ["Programming Languages", "Backend Development", "AI & Machine Learning", "Absolute Beginners"], "BEGINNER"],
  ["java", "Java", "Object-oriented design, JVM internals, collections, concurrency, and enterprise backend services.", ["Programming Languages", "Backend Development"], "INTERMEDIATE"],
  ["go", "Go (Golang)", "Concurrency with goroutines, channels, interfaces, and high-throughput microservices.", ["Programming Languages", "Backend Development", "DevOps & Cloud"], "INTERMEDIATE"],
  ["rust", "Rust", "Memory safety, ownership, borrowing, lifetimes, and systems programming.", ["Programming Languages", "Computer Science"], "ADVANCED"],
  ["cpp", "C++", "Pointers, RAII, STL containers, memory management, and performance-critical systems.", ["Programming Languages", "Computer Science"], "ADVANCED"],
  ["csharp", "C# & .NET", "LINQ, async programming, ASP.NET Core APIs, and enterprise application architecture.", ["Programming Languages", "Backend Development"], "INTERMEDIATE"],
  ["php", "PHP", "Modern PHP 8+, Composer, OOP patterns, and server-side web application development.", ["Programming Languages", "Backend Development"], "BEGINNER"],
  ["ruby", "Ruby", "Idiomatic Ruby, blocks, metaprogramming, and web development fundamentals.", ["Programming Languages", "Backend Development"], "BEGINNER"],
  ["swift", "Swift", "Swift language essentials, optionals, protocols, SwiftUI, and Apple platform apps.", ["Programming Languages", "Mobile Development"], "INTERMEDIATE"],
  ["kotlin", "Kotlin", "Null safety, coroutines, functional patterns, and modern Android development.", ["Programming Languages", "Mobile Development"], "INTERMEDIATE"],
  ["nodejs", "Node.js", "Event-driven runtime, streams, Express/Fastify APIs, worker threads, and production monitoring.", ["Backend Development", "Frameworks"], "INTERMEDIATE"],
  ["express", "Express.js", "Routing, middleware pipelines, validation, error handling, and REST service structure.", ["Backend Development", "Frameworks"], "BEGINNER"],
  ["nestjs", "NestJS", "Modular TypeScript backend architecture, dependency injection, guards, and microservices.", ["Backend Development", "Frameworks"], "INTERMEDIATE"],
  ["django", "Django", "Batteries-included Python web framework, ORM, admin, authentication, and DRF APIs.", ["Backend Development", "Frameworks"], "INTERMEDIATE"],
  ["fastapi", "FastAPI", "High-performance async Python APIs with Pydantic validation and OpenAPI docs.", ["Backend Development", "Frameworks"], "INTERMEDIATE"],
  ["spring-boot", "Spring Boot", "Dependency injection, Spring Data JPA, Spring Security, and cloud-ready Java services.", ["Backend Development", "Frameworks"], "INTERMEDIATE"],
  ["angular", "Angular", "TypeScript-first SPA architecture, RxJS observables, signals, and enterprise forms.", ["Frontend Development", "Frameworks"], "INTERMEDIATE"],
  ["vue", "Vue.js", "Reactive composition API, single-file components, Pinia state, and routing.", ["Frontend Development", "Frameworks"], "BEGINNER"],
  ["svelte", "Svelte & SvelteKit", "Compiler-driven reactivity, transitions, and full-stack web routing.", ["Frontend Development", "Frameworks"], "INTERMEDIATE"],
  ["html-css", "HTML & CSS", "Semantic HTML, Flexbox, CSS Grid, responsive design, and accessible form markup.", ["Frontend Development", "Web Development", "Absolute Beginners"], "BEGINNER"],
  ["tailwind-css", "Tailwind CSS", "Utility-first styling, design tokens, responsive layouts, and component composition.", ["Frontend Development", "Frameworks"], "BEGINNER"],
  ["graphql", "GraphQL", "Schema design, resolvers, N+1 query batching, and client caching.", ["Backend Development", "Web Development"], "INTERMEDIATE"],
  ["rest-apis", "REST API Design", "Resource modeling, HTTP semantics, pagination, versioning, and idempotency.", ["Backend Development", "Best Practices"], "INTERMEDIATE"],
  ["sql", "SQL Mastery", "Joins, window functions, CTEs, aggregations, indexing, and query optimization.", ["Databases", "Data Science & Analytics", "Absolute Beginners"], "BEGINNER"],
  ["postgresql", "PostgreSQL", "ACID transactions, indexing strategies, MVCC, EXPLAIN ANALYZE, and schema migrations.", ["Databases", "Backend Development"], "INTERMEDIATE"],
  ["mysql", "MySQL", "InnoDB storage engine, indexing, replication basics, and transactional queries.", ["Databases", "Backend Development"], "BEGINNER"],
  ["mongodb", "MongoDB", "Document modeling, aggregation pipelines, indexing, and schema validation.", ["Databases", "Backend Development"], "BEGINNER"],
  ["redis", "Redis", "In-memory data structures, caching patterns, rate limiting, and pub/sub messaging.", ["Databases", "Backend Development", "Software Architecture"], "INTERMEDIATE"],
  ["elasticsearch", "Elasticsearch", "Full-text indexing, analyzers, relevance scoring, and log analytics.", ["Databases", "Backend Development"], "ADVANCED"],
  ["dsa", "Data Structures & Algorithms", "Arrays, trees, graphs, dynamic programming, and complexity analysis for coding interviews.", ["Computer Science", "Interview Preparation"], "INTERMEDIATE"],
  ["system-design", "System Design", "Load balancing, sharding, caching, queues, and fault-tolerant distributed architectures.", ["Software Architecture", "Interview Preparation", "Backend Development"], "ADVANCED"],
  ["git-github", "Git & GitHub", "Branching workflows, rebasing, pull requests, conflict resolution, and release tagging.", ["Web Development", "Best Practices", "Absolute Beginners"], "BEGINNER"],
  ["linux", "Linux Fundamentals", "File permissions, processes, systemd, networking tools, and shell administration.", ["DevOps & Cloud", "Computer Science"], "BEGINNER"],
  ["bash-scripting", "Bash & Shell Scripting", "Automating workflows with POSIX shell, pipes, awk, sed, and cron jobs.", ["DevOps & Cloud", "Programming Languages"], "INTERMEDIATE"],
  ["devops", "DevOps Engineer", "CI/CD pipelines, infrastructure as code, containers, observability, and incident response.", ["DevOps & Cloud", "Software Architecture"], "INTERMEDIATE"],
  ["docker", "Docker", "Container images, multi-stage builds, networking, volumes, and Docker Compose.", ["DevOps & Cloud", "Backend Development"], "BEGINNER"],
  ["kubernetes", "Kubernetes", "Pods, deployments, services, ingress, autoscaling, and cluster operations.", ["DevOps & Cloud", "Software Architecture"], "ADVANCED"],
  ["terraform", "Terraform", "Declarative infrastructure as code, state management, modules, and drift detection.", ["DevOps & Cloud"], "INTERMEDIATE"],
  ["ansible", "Ansible", "Agentless configuration management, playbooks, roles, and automated provisioning.", ["DevOps & Cloud"], "INTERMEDIATE"],
  ["aws", "AWS Cloud", "IAM, EC2, S3, RDS, Lambda, VPC networking, and cloud cost management.", ["DevOps & Cloud"], "INTERMEDIATE"],
  ["azure", "Microsoft Azure", "Azure AD, App Service, AKS, storage accounts, and cloud governance.", ["DevOps & Cloud"], "INTERMEDIATE"],
  ["gcp", "Google Cloud Platform", "GCE, Cloud Run, GKE, BigQuery, IAM, and cloud networking.", ["DevOps & Cloud"], "INTERMEDIATE"],
  ["cicd", "CI/CD Pipelines", "Automated testing, build caching, artifact signing, and zero-downtime deployments.", ["DevOps & Cloud", "Best Practices"], "INTERMEDIATE"],
  ["github-actions", "GitHub Actions", "Workflow triggers, reusable actions, matrix builds, and secure secret handling.", ["DevOps & Cloud"], "BEGINNER"],
  ["nginx", "Nginx", "Reverse proxying, TLS termination, rate limiting, and static asset caching.", ["DevOps & Cloud", "Backend Development"], "INTERMEDIATE"],
  ["cyber-security", "Cyber Security", "Threat modeling, OWASP Top 10, cryptography basics, IAM, and security operations.", ["Cyber Security"], "INTERMEDIATE"],
  ["network-security", "Network Security", "Firewalls, VPNs, TLS/SSL, packet inspection, and zero-trust segmentation.", ["Cyber Security", "Computer Science"], "INTERMEDIATE"],
  ["ethical-hacking", "Ethical Hacking & Pentesting", "Reconnaissance, vulnerability assessment, web exploitation, and remediation reporting.", ["Cyber Security"], "ADVANCED"],
  ["cloud-security", "Cloud Security", "Least-privilege IAM, KMS encryption, container scanning, and compliance posture.", ["Cyber Security", "DevOps & Cloud"], "ADVANCED"],
  ["ai-engineer", "AI Engineer", "LLM integration, RAG pipelines, evaluation harnesses, tool calling, and latency optimization.", ["AI & Machine Learning", "Software Architecture"], "INTERMEDIATE"],
  ["machine-learning", "Machine Learning", "Supervised/unsupervised learning, feature engineering, model evaluation, and Scikit-learn.", ["AI & Machine Learning", "Data Science & Analytics"], "INTERMEDIATE"],
  ["deep-learning", "Deep Learning", "Neural networks, backpropagation, CNNs, transformers, and PyTorch workflows.", ["AI & Machine Learning"], "ADVANCED"],
  ["mlops", "MLOps", "Model registries, experiment tracking, feature stores, and automated retraining.", ["AI & Machine Learning", "DevOps & Cloud"], "ADVANCED"],
  ["prompt-engineering", "Prompt Engineering", "Structured outputs, few-shot prompting, grounding, and deterministic evaluation.", ["AI & Machine Learning", "Best Practices"], "BEGINNER"],
  ["llm-engineering", "LLM Engineering", "Embeddings, vector indexing, guardrails, observability, and cost/latency budgets.", ["AI & Machine Learning"], "ADVANCED"],
  ["data-scientist", "Data Scientist", "Statistics, Python/pandas, experimentation, predictive modeling, and stakeholder storytelling.", ["Data Science & Analytics", "AI & Machine Learning"], "INTERMEDIATE"],
  ["data-analyst", "Data Analyst", "SQL querying, Excel/BI dashboards, KPI design, data cleaning, and business insights.", ["Data Science & Analytics", "Business Analytics"], "BEGINNER", "AVAILABLE", 8, ["sql", "business-analyst"]],
  ["data-engineering", "Data Engineering", "ETL/ELT pipelines, dimensional modeling, batch & streaming systems, and data quality.", ["Data Science & Analytics", "Databases"], "INTERMEDIATE"],
  ["apache-spark", "Apache Spark", "Distributed data frames, partitioning, shuffle tuning, and PySpark pipelines.", ["Data Science & Analytics"], "ADVANCED"],
  ["apache-kafka", "Apache Kafka", "Event streaming, topics, consumer groups, and exactly-once processing semantics.", ["Software Architecture", "Data Science & Analytics"], "ADVANCED"],
  ["snowflake", "Snowflake", "Cloud data warehousing, virtual warehouses, cloning, and SQL analytics.", ["Databases", "Data Science & Analytics"], "INTERMEDIATE"],
  ["power-bi", "Power BI", "Data modeling, DAX measures, interactive executive dashboards, and row-level security.", ["Data Science & Analytics", "Business Analytics"], "BEGINNER"],
  ["tableau", "Tableau", "Visual analytics, calculated fields, dashboard actions, and data storytelling.", ["Data Science & Analytics", "Business Analytics"], "BEGINNER"],
  ["mobile-developer", "Mobile Developer", "Cross-platform and native mobile UI, offline storage, push notifications, and store releases.", ["Mobile Development"], "INTERMEDIATE"],
  ["android", "Android Developer", "Jetpack Compose, ViewModel, Room, dependency injection, and Play Store publishing.", ["Mobile Development"], "INTERMEDIATE"],
  ["ios", "iOS Developer", "SwiftUI, UIKit interop, Combine/async-await, CoreData, and App Store guidelines.", ["Mobile Development"], "INTERMEDIATE"],
  ["react-native", "React Native", "Native bridges, navigation, animations, Expo workflows, and mobile performance.", ["Mobile Development", "Frameworks"], "INTERMEDIATE"],
  ["flutter", "Flutter", "Dart language, widget trees, state management, and multi-platform compilation.", ["Mobile Development", "Frameworks"], "BEGINNER"],
  ["software-testing", "Software Testing & QA", "Test pyramids, unit/integration/E2E testing, bug triage, and release confidence.", ["Software Testing", "Best Practices"], "BEGINNER"],
  ["qa-automation", "QA Automation Engineer", "Automated test suites, CI integration, flaky test prevention, and API contract testing.", ["Software Testing"], "INTERMEDIATE"],
  ["playwright", "Playwright E2E", "Cross-browser locators, network mocking, visual checks, and parallel CI execution.", ["Software Testing", "Web Development"], "INTERMEDIATE"],
  ["selenium", "Selenium WebDriver", "Page Object Model, explicit waits, and cross-browser grid execution.", ["Software Testing"], "INTERMEDIATE"],
  ["cypress", "Cypress Testing", "Component and E2E browser testing, fixtures, and deterministic assertions.", ["Software Testing", "Frontend Development"], "BEGINNER"],
  ["jest-vitest", "Jest & Vitest", "Unit testing, mocking modules, snapshot discipline, and coverage thresholds.", ["Software Testing", "Frontend Development"], "BEGINNER"],
  ["computer-science", "Computer Science Core", "Algorithms, operating systems, computer networks, databases, and architecture.", ["Computer Science", "Absolute Beginners"], "BEGINNER"],
  ["operating-systems", "Operating Systems", "Processes, threads, scheduling, virtual memory, deadlocks, and file systems.", ["Computer Science"], "INTERMEDIATE"],
  ["computer-networks", "Computer Networks", "TCP/IP, DNS, HTTP/3, TLS handshakes, routing, and socket programming.", ["Computer Science", "Backend Development"], "INTERMEDIATE"],
  ["distributed-systems", "Distributed Systems", "Consensus, replication, CAP theorem, clocks, and failure recovery.", ["Computer Science", "Software Architecture"], "ADVANCED"],
  ["microservices", "Microservices Architecture", "Service boundaries, sagas, circuit breakers, API gateways, and tracing.", ["Software Architecture", "Backend Development"], "ADVANCED"],
  ["design-patterns", "Software Design Patterns", "Creational, structural, and behavioral patterns applied cleanly without over-engineering.", ["Software Architecture", "Best Practices"], "INTERMEDIATE"],
  ["clean-code", "Clean Code & Refactoring", "Naming, small functions, modular boundaries, and maintainable test coverage.", ["Best Practices", "Software Architecture"], "BEGINNER"],
  ["software-architect", "Software Architect", "Tradeoff analysis, ADRs, scalability, security boundaries, and technical leadership.", ["Software Architecture"], "ADVANCED"],
  ["api-design", "API Design & Governance", "OpenAPI specs, rate limiting, backwards compatibility, and developer ergonomics.", ["Software Architecture", "Best Practices"], "INTERMEDIATE"],
  ["web-security", "Web Application Security", "XSS, CSRF, SSRF, SQLi prevention, CSP headers, and secure session cookies.", ["Cyber Security", "Web Development", "Best Practices"], "INTERMEDIATE"],
  ["oauth-jwt", "Authentication, OAuth & JWT", "Session management, OAuth 2.1 / OIDC flows, PKCE, and token rotation.", ["Cyber Security", "Backend Development"], "INTERMEDIATE"],
  ["web-performance", "Web Performance", "Core Web Vitals, bundle splitting, caching headers, and rendering optimization.", ["Frontend Development", "Best Practices"], "INTERMEDIATE"],
  ["accessibility", "Web Accessibility (a11y)", "WCAG AA contrast, ARIA landmarks, keyboard navigation, and screen-reader testing.", ["Frontend Development", "UI Design", "Best Practices"], "BEGINNER"],
  ["pwa", "Progressive Web Apps", "Service workers, offline caching, background sync, and installable manifests.", ["Web Development", "Frontend Development"], "INTERMEDIATE"],
  ["webassembly", "WebAssembly (Wasm)", "Compiling Rust/C++ to Wasm, memory buffers, and browser compute workloads.", ["Web Development", "Computer Science"], "ADVANCED"],
  ["blockchain", "Blockchain & Web3", "Consensus mechanisms, cryptographic hashing, wallets, and decentralized ledgers.", ["Software Architecture"], "INTERMEDIATE"],
  ["game-development", "Game Development", "Game loops, physics, shaders, asset pipelines, and state synchronization.", ["Computer Science", "Programming Languages"], "INTERMEDIATE"],
  ["unity", "Unity Developer", "C# scripting, scenes, prefabs, physics, and 2D/3D optimization.", ["Programming Languages"], "BEGINNER"],
  ["embedded-systems", "Embedded Systems", "Microcontrollers, C/C++, RTOS, SPI/I2C protocols, and firmware debugging.", ["Computer Science"], "ADVANCED"],
  ["iot", "Internet of Things (IoT)", "Sensor telemetry, MQTT, edge gateways, and fleet security.", ["DevOps & Cloud"], "INTERMEDIATE"],
  ["sre", "Site Reliability Engineering", "SLIs/SLOs, error budgets, incident postmortems, and chaos testing.", ["DevOps & Cloud", "Software Architecture"], "ADVANCED"],
  ["platform-engineering", "Platform Engineering", "Internal developer portals, golden paths, self-service infra, and developer experience.", ["DevOps & Cloud", "Software Architecture"], "ADVANCED"],
  ["code-review", "Code Review Best Practices", "Constructive feedback, security/correctness checklists, and PR sizing.", ["Best Practices"], "BEGINNER"],
];

const NON_TECH_SPECS: SeedSpec[] = [
  ["product-manager", "Product Manager", "User discovery, product strategy, PRDs, prioritization frameworks, and launch metrics.", ["Product Management", "Business Management", "Strategy"], "INTERMEDIATE", "AVAILABLE", 8, ["ux-designer", "business-analyst"]],
  ["project-manager", "Project Manager", "Scope planning, risk registers, Agile/Waterfall delivery, and stakeholder alignment.", ["Project Management", "Operations Management"], "BEGINNER"],
  ["business-analyst", "Business Analyst", "Requirements elicitation, process mapping, SQL/KPI analysis, and UAT sign-off.", ["Business Analytics", "Business Management"], "BEGINNER"],
  ["digital-marketer", "Digital Marketer", "SEO, paid acquisition, lifecycle email, conversion funnels, and campaign attribution.", ["Digital Marketing", "Marketing"], "BEGINNER"],
  ["seo-specialist", "SEO & Content Strategy", "Technical SEO, search intent, internal linking, and organic growth reporting.", ["Digital Marketing", "Content Creation"], "BEGINNER"],
  ["financial-analyst", "Financial Analyst", "Financial statements, DCF modeling, variance analysis, and corporate valuation.", ["Finance", "Accounting"], "INTERMEDIATE"],
  ["corporate-accounting", "Accounting & Tax Compliance", "Ledger reconciliation, GST/TDS fundamentals, audit trails, and statutory reporting.", ["Accounting", "Finance"], "BEGINNER"],
  ["entrepreneur", "Entrepreneurship & Startup", "Problem validation, MVP scoping, unit economics, fundraising, and GTM execution.", ["Entrepreneurship", "Strategy"], "BEGINNER"],
  ["hr-manager", "HR & Talent Partner", "Structured hiring, onboarding, performance cycles, and employee relations.", ["Human Resources", "Business Management"], "BEGINNER"],
  ["operations-manager", "Operations & Supply Chain", "Process bottlenecks, inventory planning, vendor SLAs, and lean execution.", ["Operations Management", "Business Management"], "INTERMEDIATE"],
  ["b2b-sales", "B2B Sales & Account Growth", "Discovery calls, pipeline hygiene, objection handling, and consultative closing.", ["Sales", "Communication"], "BEGINNER"],
  ["ux-designer", "UX Designer", "User research, information architecture, wireframing, usability testing, and accessibility.", ["UX Design", "Product Design"], "BEGINNER", "AVAILABLE", 8, ["ui-designer", "product-manager"]],
  ["ui-designer", "UI Designer", "Visual hierarchy, typography, color systems, Figma components, and responsive specs.", ["UI Design", "Product Design"], "BEGINNER"],
  ["product-designer", "Product Designer", "End-to-end UX/UI, design systems, product metrics, and engineering handoff.", ["Product Design", "UX Design", "UI Design"], "INTERMEDIATE"],
  ["graphic-designer", "Graphic Designer", "Brand identity, layout grids, print/digital typography, and visual storytelling.", ["Graphic Design"], "BEGINNER"],
  ["motion-designer", "Motion Designer", "Keyframe easing, micro-interactions, kinetic typography, and UI motion specs.", ["Motion Design", "UI Design"], "INTERMEDIATE"],
  ["video-editor", "Video Editing & Storytelling", "Pacing, color grading, audio mixing, and short/long-form narrative cuts.", ["Video Editing", "Content Creation"], "BEGINNER"],
  ["content-creator", "Content Creation", "Audience research, scriptwriting, multi-format publishing, and retention analytics.", ["Content Creation", "Marketing"], "BEGINNER"],
  ["digital-illustrator", "Digital Illustration", "Composition, brushwork, character/editorial illustration, and vector workflows.", ["Digital Illustration", "Graphic Design"], "BEGINNER"],
  ["mathematics", "Mathematics Foundations", "Linear algebra, calculus, discrete math, and proof-based reasoning.", ["Mathematics", "Absolute Beginners"], "BEGINNER"],
  ["statistics", "Applied Statistics", "Probability distributions, hypothesis testing, A/B testing, and regression.", ["Statistics", "Data Science & Analytics"], "INTERMEDIATE"],
  ["physics", "Physics Problem Solving", "Classical mechanics, electromagnetism, modeling, and experimental error analysis.", ["Physics"], "INTERMEDIATE"],
  ["chemistry", "Chemistry & Lab Practice", "Stoichiometry, analytical methods, lab safety, and documentation standards.", ["Chemistry"], "INTERMEDIATE"],
  ["biology", "Biology & Life Sciences", "Molecular biology, experimental design, bioinformatics basics, and lab ethics.", ["Biology"], "BEGINNER"],
  ["economics", "Economics & Policy", "Micro/macroeconomics, market incentives, econometrics, and policy evaluation.", ["Economics", "Business Analytics"], "INTERMEDIATE"],
  ["psychology", "Psychology & Behavior", "Cognitive biases, research ethics, behavioral design, and organizational dynamics.", ["Psychology", "UX Design"], "BEGINNER"],
  ["communication-skills", "Communication Skills", "Executive writing, structured speaking, active listening, and stakeholder updates.", ["Communication", "Professional Development", "Absolute Beginners"], "BEGINNER"],
  ["research-analyst", "Research Analyst", "Literature synthesis, survey design, quantitative/qualitative rigor, and reporting.", ["Research Skills", "Business Analytics"], "INTERMEDIATE"],
  ["technical-writer", "Technical Writer", "API docs, user guides, information architecture, and developer clarity.", ["Technical Writing", "Communication"], "BEGINNER"],
  ["career-readiness", "Career Readiness & Interviewing", "Resume positioning, STAR storytelling, portfolio proof, and offer negotiation.", ["Interview Preparation", "Career Development", "Professional Development", "Absolute Beginners"], "BEGINNER"],
];

function makeCatalogItems(): RoadmapCatalogItem[] {
  const items: RoadmapCatalogItem[] = [];
  const seenSlugs = new Set<string>();

  for (const spec of [...TECH_SPECS, ...NON_TECH_SPECS]) {
    const [slug, title, description, categories, difficulty, , topicCount, relatedSlugs] = spec;
    seenSlugs.add(slug);
    const primaryDomain: AcademicDomain =
      categories.some((c) => ["Business Management", "Product Management", "Project Management", "Marketing", "Digital Marketing", "Finance", "Accounting", "Entrepreneurship", "Human Resources", "Operations Management", "Business Analytics", "Sales", "Strategy"].includes(c))
        ? "Business and Management"
        : categories.some((c) => ["UI Design", "UX Design", "Product Design", "Graphic Design", "Motion Design", "Video Editing", "Content Creation", "Digital Illustration"].includes(c))
          ? "Design, Architecture and Creative Industries"
          : categories.some((c) => ["Mathematics", "Statistics", "Physics", "Chemistry", "Biology", "Economics", "Psychology"].includes(c))
            ? "Science and Research"
            : "Computer Science and IT";

    items.push({
      slug,
      title,
      description,
      categories,
      primaryDomain,
      difficulty,
      availability: "AVAILABLE",
      topicCount:
        slug === "frontend-developer"
          ? 21
          : slug === "backend-developer"
            ? 19
            : topicCount ?? 24,
      keywords: [title, ...categories, primaryDomain],
      relatedSlugs: relatedSlugs ?? [],
      isStarterPathway: false,
    });
  }

  // Map all 17 existing ACADEMIC_DOMAINS starter roadmaps into the catalogue
  for (const domain of ACADEMIC_DOMAINS) {
    const tpl = getDomainRoadmapTemplate(domain);
    if (!tpl) continue;
    const slug = tpl.slug;
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const topicCount = tpl.phases.reduce((sum, p) => sum + p.topics.length, 0);
    items.push({
      slug,
      title: `${domain} Starter`,
      description: tpl.description,
      categories: ["Career & Domain Prep", "Interview Preparation", "Career Development"],
      primaryDomain: domain,
      difficulty: "BEGINNER",
      availability: "AVAILABLE",
      topicCount,
      keywords: [domain, tpl.roleTitle, tpl.description],
      relatedSlugs: ["career-readiness"],
      isStarterPathway: true,
    });
  }

  return items;
}

export const ROADMAP_CATALOG: RoadmapCatalogItem[] = makeCatalogItems();

export function getRoadmapBySlug(slug: string): RoadmapCatalogItem | null {
  const normalized = slug.trim().toLowerCase();
  return (
    ROADMAP_CATALOG.find(
      (r) =>
        r.slug.toLowerCase() === normalized ||
        r.primaryDomain.toLowerCase() === normalized
    ) ?? null
  );
}

export function getCategoryCounts(items: RoadmapCatalogItem[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const cat of item.categories) {
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
  }
  return counts;
}
