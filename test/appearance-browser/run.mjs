import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { chromium, expect } from "@playwright/test";

// Usa o Vite já instalado com Vitest. Não requer Clerk, Neon nem publicação.
const require = createRequire(import.meta.url);
const vitestRequire = createRequire(require.resolve("vitest/package.json"));
const { createServer } = await import(pathToFileURL(vitestRequire.resolve("vite")).href);
const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");
const server = await createServer({
  configFile: false, root, publicDir: path.join(project, "public"),
  server: { host: "127.0.0.1", port: 3117, strictPort: true, fs: { allow: [project] } },
  resolve: { alias: [
    { find: "next/image", replacement: path.join(root, "image.tsx") },
    { find: "next/link", replacement: path.join(root, "link.tsx") },
    { find: "next/navigation", replacement: path.join(root, "navigation.ts") },
    { find: "@/lib/actions/site-settings", replacement: path.join(root, "action.ts") },
    { find: "@", replacement: path.join(project, "src") },
  ] },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  page.setDefaultTimeout(10000);
  // Mantém a requisição de mídia pendente: testa controles e preferências sem download de vídeo.
  await page.route("**/motion.webm", () => {});
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("http://127.0.0.1:3117");
  await page.getByRole("tab", { name: "Identidade visual" }).waitFor();
  await page.getByLabel("Endereço", { exact: true }).fill("Endereço de teste");
  await page.getByRole("tab", { name: "Identidade visual" }).press("ArrowRight");
  assert.equal(await page.getByRole("tab", { name: "Página inicial" }).getAttribute("aria-selected"), "true");
  await page.getByRole("radio", { name: /Foto única/ }).locator("..").click();
  let preview = page.frameLocator("iframe");
  await preview.getByRole("heading", { name: "Sua mensagem em primeiro plano.", exact: true }).waitFor();
  const homeBeforeExample = await page.locator('input[name="homeAppearance"]').inputValue();
  assert.equal(JSON.parse(homeBeforeExample).photo.image, "", "Exemplo automático não preenche o formulário");
  await page.getByRole("button", { name: "Ver exemplo: Vídeo de fundo", exact: true }).click();
  await preview.getByRole("heading", { name: "Movimento para contar sua história.", exact: true }).waitFor();
  assert.equal(await page.locator('input[name="homeAppearance"]').inputValue(), homeBeforeExample, "Ver exemplo não troca o modelo selecionado nem altera o conteúdo");
  const demoVideo = preview.locator("video[autoplay]");
  await demoVideo.waitFor();
  await expect.poll(() => demoVideo.evaluate((element) => element.currentTime > 0.1 && element.videoWidth > 0), { timeout: 8000 }).toBe(true).catch(async (error) => {
    console.log("Estado do vídeo de exemplo:", await demoVideo.evaluate((element) => ({ src: element.currentSrc, time: element.currentTime, readyState: element.readyState, paused: element.paused, networkState: element.networkState, error: element.error?.message, width: element.videoWidth })));
    throw error;
  });
  await page.getByRole("button", { name: "Ampliar", exact: true }).click();
  const modal = page.getByRole("dialog", { name: "Prévia · Página inicial", exact: true });
  await modal.waitFor();
  assert.equal(await modal.evaluate((element) => element.matches(":modal") && element.parentElement === document.body), true, "Ampliação usa o top layer fora do ancestral transformado");
  assert.equal(await page.locator("iframe").count(), 1, "Somente uma prévia permanece ativa");
  for (const size of [{ width: 1920, height: 1080 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(size);
    await expect.poll(async () => {
      const area = await modal.locator("[data-preview-viewport]").boundingBox();
      const frame = await modal.locator("iframe").boundingBox();
      return Math.abs(area.width - 2 - frame.width) + Math.abs(area.height - 2 - frame.height);
    }).toBeLessThan(4);
    const box = await modal.boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= size.width && box.y + box.height <= size.height, "Modal fica dentro da janela");
  }
  if (process.argv.includes("--screenshots")) {
    const screenshot = path.join(tmpdir(), "alicerce-appearance-video-example.png");
    await page.screenshot({ path: screenshot });
    console.log(`Screenshot: ${screenshot}`);
  }
  await modal.getByRole("button", { name: "Mobile", exact: true }).click();
  await expect.poll(() => preview.locator("body").evaluate(() => window.innerWidth)).toBe(390);
  await expect.poll(async () => {
    const area = await modal.locator("[data-preview-viewport]").boundingBox();
    const frame = await modal.locator("iframe").boundingBox();
    return Math.abs((area.x + area.width / 2) - (frame.x + frame.width / 2));
  }).toBeLessThan(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => {
    const area = await modal.locator("[data-preview-viewport]").boundingBox();
    const frame = await modal.locator("iframe").boundingBox();
    return Math.abs(area.width - 2 - frame.width);
  }).toBeLessThan(2);
  assert.equal(await modal.evaluate((element) => element.scrollWidth <= element.clientWidth), true, "Modal mobile sem overflow horizontal");
  await modal.locator("iframe").focus();
  await page.keyboard.press("Escape");
  await modal.waitFor({ state: "detached" });
  assert.equal(await page.locator("html").evaluate((element) => element.style.overflow), "");
  assert.equal(await page.getByRole("button", { name: "Ampliar", exact: true }).evaluate((element) => element === document.activeElement), true, "Escape restaura o foco ao botão de ampliação");
  await page.setViewportSize({ width: 1500, height: 1000 });
  await page.getByRole("button", { name: "Desktop", exact: true }).click();
  await page.getByRole("button", { name: "Ampliar", exact: true }).click();
  await page.getByRole("button", { name: "Fechar ampliação", exact: true }).click();
  assert.equal(await page.getByRole("dialog").count(), 0, "Ampliação pode ser reaberta e fechada pelo botão");
  await page.getByRole("button", { name: "Seu conteúdo", exact: true }).click();
  assert.equal(await preview.getByRole("heading", { name: "Movimento para contar sua história.", exact: true }).count(), 0);
  await page.getByLabel("Título (opcional)", { exact: true }).fill("Título de teste");
  await preview.getByRole("heading", { name: "Título de teste" }).waitFor();
  if (process.argv.includes("--screenshots")) {
    await page.evaluate(() => window.scrollTo(0, 0));
    const screenshot = path.join(tmpdir(), "alicerce-appearance-home.png");
    await page.screenshot({ path: screenshot });
    console.log(`Screenshot: ${screenshot}`);
  }
  await page.getByRole("button", { name: "Mobile", exact: true }).click();
  await page.waitForTimeout(100);
  assert.equal(await preview.locator("body").evaluate(() => window.innerWidth), 390);
  await page.getByRole("radio", { name: /Clássico \(atual\)/ }).locator("..").click();
  await page.getByRole("radio", { name: /Foto única/ }).locator("..").click();
  assert.equal(await page.getByLabel("Título (opcional)", { exact: true }).inputValue(), "Título de teste");
  await page.getByRole("radio", { name: /Vídeo de fundo/ }).locator("..").click();
  assert.equal(await preview.locator("video[autoplay]").count(), 0, "Mobile usa a imagem alternativa");
  await page.getByRole("button", { name: "Desktop", exact: true }).click();
  await preview.locator("video[autoplay]").waitFor();
  assert.equal(await preview.locator("video").evaluate((element) => element.muted && element.loop && element.playsInline), true);
  await preview.getByRole("button", { name: "Pausar vídeo", exact: true }).click();
  assert.equal(await preview.locator("video[autoplay]").count(), 0);
  await preview.getByRole("button", { name: "Reproduzir vídeo", exact: true }).click();
  await preview.locator("video[autoplay]").waitFor();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(100);
  assert.equal(await preview.locator("video[autoplay]").count(), 0, "Movimento reduzido usa a imagem alternativa");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("radio", { name: /Imagem e texto dividido/ }).locator("..").click();
  await page.getByLabel("Título (opcional)", { exact: true }).fill("Composição dividida");
  await page.getByLabel("Imagem à esquerda", { exact: true }).check();
  await preview.getByRole("heading", { name: "Composição dividida", exact: true }).waitFor();
  await page.getByRole("radio", { name: /Carrossel de banners/ }).locator("..").click();
  await page.getByRole("button", { name: /Adicionar banner/ }).click();
  await page.getByRole("button", { name: /Adicionar banner/ }).click();
  await page.getByLabel("Título (opcional)", { exact: true }).nth(0).fill("Primeiro");
  await page.getByLabel("Título (opcional)", { exact: true }).nth(1).fill("Segundo");
  await page.getByRole("button", { name: "Subir banner 2", exact: true }).click();
  assert.equal(await page.getByLabel("Título (opcional)", { exact: true }).nth(0).inputValue(), "Segundo");
  await page.getByLabel("Intervalo entre banners (3 a 30 segundos)", { exact: true }).fill("3");
  await page.getByLabel("Reprodução automática", { exact: true }).check();
  await page.mouse.move(10, 10);
  await preview.getByRole("heading", { name: "Primeiro", exact: true }).waitFor();
  await preview.getByRole("button", { name: "Pausar banners", exact: true }).click();
  await page.waitForTimeout(3200);
  assert.equal(await preview.getByRole("heading", { name: "Primeiro", exact: true }).count(), 1, "Pausa interrompe o intervalo");
  await preview.getByRole("button", { name: "Reproduzir banners", exact: true }).click();
  await page.mouse.move(10, 10);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(3200);
  assert.equal(await preview.getByRole("heading", { name: "Primeiro", exact: true }).count(), 1, "Movimento reduzido interrompe o autoplay");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByLabel("Reprodução automática", { exact: true }).uncheck();
  await preview.getByRole("button", { name: "Ir para banner 1", exact: true }).click();
  await preview.getByRole("button", { name: "Próximo banner", exact: true }).click();
  await preview.getByRole("heading", { name: "Primeiro" }).waitFor();
  await page.getByRole("tab", { name: "Quem somos", exact: true }).click();
  await page.getByRole("radio", { name: /Editorial/ }).locator("..").click();
  await page.getByLabel("Título principal", { exact: true }).fill("Apresentação de teste");
  await preview.getByRole("heading", { name: "Apresentação de teste" }).waitFor();
  const history = page.locator("details").filter({ has: page.locator("summary", { hasText: "Nossa história" }) });
  await history.locator("summary").click();
  await history.getByLabel("Exibir seção", { exact: true }).uncheck();
  assert.equal(await preview.getByRole("heading", { name: "Nossa história", exact: true }).count(), 0);
  await page.getByLabel("Nova seção", { exact: true }).selectOption("timeline");
  await page.getByRole("button", { name: /Adicionar seção/ }).click();
  const timeline = page.locator("details").filter({ has: page.locator("summary", { hasText: "Linha do tempo" }) });
  await timeline.locator("summary").click();
  await timeline.getByRole("button", { name: "Adicionar acontecimento", exact: true }).click();
  await timeline.getByLabel("Ano ou período", { exact: true }).fill("Ano de teste");
  await timeline.getByLabel("Título do acontecimento", { exact: true }).fill("Acontecimento de teste");
  await preview.getByRole("heading", { name: "Acontecimento de teste" }).waitFor();
  await page.getByRole("radio", { name: /Nossa família/ }).locator("..").click();
  assert.equal(await timeline.getByLabel("Ano ou período", { exact: true }).inputValue(), "Ano de teste");
  await page.getByRole("button", { name: "Aplicar no site", exact: true }).click();
  await page.waitForFunction(() => !!document.documentElement.dataset.appliedAbout);
  const saved = await page.locator("html").evaluate((element) => ({ about: JSON.parse(element.dataset.appliedAbout), home: JSON.parse(element.dataset.appliedHome), address: element.dataset.appliedAddress }));
  assert.equal(saved.home.photo.title, "Título de teste");
  assert.equal(saved.home.carousel.slides[0].title, "Segundo");
  assert.equal(saved.about.sections[0].visible, false);
  assert.equal(saved.about.sections.at(-1).events[0].title, "Acontecimento de teste");
  assert.equal(saved.address, "Endereço de teste");
  const aboutBeforeExample = await page.locator('input[name="aboutAppearance"]').inputValue();
  await page.getByRole("button", { name: "Ver exemplo: Nossa liderança", exact: true }).click();
  await preview.getByRole("heading", { name: "Pessoas que caminham com a comunidade.", exact: true }).waitFor();
  await preview.getByRole("heading", { name: "Nome do pastor ou pastora", exact: true }).waitFor();
  if (process.argv.includes("--screenshots")) {
    await page.evaluate(() => window.scrollTo(0, 0));
    const screenshot = path.join(tmpdir(), "alicerce-appearance-leadership-example.png");
    await page.screenshot({ path: screenshot });
    console.log(`Screenshot: ${screenshot}`);
  }
  assert.equal(await page.locator('input[name="aboutAppearance"]').inputValue(), aboutBeforeExample);
  await page.getByRole("button", { name: "Aplicar no site", exact: true }).click();
  const submittedExample = await page.locator("html").evaluate((element) => element.dataset.appliedAbout);
  assert.equal(submittedExample, aboutBeforeExample, "Aplicar enquanto vê o exemplo envia somente o conteúdo da equipe");
  await page.getByRole("button", { name: "Seu conteúdo", exact: true }).click();
  await preview.getByRole("heading", { name: "Apresentação de teste", exact: true }).waitFor();
  for (const name of [/Institucional \(atual\)/, /Nossa trajetória/, /Nossa liderança/, /Editorial/, /Nossa família/]) {
    await page.getByRole("radio", { name }).locator("..").click();
    await preview.getByRole("heading", { name: "Apresentação de teste", exact: true }).waitFor();
    await preview.getByRole("heading", { name: "Acontecimento de teste", exact: true }).waitFor();
  }
  if (process.argv.includes("--screenshots")) {
    await page.evaluate(() => window.scrollTo(0, 0));
    const screenshot = path.join(tmpdir(), "alicerce-appearance-about.png");
    await page.screenshot({ path: screenshot });
    console.log(`Screenshot: ${screenshot}`);
  }
  for (const width of [390, 768, 1500]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `Painel sem overflow em ${width}px`);
  }
  assert.deepEqual(errors, []);
  console.log("PASS: abas por teclado, modelos, campos preservados, preview real mobile, vídeo silencioso/loop/pausa/fallback/movimento reduzido, slides/autoplay/intervalo/pausa/movimento reduzido/navegação, seções ocultas, linha do tempo, envio e responsividade (390/768/1500px).");
} finally {
  await browser?.close();
  await server.close();
}
