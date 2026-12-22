import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearAttempts, generatePanelToken, isPanelVerified } from "@/lib/panel-gate";
import { regeneratePanelToken, verifyPanelAccess } from "./panel-gate";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(), find: vi.fn(), update: vi.fn(), transaction: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth-and-audit", () => ({
  getActor: async () => ({ id: "admin" }),
  requireRole: async () => ({ id: "admin" }),
  audit: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: { siteSettings: { findUniqueOrThrow: mocks.find }, $transaction: mocks.transaction },
}));

const name = "fa_panel_gate";
const day = 86_400;
const token = generatePanelToken();
const hash = bcrypt.hashSync(token, 4);
let jar: NextResponse["cookies"];

function submit(value: string) {
  const form = new FormData();
  form.set("token", value);
  return verifyPanelAccess(undefined, form);
}

describe("confirmação de acesso ao painel", () => {
  beforeEach(() => {
    vi.stubEnv("CLERK_SECRET_KEY", generatePanelToken());
    vi.stubEnv("NODE_ENV", "production");
    jar = new NextResponse().cookies;
    mocks.cookies.mockResolvedValue(jar);
    mocks.find.mockResolvedValue({ panelAccessTokenHash: hash });
    mocks.transaction.mockImplementation((run) => run({ siteSettings: { update: mocks.update } }));
    mocks.update.mockImplementation(({ data }) => mocks.find.mockResolvedValue(data));
  });

  afterEach(() => {
    clearAttempts("admin");
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetAllMocks();
  });

  it("lembra a mesma conta por 30 dias e confere o prazo também no servidor", async () => {
    expect(await isPanelVerified("admin")).toBe(false);
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now);
    await submit(token);
    const cookie = jar.get(name);
    expect(cookie).toMatchObject({
      httpOnly: true, secure: true, sameSite: "lax", path: "/backstage", maxAge: 30 * day,
    });
    expect(cookie?.value).not.toContain(token);
    expect(cookie?.value).not.toContain(hash);
    vi.mocked(Date.now).mockReturnValue(now + day * 1000);
    expect(await isPanelVerified("admin")).toBe(true);
    expect(await isPanelVerified("outra-conta")).toBe(false);
    vi.mocked(Date.now).mockReturnValue(now + 30 * day * 1000);
    expect(await isPanelVerified("admin")).toBe(false);
  });

  it("recusa token errado, cookie adulterado e cookie apagado", async () => {
    expect(await submit("errado")).toHaveProperty("error");
    expect(jar.has(name)).toBe(false);
    await submit(token);
    const [, signature] = jar.get(name)!.value.split(".");
    jar.set(name, `${Date.now() + 60 * day * 1000}.${signature}`);
    expect(await isPanelVerified("admin")).toBe(false);
    jar.delete(name);
    expect(await isPanelVerified("admin")).toBe(false);
  });

  it("dispensa a confirmação quando nenhum token está configurado", async () => {
    mocks.find.mockResolvedValue({ panelAccessTokenHash: null });
    expect(await isPanelVerified("admin")).toBe(true);
    expect(jar.has(name)).toBe(false);
  });

  it("na troca, mantém o navegador do admin e invalida as confirmações anteriores", async () => {
    await submit(token);
    const previous = jar.get(name)!;
    const result = await regeneratePanelToken();
    expect(result?.token).toBeTruthy();
    expect(await isPanelVerified("admin")).toBe(true);
    jar.set(previous);
    expect(await isPanelVerified("admin")).toBe(false);
    expect(await submit(token)).toHaveProperty("error");
    await submit(result!.token!);
    expect(await isPanelVerified("admin")).toBe(true);
  });

  it("não permite trocar um token ativo sem confirmação", async () => {
    expect(await regeneratePanelToken()).toHaveProperty("error");
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
