// Simula a resposta do envio para o Blob sem gravar um arquivo público.
export async function upload() {
  await new Promise<void>((resolve) => window.addEventListener("finish-test-upload", () => resolve(), { once: true }));
  return { url: "/culto-images/pastor.jpg" };
}
