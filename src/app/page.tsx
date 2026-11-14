import Link from "next/link";
import { ArrowRight, Store, UtensilsCrossed } from "lucide-react";

export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center bg-background px-6 py-12">
      <div className="mb-10">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
          Ghana · GHS
        </p>
        <h1 className="mt-2 font-display text-5xl font-semibold tracking-tight text-foreground">
          TɔSharp
        </h1>
        <p className="mt-3 max-w-sm text-base leading-relaxed text-muted">
          WhatsApp order-to-receipt organizer for local food vendors and SMEs.
        </p>
      </div>

      <div className="space-y-3">
        <Link
          href="/shop/amas-kitchen"
          className="group flex items-center gap-4 rounded-2xl bg-primary p-4 text-white shadow-lg shadow-primary/25 transition hover:bg-primary-dark"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
            <UtensilsCrossed className="h-6 w-6" />
          </span>
          <span className="flex-1">
            <span className="block font-display text-lg font-semibold">
              Ama&apos;s Kitchen
            </span>
            <span className="text-sm text-emerald-100">
              Customer storefront · no login
            </span>
          </span>
          <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" />
        </Link>

        <Link
          href="/dashboard"
          className="group flex items-center gap-4 rounded-2xl bg-card p-4 ring-1 ring-border transition hover:ring-primary/40"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-primary">
            <Store className="h-6 w-6" />
          </span>
          <span className="flex-1">
            <span className="block font-display text-lg font-semibold text-foreground">
              Vendor dashboard
            </span>
            <span className="text-sm text-muted">
              Live orders & menu stock · open demo
            </span>
          </span>
          <ArrowRight className="h-5 w-5 text-muted transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
