import { NextResponse } from "next/server";

import { deleteSavedRoute } from "@/lib/db";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const routeId = String(id ?? "").trim();

  if (!routeId) {
    return NextResponse.json({ error: "ID de trayecto inválido." }, { status: 400 });
  }

  const deleted = deleteSavedRoute(routeId);

  if (!deleted) {
    return NextResponse.json({ error: "Trayecto no encontrado." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
