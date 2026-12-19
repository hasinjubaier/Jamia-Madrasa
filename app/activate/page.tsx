import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/rbac";
import { GuardianActivationClient } from "@/components/auth/GuardianActivationClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute:
      "অভিভাবক অ্যাকাউন্ট অ্যাক্টিভেশন | Guardian Account Activation — জামিয়া মাদ্রাসা",
  },
  description:
    "ভর্তিকৃত শিক্ষার্থীর রোল ও নিবন্ধিত মোবাইল নম্বরে ওটিপি যাচাইয়ের মাধ্যমে জামিয়া মাদ্রাসার অভিভাবক অ্যাকাউন্ট সক্রিয় করুন।",
  robots: { index: false, follow: false },
};

export default async function GuardianActivationPage() {
  const session = await getServerSession();
  if (session) {
    redirect(session.portalPath);
  }

  return <GuardianActivationClient />;
}
