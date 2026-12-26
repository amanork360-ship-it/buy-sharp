"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { WORKFLOW_STEPS } from "@/lib/home-data";
import { formatGhs } from "@/lib/format";

const PLATFORM_FEATURES = [
  {
    icon: ShieldCheck,
    title: "Paystack-verified payments",
    description:
      "MTN MoMo, Telecel Cash, and Card payments recorded clearly against every order.",
  },
  {
    icon: Smartphone,
    title: "No customer app downloads",
    description:
      "Buyers open your link directly from WhatsApp or Instagram and check out in seconds.",
  },
  {
    icon: Layers,
    title: "Live stock toggles",
    description:
      "Mark sold-out items unavailable instantly so nobody pays for an empty pot or rack.",
  },
  {
    icon: Zap,
    title: "One-tap WhatsApp receipts",
    description:
      "Pre-formatted receipt messages and shareable receipt pages generated for every order.",
  },
  {
    icon: Clock,
    title: "Rider dispatch notes",
    description:
      "Copy order number, customer phone, and landmark instructions in a single click.",
  },
  {
    icon: TrendingUp,
    title: "Daily sales & customer view",
    description:
      "Track today's revenue, pending tickets, and repeat buyers right from your phone.",
  },
];

export function WorkflowAndEstimator() {
  const [stepIdx, setStepIdx] = useState(0);
  const [dailyOrders, setDailyOrders] = useState(25);
  const [avgOrderGhs, setAvgOrderGhs] = useState(85);

  const activeStep = WORKFLOW_STEPS[stepIdx];

  // Illustrative monthly estimates (26 active selling days/month, ~2.5 min saved per manual chat order)
  const monthlyOrders = dailyOrders * 26;
  const monthlySalesGhs = monthlyOrders * avgOrderGhs;
  const monthlyHoursSaved = Math.round((monthlyOrders * 2.5) / 60);

  return (
    <>
      {/* ── Interactive 3-Step Workflow ── */}
      <section
        id="how-it-works"
        className="scroll-mt-20 border-t border-border bg-white py-16 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              How Buy Sharp works
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              From WhatsApp message to paid receipt in three simple steps.
            </h2>
          </div>

          <div className="mt-10 grid items-center gap-8 lg:grid-cols-12">
            {/* Step Selector List */}
            <div className="space-y-3 lg:col-span-5">
              {WORKFLOW_STEPS.map((step, idx) => {
                const active = idx === stepIdx;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setStepIdx(idx)}
                    className={`w-full rounded-[20px] border p-5 text-left transition-all duration-300 ${
                      active
                        ? "border-[#FF5C00]/60 bg-[#FFF1E8]/70 shadow-lg shadow-[#FF5C00]/5"
                        : "border-border bg-neutral-50/70 hover:border-[#FF5C00]/35 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl font-display text-sm font-extrabold transition ${
                          active
                            ? "bg-primary text-white shadow-sm"
                            : "bg-white text-muted ring-1 ring-border"
                        }`}
                      >
                        {step.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-lg font-bold text-foreground">
                          {step.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          {step.summary}
                        </p>
                        {active && (
                          <p className="mt-2.5 text-xs font-medium leading-relaxed text-foreground/80">
                            {step.detail}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Cross-fading Real Photo Stage */}
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-[24px] border border-border bg-white shadow-xl shadow-stone-900/10 sm:relative sm:aspect-[16/10] sm:rounded-[28px] sm:bg-stone-200 lg:aspect-[16/11]">
                <div className="relative aspect-[4/3] w-full sm:absolute sm:inset-0 sm:aspect-auto">
                  <Image
                    key={activeStep.id}
                    src={activeStep.image}
                    alt={activeStep.imageAlt}
                    fill
                    className="animate-fade-in object-cover object-top"
                    sizes="(max-width: 1024px) 100vw, 58vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                  <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-primary shadow-md sm:left-5 sm:top-5 sm:px-3.5 sm:py-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#FF5C00]" />
                    Step {activeStep.number}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-2.5 bg-[#111111] p-4 sm:absolute sm:inset-x-5 sm:bottom-5 sm:flex-row sm:items-end sm:gap-3 sm:bg-transparent sm:p-0">
                  <div className="min-w-0 rounded-2xl bg-white/10 px-3.5 py-2.5 text-white backdrop-blur-md sm:bg-black/55 sm:px-4 sm:py-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#FF7A2F]">
                      Live format preview
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs sm:text-sm">
                      {activeStep.chipText}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-2xl bg-white px-4 py-2.5 text-left shadow-lg">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                      {activeStep.statLabel}
                    </p>
                    <p className="font-display text-base font-extrabold text-primary sm:text-lg">
                      {activeStep.statValue}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 6 Real Features Strip */}
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-background/70 p-5 transition hover:border-primary/30 hover:bg-white hover:shadow-sm"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 font-display text-base font-bold text-foreground">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Forest-Green Interactive Order & Time Estimator ── */}
      <section className="relative overflow-hidden bg-sidebar-bg py-16 text-white sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 top-0 h-96 w-96 rounded-full bg-[#FF5C00]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#FF7A2F]">
              <Calculator className="h-3.5 w-3.5" />
              Interactive Estimator
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              See how much time you win back every month.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-neutral-300">
              Slide your typical daily order volume and average basket size to
              estimate monthly sales flow and hours saved from manual WhatsApp
              replying and receipt writing.
            </p>

            <div className="mt-8 space-y-6 rounded-[24px] bg-white/5 p-5 ring-1 ring-white/10 sm:p-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <label
                    htmlFor="daily-orders-slider"
                    className="font-semibold text-neutral-200"
                  >
                    Daily WhatsApp orders
                  </label>
                  <span className="font-display text-base font-extrabold text-[#FF7A2F] sm:text-lg">
                    {dailyOrders} orders/day
                  </span>
                </div>
                <input
                  id="daily-orders-slider"
                  type="range"
                  min={5}
                  max={120}
                  step={1}
                  value={dailyOrders}
                  onChange={(e) => setDailyOrders(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-white/20 accent-[#FF5C00]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-neutral-400">
                  <span>5 / day</span>
                  <span>120 / day</span>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <label
                    htmlFor="avg-basket-slider"
                    className="font-semibold text-neutral-200"
                  >
                    Average order value (GHS)
                  </label>
                  <span className="font-display text-base font-extrabold text-[#FF7A2F] sm:text-lg">
                    {formatGhs(avgOrderGhs)}
                  </span>
                </div>
                <input
                  id="avg-basket-slider"
                  type="range"
                  min={20}
                  max={400}
                  step={5}
                  value={avgOrderGhs}
                  onChange={(e) => setAvgOrderGhs(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-white/20 accent-[#FF5C00]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-neutral-400">
                  <span>GHS 20</span>
                  <span>GHS 400</span>
                </div>
              </div>
            </div>
          </div>

          {/* Calculated Result Card */}
          <div className="lg:col-span-6">
            <div className="rounded-[28px] bg-white p-6 text-foreground shadow-2xl sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                Illustrative monthly snapshot (26 selling days)
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-background p-5 ring-1 ring-border">
                  <p className="text-xs font-semibold text-muted">
                    Monthly order volume
                  </p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-foreground">
                    {monthlyOrders.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Organized tickets with receipts
                  </p>
                </div>

                <div className="rounded-2xl bg-[#FFF1E8] p-5 ring-1 ring-[#FF5C00]/20">
                  <p className="text-xs font-semibold text-[#FF5C00]">
                    Monthly sales processed
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-[#111111] sm:text-3xl">
                    {formatGhs(monthlySalesGhs)}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">
                    Tracked in one dashboard
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl bg-amber-50 p-5 ring-1 ring-amber-200">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                      Estimated admin time saved
                    </p>
                    <p className="mt-1 font-display text-3xl font-extrabold text-amber-950">
                      ~{monthlyHoursSaved} hrs / month
                    </p>
                  </div>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-200/70 text-amber-900">
                    <Clock className="h-6 w-6" />
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-amber-900/80">
                  Illustrative estimate assuming ~2.5 minutes saved per order
                  compared to manually confirming menus, prices, payment
                  screenshots, and typing rider addresses.
                </p>
              </div>

              <div className="mt-6 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground/80">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  Start organizing orders today
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white shadow-md shadow-primary/20 transition hover:bg-primary-dark"
                >
                  Open Vendor Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
