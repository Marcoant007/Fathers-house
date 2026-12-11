// Gera a simulação local usada apenas nos exemplos do painel, com fotos já existentes.
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const photos = new Map([
  ["/worship.jpg", new URL("../public/ministerios/louvor.jpg", import.meta.url)],
  ["/community.jpg", new URL("../public/ministerios/casais.jpg", import.meta.url)],
]);
const server = createServer(async (request, response) => {
  const file = photos.get(request.url);
  if (file) { response.setHeader("Content-Type", "image/jpeg"); response.end(await readFile(file)); }
  else if (request.url === "/") { response.setHeader("Content-Type", "text/html"); response.end("<!doctype html><html><body></body></html>"); }
  else { response.statusCode = 404; response.end(); }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  const base64 = await page.evaluate(async () => {
    const images = await Promise.all(["/worship.jpg", "/community.jpg"].map(async (src) => {
      const image = new Image(); image.src = src; await image.decode(); return image;
    }));
    const canvas = document.createElement("canvas"); canvas.width = 1280; canvas.height = 720;
    const context = canvas.getContext("2d");
    const stream = canvas.captureStream(24);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm;codecs=vp8";
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 650000 });
    const chunks = [];
    const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const drawImage = (image, alpha, time) => {
      context.globalAlpha = alpha;
      const scale = Math.max(canvas.width / image.width, canvas.height / image.height) * (1 + 0.035 * Math.sin(Math.PI * time / 6));
      const width = image.width * scale, height = image.height * scale;
      context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    };
    drawImage(images[0], 1, 0); recorder.start();
    const started = performance.now();
    await new Promise((resolve) => {
      const draw = () => {
        const time = (performance.now() - started) / 1000;
        context.globalAlpha = 1; context.fillStyle = "#141414"; context.fillRect(0, 0, canvas.width, canvas.height);
        drawImage(images[0], 1, time);
        const blend = time < 2 ? 0 : time < 3 ? time - 2 : time < 5 ? 1 : Math.max(0, 6 - time);
        drawImage(images[1], blend, time);
        if (time < 6) requestAnimationFrame(draw); else resolve();
      };
      draw();
    });
    recorder.stop(); await stopped; stream.getTracks().forEach((track) => track.stop());
    const bytes = new Uint8Array(await new Blob(chunks, { type: "video/webm" }).arrayBuffer());
    return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
  });
  const directory = new URL("../public/appearance-examples/", import.meta.url);
  await mkdir(directory, { recursive: true });
  const bytes = Buffer.from(base64, "base64");
  await writeFile(new URL("community.webm", directory), bytes);
  console.log(`Simulação criada: public/appearance-examples/community.webm (${bytes.length} bytes, 1280×720, aproximadamente 6 segundos, sem áudio).`);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
