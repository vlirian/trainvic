import { NextResponse } from "next/server";

import { deleteChallengeById } from "@/lib/db";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  if (!id) {
    return NextResponse.json({ error: "Falta ID del reto." }, { status: 400 });
  }

  const deleted = deleteChallengeById(id);

  if (!deleted) {
    return NextResponse.json({ error: "No se encontro el reto." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, deletedId: id });
}
