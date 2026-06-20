import { NextResponse } from "next/server";

import { createCustomSegmentFromActivity } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => null)) as {
      activityId?: string;
      name?: string;
      startIndex?: number;
      endIndex?: number;
    } | null;

    const activityId = String(payload?.activityId ?? "").trim();
    const name = String(payload?.name ?? "").trim();
    const startIndex = Number(payload?.startIndex ?? -1);
    const endIndex = Number(payload?.endIndex ?? -1);

    if (!activityId || !name || !Number.isInteger(startIndex) || !Number.isInteger(endIndex)) {
      return NextResponse.json(
        { error: "Faltan datos para crear el segmento personalizado." },
        { status: 400 },
      );
    }

    const result = createCustomSegmentFromActivity({
      activityId,
      name,
      startIndex,
      endIndex,
    });

    const duplicateMessage =
      result.duplicateReason === "name_and_route"
        ? `Ya existe un segmento con el mismo nombre y el mismo tramo: "${result.segment.name}".`
        : result.duplicateReason === "route"
          ? `Ya existe un segmento con ese mismo tramo: "${result.segment.name}".`
          : result.duplicateReason === "name"
            ? `Ya existe un segmento con ese nombre: "${result.segment.name}".`
            : null;

    return NextResponse.json({
      ok: true,
      kind: result.kind,
      duplicateReason: result.duplicateReason,
      segment: result.segment,
      message:
        result.kind === "duplicate"
          ? duplicateMessage
          : `Segmento "${result.segment.name}" creado correctamente.`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo crear el segmento personalizado.",
      },
      { status: 400 },
    );
  }
}
