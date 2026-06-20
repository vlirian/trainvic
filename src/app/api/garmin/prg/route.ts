import { readFile } from "node:fs/promises";
import path from "node:path";

const DEVICE_TO_FILE: Record<string, string> = {
  edge530: "TrainvicSegments-edge530.prg",
  edge830: "TrainvicSegments-edge830.prg",
  edge840: "TrainvicSegments-edge840.prg",
  edge850: "TrainvicSegments-edge850.prg",
  edge1040: "TrainvicSegments-edge1040.prg",
  edge1050: "TrainvicSegments-edge1050.prg",
  edgeexplore2: "TrainvicSegments-edgeexplore2.prg",
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

function getPrgPathForDevice(device: string): string | null {
  const fileName = DEVICE_TO_FILE[device];
  if (!fileName) {
    return null;
  }

  return path.join(
    process.cwd(),
    "garmin",
    "connectiq",
    "trainvic-segments",
    "bin",
    fileName,
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requestedDevice = searchParams.get("device")?.trim().toLowerCase() ?? "edge850";
  const prgPath = getPrgPathForDevice(requestedDevice);

  if (!prgPath) {
    return Response.json(
      {
        error: "Dispositivo no soportado.",
        supportedDevices: Object.keys(DEVICE_TO_FILE),
      },
      { status: 400 },
    );
  }

  try {
    const fileBuffer = await readFile(prgPath);
    const fileName = path.basename(prgPath);

    return new Response(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      {
        error: "No se encontró el archivo PRG compilado para ese dispositivo.",
      },
      { status: 404 },
    );
  }
}
