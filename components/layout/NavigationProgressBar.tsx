"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { shouldTriggerNavigationProgress } from "@/lib/navigation/route-click";

export function NavigationProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const rampTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isNavigatingRef = useRef(false);

  const clearTimers = () => {
    if (rampTimerRef.current) {
      clearInterval(rampTimerRef.current);
      rampTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  };

  // Complete bar whenever route pathname or query changes
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;
  useEffect(() => {
    if (!isNavigatingRef.current) return;
    isNavigatingRef.current = false;
    clearTimers();

    const finishTimer = setTimeout(() => {
      setProgress(100);
      fadeTimerRef.current = setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 180);
    }, 0);

    return () => clearTimeout(finishTimer);
  }, [routeKey]);

  // Global delegated click listener for internal <Link> elements
  useEffect(() => {
    const startBar = () => {
      clearTimers();
      isNavigatingRef.current = true;
      setVisible(true);
      setProgress(18);

      rampTimerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 84) return prev;
          const step = prev < 45 ? 12 : prev < 70 ? 6 : 2;
          return Math.min(84, prev + step);
        });
      }, 110);

      // 6-second safety cleanup in case route navigation is cancelled/aborted
      safetyTimerRef.current = setTimeout(() => {
        isNavigatingRef.current = false;
        clearTimers();
        setVisible(false);
        setProgress(0);
      }, 6000);
    };

    const handleClick = (event: MouseEvent) => {
      const targetEl = event.target as HTMLElement | null;
      const anchor = targetEl?.closest("a");
      if (!anchor) return;

      const shouldStart = shouldTriggerNavigationProgress({
        href: anchor.getAttribute("href"),
        currentPathname: window.location.pathname,
        currentSearch: window.location.search,
        target: anchor.getAttribute("target"),
        hasDownloadAttr: anchor.hasAttribute("download"),
        metaKey: event.metaKey,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        button: event.button,
      });

      if (shouldStart) {
        startBar();
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      clearTimers();
    };
  }, []);

  if (!visible && progress === 0) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed top-0 left-0 right-0 z-[100] h-[3px] pointer-events-none transition-opacity duration-200 print:hidden ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        style={{ width: `${progress}%` }}
        className="h-full bg-gradient-to-r from-[#C59B38] via-[#E9C46A] to-[#C59B38] shadow-[0_0_8px_rgba(197,155,56,0.7)] transition-[width] duration-150 ease-out"
      />
    </div>
  );
}
