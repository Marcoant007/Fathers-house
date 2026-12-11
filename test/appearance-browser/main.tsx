import { createRoot } from "react-dom/client";
import { AparenciaForm } from "../../src/components/admin/AparenciaForm";
import type { SiteSettings } from "../../src/generated/prisma/client";
import "../../src/app/globals.css";
import { defaultHomeAppearance } from "../../src/lib/page-appearance";
const homeAppearance = defaultHomeAppearance();
homeAppearance.video.src = "/motion.webm";
homeAppearance.video.poster = "/ministerios/louvor.jpg";

// Fixture exclusiva do teste, sem consultas, contas ou gravações no ambiente real.
const settings = {
  id: 1, accentColor: "#FFC53D", colorStyle: "classico", address: "", heroImagePath: null,
  aboutImagePath: null, homeAppearance, aboutAppearance: null,
} as unknown as SiteSettings;
// Reproduz o containing block que quebrava a antiga ampliação com position:fixed.
createRoot(document.getElementById("root")!).render(<main style={{ transform: "translateZ(0)" }} className="mx-auto max-w-[1500px] p-5"><AparenciaForm settings={settings} nextServiceLabel={null} /></main>);
