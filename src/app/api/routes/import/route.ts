import { NextResponse } from "next/server";

import { importSavedRoutesFromSource } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { source?: string };
    const source = body.source === "garmin" || body.source === "strava" ? body.source : null;

    if (!source) {
      return NextResponse.json(
        { error: "Fuente inválida. Usa garmin o strava." },
        { status: 400 },
      );
    }

    const result = importSavedRoutesFromSource(source);
    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json(
      { error: "No se pudieron importar los trayectos." },
      { status: 400 },
    );
  }
}
