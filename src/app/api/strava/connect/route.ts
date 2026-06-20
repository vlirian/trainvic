import { NextResponse } from "next/server";

import { buildStravaAuthorizeUrl, createStravaState, getStravaConfig } from "@/lib/strava";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const config = getStravaConfig();
  const fallbackUrl = new URL("/?strava=config_error", request.url);

  if (!config.configured) {
    return NextResponse.redirect(fallbackUrl);
  }

  const state = createStravaState();
  const response = NextResponse.redirect(buildStravaAuthorizeUrl(state));

  response.cookies.set("trainvic_strava_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 10,
  });

  return response;
}
