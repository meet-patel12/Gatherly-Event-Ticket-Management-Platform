import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { MarketingService } from "@/lib/marketing-service";
import { db } from "@/db";
import { giftCards, users } from "@/db/schema";
import { and, eq, gt, sql } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { action, code } = await req.json();

    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Gift card code is required" }, { status: 400 });
    }

    const cleanCode = code.trim().toUpperCase();

    if (action === "verify") {
      const verification = await MarketingService.verifyGiftCard(cleanCode);
      return NextResponse.json(verification);
    }

    if (action === "redeem") {
      const claimedAmount = await db.transaction(async (tx) => {
        const now = new Date();
        // Pre-validate expiry/activation inside transaction while conditionally claiming atomically
        const existing = await tx.query.giftCards.findFirst({
          where: eq(giftCards.code, cleanCode),
        });
        if (!existing || (existing.expiresAt && existing.expiresAt < now)) {
          return { error: existing ? "This gift card has expired" : "Invalid gift card code" };
        }

        const [claimed] = await tx
          .update(giftCards)
          .set({
            currentBalanceCents: 0,
            isClaimed: true,
          })
          .where(
            and(
              eq(giftCards.id, existing.id),
              eq(giftCards.isClaimed, false),
              gt(giftCards.currentBalanceCents, 0)
            )
          )
          .returning();

        if (!claimed) {
          return { error: "Gift card has already been redeemed or has zero balance" };
        }

        const balanceToAdd = existing.currentBalanceCents;
        await tx
          .update(users)
          .set({
            walletBalanceCents: sql`COALESCE(${users.walletBalanceCents}, 0) + ${balanceToAdd}`,
          })
          .where(eq(users.id, user.id));

        return { balanceToAdd };
      });

      if ("error" in claimedAmount) {
        return NextResponse.json({ error: claimedAmount.error }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: `Successfully redeemed ₹${(claimedAmount.balanceToAdd / 100).toFixed(2)} to your Gatherly Wallet!`,
        creditedCents: claimedAmount.balanceToAdd,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Gift card processing error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Failed to process gift card" }, { status: 500 });
  }
}
