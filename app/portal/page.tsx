import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/rbac";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "পোর্টাল রিডাইরেক্ট | Portal — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

export default async function PortalIndexPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  redirect(session.portalPath);
}
