import dynamic from "next/dynamic";
import { MarketingLayout } from "@/components/layouts/marketing-layout";
import { HeroSection } from "@/features/landing/components/hero-section";

const DestinationsSection = dynamic(() =>
  import("@/features/landing/components/destinations-section").then(
    (m) => m.DestinationsSection
  )
);
const FeaturesSection = dynamic(() =>
  import("@/features/landing/components/features-section").then(
    (m) => m.FeaturesSection
  )
);
const HowItWorksSection = dynamic(() =>
  import("@/features/landing/components/how-it-works-section").then(
    (m) => m.HowItWorksSection
  )
);
const SampleOutputSection = dynamic(() =>
  import("@/features/landing/components/sample-output-section").then(
    (m) => m.SampleOutputSection
  )
);
const TrustSection = dynamic(() =>
  import("@/features/landing/components/trust-section").then(
    (m) => m.TrustSection
  )
);
const CollegesSection = dynamic(() =>
  import("@/features/landing/components/colleges-section").then(
    (m) => m.CollegesSection
  )
);
const LeadCaptureSection = dynamic(() =>
  import("@/features/landing/components/lead-capture-section").then(
    (m) => m.LeadCaptureSection
  )
);
const FAQSection = dynamic(() =>
  import("@/features/landing/components/faq-section").then(
    (m) => m.FAQSection
  )
);

export default function Home() {
  return (
    <MarketingLayout>
      <HeroSection />
      <DestinationsSection />
      <FeaturesSection />
      <HowItWorksSection />
      <SampleOutputSection />
      <TrustSection />
      <CollegesSection />
      <LeadCaptureSection />
      <FAQSection />
    </MarketingLayout>
  );
}
