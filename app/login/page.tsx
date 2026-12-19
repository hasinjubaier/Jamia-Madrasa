import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/rbac";
import { LoginGatewayClient } from "@/components/auth/LoginGatewayClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "পোর্টাল লগইন | Secure 2FA Login — জামিয়া মাদ্রাসা",
  },
  description:
    "জামিয়া মাদ্রাসার অভিভাবক, উস্তাদ, মুফতি ও প্রশাসনিক কর্মকর্তাদের জন্য ২-ফ্যাক্টর ওটিপি সুরক্ষিত পোর্টাল লগইন।",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; activated?: string }>;
}) {
  const sp = await searchParams;
  const session = await getServerSession();
  if (session) {
    redirect(session.portalPath);
  }

  const nextPath = typeof sp.next === "string" ? sp.next : undefined;
  const activated = sp.activated === "1";
  return <LoginGatewayClient requestedNext={nextPath} activated={activated} />;
}
