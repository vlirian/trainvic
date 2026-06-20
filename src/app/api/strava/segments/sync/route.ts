import { NextResponse } from "next/server";

import { syncStravaSegmentsForActivity } from "@/lib/strava";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => null)) as { activityId?: string } | null;
    const activityId = String(payload?.activityId ?? "").trim();

    if (!activityId) {
      return NextResponse.json(
        { error: "Falta activityId para sincronizar segmentos." },
        { status: 400 },
      );
    }

    const result = await syncStravaSegmentsForActivity(activityId);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudieron sincronizar segmentos desde Strava.",
      },
      { status: 400 },
    );
  }
}
