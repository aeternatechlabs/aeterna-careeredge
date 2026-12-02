// src/lib/interview/roadmaps/domains/web-and-languages.ts
import { buildStructuredRoadmap, type CompactRoadmapSpec } from "../builder";
import type { FlagshipRoadmapData } from "../types";

type SubDef = [string, string, ("subtopic" | "optional")?]; // [slug, title, nodeType?]

function makeDomainSpec(
  slug: string,
  title: string,
  description: string,
  phases: Array<{
    title: string;
    description: string;
    cores: Array<{
      slug: string;
      title: string;
      description: string;
      leftGroup?: { id: string; title: string; items: SubDef[] };
      rightGroup?: { id: string; title: string; items: SubDef[] };
      milestone?: { title: string; description: string; ctaLabel: string; projectIdeas: string[] };
    }>;
  }>
): CompactRoadmapSpec {
  return {
    slug,
    title,
    description,
    phases: phases.map((p) => ({
      title: p.title,
      description: p.description,
      cores: p.cores.map((c) => ({
        slug: c.slug,
        title: c.title,
        description: c.description,
        leftGroup: c.leftGroup
          ? {
              id: c.leftGroup.id,
              title: c.leftGroup.title,
              side: "left",
              columns: c.leftGroup.items.length >= 4 ? 2 : 1,
              items: c.leftGroup.items.map(([s, t, nt]) => ({
                slug: s,
                title: t,
                description: `Master ${t} within ${c.title} for production ${title} engineering.`,
                nodeType: nt ?? "subtopic",
              })),
            }
          : undefined,
        rightGroup: c.rightGroup
          ? {
              id: c.rightGroup.id,
              title: c.rightGroup.title,
              side: "right",
              columns: c.rightGroup.items.length >= 4 ? 2 : 1,
              items: c.rightGroup.items.map(([s, t, nt]) => ({
                slug: s,
                title: t,
                description: `Apply ${t} alongside ${c.title} in real-world ${title} projects.`,
                nodeType: nt ?? "subtopic",
              })),
            }
          : undefined,
        milestone: c.milestone,
      })),
    })),
  };
}

