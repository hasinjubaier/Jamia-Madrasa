import type { MetadataRoute } from "next";
import prisma from "@/lib/prisma";

const BASE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://jamiamadrasa.edu.bd"
).replace(/\/+$/, "");

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPaths: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "", changeFrequency: "daily", priority: 1.0 },
    { path: "/about", changeFrequency: "monthly", priority: 0.8 },
    { path: "/departments", changeFrequency: "monthly", priority: 0.85 },
    { path: "/admission", changeFrequency: "weekly", priority: 0.9 },
    { path: "/donation", changeFrequency: "weekly", priority: 0.9 },
    { path: "/results", changeFrequency: "daily", priority: 0.85 },
    { path: "/darul-ifta", changeFrequency: "daily", priority: 0.9 },
    { path: "/notices", changeFrequency: "daily", priority: 0.85 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
    { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.5 },
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((item) => ({
    url: `${BASE_URL}${item.path}`,
    lastModified: now,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
  }));

  try {
    const publishedFatwas = await prisma.fatwa.findMany({
      where: { status: "PUBLISHED_WITH_SEAL" },
      select: { fatwaNumber: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
      take: 200,
    });
    for (const fatwa of publishedFatwas) {
      entries.push({
        url: `${BASE_URL}/darul-ifta/${encodeURIComponent(fatwa.fatwaNumber)}`,
        lastModified: fatwa.updatedAt ?? now,
        changeFrequency: "monthly",
        priority: 0.75,
      });
    }
  } catch {
    // Graceful static sitemap fallback if database is unreachable during build
  }

  return entries;
}
