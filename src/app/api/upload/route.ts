import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/auth";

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
      const lowerExt = path.extname(file.name || "").toLowerCase();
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

    const uploadsDir = path.join(process.cwd(), "uploads");
    await mkdir(uploadsDir, { recursive: true });

    const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
    const targetPath = path.join(uploadsDir, filename);

    const bytes = await file.arrayBuffer();
    await writeFile(targetPath, Buffer.from(bytes));

    return NextResponse.json(
      {
        url: `/api/uploads/${filename}`,
        filename,
        size: file.size,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan berkas foto." },
      { status: 500 }
    );
  }
}
