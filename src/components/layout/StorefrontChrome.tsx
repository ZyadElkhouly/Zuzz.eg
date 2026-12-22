"use client";

import type { ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";

export function StorefrontChrome({
  header,
  footer,
  drawer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  drawer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      {header}
      <main className="flex-1">{children}</main>
      {footer}
      {drawer}
    </>
  );
}
