import { NextRequest, NextResponse } from "next/server";
import { createOrderSchema } from "@/lib/validators/order";
import { createGuestOrder } from "@/lib/services/store.service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            code: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const order = await createGuestOrder(parsed.data);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    if (
      message.startsWith("OUT_OF_STOCK:") ||
      message.startsWith("INVALID_PRODUCT:")
    ) {
      return NextResponse.json(
        { error: "Some items in your bag are out of stock or unavailable." },
        { status: 409 }
      );
    }
    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
