import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { requirePortalRole } from "@/lib/auth/rbac";
import { getBilingualHijriDate } from "@/lib/hijri";
import { serializeDirectoryUser } from "@/app/api/portal/admin/users/route";
import { PortalShell } from "@/components/portal/PortalShell";
import { UsersProvisioningClient } from "@/components/portal/admin/UsersProvisioningClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute:
      "ব্যবহারকারী ও স্টাফ ব্যবস্থাপনা | User & Role Provisioning — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

export default async function AdminUsersPage() {
  const adminUser = await requirePortalRole("/portal/admin/users");
  const dateInfo = getBilingualHijriDate();

  const [usersRes, studentsRes, pendingAdmissionsRes] =
    await Promise.allSettled([
      prisma.user.findMany({
        orderBy: [{ createdAt: "desc" }],
        select: {
          id: true,
          staffId: true,
          name: true,
          phone: true,
          email: true,
          role: true,
          is2faEnabled: true,
          isActive: true,
          createdAt: true,
          guardedStudents: {
            select: {
              id: true,
              rollNumber: true,
              nameBn: true,
            },
          },
        },
        take: 150,
      }),
      prisma.student.findMany({
        where: { isActive: true },
        orderBy: [{ rollNumber: "asc" }],
        select: {
          id: true,
          rollNumber: true,
          nameBn: true,
          department: { select: { nameBn: true } },
        },
        take: 150,
      }),
      prisma.admissionApplication.count({ where: { status: "PENDING_EXAM" } }),
    ]);

  const initialUsers =
    usersRes.status === "fulfilled"
      ? usersRes.value.map(serializeDirectoryUser)
      : [];

  const studentOptions =
    studentsRes.status === "fulfilled"
      ? studentsRes.value.map((st) => ({
          id: st.id,
          rollNumber: st.rollNumber,
          nameBn: st.nameBn,
          departmentNameBn: st.department.nameBn,
        }))
      : [];

  const pendingCount =
    pendingAdmissionsRes.status === "fulfilled"
      ? pendingAdmissionsRes.value
      : 0;

  return (
    <PortalShell
      user={adminUser}
      titleEn="User & Role Provisioning"
      subtitleBn="ব্যবহারকারী, স্টাফ ও অভিভাবক ব্যবস্থাপনা — জামিয়া মাদ্রাসা প্রশাসনিক নিয়ন্ত্রণ কক্ষ"
      dateLabel={`${dateInfo.hijriBn} • ${dateInfo.gregorianBn}`}
      notificationCount={pendingCount}
    >
      <UsersProvisioningClient
        currentAdminId={adminUser.id}
        initialUsers={initialUsers}
        studentOptions={studentOptions}
      />
    </PortalShell>
  );
}
