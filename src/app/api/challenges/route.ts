import { NextResponse } from "next/server";

import { createChallenge } from "@/lib/db";
import type { ChallengeRecord } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const formData = await request.formData();
  const name = String(formData.get("name") ?? "").trim();
  const sport = String(formData.get("sport") ?? "all") as ChallengeRecord["sport"];
  const metric = String(formData.get("metric") ?? "distance") as ChallengeRecord["metric"];
  const targetValue = Number(formData.get("targetValue") ?? 0);
  const startDate = String(formData.get("startDate") ?? "").trim();
  const endDate = String(formData.get("endDate") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const allowedSports: ChallengeRecord["sport"][] = ["all", "cycling", "running", "other"];
  const allowedMetrics: ChallengeRecord["metric"][] = [
    "distance",
    "duration",
    "elevation",
    "sessions",
  ];

  if (!name || !startDate || !endDate || !Number.isFinite(targetValue) || targetValue <= 0) {
    return NextResponse.json(
      { error: "Completa nombre, objetivo y fechas validas para crear el reto." },
      { status: 400 },
    );
  }

  if (!allowedSports.includes(sport) || !allowedMetrics.includes(metric)) {
    return NextResponse.json(
      { error: "El deporte o la metrica del reto no es valida." },
      { status: 400 },
    );
  }

  if (startDate > endDate) {
    return NextResponse.json(
      { error: "La fecha de inicio no puede ser posterior a la fecha final." },
      { status: 400 },
    );
  }

  createChallenge({
    name,
    sport,
    metric,
    targetValue,
    startDate,
    endDate,
    notes: notes || null,
  });

  return NextResponse.json({ ok: true });
}
