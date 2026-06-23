import { NextResponse } from "next/server";

import { importActivityFromFile } from "@/lib/activity-import";
import { saveImportedActivity, syncStepHabitFromActivities } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const formData = await request.formData();
  const files = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File);

  if (files.length === 0) {
    return NextResponse.json(
      { error: "No has seleccionado ningún archivo." },
      { status: 400 },
    );
  }

  const imported: string[] = [];
  const duplicates: string[] = [];
  const failed: { name: string; reason: string }[] = [];

  for (const file of files) {
    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const activity = await importActivityFromFile(file.name, buffer);
      const result = saveImportedActivity(activity);

      if (result.kind === "duplicate") {
        duplicates.push(file.name);
      } else {
        imported.push(result.activity.title);
      }
    } catch (error) {
      failed.push({
        name: file.name,
        reason: error instanceof Error ? error.message : "Error desconocido",
      });
    }
  }

  if (imported.length > 0) {
    // Marca el habito de pasos en los dias que alcanzan la distancia objetivo.
    syncStepHabitFromActivities();
  }

  return NextResponse.json({
    imported,
    duplicates,
    failed,
  });
}
