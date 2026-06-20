import { NextResponse } from "next/server";

import { syncStravaActivities } from "@/lib/strava";

export const runtime = "nodejs";

export async function POST() {
  try {
    const result = await syncStravaActivities();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "No se pudo sincronizar con Strava.",
      },
      { status: 400 },
    );
  }
}
