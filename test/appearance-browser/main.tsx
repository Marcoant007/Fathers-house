import { createRoot } from "react-dom/client";
import { AparenciaForm } from "../../src/components/admin/AparenciaForm";
import type { SiteSettings } from "../../src/generated/prisma/client";
import "../../src/app/globals.css";
import { defaultAboutAppearance, defaultHomeAppearance } from "../../src/lib/page-appearance";
import { RecentAlbums } from "../../src/components/site/RecentAlbums";
import { MinistryCoverflow } from "../../src/components/site/MinistryCoverflow";
import { AboutPresentation } from "../../src/components/site/appearance/AboutPresentation";
const homeAppearance = defaultHomeAppearance();
homeAppearance.video.src = "/motion.webm";
homeAppearance.video.poster = "/ministerios/louvor.jpg";

// Fixture exclusiva do teste, sem consultas, contas ou gravações no ambiente real.
const settings = {
  id: 1, accentColor: "#FFC53D", colorStyle: "classico", address: "", heroImagePath: null,
  aboutImagePath: null, homeAppearance, aboutAppearance: null,
} as unknown as SiteSettings;
// Reproduz o containing block que quebrava a antiga ampliação com position:fixed.
const albums = [
  { slug: "corrida", title: "Treinão Família Run", coverPath: "/ministerios/jovens.jpg", takenOn: new Date("2026-12-13") },
  { slug: "culto", title: "Culto de domingo", coverPath: "/ministerios/louvor.jpg", takenOn: null },
  { slug: "natal", title: "Auto de Natal", coverPath: "/ministerios/kids.jpg", takenOn: null },
];
const about = defaultAboutAppearance();
const leadership = about.sections.find((section) => section.kind === "leadership");
if (leadership && location.search === "?site") {
  leadership.people = ["Pastor sênior e presidente", "Pastora auxiliar", "Vice-presidente", "Pastor auxiliar", "Pastora"].map((role, i) => ({
    id: String(i), name: `Perfil de teste ${i + 1}`, role, pastor: i === 0,
    image: i === 4 ? "" : "/culto-images/pastor.jpg", bio: "",
  }));
}
createRoot(document.getElementById("root")!).render(location.search === "?pastores"
  ? <main><AboutPresentation config={about} /></main>
  : location.search === "?site"
  ? <main><RecentAlbums albums={albums} /><RecentAlbums albums={[]} /><AboutPresentation config={about} />
      <MinistryCoverflow ministries={["kids", "jovens", "casais"].map((slug) => ({ name: slug, slug, icon: null, coverPath: null }))} />
    </main>
  : <main style={{ transform: "translateZ(0)" }} className="mx-auto max-w-[1500px] p-5"><AparenciaForm settings={settings} nextServiceLabel={null} /></main>);
