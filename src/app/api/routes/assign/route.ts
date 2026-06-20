import { NextResponse } from "next/server";

import { addActivityToSavedRoute } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const formData = await request.formData();
  const routeId = String(formData.get("routeId") ?? "").trim();
  const activityId = String(formData.get("activityId") ?? "").trim();

  if (!routeId || !activityId) {
    return NextResponse.json(
      { error: "Selecciona trayecto y actividad para comparar tiempos." },
      { status: 400 },
    );
  }

  try {
    addActivityToSavedRoute(routeId, activityId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "No se pudo añadir la actividad al trayecto.",
      },
      { status: 400 },
    );
  }
}
