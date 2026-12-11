import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { requireAuth } from "@/lib/auth";
import { validateImageUpload } from "@/lib/secure-upload";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  try {
    await requireAuth();

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "File exceeds 5MB upload limit" }, { status: 413 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const validation = validateImageUpload(file.name, file.type, buffer.length, buffer);
    if (!validation.valid || !validation.sanitizedFilename) {
      return NextResponse.json({ error: validation.error || "Invalid upload" }, { status: 400 });
    }

    const uploadDir = path.resolve(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });
    const filepath = path.join(uploadDir, validation.sanitizedFilename);
    await writeFile(filepath, buffer);

    return NextResponse.json({ url: `/uploads/${validation.sanitizedFilename}` });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to upload file";
    if (message === "Unauthorized" || message === "Forbidden") {
      return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 403 });
    }
    console.error("Upload error:", message);
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
  }
}
