import { NextResponse } from "next/server";

import {
  addActivityToSavedRoute,
  createSavedRoute,
  deleteSavedRoute,
  getActivityById,
} from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "").trim();

  if (intent === "delete") {
    const routeId = String(formData.get("routeId") ?? "").trim();

    if (!routeId) {
      return NextResponse.json(
        { error: "No se ha indicado el trayecto a borrar." },
        { status: 400 },
      );
    }

    const deleted = deleteSavedRoute(routeId);

    if (!deleted) {
      return NextResponse.json({ error: "Trayecto no encontrado." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  }

  const name = String(formData.get("name") ?? "").trim();
  const activityId = String(formData.get("activityId") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const activity = getActivityById(activityId);

  if (!name || !activity) {
    return NextResponse.json(
      { error: "Necesitas un nombre y una actividad base para crear el trayecto." },
      { status: 400 },
    );
  }

  const route = createSavedRoute({
    name,
    sport: activity.sport,
    notes: notes || null,
  });

  addActivityToSavedRoute(route.id, activityId);

  return NextResponse.json({ ok: true, routeId: route.id });
}
