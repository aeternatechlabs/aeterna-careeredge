import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  Rocket,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const trustItems = [
  { icon: CheckCircle2, iconClass: "text-success", label: "Free to start" },
  {
    icon: ShieldCheck,
    iconClass: "text-success",
    label: "Your data stays private",
  },
  {
    icon: MapPin,
    iconClass: "text-primary",
    label: "Bengaluru · Mysuru · Belagavi",
  },
];

export function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden bg-background">
      {/* Subtle background gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-white via-background to-gold-soft/30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,rgba(122,15,31,0.05),transparent_55%)]"
      />

      <div className="page-container grid items-center gap-10 py-12 sm:gap-12 sm:py-16 lg:min-h-[700px] lg:grid-cols-2 lg:gap-14 lg:py-10 xl:min-h-[760px] xl:gap-20">
        {/* Hero content */}
        <div className="relative z-10">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-medium text-primary shadow-sm sm:mb-6 sm:px-4 sm:py-2 sm:text-sm">
              <span
                aria-hidden="true"
                className="h-2 w-2 animate-pulse rounded-full bg-gold"
              />
              Your future starts here
            </div>
          </div>

          <h1 className="max-w-2xl font-heading text-[2rem] font-extrabold leading-[1.15] tracking-tight text-primary min-[375px]:text-4xl sm:text-5xl lg:text-6xl">
            Build your career.
            <span className="mt-1 block text-primary">Study abroad.</span>
            <span className="mt-1 inline-block max-w-full text-foreground">
              <span>Get hired.</span>
              <Image
                src="/assets/images/svgs/underline.svg"
                width={120}
                height={12}
                alt=""
                className="w-44 object-cover sm:w-56 lg:w-70 xl:w-80"
              />
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-secondary-text sm:mt-7 sm:text-base sm:leading-8 lg:text-lg">
            One profile. AI-powered resume, SOP, LinkedIn and career roadmap —
            made for students across India.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap">
            <Link
              href="/signup"
              className="group inline-block transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
            >
              <Button size="lg" fullWidth className="w-full px-4 text-sm sm:w-auto sm:px-6 sm:text-base">
                Get Started Free
                <span className="inline-flex transition-transform duration-200 group-hover:translate-x-1">
                  <ArrowRight size={18} />
                </span>
              </Button>
            </Link>

            <Link
              href="#how-it-works"
              className="group inline-block transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
            >
              <Button variant="outline" size="lg" fullWidth className="w-full px-4 text-sm sm:w-auto sm:px-6 sm:text-base">
                <span className="inline-flex transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <Rocket size={16} color="#6b0f1a" strokeWidth={1.5} />
                </span>
                <span className="transition-transform duration-200 group-hover:translate-x-0.5">
                  See how it works
                </span>
              </Button>
            </Link>
          </div>

          {/* Trust indicators */}
          <ul className="mt-7 flex flex-wrap gap-x-3 gap-y-2 sm:mt-9 sm:gap-x-4 sm:gap-y-3">
            {trustItems.map(({ icon: Icon, iconClass, label }) => (
              <li
                key={label}
                className="flex items-center gap-2 rounded-full bg-[#FFF0EF]/80 px-3 py-1.5 text-xs text-secondary-text shadow-sm sm:px-4 sm:py-2 sm:text-sm"
              >
                <Icon size={17} aria-hidden="true" className={iconClass} />
                {label}
              </li>
            ))}
          </ul>
        </div>

        {/* Hero visual */}
        <div className="animate-hero-slide hidden lg:block mx-auto w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[472px] xl:max-w-[520px]">
          <div className="group relative">
            <div className="absolute -right-4 -top-4 h-48 w-48 rounded-full bg-gold-soft/70 blur-3xl sm:-right-8 sm:-top-8 sm:h-64 sm:w-64" />

            {/* Image box: overflow-hidden stays here, with nothing else inside */}
            <div className="relative h-[300px] w-full overflow-hidden rounded-3xl shadow-xl sm:h-[380px] lg:h-[460px] xl:h-[500px]">
              <div className="absolute inset-0 transition-transform duration-300 group-hover:scale-105">
                <Image
                  src="/assets/images/hero-section/group-friends.webp"
                  alt="Indian college students collaborating on their career goals"
                  fill
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 639px) 340px, (max-width: 1023px) 400px, (max-width: 1279px) 472px, 520px"
                  className="object-cover"
                />
              </div>
            </div>

            {/* Card: sibling of the image box, so it can overlap the corner without being clipped. */}
            <div className="animate-hero-float absolute -bottom-10 left-1/2 w-[calc(100%-1rem)] max-w-[340px] -translate-x-1/2 rounded-2xl bg-white p-3.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)] ring-1 ring-black/5 sm:-left-10 sm:w-[380px] sm:max-w-none sm:translate-x-0 sm:p-4 lg:-left-12">
              {/* Top row */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <Image
                    src="/assets/images/avatar/anuj.webp"
                    alt="Anuj Dandavate"
                    width={44}
                    height={44}
                    className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white sm:h-11 sm:w-11"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-heading text-base font-bold leading-tight text-foreground sm:text-lg">
                      Anuj Dandavate
                    </p>
                    <p className="truncate text-xs text-secondary-text sm:text-sm">
                      VTU Belagavi • CSE &apos;25
                    </p>
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-950 sm:self-auto sm:px-3 sm:py-1.5 sm:text-xs">
                  <Star size={14} strokeWidth={2} aria-hidden="true" />
                  KSSF Verified
                </span>
              </div>

              <div className="my-3 h-px bg-black/5 sm:my-3.5" />

              {/* Passport strength */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-amber-950 sm:h-11 sm:w-11 sm:text-sm">
                    72%
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground sm:text-sm">
                      Passport Strength
                    </p>
                    <p className="truncate text-xs text-secondary-text sm:text-sm">
                      Top 8% ready for Bengaluru drives
                    </p>
                  </div>
                </div>

                <span className="shrink-0 self-start rounded-md bg-red-100 px-2 py-1 text-[10px] font-bold text-red-700 sm:self-auto sm:px-2.5 sm:text-xs">
                  96% Match
                </span>
              </div>

              {/* Bottom strip */}
              <div className="mt-3.5 flex flex-col gap-2 rounded-xl bg-red-50 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-3.5">
                <div className="flex items-center gap-2 text-[11px] font-medium text-red-950 sm:text-xs">
                  <CheckCircle2
                    size={15}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  SOP &amp; ATS Resume Ready
                </div>
                <Link
                  href="/signup"
                  className="self-start text-[11px] font-bold text-rose-900 transition-colors hover:text-rose-700 sm:self-auto sm:text-xs"
                >
                  Preview →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Skyline sits behind the content */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-6 left-1/2 -z-10 -translate-x-1/2 sm:-bottom-8 lg:-bottom-11"
      >
        <Image
          src="/assets/images/hero-section/Buildings-removebg-preview.webp"
          alt=""
          width={866}
          height={288}
          sizes="(max-width: 639px) 220px, (max-width: 1023px) 320px, 420px"
          className="h-28 w-auto max-w-[85vw] object-contain sm:h-36 lg:h-45 lg:max-w-none"
        />
      </div>
    </section>
  );
}
