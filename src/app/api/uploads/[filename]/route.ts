import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma, withPrismaRetry } from "@/lib/prisma";

const MIME_MAP: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  jfif: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  bmp: "image/bmp",
  heic: "image/heic",
  heif: "image/heif",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;
    if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) {
      return NextResponse.json({ error: "Nama berkas tidak valid." }, { status: 400 });
    }

    const ext = filename.split(".").pop()?.toLowerCase() ?? "png";
    const fallbackMime = MIME_MAP[ext] ?? "application/octet-stream";

    const dbPhoto = await withPrismaRetry(() =>
      prisma.uploadedPhoto.findUnique({
        where: { filename },
        select: { data: true, mimeType: true },
      })
    ).catch(() => null);

    if (dbPhoto) {
      return new NextResponse(Buffer.from(dbPhoto.data), {
        status: 200,
        headers: {
          "Content-Type": dbPhoto.mimeType || fallbackMime,
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const filePath = path.join(process.cwd(), "uploads", filename);
    const data = await readFile(filePath);

    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": fallbackMime,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Foto tidak ditemukan." }, { status: 404 });
  }
}
