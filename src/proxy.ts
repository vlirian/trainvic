import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Gate de contraseña (HTTP Basic Auth). Si no hay APP_PASSWORD configurada,
// no protege nada (desarrollo local). En producción, define APP_PASSWORD
// (y opcionalmente APP_USERNAME) en las variables de entorno del host.
// Next 16: convención "proxy" (sustituye a la antigua "middleware").
export function proxy(request: NextRequest) {
  const expectedUser = process.env.APP_USERNAME;
  const expectedPass = process.env.APP_PASSWORD;

  if (!expectedPass) {
    return NextResponse.next();
  }

  const header = request.headers.get("authorization");
  if (header) {
    const [scheme, encoded] = header.split(" ");
    if (scheme === "Basic" && encoded) {
      const decoded = atob(encoded);
      const separator = decoded.indexOf(":");
      const user = decoded.slice(0, separator);
      const pass = decoded.slice(separator + 1);
      if ((!expectedUser || user === expectedUser) && pass === expectedPass) {
        return NextResponse.next();
      }
    }
  }

  return new NextResponse("Autenticación requerida.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="trainvic", charset="UTF-8"' },
  });
}

export const config = {
  // Protege todo menos los assets estáticos y el health check del host.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/health).*)"],
};
