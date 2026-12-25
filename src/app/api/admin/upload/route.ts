import { NextRequest, NextResponse } from "next/server";
import path from "path";
import crypto from "crypto";
import { mkdir, writeFile } from "fs/promises";
import { guardAdminApi } from "@/lib/auth/api-guard";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "video/mp4": ".mp4",
  "video/quicktime": ".mov",
  "video/webm": ".webm",
};

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB (supports product videos)

export async function POST(request: NextRequest) {
  const auth = await guardAdminApi("products:write");
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const files = formData.getAll("files");

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: "No files uploaded" },
        { status: 400 }
      );
    }

    const uploadDir = path.join(
      process.cwd(),
      "public",
      "uploads",
      "products"
    );
    await mkdir(uploadDir, { recursive: true });

    const uploadedUrls: string[] = [];

    for (const entry of files) {
      if (!(entry instanceof File)) continue;

      const ext = ALLOWED_TYPES[entry.type];
      if (!ext) {
        return NextResponse.json(
          { error: `Unsupported file type: ${entry.type}` },
          { status: 400 }
        );
      }

      if (entry.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: `File ${entry.name} exceeds 50MB limit` },
          { status: 400 }
        );
      }

      const arrayBuffer = await entry.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
      await writeFile(path.join(uploadDir, filename), buffer);

      uploadedUrls.push(`/uploads/products/${filename}`);
    }

    return NextResponse.json({ urls: uploadedUrls }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload images" },
      { status: 500 }
    );
  }
}
