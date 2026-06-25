import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Endpoint de salud para los health checks del host (queda exento del gate
// de contraseña en src/proxy.ts).
export function GET() {
  return NextResponse.json({ status: "ok" });
}
