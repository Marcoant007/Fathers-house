import type { Metadata } from "next";
import { AboutPresentation } from "@/components/site/appearance/AboutPresentation";
import { getSiteSettings } from "@/lib/queries/site-settings";
import { readAboutAppearance } from "@/lib/page-appearance";

export const metadata: Metadata = { title: "Quem somos" };

export default async function QuemSomosPage() {
  const settings = await getSiteSettings();
  const config = readAboutAppearance(settings.aboutAppearance);
  // Oculta temporariamente o quadro de pastores apenas no site público.
  const sections = config.sections.filter((section) => section.kind !== "leadership");
  return <AboutPresentation config={{ ...config, sections }} />;
}
