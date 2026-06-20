"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import styles from "./upload-form.module.css";

type ImportResponse = {
  imported: string[];
  duplicates: string[];
  failed: { name: string; reason: string }[];
};

export function UploadForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const [feedback, setFeedback] = useState<string>(
    "Acepta archivos exportados desde Garmin en formato .FIT, .GPX o .TCX.",
  );

  async function handleSubmit(formData: FormData) {
    setFeedback("Importando archivos...");
    setIsUploading(true);

    try {
      const response = await fetch("/api/import", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        setFeedback(payload?.error ?? "No se ha podido completar la importación.");
        return;
      }

      const payload = (await response.json()) as ImportResponse;
      const segments: string[] = [];

      if (payload.imported.length > 0) {
        segments.push(`${payload.imported.length} entreno(s) importado(s)`);
      }

      if (payload.duplicates.length > 0) {
        segments.push(`${payload.duplicates.length} duplicado(s) ignorado(s)`);
      }

      if (payload.failed.length > 0) {
        segments.push(`${payload.failed.length} archivo(s) con error`);
      }

      setFeedback(segments.join(" · ") || "No se han procesado archivos.");

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFeedback("La importación ha fallado por un problema de red o del servidor.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <form
      className={styles.form}
      action={(formData) => {
        void handleSubmit(formData);
      }}
    >
      <label className={styles.dropzone}>
        <span className={styles.dropzoneTitle}>Arrastra tus exportaciones de Garmin aquí</span>
        <span className={styles.dropzoneHint}>
          Puedes seleccionar varios archivos a la vez para importar histórico.
        </span>
        <input
          name="files"
          type="file"
          accept=".fit,.gpx,.tcx"
          multiple
          className={styles.input}
          disabled={isUploading || isPending}
        />
      </label>

      <div className={styles.actions}>
        <button type="submit" className={styles.button} disabled={isUploading || isPending}>
          {isUploading || isPending ? "Importando..." : "Importar entrenamientos"}
        </button>
        <p className={styles.feedback}>{feedback}</p>
      </div>
    </form>
  );
}
