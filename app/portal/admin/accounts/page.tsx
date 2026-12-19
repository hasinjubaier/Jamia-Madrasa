import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getBilingualHijriDate } from "@/lib/hijri";
import { requirePortalRole } from "@/lib/auth/rbac";
import {
  buildUnifiedLedgerRows,
  segregateShariahDonations,
} from "@/lib/portal/accounts-ledger";
import { PortalShell } from "@/components/portal/PortalShell";
import { AccountsLedgerClient } from "@/components/portal/admin/AccountsLedgerClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute:
      "খোরাকি, লিল্লাহ ও যাকাত হিসাব লেজার | Shariah Accounts — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

async function loadAccountsLedgerData() {
  const [donationsRes, khorakiRes, studentsRes] = await Promise.allSettled([
    prisma.donation.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        receiptNo: true,
        fundType: true,
        amountBdt: true,
        donorName: true,
        donorPhone: true,
        channel: true,
        gatewayTrxId: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.khorakiPayment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        receiptNo: true,
        studentId: true,
        billingMonth: true,
        amountBdt: true,
        channel: true,
        gatewayTrxId: true,
        status: true,
        createdAt: true,
        student: {
          select: {
            rollNumber: true,
            nameBn: true,
            nameEn: true,
          },
        },
      },
    }),
    prisma.student.findMany({
      where: { isActive: true },
      orderBy: { rollNumber: "asc" },
      select: {
        id: true,
        rollNumber: true,
        nameBn: true,
        monthlyKhoraki: true,
      },
    }),
  ]);

  const donations =
    donationsRes.status === "fulfilled" ? donationsRes.value : [];
  const khorakiPayments =
    khorakiRes.status === "fulfilled" ? khorakiRes.value : [];
  const students = studentsRes.status === "fulfilled" ? studentsRes.value : [];

  const totals = segregateShariahDonations(
    donations,
    khorakiPayments,
    students.length
  );
  const rows = buildUnifiedLedgerRows(donations, khorakiPayments);

  return { totals, rows, students };
}

export default async function AdminAccountsPage() {
  const user = await requirePortalRole("/portal/admin/accounts");
  const dateInfo = getBilingualHijriDate();
  const { totals, rows, students } = await loadAccountsLedgerData();
  const defaultBillingMonth = `${dateInfo.hijriBn.split(" ").slice(1).join(" ")}`;

  return (
    <PortalShell
      user={user}
      titleEn="খোরাকি, লিল্লাহ ও যাকাত হিসাব লেজার • Shariah Financial Ledger"
      subtitleBn="জামিয়া মাদ্রাসা অর্থ ও হিসাব বিভাগ • Shariah-Separated Ledger"
      dateLabel={`${dateInfo.hijriBn} • ${dateInfo.gregorianBn}`}
    >
      <AccountsLedgerClient
        initialTotals={totals}
        initialRows={rows}
        students={students}
        defaultBillingMonth={defaultBillingMonth}
      />
    </PortalShell>
  );
}
