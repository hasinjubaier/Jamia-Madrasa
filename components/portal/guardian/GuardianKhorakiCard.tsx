"use client";

import React from "react";
import { Award, CheckCircle2, Wallet } from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import type { GuardianStudentOverviewDto } from "@/lib/portal/serializer";

interface GuardianKhorakiCardProps {
  student: GuardianStudentOverviewDto;
}

export function GuardianKhorakiCard({ student }: GuardianKhorakiCardProps) {
  return (
    <section
      id="khoraki-ledger"
      className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3.5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0B4631]">
            <Wallet className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
            <span>
              মাসিক খোরাকি ও পেমেন্ট ইতিহাস (Monthly Khoraki Ledger)
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-[#4B5563]">
            আবাসিক খোরাকি ও রসিদ সংক্রান্ত স্বচ্ছ হিসাব বিবরণী
          </p>
        </div>

        <span className="rounded-full bg-[#F8F7F2] border border-[#E5E7EB] px-3 py-1 font-ui text-xs font-semibold text-[#1F2937]">
          মাসিক নির্ধারিত: ৳ {toBanglaDigits(student.monthlyKhoraki)}
        </span>
      </div>

      {student.isLillahOrphan && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#C59B38]/40 bg-[#FDF8E8] px-4 py-3 text-xs font-medium text-[#8A691B]">
          <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            এই শিক্ষার্থী লিল্লাহ ফ্রি বোর্ডিং স্কলারশিপের অন্তর্ভুক্ত — মাসিক খোরাকি সম্পূর্ণ মওকুফ।
          </span>
        </div>
      )}

      <div className="mt-4 overflow-x-auto rounded-lg border border-[#E5E7EB]">
        {student.khorakiPayments.length === 0 ? (
          <p className="bg-[#F8F7F2] px-4 py-6 text-center text-xs sm:text-sm text-[#4B5563]">
            এখনো কোনো খোরাকি পেমেন্ট রসিদ সংযুক্ত হয়নি।
          </p>
        ) : (
          <table className="w-full min-w-[480px] text-left text-xs sm:text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">মাস / Month</th>
                <th className="px-3.5 py-2.5 font-semibold">রসিদ / Receipt</th>
                <th className="px-3.5 py-2.5 font-semibold">পরিমাণ / Amount</th>
                <th className="px-3.5 py-2.5 font-semibold">অবস্থা / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {student.khorakiPayments.map((kp) => (
                <tr key={kp.id}>
                  <td className="px-3.5 py-2.5 font-medium text-[#1F2937]">
                    {kp.billingMonth}
                  </td>
                  <td className="px-3.5 py-2.5 font-ui text-xs text-[#4B5563]">
                    {kp.receiptNo} • {kp.channel}
                  </td>
                  <td className="px-3.5 py-2.5 font-ui font-semibold text-[#0B4631]">
                    ৳ {toBanglaDigits(kp.amountBdt)}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        kp.status === "AUTO_VERIFIED"
                          ? "bg-[#EAF4EF] text-[#0B4631]"
                          : "bg-[#FDF8E8] text-[#8A691B]"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {kp.status === "AUTO_VERIFIED"
                          ? "পরিশোধিত"
                          : "প্রক্রিয়াধীন"}
                      </span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
