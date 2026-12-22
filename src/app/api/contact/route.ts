import { NextRequest, NextResponse } from "next/server";
import { contactFormSchema } from "@/lib/validators/contact";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = contactFormSchema.safeParse(body);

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

    return NextResponse.json(
      {
        status: "received",
        submittedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
