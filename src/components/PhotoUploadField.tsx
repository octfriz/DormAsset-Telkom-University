"use client";

import React, { useId, useState } from "react";
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import { useAnnouncer } from "./AnnouncerProvider";

interface PhotoUploadFieldProps {
  label: string;
  hint?: string;
  value: string;
  onChange: (url: string) => void;
  required?: boolean;
}

export function PhotoUploadField({
  label,
  hint = "Seret foto ke kotak ini atau klik untuk memilih berkas (JPG, PNG, WEBP maks. 5 MB).",
  value,
  onChange,
  required = false,
}: PhotoUploadFieldProps) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { announce } = useAnnouncer();

  const uploadFile = async (file: File) => {
    setError(null);
    setUploading(true);
    setFileName(file.name);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengunggah foto.");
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
    if (!file) return;
    await uploadFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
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
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        aria-invalid={error ? "true" : "false"}
        onChange={handleFileChange}
        className="visually-hidden"
      />

      {!value ? (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-5 text-center cursor-pointer transition-colors min-h-[112px] ${
            isDragging
              ? "border-[#ED1B24] bg-[#FEF2F2]"
              : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8] hover:bg-white"
          }`}
        >
          {uploading ? (
            <>
              <Loader2
                className="w-6 h-6 animate-spin text-[#ED1B24]"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-[#0F172A]">
                Mengunggah {fileName ?? "foto"}...
              </span>
            </>
          ) : (
            <>
              <div className="w-10 h-10 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#475569]">
                <ImagePlus className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs sm:text-sm font-semibold text-[#0F172A]">
                  Klik untuk pilih foto{" "}
                  <span className="font-normal text-[#64748B]">
                    atau seret file ke sini
                  </span>
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Otomatis tersimpan ke server penyimpanan bukti
                </p>
              </div>
            </>
          )}
        </label>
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
              <label
                htmlFor={inputId}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
              >
                {uploading ? (
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-[#ED1B24]"
                    aria-hidden="true"
                  />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
                )}
                <span>Ganti Foto</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setFileName(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {error ? (
        <p id={errorId} className="text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
