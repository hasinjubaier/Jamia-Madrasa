"use client";

import React from "react";
import { usePathname } from "next/navigation";

export function PublicChromeWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isPrivateWorkspace =
    pathname === "/login" ||
    pathname === "/activate" ||
    pathname.startsWith("/portal");

  if (isPrivateWorkspace) {
    return null;
  }

  return <>{children}</>;
}
