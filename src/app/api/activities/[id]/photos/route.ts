import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

import { NextResponse } from "next/server";

import { addActivityPhoto, getActivityById } from "@/lib/db";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function sanitizeBaseName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9_.-]/g, "_");
}

function extensionFromName(name: string): string {
  const ext = path.extname(name || "").toLowerCase();
  if ([".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext)) {
    return ext;
  }
  return ".jpg";
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const activity = getActivityById(id);

    if (!activity) {
      return NextResponse.json({ error: "No se encontro la actividad." }, { status: 404 });
    }

    const formData = await request.formData();
    const file = formData.get("photo");
    const caption = String(formData.get("caption") ?? "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Falta la imagen." }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "El archivo debe ser una imagen." }, { status: 400 });
    }

    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: "Imagen demasiado grande (max 15MB)." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = extensionFromName(file.name);
    const base = sanitizeBaseName(path.basename(file.name, path.extname(file.name)));
    const filename = `${new Date().toISOString().slice(0, 10)}-${base}-${crypto.randomUUID()}${ext}`;
    const directory = path.join(process.cwd(), "public", "uploads", "activity-photos", id);
    const destination = path.join(directory, filename);

    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(destination, buffer);

    const imageUrl = `/uploads/activity-photos/${id}/${filename}`;
    const photo = addActivityPhoto({
      activityId: id,
      imageUrl,
      caption: caption || null,
    });

    return NextResponse.json({ ok: true, photo });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "No se pudo subir la foto.",
      },
      { status: 400 },
    );
  }
}
