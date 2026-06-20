"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import styles from "./strava-panel.module.css";
import type { StravaStatus } from "@/lib/types";

type SyncResponse = {
  athleteName: string;
  fetched: number;
  imported: number;
  duplicates: number;
  syncedAt: string;
};

type StravaPanelProps = {
  status: StravaStatus;
  initialMessage?: string | null;
};

function formatDate(value: string | null): string {
  if (!value) {
    return "Aun no sincronizado";
  }

  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function StravaPanel({ status, initialMessage }: StravaPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isSyncing, setIsSyncing] = useState(false);
  const [feedback, setFeedback] = useState(
    initialMessage ??
      (status.connected
        ? `Conectado como ${status.athleteName ?? "tu atleta"}.`
        : status.configured
          ? "Conecta Strava para que los entrenos entren sin importar archivos."
          : "Configura las credenciales de Strava en .env.local para activar la sincronizacion."),
  );

  async function handleSync() {
    setIsSyncing(true);
    setFeedback("Sincronizando actividades con Strava...");

    try {
      const response = await fetch("/api/strava/sync", {
        method: "POST",
      });

      const payload = (await response.json()) as SyncResponse | { error: string };

      if (!response.ok) {
        setFeedback("error" in payload ? payload.error : "No se pudo sincronizar.");
        return;
      }

      const successPayload = payload as SyncResponse;

      setFeedback(
        `${successPayload.imported} nuevas, ${successPayload.duplicates} ya existentes, ${successPayload.fetched} descargadas.`,
      );

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFeedback("Ha fallado la sincronizacion con Strava.");
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Strava Sync</p>
          <h2>Garmin - Strava - I love leo</h2>
        </div>
        <span className={status.connected ? styles.badgeConnected : styles.badgeMuted}>
          {status.connected ? "Conectado" : "Sin conectar"}
        </span>
      </div>

      <p className={styles.copy}>
        {status.connected
          ? `Cuenta activa: ${status.athleteName ?? "desconocida"}. Ultima sincronizacion: ${formatDate(status.lastSyncedAt)}.${status.lastSyncedAt ? "" : " La primera sincronizacion trae los ultimos 6 meses para que sea mas rapida."}`
          : "La via mas comoda es dejar que Garmin sincronice con Strava y que esta app lea tus actividades desde ahi."}
      </p>

      {!status.configured ? (
        <div className={styles.configBox}>
          <strong>Falta configurar Strava</strong>
          <p>
            Crea un archivo <code>.env.local</code> con <code>STRAVA_CLIENT_ID</code>,{" "}
            <code>STRAVA_CLIENT_SECRET</code> y opcionalmente <code>APP_URL</code>.
          </p>
          <p>
            Redirect URI sugerida: <code>{status.redirectUri}</code>
          </p>
        </div>
      ) : status.connected ? (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primaryButton}
            disabled={isSyncing || isPending}
            onClick={() => {
              void handleSync();
            }}
          >
            {isSyncing || isPending ? "Sincronizando..." : "Sincronizar Strava"}
          </button>
          <a href="/api/strava/connect" className={styles.secondaryButton}>
            Reconectar cuenta
          </a>
        </div>
      ) : (
        <div className={styles.actions}>
          <a href="/api/strava/connect" className={styles.primaryLink}>
            Conectar con Strava
          </a>
        </div>
      )}

      <p className={styles.feedback}>{feedback}</p>
    </section>
  );
}
