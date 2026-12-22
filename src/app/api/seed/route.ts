import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/services/store.service";

export async function POST() {
  try {
    await ensureSeeded();
    return NextResponse.json({ status: "seeded" });
  } catch (error) {
    console.error("POST /api/seed error:", error);
    return NextResponse.json(
      { error: "Failed to seed database" },
      { status: 500 }
    );
  }
}
