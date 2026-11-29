"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";

export function StudioShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/studio/admin" || pathname.startsWith("/studio/admin/")) {
    return <>{children}</>;
  }
  return <><Navbar />{children}<Footer /></>;
}
