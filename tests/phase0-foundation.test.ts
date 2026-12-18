import { afterAll, describe, expect, it } from "vitest";
import prisma from "@/lib/prisma";
import { getBilingualHijriDate } from "@/lib/hijri";

describe("Phase 0 Foundation & Neon PostgreSQL Regression", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("connects directly to live Neon PostgreSQL via SELECT 1", async () => {
    const result = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    expect(result).toHaveLength(1);
    expect(Number(result[0]?.ok)).toBe(1);
  });

  it("verifies pg_trgm extension is installed and active in Neon", async () => {
    const extensions = await prisma.$queryRaw<Array<{ extname: string }>>`
      SELECT extname FROM pg_extension WHERE extname = 'pg_trgm'
    `;
    expect(extensions.length).toBeGreaterThanOrEqual(1);
    expect(extensions[0]?.extname).toBe("pg_trgm");
  });

  it("confirms all 4 seeded Department records exist in displayOrder", async () => {
    const departments = await prisma.department.findMany({
      orderBy: { displayOrder: "asc" },
      select: { slug: true, displayOrder: true, nameBn: true, nameEn: true },
    });

    expect(departments.length).toBeGreaterThanOrEqual(4);
    expect(departments.slice(0, 4).map((d) => d.displayOrder)).toEqual([
      1, 2, 3, 4,
    ]);
    expect(departments[0]?.slug).toMatch(/noorani/);
    expect(departments[1]?.slug).toMatch(/hifz/);
    expect(departments[2]?.slug).toMatch(/kitab/);
    expect(departments[3]?.slug).toMatch(/dawrah|takhassus/);
  });

  it("formats bilingual Hijri & Gregorian dates cleanly across dates", () => {
    const dates = [
      new Date("2026-12-18T14:00:00Z"),
      new Date("2026-03-20T06:00:00Z"),
      new Date("2026-07-15T12:00:00Z"),
    ];

    for (const d of dates) {
      const info = getBilingualHijriDate(d);
      expect(info.hijriBn.length).toBeGreaterThan(5);
      expect(info.hijriEn).toMatch(/\d{4} AH/);
      expect(info.hijriAr.length).toBeGreaterThan(5);
      expect(info.combinedUtilityLabel).toContain("|");
    }
  });
});
