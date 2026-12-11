import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { seatLayouts, venues } from "@/db/schema";
import { requireOrganizer } from "@/lib/auth";
import { eq, and } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const venueId = parseInt(id, 10);

    const layouts = await db.query.seatLayouts.findMany({
      where: eq(seatLayouts.venueId, venueId),
    });

    return NextResponse.json({
      layouts: layouts.map((l) => ({
        ...l,
        vipRows: l.vipRows ? JSON.parse(l.vipRows) : [],
        accessibleSeats: l.accessibleSeats ? JSON.parse(l.accessibleSeats) : [],
        categories: l.categories ? JSON.parse(l.categories) : [],
      })),
    });
  } catch (error) {
    console.error("Get layouts error:", error);
    return NextResponse.json({ error: "Failed to fetch layouts" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireOrganizer();
    const { id } = await params;
    const venueId = parseInt(id, 10);

    if (isNaN(venueId)) {
      return NextResponse.json({ error: "Invalid venue ID" }, { status: 400 });
    }

    const venue = await db.query.venues.findFirst({
      where: eq(venues.id, venueId),
    });

    if (!venue) {
      return NextResponse.json({ error: "Venue not found" }, { status: 404 });
    }

    if (venue.organizerId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { name, rows, cols, vipRows, accessibleSeats, categories } = body;

    if (!name || !rows || !cols) {
      return NextResponse.json(
        { error: "Layout name, rows, and columns are required" },
        { status: 400 }
      );
    }

    const [layout] = await db
      .insert(seatLayouts)
      .values({
        venueId,
        name,
        rows: Number(rows) || 10,
        cols: Number(cols) || 12,
        vipRows: Array.isArray(vipRows) ? JSON.stringify(vipRows) : JSON.stringify(["A", "B"]),
        accessibleSeats: Array.isArray(accessibleSeats) ? JSON.stringify(accessibleSeats) : JSON.stringify([]),
        categories: Array.isArray(categories) ? JSON.stringify(categories) : JSON.stringify([
          { name: "VIP", multiplier: 2.0, color: "#F59E0B" },
          { name: "Premium", multiplier: 1.4, color: "#8B5CF6" },
          { name: "Standard", multiplier: 1.0, color: "#3B82F6" },
        ]),
      })
      .returning();

    return NextResponse.json({ success: true, layout });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500;
    if (status === 500) console.error("Create layout error:", message);
    return NextResponse.json({ error: status === 500 ? "Failed to create layout" : message }, { status });
  }
}
