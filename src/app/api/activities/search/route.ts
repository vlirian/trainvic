import { NextResponse } from "next/server";

import { getActivitiesByDateRange } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const limitParam = Number(url.searchParams.get("limit") ?? 250);
  const limit = Number.isFinite(limitParam) ? limitParam : 250;

  if (!from && !to) {
    return NextResponse.json(
      { error: "Debes indicar al menos una fecha (from o to)." },
      { status: 400 },
    );
  }

  if (from && to && from > to) {
    return NextResponse.json(
      { error: "La fecha inicial no puede ser posterior a la final." },
      { status: 400 },
    );
  }

  const activities = getActivitiesByDateRange(from, to, limit);
  return NextResponse.json({
    count: activities.length,
    activities,
  });
}