const SPECS: CompactRoadmapSpec[] = [
  makeDomainSpec("react", "React", "Build declarative, component-driven web applications with React 19, hooks, state management, and testing.", [
    {
      title: "Core JSX & Component Model",
      description: "Rendering, JSX syntax, props, composition, and component lifecycles.",
      cores: [
        {
          slug: "jsx-components",
          title: "JSX, Props & Composition",
          description: "Component boundaries, children props, conditional rendering, and keys.",
          leftGroup: { id: "jsx-basics", title: "Rendering Fundamentals", items: [["virtual-dom", "Reconciliation & Keys"], ["conditional-lists", "Conditional & List UI"], ["children-slots", "Composition & Slots"]] },
          rightGroup: { id: "dev-setup", title: "Tooling & DevTools", items: [["vite-setup", "Vite & TypeScript"], ["react-devtools", "React DevTools Profiler"], ["strict-mode", "StrictMode Checks", "optional"]] },
        },
        {
          slug: "state-hooks",
          title: "useState, useReducer & Events",
          description: "Immutable state updates, lifting state up, controlled inputs, and reducer patterns.",
          leftGroup: { id: "state-patterns", title: "State Patterns", items: [["derived-state", "Derived State"], ["controlled-forms", "Controlled Forms"], ["immutability", "Immutable Updates"], ["reducer-actions", "useReducer Actions"]] },
          rightGroup: { id: "effects-refs", title: "Effects & Refs", items: [["useeffect-cleanup", "useEffect & Cleanups"], ["useref-dom", "useRef & DOM Access"], ["custom-hooks", "Custom Hooks"]] },
        },
      ],
    },
    {
      title: "Routing, Data & State Ecosystem",
      description: "Client-side routing, server cache synchronization, and global UI state.",
      cores: [
        {
          slug: "data-fetching",
          title: "Server State & Data Fetching",
          description: "TanStack Query, caching, optimistic UI, pagination, and error boundaries.",
          leftGroup: { id: "query-patterns", title: "Async & Caching", items: [["tanstack-query", "TanStack Query"], ["error-boundaries", "Error Boundaries"], ["suspense-loading", "Suspense Fallbacks"], ["optimistic-ui", "Optimistic Updates", "optional"]] },
          rightGroup: { id: "global-state", title: "Client State & Routing", items: [["react-router", "React Router"], ["context-api", "Context API"], ["zustand-redux", "Zustand / Redux Toolkit", "optional"]] },
          milestone: { title: "Interactive SPA Checkpoint", description: "You can now build multi-view React apps with robust async state.", ctaLabel: "React Project Ideas", projectIdeas: ["Issue tracker with URL filters & optimistic status updates", "Recipe explorer using TanStack Query & Suspense"] },
        },
      ],
    },
    {
      title: "Performance, Forms & Testing",
      description: "Preventing unnecessary re-renders, accessible forms, and automated test suites.",
      cores: [
        {
          slug: "perf-testing",
          title: "Performance & Automated Testing",
          description: "Memoization, code splitting, React Hook Form, Vitest, and Testing Library.",
          leftGroup: { id: "perf-opt", title: "Optimization", items: [["code-splitting", "lazy() & Code Splitting"], ["memo-callbacks", "useMemo & useCallback"], ["virtualization", "List Virtualization", "optional"]] },
          rightGroup: { id: "testing-qa", title: "Testing & Forms", items: [["react-hook-form", "React Hook Form + Zod"], ["testing-library", "React Testing Library"], ["playwright-react", "Playwright E2E", "optional"]] },
        },
      ],
    },
  ]),

  makeDomainSpec("nextjs", "Next.js", "Master full-stack React with App Router, Server Components, Server Actions, caching, and edge deployment.", [
    {
      title: "App Router & Rendering",
      description: "File-based routing, layouts, Server vs Client Components, and streaming.",
      cores: [
        {
          slug: "app-router",
          title: "App Router, Layouts & RSC",
          description: "Nested layouts, route groups, dynamic segments, and React Server Components.",
          leftGroup: { id: "routing-files", title: "Route Conventions", items: [["layouts-templates", "Layouts & Templates"], ["dynamic-routes", "Dynamic & Catch-all"], ["loading-error", "loading.tsx & error.tsx"], ["parallel-routes", "Parallel & Intercepting", "optional"]] },
          rightGroup: { id: "rsc-model", title: "Component Boundaries", items: [["server-components", "Server Components"], ["use-client", "'use client' Boundary"], ["streaming-suspense", "Streaming Suspense"]] },
        },
        {
          slug: "data-caching",
          title: "Data Fetching, Caching & Revalidation",
          description: "Static vs dynamic rendering, fetch cache semantics, revalidatePath, and revalidateTag.",
          leftGroup: { id: "render-modes", title: "Rendering Modes", items: [["ssg-isr", "SSG & ISR"], ["ssr-dynamic", "Dynamic SSR"], ["route-handlers", "Route Handlers (API)"]] },
          rightGroup: { id: "mutations", title: "Server Actions & Forms", items: [["server-actions", "Server Actions"], ["zod-validation", "Input Validation"], ["optimistic-actions", "useOptimistic", "optional"]] },
        },
      ],
    },
    {
      title: "Auth, SEO & Production",
      description: "Middleware, database integration, metadata APIs, and Core Web Vitals.",
      cores: [
        {
          slug: "auth-middleware",
          title: "Middleware, Auth & Metadata",
          description: "Edge middleware, session cookies, next/image, next/font, and Open Graph generation.",
          leftGroup: { id: "security-auth", title: "Security & Sessions", items: [["middleware-ts", "Next.js Middleware"], ["session-cookies", "HTTP-only Cookies"], ["csrf-headers", "Security Headers", "optional"]] },
          rightGroup: { id: "assets-seo", title: "Assets & SEO", items: [["next-image-font", "next/image & next/font"], ["metadata-api", "Metadata & Sitemap"], ["vercel-docker", "Docker / Edge Deploy", "optional"]] },
          milestone: { title: "Full-Stack Next.js Checkpoint", description: "Ship a complete SSR/App Router product with auth and database persistence.", ctaLabel: "Next.js Project Ideas", projectIdeas: ["SaaS waitlist & dashboard with Server Actions + Prisma", "Multi-tenant blog platform with ISR & dynamic OG images"] },
        },
      ],
    },
  ]),

  makeDomainSpec("javascript", "JavaScript", "Deep mastery of modern ES2024+ JavaScript, asynchronous execution, DOM APIs, and browser internals.", [
    {
      title: "Language Core & Types",
      description: "Variables, coercion, functions, closures, objects, and arrays.",
      cores: [
        {
          slug: "js-syntax-types",
          title: "Primitives, Scope & Closures",
          description: "let/const, lexical scope, hoisting, type coercion, and closure memory.",
          leftGroup: { id: "types-ops", title: "Types & Operators", items: [["primitives-ref", "Primitives vs Objects"], ["equality-coercion", "=== vs == Coercion"], ["destructuring", "Destructuring & Spread"], ["optional-chaining", "Optional Chaining ?."]] },
          rightGroup: { id: "functions-scope", title: "Functions & Scope", items: [["lexical-closures", "Lexical Closures"], ["arrow-this", "Arrow Functions & this"], ["higher-order", "map / filter / reduce"]] },
        },
        {
          slug: "prototypes-classes",
          title: "Prototypes, Classes & Modules",
          description: "Prototype chain, ES6 classes, bind/call/apply, and ES modules.",
          leftGroup: { id: "oop-js", title: "Object Mechanics", items: [["prototype-chain", "Prototype Chain"], ["classes-inheritance", "ES6 Classes"], ["symbols-iterators", "Iterators & Generators", "optional"]] },
          rightGroup: { id: "modules-collections", title: "Modules & Collections", items: [["esm-imports", "ES Modules (import/export)"], ["map-set", "Map, Set & WeakMap"], ["json-serialization", "JSON & StructuredClone"]] },
        },
      ],
    },
    {
      title: "Async JS, Event Loop & Browser",
      description: "Microtasks, Promises, async/await, Fetch, and Error handling.",
      cores: [
        {
          slug: "async-event-loop",
          title: "Event Loop, Promises & Async/Await",
          description: "Call stack, Web APIs, microtask vs macrotask queues, and Promise combinators.",
          leftGroup: { id: "async-tools", title: "Concurrency Primitives", items: [["promise-all", "Promise.all & allSettled"], ["async-await-try", "async/await Error Handling"], ["abort-controller", "AbortController", "optional"]] },
          rightGroup: { id: "browser-apis", title: "Web & DOM APIs", items: [["dom-delegation", "DOM & Event Delegation"], ["fetch-cors", "Fetch API & CORS"], ["web-storage", "localStorage & Cookies"], ["web-workers", "Web Workers", "optional"]] },
          milestone: { title: "Async JavaScript Checkpoint", description: "Build zero-framework interactive apps with clean async state.", ctaLabel: "JavaScript Project Ideas", projectIdeas: ["Debounced typeahead search with AbortController", "Kanban task board using vanilla DOM & localStorage"] },
        },
      ],
    },
  ]),

  makeDomainSpec("typescript", "TypeScript", "Write type-safe, self-documenting JavaScript using structural typing, generics, narrowing, and utility types.", [
    {
      title: "Type System Foundations",
      description: "Annotations, interfaces vs types, unions, intersections, and narrowing.",
      cores: [
        {
          slug: "ts-basics",
          title: "Primitives, Unions & Type Narrowing",
          description: "Structural typing, unknown vs any, discriminated unions, and type guards.",
          leftGroup: { id: "core-types", title: "Core Constructs", items: [["interfaces-types", "type vs interface"], ["unions-literals", "Unions & Literal Types"], ["unknown-never", "unknown, void & never"], ["enums-const", "as const & Enums"]] },
          rightGroup: { id: "narrowing", title: "Control Flow Narrowing", items: [["typeof-in", "typeof, in & instanceof"], ["discriminated-unions", "Discriminated Unions"], ["type-predicates", "Custom Type Guards (is)"]] },
        },
      ],
    },
    {
      title: "Generics, Utility Types & Config",
      description: "Reusable generic constraints, mapped/conditional types, and tsconfig strictness.",
      cores: [
        {
          slug: "generics-advanced",
          title: "Generics, Utility & Mapped Types",
          description: "Generic constraints, keyof, typeof, Partial/Pick/Omit/Record, and infer.",
          leftGroup: { id: "generics-set", title: "Generics & Inference", items: [["generic-functions", "Generic Functions"], ["keyof-indexed", "keyof & Indexed Access"], ["conditional-infer", "Conditional Types & infer", "optional"]] },
          rightGroup: { id: "utilities-cfg", title: "Utilities & Tooling", items: [["utility-types", "Pick, Omit, Record, ReturnType"], ["tsconfig-strict", "tsconfig strict Mode"], ["zod-runtime", "Runtime Validation (Zod)"]] },
          milestone: { title: "Type-Safe Architecture Checkpoint", description: "Eliminate runtime type bugs across API boundaries.", ctaLabel: "TypeScript Project Ideas", projectIdeas: ["End-to-end type-safe REST client with Zod schemas", "Generic form state & validation helper library"] },
        },
      ],
    },
  ]),

  makeDomainSpec("python", "Python", "Learn Python from clean syntax and data structures to OOP, async I/O, testing, and production packaging.", [
    {
      title: "Python Core & Data Structures",
      description: "Syntax, control flow, built-in collections, comprehensions, and functions.",
      cores: [
        {
          slug: "python-basics",
          title: "Syntax, Collections & Comprehensions",
          description: "Lists, tuples, dicts, sets, slicing, f-strings, and list/dict comprehensions.",
          leftGroup: { id: "py-collections", title: "Built-in Data Structures", items: [["lists-tuples", "Lists & Tuples"], ["dicts-sets", "Dictionaries & Sets"], ["comprehensions", "Comprehensions & Generators"], ["strings-regex", "Strings & Regex"]] },
          rightGroup: { id: "py-functions", title: "Functions & Modules", items: [["args-kwargs", "*args, **kwargs & Lambdas"], ["decorators", "Decorators & Closures"], ["venv-pip", "venv, pip & uv/Poetry"]] },
        },
      ],
    },
    {
      title: "OOP, Typing, Async & Testing",
      description: "Classes, dataclasses, type hints, asyncio, and pytest.",
      cores: [
        {
          slug: "py-oop-typing",
          title: "OOP, Dataclasses & Type Hints",
          description: "Dunder methods, inheritance, dataclasses, Pydantic, and mypy/pyright.",
          leftGroup: { id: "py-oop", title: "Object-Oriented Python", items: [["classes-dunder", "Classes & __dunder__"], ["dataclasses-pydantic", "Dataclasses & Pydantic"], ["context-managers", "with & Context Managers"]] },
          rightGroup: { id: "py-quality", title: "Testing & Concurrency", items: [["pytest-fixtures", "pytest & Fixtures"], ["asyncio-httpx", "asyncio & httpx"], ["logging-errors", "Exceptions & Logging"]] },
          milestone: { title: "Production Python Checkpoint", description: "Build typed, tested Python CLI tools and services.", ctaLabel: "Python Project Ideas", projectIdeas: ["CLI log analyzer with dataclasses, typing & pytest", "Async web scraper / API aggregator with httpx"] },
        },
      ],
    },
  ]),
];

