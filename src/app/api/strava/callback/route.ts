import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { exchangeStravaCode } from "@/lib/strava";

export const runtime = "nodejs";

function redirectWithStatus(request: Request, status: string) {
  const url = new URL("/", request.url);
  url.searchParams.set("strava", status);
  const response = NextResponse.redirect(url);

  response.cookies.set("trainvic_strava_state", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const scope = url.searchParams.get("scope") ?? "";
  const error = url.searchParams.get("error");
  const cookieStore = await cookies();
  const savedState = cookieStore.get("trainvic_strava_state")?.value;

  if (error) {
    return redirectWithStatus(request, "access_denied");
  }

  if (!code || !state || !savedState || state !== savedState) {
    return redirectWithStatus(request, "state_error");
  }

  try {
    await exchangeStravaCode(code, scope);
    return redirectWithStatus(request, "connected");
  } catch (callbackError) {
    const status =
      callbackError instanceof Error && callbackError.message.includes("activity:read_all")
        ? "scope_error"
        : "oauth_error";

    return redirectWithStatus(request, status);
  }
}
