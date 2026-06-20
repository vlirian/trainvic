import { NextResponse } from "next/server";

import { getCustomSegmentExportsForGarmin } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

function isAuthorized(request: Request): boolean {
  const configuredToken = process.env.GARMIN_SEGMENTS_TOKEN?.trim();
  if (!configuredToken) {
    return true;
  }

  const url = new URL(request.url);
  const queryToken = url.searchParams.get("token")?.trim();
  const headerToken = request.headers.get("x-trainvic-token")?.trim();

  return queryToken === configuredToken || headerToken === configuredToken;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const segments = getCustomSegmentExportsForGarmin();

  return NextResponse.json({
    ok: true,
    count: segments.length,
    generatedAt: new Date().toISOString(),
    segments,
  });
}
