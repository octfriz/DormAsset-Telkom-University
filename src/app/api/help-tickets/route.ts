import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { DORM_BUILDINGS } from "@/lib/constants";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const isSr = user.role === "SENIOR_RESIDENT" || user.role === "ADMIN";
    const tickets = await prisma.helpTicket.findMany({
      where: isSr ? {} : { reporterId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        reporter: {
          select: {
            id: true,
            nim: true,
            fullName: true,
            dormBuilding: true,
            roomNumber: true,
          },
        },
      },
    });

    return NextResponse.json({ tickets });
  } catch (error) {
    console.error("GET /api/help-tickets error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil riwayat tiket bantuan." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const body = await req.json();
    const { dormBuilding, topic, message } = body as {
      dormBuilding?: string;
      topic?: string;
      message?: string;
    };

    if (!topic || topic.trim().length < 3) {
      return NextResponse.json(
        { error: "Topik kendala minimal 3 karakter." },
        { status: 400 }
      );
    }

    if (!message || message.trim().length < 10) {
      return NextResponse.json(
        { error: "Detail pesan bantuan minimal 10 karakter." },
        { status: 400 }
      );
    }

    const building =
      dormBuilding && DORM_BUILDINGS.includes(dormBuilding as (typeof DORM_BUILDINGS)[number])
        ? dormBuilding
        : user.dormBuilding;

    const ticket = await prisma.helpTicket.create({
      data: {
        reporterId: user.id,
        dormBuilding: building,
        topic: topic.trim(),
        message: message.trim(),
        status: "DITERIMA",
      },
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    console.error("POST /api/help-tickets error:", error);
    return NextResponse.json(
      { error: "Gagal mengirim tiket bantuan." },
      { status: 500 }
    );
  }
}
