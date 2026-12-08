"use client";

import { useEffect } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { installPublicAnalytics, isAnalyticsPage } from "@/lib/analytics";
import { GOOGLE_TAG_ID } from "@/lib/site-config";

export function GoogleAnalytics() {
  const pathname = usePathname();
  useEffect(() => installPublicAnalytics(), []);

  // O observador fica no layout raiz para interromper a coleta ao entrar no painel.
  // O script só é carregado se a pessoa acessar uma página pública.
  if (!isAnalyticsPage(pathname)) return null;
  return <Script id="google-tag" src={`https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`} strategy="afterInteractive" />;
}
