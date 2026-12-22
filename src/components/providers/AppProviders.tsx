"use client";

import type { ReactNode } from "react";
import { I18nProvider, Toast } from "@heroui/react";
import { CartProvider } from "./CartProvider";

export function AppProviders({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  return (
    <I18nProvider locale={locale === "ar" ? "ar-SA" : "en-US"}>
      <Toast.Provider placement="bottom end" />
      <CartProvider>{children}</CartProvider>
    </I18nProvider>
  );
}
