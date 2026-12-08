"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import { useAnnouncer } from "./AnnouncerProvider";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const CLOUD_SAFE_BYTES = Math.round(3.5 * 1024 * 1024); // Tetap aman di bawah batas 4.5 MB serverless
const COMPRESS_THRESHOLD_BYTES = Math.round(1.5 * 1024 * 1024); // 1.5 MB
const MAX_IMAGE_DIMENSION = 1600;
const ACCEPTED_EXT_REGEX = /\.(jpg|jpeg|jfif|png|webp|gif|avif|bmp|heic|heif)$/i;
const CONVERTIBLE_EXT_REGEX = /\.(jfif|avif|bmp)$/i;

function isAcceptedImageFile(file: File): boolean {
  const mime = (file.type || "").split(";")[0].trim().toLowerCase();
  if (mime.startsWith("image/") && mime !== "image/svg+xml") {
    return true;
  }
  return ACCEPTED_EXT_REGEX.test((file.name || "").trim());
}

async function encodeCanvasJpeg(
  bitmap: ImageBitmap,
  maxDimension: number,
  quality: number
): Promise<Blob | null> {
  const maxSide = Math.max(bitmap.width, bitmap.height);
  const scale = maxSide > maxDimension ? maxDimension / maxSide : 1;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);

  return await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality);
  });
}

async function prepareUploadFile(file: File): Promise<File> {
  const mime = (file.type || "").split(";")[0].trim().toLowerCase();
  const lowerName = (file.name || "").trim().toLowerCase();

  // Pertahankan GIF animasi apabila masih di bawah batas ukuran server
  if (
    (mime === "image/gif" || lowerName.endsWith(".gif")) &&
    file.size <= MAX_UPLOAD_BYTES
  ) {
    return file;
  }

  const shouldOptimize =
    file.size > COMPRESS_THRESHOLD_BYTES ||
    CONVERTIBLE_EXT_REGEX.test(lowerName) ||
    mime === "image/avif" ||
    mime === "image/bmp" ||
    mime === "image/x-ms-bmp";

  if (!shouldOptimize || typeof createImageBitmap !== "function") {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      bitmap = await createImageBitmap(file);
    }

    let blob = await encodeCanvasJpeg(bitmap, MAX_IMAGE_DIMENSION, 0.85);
    if (blob && blob.size > CLOUD_SAFE_BYTES) {
      const compact = await encodeCanvasJpeg(bitmap, 1280, 0.72);
      if (compact && compact.size > 0 && compact.size < blob.size) {
        blob = compact;
      }
    }
    if (!blob || blob.size === 0) return file;

    const mustConvert =
      file.size > CLOUD_SAFE_BYTES ||
      CONVERTIBLE_EXT_REGEX.test(lowerName) ||
      mime === "image/avif" ||
      mime === "image/bmp" ||
      mime === "image/x-ms-bmp";

    if (!mustConvert && blob.size >= file.size) {
      return file;
    }

    const baseName =
      (file.name || "foto").replace(/\.[^.]+$/, "") || "foto";
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    // Format seperti HEIC di browser tertentu akan langsung diunggah apa adanya
    return file;
  } finally {
    bitmap?.close();
  }
}

interface PhotoUploadFieldProps {
  label: string;
  hint?: string;
  value: string;
  onChange: (url: string) => void;
  required?: boolean;
}