// Compact registry for remaining web & language roadmaps so each has 24-30+ domain-specific topics
const EXTRA_WEB_LANG: Array<{
  slug: string;
  title: string;
  desc: string;
  p1: [string, string, SubDef[], SubDef[]];
  p2: [string, string, SubDef[], SubDef[]];
  p3: [string, string, SubDef[], SubDef[]];
}> = [
  {
    slug: "java",
    title: "Java",
    desc: "Master modern Java (17/21+), JVM internals, OOP, Streams, concurrency, and Spring ecosystem.",
    p1: ["Java Core & JVM", "Syntax, types, OOP, and collections.", [["jvm-jre-jdk", "JVM, JRE & JDK"], ["oop-interfaces", "Interfaces & Abstract Classes"], ["records-sealed", "Records & Sealed Classes"], ["exceptions-io", "Exceptions & NIO.2"]], [["lists-maps", "ArrayList, HashMap & Set"], ["generics-java", "Java Generics"], ["enums-optionals", "Enums & Optional"]]],
    p2: ["Streams, Concurrency & Build", "Functional Java, threads, and Maven/Gradle.", [["lambdas-streams", "Lambdas & Streams API"], ["executors-completable", "CompletableFuture & Pools"], ["virtual-threads", "Virtual Threads (Java 21)", "optional"]], [["maven-gradle", "Maven & Gradle"], ["junit-mockito", "JUnit 5 & Mockito"], ["jdbc-jpa", "JDBC & JPA Basics"]]],
    p3: ["Production JVM Services", "Memory tuning, profiling, and Spring Boot.", [["gc-memory", "Heap, Stack & GC Tuning"], ["spring-boot-intro", "Spring Boot & DI"], ["docker-jvm", "Containerizing JVM Apps", "optional"]], [["rest-controllers", "REST Controllers"], ["logging-slf4j", "SLF4J & Actuator"], ["security-basics", "Auth & Validation"]]],
  },
  {
    slug: "go",
    title: "Go (Golang)",
    desc: "Build fast, concurrent backend services and CLIs with Go's simple type system and goroutines.",
    p1: ["Go Foundations", "Packages, structs, slices, maps, and interfaces.", [["slices-maps", "Slices, Arrays & Maps"], ["structs-methods", "Structs & Pointer Receivers"], ["interfaces-go", "Implicit Interfaces"], ["error-handling", "Explicit Error Wrapping"]], [["go-modules", "go.mod & Workspaces"], ["defer-panic", "defer, panic & recover"], ["fmt-json", "encoding/json & Tags"]]],
    p2: ["Concurrency & Standard Library", "Goroutines, channels, context, and net/http.", [["goroutines-channels", "Goroutines & Channels"], ["select-mutex", "select, sync.Mutex & WaitGroup"], ["context-cancel", "context.Context Cancellation"]], [["net-http", "net/http & Chi/Gin"], ["testing-bench", "go test & Benchmarks"], ["sql-pgx", "database/sql & pgx"]]],
    p3: ["Production Go Services", "Graceful shutdown, profiling, and gRPC.", [["pprof-race", "Race Detector & pprof"], ["graceful-shutdown", "Signals & Graceful Shutdown"], ["grpc-protobuf", "gRPC & Protobuf", "optional"]], [["structured-slog", "log/slog & Metrics"], ["docker-scratch", "Multi-stage Static Builds"], ["cobra-cli", "Cobra CLI Apps", "optional"]]],
  },
  {
    slug: "rust",
    title: "Rust",
    desc: "Write memory-safe, zero-cost systems and backend software with ownership, lifetimes, and Cargo.",
    p1: ["Ownership & Type System", "Move semantics, borrowing, enums, and pattern matching.", [["ownership-borrowing", "Ownership & Borrowing"], ["slices-strings", "String vs &str & Slices"], ["enums-match", "Enums, Option & Result"], ["lifetimes", "Lifetime Annotations"]], [["cargo-crates", "Cargo & Crates.io"], ["structs-traits", "Structs & Traits"], ["error-thiserror", "thiserror & anyhow"]]],
    p2: ["Iterators, Smart Pointers & Concurrency", "Closures, Box/Rc/Arc, threads, and Tokio async.", [["iterators-closures", "Iterators & Closures"], ["box-rc-arc", "Box, Rc, RefCell & Arc"], ["send-sync", "Send, Sync & Channels"]], [["tokio-async", "Tokio Async Runtime"], ["serde-json", "Serde Serialization"], ["macros-derive", "Declarative & Derive Macros", "optional"]]],
    p3: ["Systems, Web & FFI", "Axum/Actix APIs, unsafe boundaries, and testing.", [["axum-actix", "Axum / Actix-web APIs"], ["sqlx-postgres", "SQLx Compile-Time SQL"], ["unsafe-ffi", "Unsafe Rust & FFI", "optional"]], [["cargo-test-clippy", "cargo test, clippy & fmt"], ["criterion-bench", "Benchmarking & Flamegraphs"], ["wasm-rust", "Rust to WebAssembly", "optional"]]],
  },
  {
    slug: "cpp",
    title: "C++",
    desc: "Master modern C++ (17/20), RAII memory management, STL containers, templates, and performance.",
    p1: ["Memory, Pointers & RAII", "Stack vs heap, references, smart pointers, and classes.", [["pointers-refs", "Pointers & References"], ["raii-rule5", "RAII & Rule of Five"], ["unique-shared-ptr", "unique_ptr & shared_ptr"], ["const-constexpr", "const & constexpr"]], [["cmake-build", "CMake & Ninja"], ["classes-vtable", "Inheritance & Virtual Tables"], ["move-semantics", "Move Semantics & &&"]]],
    p2: ["STL, Templates & Modern C++", "Containers, algorithms, lambdas, and concepts.", [["stl-containers", "vector, map & unordered_map"], ["stl-algorithms", "Ranges & <algorithm>"], ["templates-concepts", "Templates & C++20 Concepts"]], [["lambdas-cpp", "Lambdas & Captures"], ["std-thread-mutex", "std::thread, mutex & atomic"], ["sanitizers", "ASan, UBSan & Valgrind"]]],
    p3: ["Systems Performance & Tooling", "Cache locality, profiling, and unit testing.", [["cache-locality", "Data-Oriented Cache Locality"], ["gtest-catch2", "GoogleTest / Catch2"], ["coroutines-cpp", "C++20 Coroutines", "optional"]], [["gdb-lldb", "GDB / LLDB Debugging"], ["perf-flamegraph", "perf & Profiling"], ["networking-asio", "Sockets & Boost.Asio", "optional"]]],
  },
  {
    slug: "csharp",
    title: "C# & .NET",
    desc: "Build enterprise APIs, cloud services, and desktop/game apps with C# 12, LINQ, and ASP.NET Core.",
    p1: ["C# Language & OOP", "Types, records, pattern matching, and LINQ.", [["records-nullable", "Records & Nullable Ref Types"], ["linq-queries", "LINQ & IEnumerable"], ["async-task", "async/await & Task"], ["generics-delegates", "Generics & Delegates"]], [["dotnet-cli", ".NET CLI & NuGet"], ["interfaces-di", "Interfaces & DI"], ["collections-span", "Collections & Span<T>", "optional"]]],
    p2: ["ASP.NET Core & Data", "Minimal APIs, Entity Framework Core, and middleware.", [["minimal-apis", "Minimal APIs & Controllers"], ["ef-core", "Entity Framework Core"], ["middleware-filters", "Middleware & Filters"]], [["fluent-validation", "Validation & ProblemDetails"], ["xunit-moq", "xUnit & Integration Tests"], ["jwt-identity", "ASP.NET Identity & JWT"]]],
    p3: ["Cloud, Performance & Observability", "Background workers, OpenTelemetry, and Docker.", [["hosted-services", "BackgroundService Workers"], ["serilog-otel", "Serilog & OpenTelemetry"], ["signalr-grpc", "SignalR & gRPC", "optional"]], [["memory-gc-net", ".NET GC & Allocation Tuning"], ["docker-dotnet", "Containerizing .NET"], ["blazor-intro", "Blazor Overview", "optional"]]],
  },
  {
    slug: "php",
    title: "PHP",
    desc: "Build modern web backends with typed PHP 8.3+, Composer, Laravel, and automated testing.",
    p1: ["Modern PHP 8+ Core", "Strict types, OOP, Composer autoloading, and PDO.", [["strict-types", "PHP 8 Types, Union & Match"], ["composer-psr4", "Composer & PSR-4"], ["pdo-prepared", "PDO & Prepared Statements"], ["oop-traits", "Classes, Traits & Attributes"]], [["arrays-strings", "Arrays & String Functions"], ["sessions-cookies", "Sessions & Cookies"], ["error-exceptions", "Exceptions & Error Handling"]]],
    p2: ["Laravel & MVC Architecture", "Routing, Eloquent ORM, migrations, and queues.", [["laravel-routing", "Routing & Middleware"], ["eloquent-orm", "Eloquent & Migrations"], ["blade-inertia", "Blade / API Resources"]], [["validation-requests", "Form Requests & Policies"], ["queues-jobs", "Queues & Scheduled Jobs"], ["pest-phpunit", "Pest & PHPUnit Testing"]]],
    p3: ["Security & Deployment", "CSRF/XSS protection, OPcache, and PHP-FPM.", [["php-security", "CSRF, XSS & Password Hashing"], ["opcache-fpm", "OPcache & PHP-FPM Tuning"], ["symfony-overview", "Symfony Components", "optional"]], [["redis-cache-php", "Redis Caching"], ["docker-php", "Nginx + PHP-FPM Docker"], ["phpstan-psalm", "PHPStan Static Analysis"]]],
  },
  {
    slug: "ruby",
    title: "Ruby",
    desc: "Master expressive Ruby syntax, blocks, metaprogramming, and Ruby on Rails web development.",
    p1: ["Ruby Core & Idioms", "Objects, blocks, procs, enumerables, and Bundler.", [["blocks-procs", "Blocks, Procs & Lambdas"], ["enumerable", "Enumerable Mastery"], ["classes-modules", "Classes, Modules & Mixins"], ["bundler-gems", "Bundler & Gems"]], [["symbols-hashes", "Symbols & Hashes"], ["exceptions-ruby", "Begin/Rescue & Exceptions"], ["rspec-basics", "RSpec Unit Testing"]]],
    p2: ["Ruby on Rails", "MVC, ActiveRecord, migrations, and Hotwire.", [["rails-mvc", "Rails Routing & Controllers"], ["activerecord", "ActiveRecord & Migrations"], ["hotwire-turbo", "Hotwire / Turbo", "optional"]], [["validations-callbacks", "Validations & Scopes"], ["actionmailer-jobs", "ActiveJob & Sidekiq"], ["devise-auth", "Authentication & Pundit"]]],
    p3: ["Performance & Production", "N+1 prevention, Puma tuning, and RuboCop.", [["bullet-nplus1", "N+1 Query Prevention"], ["puma-threads", "Puma & Concurrency"], ["metaprogramming", "Ruby Metaprogramming", "optional"]], [["rubocop-lint", "RuboCop & StandardRB"], ["caching-rails", "Fragment & Russian Doll Caching"], ["capybara-system", "Capybara System Tests"]]],
  },
  {
    slug: "swift",
    title: "Swift",
    desc: "Develop fast, safe iOS and macOS apps with Swift, SwiftUI, structured concurrency, and XCTest.",
    p1: ["Swift Language Core", "Optionals, value types, protocols, and closures.", [["optionals-guard", "Optionals & guard let"], ["structs-vs-classes", "Value vs Reference Types"], ["protocols-generics", "Protocols & Generics"], ["closures-arc", "Closures & ARC Memory"]], [["spm-xcode", "Swift Package Manager"], ["enums-associated", "Enums & Associated Values"], ["error-throws", "throws & Result Type"]]],
    p2: ["SwiftUI & Concurrency", "Declarative UI, state wrappers, async/await, and actors.", [["swiftui-views", "SwiftUI Views & Modifiers"], ["state-observable", "@State, @Observable & Binding"], ["async-actors", "async/await, Task & Actors"]], [["navigation-stack", "NavigationStack & Sheets"], ["urlsession-codable", "URLSession & Codable"], ["swiftdata-coredata", "SwiftData / CoreData", "optional"]]],
    p3: ["Testing & App Store Release", "XCTest, Instruments profiling, and TestFlight.", [["xctest-ui", "XCTest & UI Testing"], ["instruments-perf", "Instruments & Leaks"], ["combine-reactive", "Combine Framework", "optional"]], [["accessibility-ios", "VoiceOver & Dynamic Type"], ["keychain-security", "Keychain & App Transport"], ["testflight-signing", "Code Signing & TestFlight"]]],
  },
  {
    slug: "kotlin",
    title: "Kotlin",
    desc: "Build expressive Android and JVM backends with Kotlin null-safety, coroutines, Flow, and Ktor.",
    p1: ["Kotlin Fundamentals", "Null safety, data classes, extension functions, and collections.", [["null-safety", "Null Safety (?, ?:, !!)"], ["data-sealed", "Data & Sealed Classes"], ["extensions-scope", "Extensions & Scope Functions"], ["collections-seq", "Collections & Sequences"]], [["gradle-kts", "Gradle Kotlin DSL"], ["lambdas-inline", "Lambdas & Higher-Order"], ["generics-variance", "Generics & in/out Variance"]]],
    p2: ["Coroutines & Reactive Flow", "Structured concurrency, dispatchers, StateFlow, and channels.", [["suspend-launch", "suspend, launch & async"], ["dispatchers-scope", "Dispatchers & Structured Scope"], ["flow-stateflow", "Flow, StateFlow & SharedFlow"]], [["serialization-kx", "kotlinx.serialization"], ["ktor-retrofit", "Ktor / Retrofit Networking"], ["kotest-junit", "JUnit5, MockK & Turbine"]]],
    p3: ["Android / KMP & Backend", "Jetpack Compose, Kotlin Multiplatform, and Ktor/Spring.", [["jetpack-compose", "Jetpack Compose UI"], ["kmp-overview", "Kotlin Multiplatform", "optional"], ["ktor-backend", "Ktor Server APIs", "optional"]], [["detekt-ktlint", "ktlint & Detekt"], ["proguard-r8", "R8 Shrinking & ProGuard"], ["profiling-leak", "Memory & LeakCanary"]]],
  },
  {
    slug: "nodejs",
    title: "Node.js",
    desc: "Build scalable network services and APIs using Node.js, libuv event loop, streams, and TypeScript.",
    p1: ["Runtime & Event Loop", "libuv phases, CommonJS vs ESM, buffers, and streams.", [["event-loop-libuv", "Event Loop & libuv Phases"], ["esm-cjs", "ESM vs CommonJS"], ["streams-buffers", "Streams, Pipes & Buffers"], ["fs-path-os", "fs/promises, path & process"]], [["npm-pnpm", "npm, pnpm & package.json"], ["env-config", "Env Config & Zod"], ["error-events", "EventEmitter & Errors"]]],
    p2: ["APIs, Databases & Auth", "HTTP servers, Express/Fastify, PostgreSQL/Prisma, and Redis.", [["http-fastify", "HTTP, Express & Fastify"], ["prisma-pg", "PostgreSQL & Prisma/pg"], ["jwt-sessions", "JWT, Cookies & Sessions"]], [["zod-validation-node", "Request Validation"], ["redis-bullmq", "Redis & BullMQ Queues"], ["websockets-sse", "WebSockets & SSE", "optional"]]],
    p3: ["Scaling, Security & Ops", "Worker threads, clustering, Pino logging, and testing.", [["worker-threads", "Worker Threads & Cluster"], ["helmet-rate-limit", "Helmet, CORS & Rate Limit"], ["vitest-supertest", "Vitest & Supertest"]], [["pino-otel", "Pino Logging & Tracing"], ["graceful-node", "SIGTERM Graceful Shutdown"], ["docker-node", "Production Node Dockerfile"]]],
  },
  {
    slug: "express",
    title: "Express.js",
    desc: "Design clean, modular REST APIs with Express middleware, validation, auth, and error handling.",
    p1: ["Routing & Middleware", "App setup, router modules, middleware pipeline, and request parsing.", [["express-app", "App & express.Router()"], ["middleware-chain", "Middleware & next(err)"], ["body-parsing", "JSON, URL-encoded & Multer"], ["env-structure", "Layered Folder Structure"]], [["cors-helmet", "CORS & Helmet Security"], ["morgan-pino", "Request Logging"], ["static-compression", "Static Files & Compression"]]],
    p2: ["Validation, DB & Auth", "Zod/Joi schemas, PostgreSQL/MongoDB, and JWT/session auth.", [["zod-express", "Schema Validation Middleware"], ["db-integration", "Prisma / Mongoose Integration"], ["auth-middleware", "JWT & Role Guards"]], [["async-error-wrapper", "Central Error Handler"], ["pagination-filtering", "Pagination & Filtering"], ["rate-limiting", "express-rate-limit"]]],
    p3: ["Testing & Production", "Supertest integration suites, OpenAPI docs, and deployment.", [["supertest-api", "Supertest & Vitest/Jest"], ["swagger-openapi", "Swagger / OpenAPI Docs"], ["graceful-express", "Graceful Shutdown", "optional"]], [["caching-redis-exp", "Redis Response Caching"], ["pm2-docker", "Docker & Healthchecks"], ["security-checklist", "OWASP Express Checklist"]]],
  },
  {
    slug: "nestjs",
    title: "NestJS",
    desc: "Architect modular, enterprise-grade TypeScript backends with NestJS DI, guards, pipes, and TypeORM/Prisma.",
    p1: ["Modules, DI & Controllers", "Decorators, dependency injection, providers, and DTOs.", [["modules-di", "Modules & Dependency Injection"], ["controllers-dto", "Controllers & DTOs"], ["pipes-validation", "ValidationPipe & class-validator"], ["config-module", "ConfigModule & Env"]], [["providers-scope", "Provider Scopes"], ["lifecycle-hooks", "Lifecycle Hooks"], ["swagger-nest", "@nestjs/swagger OpenAPI"]]],
    p2: ["Guards, Interceptors & Persistence", "Auth guards, exception filters, Prisma/TypeORM, and queues.", [["guards-auth", "Guards & Passport/JWT"], ["interceptors-filters", "Interceptors & Exception Filters"], ["typeorm-prisma", "Prisma / TypeORM Integration"]], [["bullmq-nest", "BullMQ Queues & Cron"], ["websockets-nest", "Gateways & WebSockets", "optional"], ["graphql-nest", "Code-First GraphQL", "optional"]]],
    p3: ["Testing & Microservices", "TestingModule, E2E with Supertest, and microservice transports.", [["testing-module", "Test.createTestingModule"], ["e2e-supertest", "E2E API Suites"], ["microservices-rmq", "Microservices (Redis/RMQ)", "optional"]], [["pino-logger", "Structured Logging"], ["health-terminus", "@nestjs/terminus Health"], ["docker-nest", "Production Build & Docker"]]],
  },
  {
    slug: "django",
    title: "Django",
    desc: "Build secure, database-driven Python web apps and APIs with Django ORM, DRF, and Celery.",
    p1: ["Models, Views & Templates", "MVT architecture, ORM queries, migrations, and Django Admin.", [["mvt-urls", "URLs, Views & Templates"], ["django-orm", "Models & QuerySets"], ["migrations-db", "makemigrations & migrate"], ["django-admin", "Customizing Django Admin"]], [["forms-validation", "Forms & ModelForms"], ["static-media", "Static & Media Storage"], ["settings-env", "Split Settings & Env"]]],
    p2: ["Django REST Framework & Auth", "Serializers, ViewSets, permissions, and JWT/session auth.", [["drf-serializers", "DRF Serializers & ViewSets"], ["drf-permissions", "Permissions & Throttling"], ["auth-allauth", "Auth, Session & JWT"]], [["select-prefetch", "select_related & prefetch_related"], ["signals-middleware", "Middleware & Signals"], ["drf-spectacular", "OpenAPI with drf-spectacular"]]],
    p3: ["Async, Celery & Production", "Background tasks, caching, pytest-django, and Gunicorn.", [["celery-redis", "Celery & Redis Workers"], ["pytest-django", "pytest-django & FactoryBoy"], ["channels-ws", "Django Channels (ASGI)", "optional"]], [["cache-framework", "Django Cache & Redis"], ["gunicorn-nginx", "Gunicorn, Whitenoise & Nginx"], ["security-deploy", "check --deploy & CSRF/CSP"]]],
  },
  {
    slug: "fastapi",
    title: "FastAPI",
    desc: "Create high-performance async Python APIs with Pydantic v2, OpenAPI, SQLAlchemy, and pytest.",
    p1: ["Path Ops & Pydantic v2", "Type hints, request/response models, and automatic OpenAPI docs.", [["path-query-params", "Path & Query Validation"], ["pydantic-v2", "Pydantic v2 BaseModel & Validators"], ["depends-di", "Depends() Dependency Injection"], ["openapi-docs", "Swagger & ReDoc Customization"]], [["async-def-vs-def", "async def vs def Threadpool"], ["status-exceptions", "HTTPException & Handlers"], ["settings-pydantic", "pydantic-settings"]]],
    p2: ["Database, Auth & Background Tasks", "Async SQLAlchemy/Alembic, OAuth2 JWT, and middleware.", [["sqlalchemy-async", "Async SQLAlchemy 2.0"], ["alembic-migrations", "Alembic Migrations"], ["oauth2-jwt-fa", "OAuth2 Password & JWT"]], [["background-tasks", "BackgroundTasks & ARQ/Celery"], ["cors-middleware", "CORS & Custom Middleware"], ["file-streaming", "UploadFile & StreamingResponse"]]],
    p3: ["Testing & Production Deployment", "TestClient, httpx AsyncClient, Uvicorn/Gunicorn, and observability.", [["pytest-httpx", "pytest & httpx.AsyncClient"], ["uvicorn-workers", "Uvicorn & Gunicorn Workers"], ["otel-prometheus", "Logging & OpenTelemetry"]], [["rate-limit-redis", "Redis Rate Limiting"], ["docker-fastapi", "Multi-stage FastAPI Docker"], ["graphql-strawberry", "Strawberry GraphQL", "optional"]]],
  },
  {
    slug: "spring-boot",
    title: "Spring Boot",
    desc: "Build resilient enterprise Java backends with Spring IoC, Spring Data JPA, Spring Security, and Actuator.",
    p1: ["Core IoC & Web MVC", "Auto-configuration, beans, RestController, and Bean Validation.", [["ioc-beans", "IoC Container & @Bean"], ["rest-controller", "@RestController & DTOs"], ["bean-validation", "Jakarta Validation (@Valid)"], ["profiles-yaml", "application.yml & Profiles"]], [["controller-advice", "@ControllerAdvice Errors"], ["lombok-records", "Records & MapStruct"], ["openapi-springdoc", "SpringDoc OpenAPI"]]],
    p2: ["Spring Data JPA & Security", "Repositories, transactions, Flyway, and JWT/OAuth2 Security.", [["spring-data-jpa", "Spring Data JPA & @Transactional"], ["flyway-liquibase", "Flyway / Liquibase Migrations"], ["spring-security", "Spring Security FilterChain"]], [["oauth2-jwt-sb", "OAuth2 Resource Server / JWT"], ["nplus1-fetch", "EntityGraph & Fetch Tuning"], ["kafka-rabbit-sb", "Spring Kafka / AMQP", "optional"]]],
    p3: ["Testing & Cloud Native", "MockMvc, Testcontainers, Actuator metrics, and native/Docker builds.", [["mockmvc-webtest", "@WebMvcTest & MockMvc"], ["testcontainers", "Testcontainers Integration"], ["actuator-micrometer", "Actuator & Micrometer"]], [["resilience4j", "Resilience4j Circuit Breakers"], ["virtual-threads-sb", "Virtual Threads in Spring"], ["buildpacks-docker", "Cloud Native Buildpacks"]]],
  },
  {
    slug: "angular",
    title: "Angular",
    desc: "Build structured enterprise SPAs with Angular standalone components, Signals, RxJS, and reactive forms.",
    p1: ["Components, Templates & DI", "Standalone components, control flow (@if/@for), and services.", [["standalone-comps", "Standalone Components"], ["template-syntax", "@if, @for & Pipes"], ["di-services", "Hierarchical DI & Services"], ["signals-intro", "Angular Signals"]], [["angular-cli", "Angular CLI & Workspaces"], ["inputs-outputs", "input() & output()"], ["styling-encap", "ViewEncapsulation & SCSS"]]],
    p2: ["RxJS, Routing & Reactive Forms", "Observables, HttpClient interceptors, guards, and typed forms.", [["rxjs-operators", "RxJS (switchMap, combineLatest)"], ["angular-router", "Router, Lazy Routes & Guards"], ["reactive-forms", "Typed Reactive Forms"]], [["httpclient-interceptors", "HttpClient & Interceptors"], ["async-pipe-interop", "toSignal & AsyncPipe"], ["ngrx-signals", "NgRx SignalStore", "optional"]]],
    p3: ["SSR, Testing & Performance", "OnPush change detection, deferrable views, and Jasmine/Jest.", [["onpush-zoneless", "OnPush & Zoneless"], ["defer-ssr", "@defer & Angular SSR"], ["karma-jest-pw", "Unit & Playwright Tests"]], [["a11y-cdk", "Angular CDK & a11y"], ["bundle-budgets", "Bundle Budgets & Lighthouse"], ["nx-monorepo", "Nx Monorepo", "optional"]]],
  },
  {
    slug: "vue",
    title: "Vue.js",
    desc: "Create approachable, reactive web UIs with Vue 3 Composition API, Pinia, Vue Router, and Vite.",
    p1: ["Template Syntax & Reactivity", "SFCs, ref/reactive, computed, watch, and directives.", [["sfc-script-setup", "SFC & <script setup>"], ["ref-reactive", "ref(), reactive() & computed"], ["watch-effects", "watch & watchEffect"], ["directives-slots", "v-model, Slots & Props"]], [["vite-vue", "Vite & Volar Tooling"], ["lifecycle-vue", "Lifecycle Hooks"], ["provide-inject", "provide / inject"]]],
    p2: ["Routing, Pinia & Composables", "Reusable composables, Pinia stores, and Vue Router.", [["composables", "Custom Composables"], ["vue-router", "Vue Router & Nav Guards"], ["pinia-store", "Pinia State Management"]], [["async-components", "Suspense & Async Components"], ["vee-validate", "Form Validation (VeeValidate)"], ["vueuse", "VueUse Utilities", "optional"]]],
    p3: ["Nuxt, Testing & Performance", "Vitest, Vue Test Utils, SSR with Nuxt, and transitions.", [["vitest-vue", "Vitest & Vue Test Utils"], ["nuxt-ssr", "Nuxt 3 SSR Overview", "optional"], ["keepalive-tele", "KeepAlive & Teleport"]], [["perf-v-memo", "v-memo & Lazy Routes"], ["a11y-vue", "Accessible Components"], ["pw-vue", "Playwright E2E"]]],
  },
  {
    slug: "svelte",
    title: "Svelte & SvelteKit",
    desc: "Build ultra-fast compiled web apps with Svelte 5 Runes, SvelteKit routing, load functions, and form actions.",
    p1: ["Svelte 5 Runes & Components", "Compile-time reactivity ($state, $derived, $effect) and snippets.", [["runes-state", "$state, $derived & $effect"], ["props-snippets", "$props & Snippets"], ["bindings-events", "Bindings & Transitions"], ["stores-context", "Context & Legacy Stores"]], [["svelte-vite", "Vite & Svelte Inspector"], ["css-scoping", "Scoped Component CSS"], ["actions-use", "use:actions DOM Hooks"]]],
    p2: ["SvelteKit Full-Stack", "File routing, +page.server.ts load functions, and progressive forms.", [["kit-routing", "Layouts, +page & +server"], ["load-functions", "Universal & Server load()"], ["form-actions", "Progressive Form Actions"]], [["hooks-server", "hooks.server.ts & Auth"], ["adapters-deploy", "Adapters (Node, Vercel, Static)"], ["superforms", "SvelteKit Superforms", "optional"]]],
    p3: ["Testing & Performance", "Vitest, Playwright, preloading, and SSR streaming.", [["vitest-svelte", "Vitest Component Tests"], ["playwright-kit", "Playwright Integration"], ["streaming-promises", "Streaming Promises in load()"]], [["a11y-compiler", "Built-in a11y Warnings"], ["seo-kit", "Meta Tags & Sitemaps"], ["env-private-public", "$env/static & $env/dynamic"]]],
  },
  {
    slug: "html-css",
    title: "HTML & CSS",
    desc: "Master semantic HTML5, modern CSS Grid/Flexbox, custom properties, animations, and responsive design.",
    p1: ["Semantic HTML5", "Document outline, landmarks, media, tables, and accessible forms.", [["landmarks-outline", "Landmarks & Heading Hierarchy"], ["forms-inputs", "Forms, Labels & Validation"], ["media-picture", "<picture>, <svg> & Video"], ["meta-seo-html", "Meta Tags & Open Graph"]], [["tables-aria", "Accessible Tables & ARIA"], ["microdata-head", "Favicon & Preload Hints"], ["emmet-devtools", "Emmet & DOM Inspector"]]],
    p2: ["CSS Layout & Cascade", "Specificity, box model, Flexbox, CSS Grid, and positioning.", [["cascade-specificity", "Cascade, Layers & Specificity"], ["box-model-units", "Box Model, rem, vw & clamp()"], ["flexbox-1d", "Flexbox Alignment & Wrap"], ["css-grid-2d", "CSS Grid & Subgrid"]], [["custom-properties", "CSS Variables (--tokens)"], ["responsive-cq", "Media & Container Queries"], ["pseudo-selectors", ":has(), :is() & ::before"]]],
    p3: ["Animations, Print & Polish", "Transitions, keyframes, dark mode, and layout performance.", [["transitions-keyframes", "Transitions & Keyframes"], ["prefers-reduced-motion", "Reduced Motion & Dark Mode"], ["compositor-perf", "Transform/Opacity GPU Layers"]], [["scroll-snap", "Scroll Snap & Sticky"], ["bem-citrus", "Naming & Architecture", "optional"], ["lighthouse-css", "Unused CSS & Contrast Audit"]]],
  },
  {
    slug: "tailwind-css",
    title: "Tailwind CSS",
    desc: "Design consistent, responsive UIs rapidly using utility-first tokens, variants, and component patterns.",
    p1: ["Utility-First Core", "Spacing, typography, colors, flexbox/grid utilities, and states.", [["spacing-sizing", "Spacing, Sizing & Typography"], ["flex-grid-tw", "Flex & Grid Utilities"], ["hover-focus-states", "hover:, focus-visible: & group-"], ["responsive-tw", "sm:, md:, lg: Breakpoints"]], [["preflight-reset", "Preflight & Base Layer"], ["arbitrary-values", "Arbitrary Values & Calc"], ["prettier-plugin", "Class Sorting Plugin"]]],
    p2: ["Design Tokens & Theming", "tailwind.config / CSS @theme, dark mode, and reusable variants.", [["theme-tokens", "Custom Colors, Fonts & Spacing"], ["dark-mode-tw", "Dark Mode & CSS Variables"], ["cva-variants", "CVA & tailwind-merge"]], [["forms-typography", "@tailwindcss/typography & Forms"], ["container-queries-tw", "Container Queries"], ["animations-tw", "Transitions & Keyframes"]]],
    p3: ["Production & Component Libraries", "Purging/content scanning, shadcn/ui patterns, and accessibility.", [["content-purging", "Content Scanning & Bundle Size"], ["shadcn-patterns", "Headless UI / Radix + Tailwind"], ["focus-rings-a11y", "Accessible Focus & Contrast"]], [["rtl-logical", "Logical Properties (ms/me/ps)"], ["print-utilities", "print: Utilities", "optional"], ["design-handoff", "Figma Tokens to Tailwind"]]],
  },
  {
    slug: "graphql",
    title: "GraphQL",
    desc: "Design strongly-typed APIs with GraphQL schemas, resolvers, DataLoader, caching, and federation.",
    p1: ["Schema & Query Language", "SDL types, queries, mutations, fragments, and variables.", [["sdl-types", "SDL Types, Inputs & Enums"], ["queries-mutations", "Queries, Mutations & Variables"], ["fragments-unions", "Fragments, Interfaces & Unions"], ["introspection", "Introspection & Codegen"]], [["apollo-sandbox", "GraphQL Playground / Sandbox"], ["nullability-design", "Nullability Best Practices"], ["pagination-relay", "Relay Cursor Connections"]]],
    p2: ["Resolvers, N+1 & Security", "Context, DataLoader batching, auth, and query complexity limits.", [["resolvers-context", "Resolvers & Request Context"], ["dataloader-n1", "DataLoader & N+1 Batching"], ["depth-complexity", "Depth & Complexity Limiting"]], [["jwt-directives", "Auth Directives & Field Guards"], ["error-extensions", "Typed Union Errors vs Extensions"], ["subscriptions-ws", "Subscriptions (graphql-ws)", "optional"]]],
    p3: ["Clients, Caching & Federation", "Apollo/urql normalized cache, persisted queries, and subgraphs.", [["apollo-urql", "Apollo Client / urql Cache"], ["persisted-queries", "Persisted Queries (APQ)"], ["federation-subgraphs", "Apollo Federation Subgraphs", "optional"]], [["graphql-codegen", "GraphQL Code Generator"], ["testing-gql", "Schema & Resolver Tests"], ["monitoring-tracing", "Field-Level Tracing"]]],
  },
  {
    slug: "rest-apis",
    title: "REST API Design",
    desc: "Architect intuitive, evolvable HTTP APIs with resource modeling, OpenAPI, pagination, and idempotency.",
    p1: ["HTTP Semantics & Resource Modeling", "Resources vs RPC, HTTP methods, status codes, and content negotiation.", [["resource-naming", "Resource URI Modeling"], ["http-methods", "GET, POST, PUT, PATCH, DELETE"], ["status-codes", "2xx, 4xx & 5xx Semantics"], ["rfc9457-errors", "RFC 9457 Problem Details"]], [["content-negotiation", "Content-Type & Accept Headers"], ["versioning-rest", "URI vs Header Versioning"], ["hateoas-links", "HATEOAS & Hypermedia", "optional"]]],
    p2: ["Pagination, Filtering & Safety", "Cursor pagination, sorting, idempotency keys, and rate limiting.", [["cursor-pagination", "Offset vs Cursor Pagination"], ["filtering-sorting", "Filtering, Sorting & Sparse Fields"], ["idempotency-keys", "Idempotency-Key & Retries"]], [["etag-caching", "ETag, If-None-Match & Cache-Control"], ["rate-limit-headers", "RateLimit Headers & 429"], ["bulk-async-jobs", "202 Accepted & Async Jobs"]]],
    p3: ["Contracts, Security & Governance", "OpenAPI 3.1, spectral linting, OAuth2 scopes, and webhooks.", [["openapi-31", "OpenAPI 3.1 Specification"], ["oauth-scopes", "OAuth2 Scopes & API Keys"], ["webhooks-hmac", "Signed Webhooks (HMAC)"]], [["contract-testing", "Contract Testing (Prism/Pact)"], ["backward-compat", "Deprecation & Sunset Headers"], ["api-gateway-rest", "API Gateway Patterns"]]],
  },
];

