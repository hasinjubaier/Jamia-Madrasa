"use client";

import React, { useState } from "react";
import { DonationForm } from "@/components/donation/DonationForm";
import { TransparencySummaryCard } from "@/components/donation/TransparencySummaryCard";
import { ZakatCalculatorCard } from "@/components/donation/ZakatCalculatorCard";
import type { ShariahFundType } from "@/lib/validation/donation";

interface DonationWorkspaceProps {
  verifiedCount: number;
  totalVerifiedBdt: number;
}

export function DonationWorkspace({
  verifiedCount,
  totalVerifiedBdt,
}: DonationWorkspaceProps) {
  const [selectedFund, setSelectedFund] =
    useState<ShariahFundType>("LILLAH_BOARDING");
  const [amountBdt, setAmountBdt] = useState<number>(3000);
  const [highlightImpact, setHighlightImpact] = useState<boolean>(false);

  const handleApplyZakat = (payableZakatBdt: number) => {
    if (payableZakatBdt <= 0) return;
    setSelectedFund("ZAKAT_FITRAH_TAMLIK");
    setAmountBdt(payableZakatBdt);
    setHighlightImpact(true);

    const target = document.getElementById("donation-form-card");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    setTimeout(() => {
      setHighlightImpact(false);
    }, 3500);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-start">
      <div className="lg:col-span-8">
        <DonationForm
          selectedFund={selectedFund}
          amountBdt={amountBdt}
          highlightImpact={highlightImpact}
          onFundChange={setSelectedFund}
          onAmountChange={setAmountBdt}
        />
      </div>

      <aside
        aria-label="Transparency and Zakat calculator"
        className="lg:col-span-4 space-y-6"
      >
        <TransparencySummaryCard
          verifiedCount={verifiedCount}
          totalVerifiedBdt={totalVerifiedBdt}
        />
        <ZakatCalculatorCard onApplyZakat={handleApplyZakat} />
      </aside>
    </div>
  );
}
