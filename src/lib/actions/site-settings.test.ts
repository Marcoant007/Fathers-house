import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultAboutAppearance, defaultHomeAppearance } from "@/lib/page-appearance";

const mocks = vi.hoisted(() => ({ getActor: vi.fn(), isEditor: vi.fn(), audit: vi.fn(), update: vi.fn(), find: vi.fn(), transaction: vi.fn(), revalidate: vi.fn() }));
vi.mock("@/lib/auth-and-audit", () => ({ getActor: mocks.getActor, isEditor: mocks.isEditor, audit: mocks.audit, diff: () => ({ changed: true }) }));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: mocks.transaction } }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
import { updateSiteSettings } from "./site-settings";

function form(withAppearance = true) {
  const data = new FormData();
  data.set("accentColor", "#FFC53D"); data.set("colorStyle", "classico");
  data.set("heroImagePath", "https://store.public.blob.vercel-storage.com/original.jpg");
  if (withAppearance) { data.set("homeAppearance", JSON.stringify(defaultHomeAppearance())); data.set("aboutAppearance", JSON.stringify(defaultAboutAppearance())); }
  return data;
}
beforeEach(() => {
  vi.clearAllMocks(); mocks.getActor.mockResolvedValue({ id: "editor" }); mocks.isEditor.mockReturnValue(true);
  mocks.find.mockResolvedValue({ id: 1, homeAppearance: null }); mocks.update.mockResolvedValue({ id: 1 });
  mocks.transaction.mockImplementation((callback) => callback({ siteSettings: { findUniqueOrThrow: mocks.find, update: mocks.update } }));
});
describe("gravação de Aparência", () => {
  it("mantém a autorização existente na fronteira do servidor", async () => {
    mocks.isEditor.mockReturnValue(false);
    expect(await updateSiteSettings("apply", undefined, form())).toMatchObject({ error: expect.any(String) });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
  it("grava as duas páginas e a foto antiga, audita e revalida", async () => {
    expect(await updateSiteSettings("apply", undefined, form())).toMatchObject({ redirectTo: expect.stringContaining("saved=settings") });
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ homeAppearance: defaultHomeAppearance(), aboutAppearance: defaultAboutAppearance(), heroImagePath: "https://store.public.blob.vercel-storage.com/original.jpg" }) }));
    expect(mocks.audit).toHaveBeenCalledOnce();
    expect(mocks.revalidate).toHaveBeenCalledWith("/", "layout");
  });
  it("aceita formulários antigos sem apagar as novas configurações", async () => {
    await updateSiteSettings("apply", undefined, form(false));
    const data = mocks.update.mock.calls[0][0].data;
    expect(data).not.toHaveProperty("homeAppearance"); expect(data).not.toHaveProperty("aboutAppearance");
  });
  it.each(["{", JSON.stringify({ ...defaultHomeAppearance(), model: "video" }), "x".repeat(500001)])("recusa JSON inválido, modelo incompleto ou payload excessivo", async (json) => {
    const data = form(); data.set("homeAppearance", json);
    expect(await updateSiteSettings("apply", undefined, data)).toMatchObject({ fieldErrors: { homeAppearance: expect.any(String) } });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
  it("restaurar a cor não restaura os conteúdos", async () => {
    const data = form(); const about = defaultAboutAppearance(); about.title = "Título editado"; data.set("aboutAppearance", JSON.stringify(about));
    await updateSiteSettings("reset", undefined, data);
    expect(mocks.update.mock.calls[0][0].data.aboutAppearance.title).toBe("Título editado");
  });
});
