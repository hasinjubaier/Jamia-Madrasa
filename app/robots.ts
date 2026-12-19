import type { MetadataRoute } from "next";

const BASE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://jamiamadrasa.edu.bd"
).replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/about",
          "/departments",
          "/admission",
          "/donation",
          "/results",
          "/darul-ifta",
          "/notices",
          "/contact",
          "/privacy-policy",
        ],
        disallow: [
          "/portal/",
          "/api/",
          "/login",
          "/activate",
          "/admission/admit-card/",
          "/donation/receipt/",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
