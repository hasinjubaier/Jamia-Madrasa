import { Suspense } from "react";
import type { Metadata } from "next";
import {
  Amiri,
  Hind_Siliguri,
  Inter,
  Playfair_Display,
} from "next/font/google";
import { TopUtilityBarFallback, TopUtilityBarServer } from "@/components/layout/TopUtilityBarServer";
import { MainNavbar } from "@/components/layout/MainNavbar";
import { GlobalFooter } from "@/components/layout/GlobalFooter";
import { NavigationProgressBar } from "@/components/layout/NavigationProgressBar";
import { PageTransitionWrapper } from "@/components/layout/PageTransitionWrapper";
import { PublicChromeWrapper } from "@/components/layout/PublicChromeWrapper";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "জামিয়া মাদ্রাসা | Jamia Madrasa — ঐতিহ্যবাহী দ্বীনি শিক্ষাপ্রতিষ্ঠান",
    template: "%s | জামিয়া মাদ্রাসা (Jamia Madrasa)",
  },
  description:
    "দারুল উলূম দেওবন্দের আদর্শ ও ঐতিহ্যবাহী পাঠ্যক্রমে পরিচালিত বাংলাদেশের অন্যতম শীর্ষস্থানীয় কওমি মাদ্রাসা। নূরানী, হিফজুল কুরআন, কিতাব বিভাগ, দাওরায়ে হাদীস ও দারুল ইফতা।",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      className={`${hindSiliguri.variable} ${playfairDisplay.variable} ${inter.variable} ${amiri.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8F7F2] text-[#1F2937] font-sans">
        <Suspense fallback={null}>
          <NavigationProgressBar />
        </Suspense>
        <PublicChromeWrapper>
          <Suspense fallback={<TopUtilityBarFallback />}>
            <TopUtilityBarServer />
          </Suspense>
          <MainNavbar />
        </PublicChromeWrapper>
        <main className="flex-1">
          <PageTransitionWrapper>{children}</PageTransitionWrapper>
        </main>
        <PublicChromeWrapper>
          <GlobalFooter />
        </PublicChromeWrapper>
      </body>
    </html>
  );
}
