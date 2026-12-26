"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { FAQ_ITEMS } from "@/lib/home-data";

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="mx-auto max-w-4xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="text-center">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary">
          <HelpCircle className="h-3.5 w-3.5" />
          Common questions
        </p>
        <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Everything you need to know before launching.
        </h2>
      </div>

      <div className="mt-10 space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={item.question}
              className={`overflow-hidden rounded-2xl border bg-white transition ${
                isOpen
                  ? "border-primary/40 shadow-md shadow-primary/5"
                  : "border-border hover:border-primary/25"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left sm:gap-4 sm:px-6 sm:py-5"
              >
                <span className="font-display text-sm font-bold text-foreground sm:text-base">
                  {item.question}
                </span>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                    isOpen
                      ? "rotate-180 bg-primary text-white"
                      : "bg-background text-muted"
                  }`}
                >
                  <ChevronDown className="h-4 w-4" />
                </span>
              </button>
              {isOpen && (
                <div className="animate-fade-in border-t border-border/70 px-5 pb-5 pt-3.5 text-sm leading-relaxed text-muted sm:px-6">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
