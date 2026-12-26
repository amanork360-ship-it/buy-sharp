import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard-client";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to your Buy Sharp vendor account to continue your setup wizard or manage your storefront.",
};

export default function SignInPage() {
  return <DashboardClient initialAuthMode="signin" />;
}
