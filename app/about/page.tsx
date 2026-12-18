import type { Metadata } from "next";
import { PageBanner } from "@/components/layout/PageBanner";
import { MuhtamimMessageCard } from "@/components/about/MuhtamimMessageCard";
import { InstitutionalPillars } from "@/components/about/InstitutionalPillars";
import { ShuraAndCampusSection } from "@/components/about/ShuraAndCampusSection";

export const dynamic = "force-static";

const ABOUT_TITLE = "আমাদের পরিচিতি | About Us — জামিয়া মাদ্রাসা";
const ABOUT_DESCRIPTION =
  "জামিয়া মাদ্রাসার ইতিহাস, মুহতামিমের বাণী, লক্ষ্য ও উদ্দেশ্য, আল-হাইআতুল উলয়া ও বেফাক স্বীকৃতি, মজলিসে শূরা এবং ক্যাম্পাস অবকাঠামো।";

export const metadata: Metadata = {
  title: {
    absolute: ABOUT_TITLE,
  },
  description: ABOUT_DESCRIPTION,
  openGraph: {
    title: ABOUT_TITLE,
    description: ABOUT_DESCRIPTION,
    type: "website",
    locale: "bn_BD",
    siteName: "জামিয়া মাদ্রাসা | Jamia Madrasa",
  },
};

export default function AboutPage() {
  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "About Us" },
        ]}
        titleEn="About Jamia Madrasa — Heritage & Mission"
        subtitleBn="আমাদের পরিচিতি, ইতিহাস ও লক্ষ্য"
        overlapBottom
      />
      <MuhtamimMessageCard />
      <InstitutionalPillars />
      <ShuraAndCampusSection />
    </div>
  );
}
