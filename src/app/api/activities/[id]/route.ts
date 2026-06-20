import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

import { deleteActivityById, getActivityById } from "@/lib/db";
import { enrichStoredStravaActivityStreams } from "@/lib/strava";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  if (!id) {
    return NextResponse.json({ error: "Falta el ID de actividad." }, { status: 400 });
  }

  let activity = getActivityById(id);

  if (!activity) {
    return NextResponse.json({ error: "No se encontro la actividad." }, { status: 404 });
  }

  const elevationCount = activity.routePoints.filter(
    (point) => typeof point.elevation === "number" && Number.isFinite(point.elevation),
  ).length;

  if (activity.sourceFormat === "strava" && elevationCount < 2 && activity.routePoints.length > 1) {
    const enrichment = await enrichStoredStravaActivityStreams(id);

    if (enrichment.updated) {
      const refreshed = getActivityById(id);
      if (refreshed) {
        activity = refreshed;
      }
    }
  }

  return NextResponse.json({ activity });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  if (!id) {
    return NextResponse.json({ error: "Falta el ID de actividad." }, { status: 400 });
  }

  const deleted = deleteActivityById(id);

  if (!deleted) {
    return NextResponse.json({ error: "No se encontro la actividad." }, { status: 404 });
  }

  const photoDirectory = path.join(process.cwd(), "public", "uploads", "activity-photos", id);
  await fs.rm(photoDirectory, { recursive: true, force: true });

  return NextResponse.json({ ok: true, deletedId: id });
}
