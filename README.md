# Aeterna CareerEdge

Aeterna CareerEdge is an AI-assisted career development and employability platform for students. It brings student profile information, career preparation tools, job discovery, applications, and progress tracking into one place.

The application lives in the **aeterna-careeredge/** directory.

## Product overview

The **Student Career Passport** is the central profile and source of student-provided career information. Features can use this shared profile so students do not need to repeatedly enter the same education, skills, projects, and experience details.

Documented platform capabilities include:

- Student registration, sign-in, session management, and account recovery
- Guided onboarding and a central Career Passport
- Resume creation, versioning, analysis, and PDF export
- Statement of Purpose (SOP) preparation
- Career discovery, job search, and application tracking
- Interview preparation, career roadmaps, and progress tracking
- Document upload and private document storage
- AI-assisted career and resume suggestions
- Lead capture, email notifications, and optional CRM integration
- Consent, privacy, and account-data management foundations

AI-generated suggestions are advisory. Students should review generated content and confirm that personal achievements and application details are accurate before using them.

## Technology stack

- **Web framework:** Next.js 16 (App Router)
- **UI:** React 19 and Tailwind CSS 4
- **Language:** TypeScript
- **Database access:** Prisma ORM
- **Database:** PostgreSQL (configured through Prisma)
- **Authentication/security:** JWT-based sessions using jose, password hashing with bcryptjs
- **Integrations:** Supabase, Resend, Razorpay, OAuth providers, and external job/AI services as configured

See aeterna-careeredge/docs/ARCHITECTURE.md for the architecture and data-governance conventions.

## Prerequisites

- Node.js (use a current LTS release compatible with the dependencies)
- npm
- A PostgreSQL database
- Credentials for any external services you intend to enable

## Getting started

Open a terminal at the workspace root, then enter the application directory:

    cd aeterna-careeredge

Install dependencies:

    npm install

Configure environment variables in a local .env file. At minimum, configure the database connection values required by Prisma:

    DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
    DIRECT_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"

Add the authentication secret and the provider credentials required by the features you want to use. Common integrations include email (Resend), AI services, OAuth, payments (Razorpay), and storage. Refer to the environment-variable section in PRODUCTION_READINESS_REPORT.md and the relevant integration code. Never commit real secrets or production credentials.

Generate the Prisma client and apply the development migrations:

    npm run db:generate
    npm run db:migrate

Start the local development server:

    npm run dev

Then visit http://localhost:3000.

## Available scripts

Run these from aeterna-careeredge/:

| Command | Purpose |
| --- | --- |
| npm run dev | Start the Next.js development server |
| npm run build | Generate the Prisma client and create a production build |
| npm run start | Start the production server (after building) |
| npm run lint | Run ESLint |
| npm test | Run the configured authentication, integration, and lead-rate-limit test scripts |
| npm run test:integrations | Run integration tests |
| npm run db:generate | Generate the Prisma client |
| npm run db:migrate | Run Prisma development migrations |
| npm run db:studio | Open Prisma Studio |

## Project structure

    CareerEdge/
    ├── README.md
    └── aeterna-careeredge/
        ├── docs/
        │   ├── ARCHITECTURE.md
        │   └── AI_INTEGRATION.md
        ├── prisma/
        │   └── schema.prisma
        ├── public/
        ├── src/
        │   ├── app/          # Next.js routes and pages
        │   ├── components/   # UI components
        │   └── lib/          # Application services and shared logic
        ├── package.json
        └── ...

## Architecture and project guidance

- Read the architecture specification before changing core data flows.
- Read docs/AI_INTEGRATION.md before changing AI-provider behavior.
- The Career Passport is intended to be the central source for student profile information.
- Keep AI-generated suggestions distinct from verified or student-confirmed facts.
- Keep private documents behind server-side ownership checks; do not expose private storage URLs.
- Keep secrets on the server. Only intentionally public configuration belongs in NEXT_PUBLIC_ variables.
- Treat integrations as external boundaries. Do not assume a provider is active until its credentials and configuration are supplied.

## Deployment

Build and run the production application from aeterna-careeredge/:

    npm run build
    npm run start

Before deploying, configure production database URLs, authentication secrets, the canonical application URL, and all credentials for enabled integrations in your hosting provider's environment settings. Configure DNS and HTTPS for the production domain, apply the appropriate database migrations, and verify OAuth redirect URLs and payment/email webhooks.

Do not use development credentials or mock integrations in production. Review PRODUCTION_READINESS_REPORT.md and WEBSITE_LAUNCH_AUDIT.md as historical project audit documents; re-verify their findings against the current code and deployment configuration before relying on them.

## Contributing

1. Create a focused branch for your change.
2. Follow the architecture and security conventions documented above.
3. Run the relevant tests and lint checks.
4. Review the final diff and ensure no secrets, local database files, or generated artifacts are committed.
