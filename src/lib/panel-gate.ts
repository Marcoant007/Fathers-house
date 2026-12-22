import "server-only";
import { createHmac, timingSafeEqual, randomBytes } from "crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

// Segunda camada além do Clerk: um token único do painel, gerado pelo admin em
// /backstage/equipe, obrigatório antes de liberar qualquer página de /backstage.
// Resolve o caso de alguém aceitar um convite do Clerk e cair direto no painel
// sem mais nenhum controle — e permite revogar na hora (gerar outro) se
// desconfiar que vazou. Só o hash bcrypt fica salvo; o token em texto puro só
// existe no instante em que é gerado.

const COOKIE_NAME = "fa_panel_gate";
const TTL_SECONDS = 30 * 24 * 60 * 60;

export function generatePanelToken() {
  return randomBytes(24).toString("base64url");
}

async function getPanelTokenHash() {
  const settings = await prisma.siteSettings.findUniqueOrThrow({
    where: { id: 1 },
    select: { panelAccessTokenHash: true },
  });
  return settings.panelAccessTokenHash;
}

export async function verifyAndRememberPanelAccess(actorId: string, input: string) {
  const hash = await getPanelTokenHash();
  if (hash === null) return true;
  if (!(await bcrypt.compare(input, hash))) return false;
  await setPanelVerified(actorId, hash);
  return true;
}

// Limita tentativas por pessoa (já autenticada pelo Clerk) — evita força bruta
// contra a senha compartilhada. Em memória: reinicia a cada deploy/cold start,
// o suficiente pra esse painel de equipe pequena.
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60_000;

export function isRateLimited(actorId: string) {
  const entry = attempts.get(actorId);
  if (!entry || Date.now() > entry.resetAt) return false;
  return entry.count >= MAX_ATTEMPTS;
}

export function registerFailedAttempt(actorId: string) {
  const entry = attempts.get(actorId);
  if (!entry || Date.now() > entry.resetAt) {
    attempts.set(actorId, { count: 1, resetAt: Date.now() + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearAttempts(actorId: string) {
  attempts.delete(actorId);
}

function signingKey() {
  const key = process.env.CLERK_SECRET_KEY;
  if (!key) throw new Error("CLERK_SECRET_KEY não configurada");
  return key;
}

// Só a validade e a assinatura vão no cookie. Trocar o hash invalida as
// confirmações anteriores, inclusive se a troca ocorrer durante o bcrypt.compare.
function sign(actorId: string, expires: number, hash: string) {
  return createHmac("sha256", signingKey())
    .update(`fa_panel_gate:${actorId}:${expires}:${hash}`)
    .digest("base64url");
}

export async function setPanelVerified(actorId: string, hash: string) {
  const expires = Date.now() + TTL_SECONDS * 1000;
  const jar = await cookies();
  jar.set(COOKIE_NAME, `${expires}.${sign(actorId, expires, hash)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/backstage",
    maxAge: TTL_SECONDS,
  });
}

export async function isPanelVerified(actorId: string) {
  const hash = await getPanelTokenHash();
  if (hash === null) return true; // O admin ainda não ativou o token do painel.

  const jar = await cookies();
  const match = /^(\d+)\.([\w-]{43})$/.exec(jar.get(COOKIE_NAME)?.value ?? "");
  if (!match) return false;
  const expires = Number(match[1]);
  if (!Number.isSafeInteger(expires) || expires <= Date.now()) return false;
  return timingSafeEqual(Buffer.from(sign(actorId, expires, hash)), Buffer.from(match[2]));
}
