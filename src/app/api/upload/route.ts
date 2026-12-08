import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { prisma, withPrismaRetry } from "@/lib/prisma";

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  bmp: "image/bmp",
  heic: "image/heic",
  heif: "image/heif",
};

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/jfif": "jpg",
  "image/png": "png",
  "image/x-png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/bmp": "bmp",
  "image/x-ms-bmp": "bmp",
  "image/heic": "heic",
  "image/heic-sequence": "heic",
  "image/heif": "heif",
  "image/heif-sequence": "heif",
};

const ALLOWED_EXTENSIONS: Record<string, string> = {
  ".jpg": "jpg",
  ".jpeg": "jpg",
  ".jfif": "jpg",
  ".png": "png",
  ".webp": "webp",
  ".gif": "gif",
  ".avif": "avif",
  ".bmp": "bmp",
  ".heic": "heic",
  ".heif": "heif",
};

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Sesi login diperlukan untuk mengunggah foto." },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Berkas gambar tidak ditemukan pada permintaan." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "Berkas gambar kosong." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran foto maksimal 10 MB." },
        { status: 400 }
      );
    }

    const normalizedType = (file.type || "").split(";")[0].trim().toLowerCase();
    let ext = ALLOWED_TYPES[normalizedType];
    if (!ext) {
      const lowerExt = path.extname((file.name || "").trim()).toLowerCase();
      ext = ALLOWED_EXTENSIONS[lowerExt];
    }

    if (!ext) {
      return NextResponse.json(
        {
          error:
            "Format foto tidak didukung. Gunakan JPG, JPEG, JFIF, PNG, WEBP, GIF, AVIF, BMP, atau HEIC.",
        },
        { status: 400 }
      );
    }

    const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const mimeType = EXT_TO_MIME[ext] ?? "image/jpeg";

    await withPrismaRetry(() =>
      prisma.uploadedPhoto.create({
        data: {
          filename,
          mimeType,
          sizeBytes: buffer.length,
          data: buffer,
        },
      })
    );

    return NextResponse.json(
      {
        url: `/api/uploads/${filename}`,
        filename,
        size: buffer.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Upload error:", error);
    const errCode =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code ?? "")
        : "";
    if (errCode === "P2021") {
      return NextResponse.json(
        { error: "Tabel penyimpanan foto belum siap di database." },
        { status: 500 }
      );
    }
    if (errCode === "P1001" || errCode === "P1017") {
      return NextResponse.json(
        { error: "Koneksi database sedang terputus. Silakan coba lagi." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Gagal menyimpan berkas foto." },
      { status: 500 }
    );
  }
}