const ALL_WEB_LANG_SPECS: CompactRoadmapSpec[] = [
  ...SPECS,
  ...EXTRA_WEB_LANG.map((x) =>
    makeDomainSpec(x.slug, x.title, x.desc, [
      {
        title: x.p1[0],
        description: x.p1[1],
        cores: [
          {
            slug: `${x.slug}-core-1`,
            title: x.p1[0],
            description: x.p1[1],
            leftGroup: { id: "p1-left", title: "Core Concepts", items: x.p1[2] },
            rightGroup: { id: "p1-right", title: "Tooling & Mechanics", items: x.p1[3] },
          },
        ],
      },
      {
        title: x.p2[0],
        description: x.p2[1],
        cores: [
          {
            slug: `${x.slug}-core-2`,
            title: x.p2[0],
            description: x.p2[1],
            leftGroup: { id: "p2-left", title: "Patterns & Frameworks", items: x.p2[2] },
            rightGroup: { id: "p2-right", title: "Data & Integration", items: x.p2[3] },
            milestone: {
              title: `${x.title} Intermediate Checkpoint`,
              description: `Practice building a real ${x.title} project combining core concepts and ecosystem tools.`,
              ctaLabel: `${x.title} Project Ideas`,
              projectIdeas: [
                `Build a tested ${x.title} service or interactive app with clean module boundaries`,
                `Add structured error handling, validation, and automated tests in ${x.title}`,
              ],
            },
          },
        ],
      },
      {
        title: x.p3[0],
        description: x.p3[1],
        cores: [
          {
            slug: `${x.slug}-core-3`,
            title: x.p3[0],
            description: x.p3[1],
            leftGroup: { id: "p3-left", title: "Performance & Architecture", items: x.p3[2] },
            rightGroup: { id: "p3-right", title: "Production & Quality", items: x.p3[3] },
          },
        ],
      },
    ])
  ),
];

export const WEB_AND_LANGUAGE_ROADMAPS: Record<string, FlagshipRoadmapData> = Object.fromEntries(
  ALL_WEB_LANG_SPECS.map((spec) => [spec.slug, buildStructuredRoadmap(spec)])
);
