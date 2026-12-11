import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { recordAuditLog } from "@/lib/audit-service";
import { sanitizeText } from "@/lib/sanitize";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const reviewId = Number(id);

    if (Number.isNaN(reviewId)) {
      return NextResponse.json({ error: "Invalid review id" }, { status: 400 });
    }

    const body = await req.json();
    const safeReason =
      typeof body.reason === "string" && body.reason.trim()
        ? sanitizeText(body.reason).slice(0, 300)
        : "Inappropriate content";

    const review = await db.query.reviews.findFirst({
      where: eq(reviews.id, reviewId),
    });

    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    if (review.userId === user.id) {
      return NextResponse.json({ error: "Cannot report your own review" }, { status: 400 });
    }

    await db
      .update(reviews)
      .set({
        isReported: true,
        reportReason: safeReason,
      })
      .where(eq(reviews.id, reviewId));

    // Record audit log for admin review
    await recordAuditLog({
      actorId: user.id,
      action: "REVIEW_REPORTED",
      targetType: "review" as any,
      targetId: reviewId,
      details: { reason: safeReason, reporterId: user.id },
    });

    return NextResponse.json({ success: true, message: "Review has been reported for moderation." });
  } catch (error) {
    console.error("Report review error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
