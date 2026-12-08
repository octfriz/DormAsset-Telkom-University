import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const body = await req.json();
    const { loanId, rating, tags, comment } = body as {
      loanId?: string;
      rating?: number;
      tags?: string;
      comment?: string;
    };

    if (!loanId) {
      return NextResponse.json({ error: "ID peminjaman wajib diisi." }, { status: 400 });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return NextResponse.json(
        { error: "Rating harus berupa angka 1 sampai 5." },
        { status: 400 }
      );
    }

    const loan = await prisma.loan.findUnique({
      where: { id: loanId },
      include: { reviews: true },
    });

    if (!loan) {
      return NextResponse.json(
        { error: "Transaksi peminjaman tidak ditemukan." },
        { status: 404 }
      );
    }

    if (loan.status !== "SELESAI") {
      return NextResponse.json(
        { error: "Ulasan hanya dapat diberikan setelah transaksi selesai." },
        { status: 400 }
      );
    }

    if (loan.borrowerId !== user.id && loan.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Anda tidak terlibat dalam transaksi ini." },
        { status: 403 }
      );
    }

    const alreadyReviewed = loan.reviews.some((r) => r.reviewerId === user.id);
    if (alreadyReviewed) {
      return NextResponse.json(
        { error: "Anda sudah memberikan ulasan untuk transaksi ini." },
        { status: 400 }
      );
    }

    const targetUserId =
      loan.borrowerId === user.id ? loan.ownerId : loan.borrowerId;

    const result = await prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          loanId: loan.id,
          reviewerId: user.id,
          targetUserId,
          rating: numericRating,
          tags: tags?.trim() || null,
          comment: comment?.trim() || null,
        },
      });

      const targetUser = await tx.user.findUnique({
        where: { id: targetUserId },
      });

      if (targetUser) {
        const priorCount = Math.max(2, targetUser.totalCompletedLoans);
        const updatedScore = Math.min(
          5.0,
          Math.max(
            1.0,
            Math.round(
              ((targetUser.trustScore * priorCount + numericRating) /
                (priorCount + 1)) *
                10
            ) / 10
          )
        );
        await tx.user.update({
          where: { id: targetUserId },
          data: { trustScore: updatedScore },
        });
      }

      return review;
    });

    return NextResponse.json({ review: result }, { status: 201 });
  } catch (error) {
    console.error("POST /api/reviews error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan ulasan." },
      { status: 500 }
    );
  }
}
