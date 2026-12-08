// src/app/layout.tsx — fonte, Clerk e tema dinâmico
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Suspense } from "react";
import { Montserrat } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { ClerkProvider } from "@clerk/nextjs";
import { ptBR } from "@clerk/localizations";
import { prisma } from "@/lib/prisma";
import { accentVars, DEFAULT_ACCENT, DEFAULT_COLOR_STYLE, isColorStyle, sitePalette } from "@/lib/theme";
import { SITE_NAME, SITE_DESCRIPTION } from "@/lib/site-config";
import { GoogleAnalytics } from "@/components/site/GoogleAnalytics";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await prisma.siteSettings.findUnique({
    where: { id: 1 },
    select: { accentColor: true, colorStyle: true },
  });
  const accent = settings?.accentColor ?? DEFAULT_ACCENT;
  const style = isColorStyle(settings?.colorStyle) ? settings.colorStyle : DEFAULT_COLOR_STYLE;
  const vars = { ...accentVars(accent), ...sitePalette(accent, style) } as CSSProperties;

  return (
    <html lang="pt-BR" className={montserrat.variable} style={vars}>
      {/* suppressHydrationWarning: extensões do navegador (ex.: ColorZilla) põem atributos no <body>. */}
      <body suppressHydrationWarning>
        <ClerkProvider localization={ptBR}>
          {children}
        </ClerkProvider>
        <Analytics />
        <Suspense fallback={null}>
          <GoogleAnalytics />
        </Suspense>
      </body>
    </html>
  );
}
