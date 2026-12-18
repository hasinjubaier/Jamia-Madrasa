import { afterAll, describe, expect, it } from "vitest";
import prisma from "@/lib/prisma";
import { GET as getSyllabus } from "@/app/api/departments/[slug]/syllabus/route";

describe("Phases 1 & 2 Public Data & Syllabus PDF Regression", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("fetches Homepage departments and top 3 notices cleanly from Neon", async () => {
    const [departments, notices] = await Promise.all([
      prisma.department.findMany({
        orderBy: { displayOrder: "asc" },
        select: { slug: true, descriptionBn: true, displayOrder: true },
      }),
      prisma.notice.findMany({
        orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
        take: 3,
        select: { id: true, titleBn: true, isPinned: true },
      }),
    ]);

    expect(departments.length).toBeGreaterThanOrEqual(4);
    expect(notices.length).toBeGreaterThanOrEqual(1);
    expect(notices.length).toBeLessThanOrEqual(3);
  });

  it.each([
    "noorani",
    "hifz",
    "kitabkhana",
    "takhassus",
    "noorani-maktab",
    "hifzul-quran",
    "kitab-jamat",
    "dawrah-ifta",
  ])("returns valid PDF 1.4 binary for department slug '%s'", async (slug) => {
    const res = await getSyllabus(
      new Request(`http://localhost:3000/api/departments/${slug}/syllabus`),
      { params: Promise.resolve({ slug }) }
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");

    const buffer = Buffer.from(await res.arrayBuffer());
    expect(buffer.length).toBeGreaterThan(500);
    expect(buffer.subarray(0, 5).toString("utf8")).toBe("%PDF-");
    expect(buffer.toString("utf8")).toContain("%%EOF");
  });

  it.each([
    "unknown-dept",
    "",
    "../etc/passwd",
    "hifz'; DROP TABLE--",
  ])("rejects invalid or malicious slug '%s' with 404", async (badSlug) => {
    const res = await getSyllabus(
      new Request("http://localhost:3000/api/departments/invalid/syllabus"),
      { params: Promise.resolve({ slug: badSlug }) }
    );
    expect(res.status).toBe(404);
  });
});
