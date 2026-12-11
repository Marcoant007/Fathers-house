import type { Metadata } from "next";
import { AboutPresentation } from "@/components/site/appearance/AboutPresentation";
import { getSiteSettings } from "@/lib/queries/site-settings";
import { readAboutAppearance } from "@/lib/page-appearance";

export const metadata: Metadata = { title: "Quem somos" };

export default async function QuemSomosPage() {
  const settings = await getSiteSettings();
  return <AboutPresentation config={readAboutAppearance(settings.aboutAppearance)} />;
}
