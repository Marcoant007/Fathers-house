import { createRequire } from "node:module";
import { readdir, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const prismaRequire = createRequire(require.resolve("prisma/package.json"));
// PostgreSQL em memória já fornecido pelo CLI do Prisma; nenhum acesso ao Neon.
const { PGlite } = prismaRequire("@electric-sql/pglite");
const db = new PGlite();
try {
  const migrations = new URL("../prisma/migrations/", import.meta.url);
  const folders = (await readdir(migrations, { withFileTypes: true })).filter((f) => f.isDirectory()).map((f) => f.name).sort();
  const target = "20261211090000_page_appearance";
  for (const folder of folders.filter((f) => f < target)) await db.exec(await readFile(new URL(`${folder}/migration.sql`, migrations), "utf8"));
  await db.query("UPDATE site_settings SET hero_image_path = '/foto-original.jpg', address = 'Endereço de teste' WHERE id = 1");
  const before = (await db.query("SELECT * FROM site_settings WHERE id = 1")).rows[0];
  await db.exec(await readFile(new URL(`${target}/migration.sql`, migrations), "utf8"));
  const after = (await db.query("SELECT * FROM site_settings WHERE id = 1")).rows[0];
  assert.deepEqual(after, { ...before, home_appearance: null, about_appearance: null });
  const home = { version: 1, model: "classic", photo: { title: "Conteúdo de teste" } };
  await db.query("UPDATE site_settings SET home_appearance = $1::jsonb WHERE id = 1", [JSON.stringify(home)]);
  assert.deepEqual((await db.query("SELECT home_appearance FROM site_settings WHERE id = 1")).rows[0].home_appearance, home);
  await assert.rejects(() => db.query("UPDATE site_settings SET home_appearance = '[]'::jsonb WHERE id = 1"), /home_appearance_object/);
  await assert.rejects(() => db.query("UPDATE site_settings SET about_appearance = 'false'::jsonb WHERE id = 1"), /about_appearance_object/);
  console.log("PASS: histórico de migrations em PostgreSQL isolado, preservação dos dados existentes, NULL por padrão, persistência JSONB e constraints.");
} finally { await db.close(); }
