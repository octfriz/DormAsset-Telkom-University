import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { isValidTelkomEmail } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { demoUserId, emailSso, password } = body as {
      demoUserId?: string;
      emailSso?: string;
      password?: string;
    };

    if (demoUserId) {
      const user = await prisma.user.findUnique({
        where: { id: demoUserId },
      });
      if (!user) {
        return NextResponse.json(
          { error: "Akun demo tidak ditemukan di database." },
          { status: 404 }
        );
      }
      await setSessionCookie(user.id);
      return NextResponse.json({ user });
    }

    const emailInput = (emailSso ?? "").trim().toLowerCase();
    if (!emailInput) {
      return NextResponse.json(
        { error: "Email SSO Telkom University wajib diisi." },
        { status: 400 }
      );
    }

    if (!isValidTelkomEmail(emailInput)) {
      return NextResponse.json(
        {
          error:
            "Domain email tidak valid. Hanya akun SSO kampus (@student.telkomuniversity.ac.id atau @telkomuniversity.ac.id) yang diizinkan—email umum seperti @gmail.com ditolak.",
        },
        { status: 400 }
      );
    }

    if (!password || password.trim().length < 4) {
      return NextResponse.json(
        { error: "Kata sandi SSO minimal 4 karakter." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { emailSso: emailInput },
    });

    if (!user) {
      return NextResponse.json(
        {
          error:
            "Akun SSO belum terdaftar sebagai penghuni asrama aktif. Silakan gunakan salah satu akun demo resmi di panel sebelah kanan atau cek kembali email SSO Anda.",
        },
        { status: 404 }
      );
    }

    await setSessionCookie(user.id);
    return NextResponse.json({ user });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses autentikasi SSO." },
      { status: 500 }
    );
  }
}
