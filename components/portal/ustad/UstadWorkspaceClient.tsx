"use client";

import React, { useState } from "react";
import { BookOpen, CalendarCheck2, DoorOpen, Users } from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import { getGatepassStatusMeta } from "@/lib/portal/gatepass-workflow";
import type {
  UstadGatepassItemDto,
  UstadWorkspaceDto,
} from "@/lib/portal/serializer";
import { SabaqBatchTable } from "@/components/portal/ustad/SabaqBatchTable";
import { GatepassQueueCard } from "@/components/portal/ustad/GatepassQueueCard";

interface UstadWorkspaceClientProps {
  initialData: UstadWorkspaceDto;
  todayIso: string;
}

export function UstadWorkspaceClient({
  initialData,
  todayIso,
}: UstadWorkspaceClientProps) {
  const [kpis, setKpis] = useState(initialData.kpis);
  const [pendingGatepasses, setPendingGatepasses] = useState<
    UstadGatepassItemDto[]
  >(initialData.pendingGatepasses);
  const [recentDecisions, setRecentDecisions] = useState<
    UstadGatepassItemDto[]
  >(initialData.recentGatepassDecisions);

  function handleBatchSaved(result: {
    savedCount: number;
    smsCount: number;
    presentCount: number;
    totalVisible: number;
  }) {
    const pct =
      result.totalVisible > 0
        ? Math.round((result.presentCount / result.totalVisible) * 100)
        : 100;

    setKpis((prev) => ({
      ...prev,
      attendancePercent: pct,
      presentTodayCount: result.presentCount,
      weeklySabaqLogsCount: prev.weeklySabaqLogsCount + result.savedCount,
    }));
  }

  function handleDecisionCompleted(
    gatepassId: string,
    nextStatus: "APPROVED" | "REJECTED",
    approverName: string
  ) {
    const target = pendingGatepasses.find((g) => g.id === gatepassId);
    setPendingGatepasses((prev) => prev.filter((g) => g.id !== gatepassId));
    setKpis((prev) => ({
      ...prev,
      pendingGatepassesCount: Math.max(0, prev.pendingGatepassesCount - 1),
    }));

    if (target) {
      const updatedItem: UstadGatepassItemDto = {
        ...target,
        status: nextStatus,
        statusMeta: getGatepassStatusMeta(nextStatus),
        approverName,
      };
      setRecentDecisions((prev) => [updatedItem, ...prev.slice(0, 9)]);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FDF8E8] text-[#C59B38]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            মোট শিক্ষার্থী • Total Students
          </p>
          <p className="mt-1 font-ui text-2xl font-bold text-[#0B4631]">
            {toBanglaDigits(kpis.totalStudents)} জন
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            {toBanglaDigits(kpis.boardingStudents)} জন আবাসিক (বোর্ডিং)
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
            <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            আজকের বোর্ডিং উপস্থিতি • Attendance
          </p>
          <p className="mt-1 font-ui text-2xl font-bold text-[#0B4631]">
            {toBanglaDigits(kpis.attendancePercent)}%
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            {toBanglaDigits(kpis.presentTodayCount)} /{" "}
            {toBanglaDigits(kpis.totalStudents)} জন উপস্থিত
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            সবক এন্ট্রি রেকর্ড • Sabaq Logs Logged
          </p>
          <p className="mt-1 font-ui text-2xl font-bold text-[#1F2937]">
            {toBanglaDigits(kpis.weeklySabaqLogsCount)} টি
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            সাপ্তাহিক হিফজ ও নাজেরা রেকর্ড
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FDF8E8] text-[#8A691B]">
            <DoorOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            অপেক্ষমাণ গেটপাস অনুমোদন • Pending Approvals
          </p>
          <p className="mt-1 font-ui text-2xl font-bold text-[#1F2937]">
            {toBanglaDigits(kpis.pendingGatepassesCount)} টি
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            মেকার-চেকার যাচাইয়ের অপেক্ষায়
          </p>
        </div>
      </div>

      {/* 60/40 Operational Split Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        <div className="xl:col-span-7">
          <SabaqBatchTable
            departments={initialData.departments}
            students={initialData.students}
            todayIso={todayIso}
            onBatchSaved={handleBatchSaved}
          />
        </div>

        <div className="xl:col-span-5">
          <GatepassQueueCard
            pendingGatepasses={pendingGatepasses}
            recentDecisions={recentDecisions}
            onDecisionCompleted={handleDecisionCompleted}
          />
        </div>
      </div>
    </div>
  );
}