export function PhotoUploadField({
  label,
  hint = "Seret foto ke kotak ini atau klik untuk memilih berkas (JPG, PNG, WEBP, HEIC/AVIF maks. 10 MB).",
  value,
  onChange,
  required = false,
}: PhotoUploadFieldProps) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { announce } = useAnnouncer();

  useEffect(() => {
    if (!value && !uploading) {
      setFileName(null);
    }
  }, [value, uploading]);

  const openFilePicker = () => {
    if (uploading) return;
    fileInputRef.current?.click();
  };

  const uploadFile = async (rawFile: File) => {
    setError(null);

    if (!isAcceptedImageFile(rawFile)) {
      const msg =
        "Format file harus berupa gambar (JPG, JPEG, JFIF, PNG, WEBP, GIF, AVIF, BMP, atau HEIC).";
      setError(msg);
      announce(msg, "error");
      return;
    }

    if (rawFile.size === 0) {
      const msg = "Berkas foto kosong (0 byte). Silakan pilih foto lain.";
      setError(msg);
      announce(msg, "error");
      return;
    }

    setUploading(true);
    setFileName(rawFile.name);

    try {
      const fileToUpload = await prepareUploadFile(rawFile);

      if (fileToUpload.size > MAX_UPLOAD_BYTES) {
        throw new Error(
          "Ukuran foto melebihi batas 10 MB meski sudah dioptimalkan. Gunakan foto dengan ukuran lebih kecil."
        );
      }

      const formData = new FormData();
      formData.append("file", fileToUpload);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const rawText = await res.text();
      let data: { url?: string; error?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as { url?: string; error?: string };
        } catch {
          // Abaikan bila server mengembalikan teks/HTML non-JSON
        }
      }

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error(
            data.error ||
              "Sesi login berakhir. Silakan login ulang lalu unggah foto kembali."
          );
        }
        if (res.status === 413) {
          throw new Error(
            "Ukuran berkas terlalu besar untuk server. Silakan pilih atau kompres foto terlebih dahulu."
          );
        }
        throw new Error(
          data.error || `Gagal mengunggah foto (kode ${res.status}).`
        );
      }

      if (!data.url) {
        throw new Error("Respons server tidak menyertakan URL foto.");
      }

      onChange(data.url);
      announce(`Foto berhasil diunggah untuk ${label}`, "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Terjadi kesalahan unggahan.";
      setError(msg);
      announce(msg, "error");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset nilai input agar memilih ulang berkas yang sama tetap memicu onChange
    e.target.value = "";
    if (!file) return;
    await uploadFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await uploadFile(file);
  };

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="block text-sm font-semibold text-[#0F172A]"
      >
        {label}{" "}
        {required ? (
          <span className="text-[#DC2626]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <p id={hintId} className="text-xs text-[#64748B]">
        {hint}
      </p>

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.avif,.bmp,.heic,.heif"
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        aria-invalid={error ? "true" : "false"}
        tabIndex={-1}
        onChange={handleFileChange}
        className="sr-only"
      />

      {!value ? (
        <button
          type="button"
          onClick={openFilePicker}
          disabled={uploading}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!uploading) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={handleDrop}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          className={`w-full flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-5 text-center cursor-pointer transition-colors min-h-[120px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ED1B24] disabled:cursor-wait disabled:opacity-80 ${
            isDragging
              ? "border-[#ED1B24] bg-[#FEF2F2]"
              : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8] hover:bg-white"
          }`}
        >
          {uploading ? (
            <span className="pointer-events-none flex flex-col items-center gap-2">
              <Loader2
                className="w-6 h-6 animate-spin text-[#ED1B24]"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-[#0F172A]">
                Mengunggah {fileName ?? "foto"}...
              </span>
            </span>
          ) : (
            <span className="pointer-events-none flex flex-col items-center gap-2">
              <span className="w-10 h-10 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#475569]">
                <ImagePlus className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="block space-y-0.5">
                <span className="block text-xs sm:text-sm font-semibold text-[#0F172A]">
                  Klik untuk pilih foto{" "}
                  <span className="font-normal text-[#64748B]">
                    atau seret file ke sini
                  </span>
                </span>
                <span className="block text-[11px] text-[#64748B]">
                  Otomatis tersimpan ke server penyimpanan bukti
                </span>
              </span>
            </span>
          )}
        </button>
      ) : (
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3 flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <img
            src={value}
            alt={`Pratinjau ${label}`}
            className="w-full sm:w-32 aspect-[4/3] object-cover rounded-lg border border-[#E2E8F0] bg-white shrink-0"
          />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Foto bukti tersimpan di server</span>
            </div>
            {fileName ? (
              <p className="text-xs text-[#475569] truncate">
                Berkas: {fileName}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openFilePicker}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer min-h-[38px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ED1B24] disabled:opacity-70"
              >
                {uploading ? (
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-[#ED1B24]"
                    aria-hidden="true"
                  />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
                )}
                <span>{uploading ? "Mengunggah..." : "Ganti Foto"}</span>
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  onChange("");
                  setFileName(null);
                  setError(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-3 py-2 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] min-h-[38px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {error ? (
        <div
          id={errorId}
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
