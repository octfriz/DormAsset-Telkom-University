import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const demoUsers = await prisma.user.findMany({
      orderBy: [{ role: "asc" }, { fullName: "asc" }],
      select: {
        id: true,
        nim: true,
        fullName: true,
        emailSso: true,
        role: true,
        dormBuilding: true,
        roomNumber: true,
        trustScore: true,
        totalCompletedLoans: true,
        isClearanceLocked: true,
      },
    });

    return NextResponse.json({ user, demoUsers });
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json(
      { error: "Gagal memuat sesi pengguna." },
      { status: 500 }
    );
  }
}
