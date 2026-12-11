import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getActor, isEditor } from "@/lib/auth-and-audit";
import { APPEARANCE_VIDEO_MAX_BYTES, APPEARANCE_VIDEO_TYPES } from "@/lib/appearance-upload";

// Mesmo armazenamento e mesma autorização de /api/blob/upload; imagens continuam com limite de 5 MB.
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json() as HandleUploadBody;
    const result = await handleUpload({
      body, request,
      onBeforeGenerateToken: async (pathname) => {
        const actor = await getActor();
        if (!isEditor(actor)) throw new Error("Só a Mídia ou o admin enviam vídeos do site.");
        if (!/^appearance-videos\/[a-zA-Z0-9_-]+\.(mp4|webm)$/.test(pathname)) throw new Error("Destino de vídeo inválido.");
        return { allowedContentTypes: APPEARANCE_VIDEO_TYPES, maximumSizeInBytes: APPEARANCE_VIDEO_MAX_BYTES, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Não foi possível autorizar o envio do vídeo." }, { status: 400 });
  }
}
