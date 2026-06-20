"use client";

import Image from "next/image";
import { useState, useTransition } from "react";

import styles from "./activity-photos-panel.module.css";
import type { ActivityPhoto } from "@/lib/types";

type ActivityPhotosPanelProps = {
  activityId: string;
  initialPhotos: ActivityPhoto[];
};

type UploadResponse = {
  photo: ActivityPhoto;
};

export function ActivityPhotosPanel({ activityId, initialPhotos }: ActivityPhotosPanelProps) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [caption, setCaption] = useState("");
  const [feedback, setFeedback] = useState("Sube fotos de la ruta para guardar recuerdos y referencias.");
  const [isPending, startTransition] = useTransition();

  async function handleUpload(formData: FormData) {
    setFeedback("Subiendo foto...");

    try {
      const response = await fetch(`/api/activities/${activityId}/photos`, {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as UploadResponse | { error?: string };
      if (!response.ok) {
        setFeedback("error" in payload ? payload.error ?? "No se pudo subir." : "No se pudo subir.");
        return;
      }

      const photo = (payload as UploadResponse).photo;
      setPhotos((prev) => [photo, ...prev]);
      setCaption("");
      setFeedback("Foto subida correctamente.");
    } catch {
      setFeedback("Error de red al subir foto.");
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <p className={styles.eyebrow}>Fotos de Ruta</p>
        <h2>Galeria del entreno</h2>
      </div>

      <form
        className={styles.form}
        action={(formData) => {
          startTransition(() => {
            void handleUpload(formData);
          });
        }}
      >
        <input name="photo" type="file" accept="image/*" required className={styles.inputFile} />
        <input
          name="caption"
          type="text"
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          placeholder="Comentario opcional (ej. Mirador km 18)"
          className={styles.inputText}
        />
        <button type="submit" className={styles.button} disabled={isPending}>
          {isPending ? "Subiendo..." : "Subir foto"}
        </button>
      </form>

      <p className={styles.feedback}>{feedback}</p>

      {photos.length === 0 ? (
        <p className={styles.empty}>Aun no hay fotos en esta actividad.</p>
      ) : (
        <div className={styles.grid}>
          {photos.map((photo) => (
            <figure key={photo.id} className={styles.card}>
              <Image
                src={photo.imageUrl}
                alt={photo.caption ?? "Foto de ruta"}
                width={1200}
                height={800}
                className={styles.photo}
              />
              <figcaption>
                <strong>{new Date(photo.createdAt).toLocaleString("es-ES")}</strong>
                <span>{photo.caption ?? "Sin comentario"}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
