import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Globe2, ShieldCheck, Store, Zap } from "lucide-react";
import { BrandMark } from "@/components/home/brand-mark";
import { BusinessShowcaseSection } from "@/components/home/business-showcase";
import { FaqAccordion } from "@/components/home/faq-accordion";
import { HomeHero } from "@/components/home/home-hero";
import { HomeNavbar } from "@/components/home/home-navbar";
import { OrderSimulatorSection } from "@/components/home/order-simulator";
import { PhotoMasonryWall } from "@/components/home/photo-masonry-wall";
import { Reveal } from "@/components/home/reveal";
import { WorkflowAndEstimator } from "@/components/home/workflow-and-estimator";
import { MARQUEE_ITEMS } from "@/lib/home-data";

const ENTERPRISE_STATS = [
  {
    value: "< 12s",
    label: "MoMo & Card Checkout",
    detail: "Direct Paystack rails",
    icon: Zap,
  },
  {
    value: "99.98%",
    label: "Storefront Uptime",
    detail: "Edge-cached globally",
    icon: Globe2,
  },
  {
    value: "0",
    label: "Customer App Installs",
    detail: "Runs in any mobile browser",
    icon: Store,
  },
  {
    value: "100%",
    label: "Verified Audit Trail",
    detail: "Signed GHS receipts",
    icon: ShieldCheck,
  },
];

export function HomeClient() {
  const tickerItems = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <HomeNavbar />

      <main>
        <HomeHero />

        {/* Infinite Category Ticker */}
        <div className="overflow-hidden border-b border-neutral-800 bg-[#111111] py-3.5 text-white">
          <div className="animate-marquee flex w-max items-center gap-10">
            {tickerItems.map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex shrink-0 items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF5C00]" />
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* Enterprise Metrics Strip */}
        <section className="border-b border-border bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-border md:grid-cols-4">
            {ENTERPRISE_STATS.map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <Reveal key={stat.label} delayMs={idx * 70} direction="up">
                  <div className="group flex h-full flex-col justify-between bg-white p-4 transition hover:bg-neutral-50 sm:p-6 lg:p-8">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xl font-extrabold tracking-tight text-[#111111] sm:text-2xl lg:text-3xl">
                        {stat.value}
                      </span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFF1E8] text-[#FF5C00] transition group-hover:bg-[#FF5C00] group-hover:text-white">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-semibold text-[#111111] sm:text-sm">
                      {stat.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted sm:text-xs">{stat.detail}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>

        <Reveal>
          <BusinessShowcaseSection />
        </Reveal>

        <Reveal>
          <OrderSimulatorSection />
        </Reveal>

        <Reveal>
          <PhotoMasonryWall />
        </Reveal>

        <Reveal>
          <WorkflowAndEstimator />
        </Reveal>

        <Reveal>
          <FaqAccordion />
        </Reveal>

        {/* Enterprise Photographic Closing CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
          <Reveal direction="scale">
            <div className="relative overflow-hidden rounded-[24px] border border-neutral-800 bg-[#111111] shadow-2xl shadow-black/20 sm:rounded-[32px]">
              <Image
                src="/images/biz-vendor-counter.jpg"
                alt="Modern retail shop counter with digital point of sale"
                fill
                className="object-cover object-center opacity-35"
                sizes="(max-width: 1280px) 100vw, 1280px"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#111111]/95 via-[#111111]/85 to-[#111111]/45" />
              <div aria-hidden="true" className="bg-grid-dark pointer-events-none absolute inset-0 opacity-40" />

              <div className="relative px-5 py-11 sm:px-10 sm:py-16 lg:max-w-2xl lg:px-12 lg:py-20">
                <p className="inline-flex items-center gap-2 rounded-full border border-[#FF5C00]/35 bg-[#FF5C00]/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF7A2F] backdrop-blur-sm sm:text-xs">
                  Production-ready · Built for Scale
                </p>
                <h2 className="mt-4 font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Give your business a storefront that commands trust.
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-neutral-300 sm:text-base">
                  Launch your Buy Sharp vendor console in minutes or explore
                  Ama&apos;s Kitchen to experience the complete checkout-to-receipt
                  flow.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3.5">
                  <Link
                    href="/signup"
                    className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF5C00] px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-[#FF5C00]/25 transition hover:-translate-y-0.5 hover:bg-[#E04E00]"
                  >
                    Sign Up Free
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    href="/shop/amas-kitchen"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                  >
                    <Store className="h-4 w-4 text-[#FF7A2F]" />
                    Explore Ama&apos;s Kitchen
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* Clean Jet-Black Studio Footer */}
      <footer className="border-t border-neutral-800 bg-[#111111] text-neutral-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 sm:py-14 lg:grid-cols-12 lg:px-8">
          <div className="sm:col-span-2 lg:col-span-5">
            <BrandMark inverted />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-neutral-400">
              Modern WhatsApp commerce infrastructure helping food vendors,
              fashion boutiques, bakeries, beauty studios, and retail brands turn
              daily conversations into verified GHS revenue.
            </p>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
              <li>
                <a href="#businesses" className="transition hover:text-[#FF5C00]">
                  Industry Showcases
                </a>
              </li>
              <li>
                <a href="#simulator" className="transition hover:text-[#FF5C00]">
                  Interactive Simulator
                </a>
              </li>
              <li>
                <a href="#gallery" className="transition hover:text-[#FF5C00]">
                  Commerce Gallery
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="transition hover:text-[#FF5C00]">
                  Architecture &amp; ROI
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">
              Get Started
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
              <li>
                <Link
                  href="/shop/amas-kitchen"
                  className="font-semibold text-[#FF5C00] transition hover:text-[#FF7A2F] hover:underline"
                >
                  Ama&apos;s Kitchen — Live Storefront
                </Link>
              </li>
              <li>
                <Link
                  href="/signup"
                  className="transition hover:text-[#FF5C00]"
                >
                  Sign Up &amp; Vendor Onboarding
                </Link>
              </li>
              <li>
                <a href="#faq" className="transition hover:text-[#FF5C00]">
                  Frequently Asked Questions
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-neutral-800 bg-[#0A0A0A] pb-safe">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-neutral-500 sm:flex-row sm:px-6 sm:text-left lg:px-8">
            <p>© {new Date().getFullYear()} Buy Sharp · Built for Ghana SMEs.</p>
            <p className="font-mono text-[11px] text-neutral-400">
              GHS · MTN MoMo · Telecel Cash · Paystack
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
