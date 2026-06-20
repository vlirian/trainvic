import { NextResponse } from "next/server";

import { getHabitsOverview, setHabitCompletion } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const daysValue = Number(url.searchParams.get("days") ?? 42);
  const days = Number.isFinite(daysValue) ? Math.round(daysValue) : 42;

  return NextResponse.json({
    habits: getHabitsOverview({ days }),
  });
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Payload de habitos no valido." },
      { status: 400 },
    );
  }

  const updates =
    typeof body === "object" && body !== null && "updates" in body && Array.isArray(body.updates)
      ? body.updates
      : null;
  const habitId =
    typeof body === "object" && body !== null && "habitId" in body
      ? String(body.habitId ?? "").trim()
      : "";
  const date =
    typeof body === "object" && body !== null && "date" in body
      ? String(body.date ?? "").trim()
      : "";
  const completed =
    typeof body === "object" && body !== null && "completed" in body
      ? Boolean(body.completed)
      : false;

  if (!updates && (!habitId || !date)) {
    return NextResponse.json(
      { error: "Faltan habitId o date para actualizar el habito." },
      { status: 400 },
    );
  }

  try {
    if (updates) {
      for (const update of updates) {
        const updateHabitId =
          typeof update === "object" && update !== null && "habitId" in update
            ? String(update.habitId ?? "").trim()
            : "";
        const updateDate =
          typeof update === "object" && update !== null && "date" in update
            ? String(update.date ?? "").trim()
            : "";
        const updateCompleted =
          typeof update === "object" && update !== null && "completed" in update
            ? Boolean(update.completed)
            : false;

        if (!updateHabitId || !updateDate) {
          continue;
        }

        setHabitCompletion({
          habitId: updateHabitId,
          date: updateDate,
          completed: updateCompleted,
        });
      }
    } else {
      setHabitCompletion({
        habitId,
        date,
        completed,
      });
    }
    const habits = getHabitsOverview({ days: 365 });

    return NextResponse.json({ ok: true, habits });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo guardar el estado del habito.",
      },
      { status: 400 },
    );
  }
}
