export const APPEARANCE_VIDEO_TYPES = ["video/mp4", "video/webm"];
export const APPEARANCE_VIDEO_MAX_BYTES = 20 * 1024 * 1024;
export function videoUploadError(type: string, size: number): string | null {
  if (!APPEARANCE_VIDEO_TYPES.includes(type)) return "Envie um vídeo MP4 ou WebM.";
  if (size > APPEARANCE_VIDEO_MAX_BYTES) return "Vídeo acima de 20 MB. Comprima o arquivo antes de enviar.";
  if (size <= 0) return "O vídeo está vazio.";
  return null;
}
