"use client";

import { useState, type ChangeEvent } from "react";

import styles from "./brand-settings-panel.module.css";
import type { BrandSettings } from "@/lib/branding";

type BrandSettingsPanelProps = {
  value: BrandSettings;
  onChange: (next: BrandSettings) => void;
  onReset: () => void;
};

function isHexColor(value: string): boolean {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());
}

export function BrandSettingsPanel({ value, onChange, onReset }: BrandSettingsPanelProps) {
  const [feedback, setFeedback] = useState(
    "Se guarda automaticamente en tu navegador. Los cambios son instantaneos.",
  );

  function updateField<Key extends keyof BrandSettings>(field: Key, fieldValue: BrandSettings[Key]) {
    onChange({
      ...value,
      [field]: fieldValue,
    });
  }

  function updateColor(
    field: "brandPrimary" | "brandSecondary" | "pageBackground",
    nextColor: string,
  ) {
    if (!isHexColor(nextColor)) {
      return;
    }
    updateField(field, nextColor);
  }

  function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setFeedback("Ese archivo no es una imagen. Usa PNG, JPG, WEBP o SVG.");
      event.currentTarget.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateField("logoUrl", reader.result);
        setFeedback("Logo actualizado desde archivo local.");
      } else {
        setFeedback("No se pudo leer el logo. Prueba con otro archivo.");
      }
    };
    reader.onerror = () => {
      setFeedback("No se pudo cargar el logo.");
    };
    reader.readAsDataURL(file);
    event.currentTarget.value = "";
  }

  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Brand settings</p>
        <h2>Identidad visual editable</h2>
        <p>
          Cambia nombre, logo y paleta principal desde esta pantalla, sin tocar codigo.
        </p>
      </header>

      <section className={styles.preview} aria-label="Preview de marca">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value.logoUrl} alt={value.appName} className={styles.previewLogo} />
        <div className={styles.previewText}>
          <strong>{value.appName}</strong>
          <span>Vista previa del sidebar</span>
        </div>
        <div
          className={styles.previewSwatch}
          style={{
            background: `linear-gradient(135deg, ${value.brandPrimary}, ${value.brandSecondary})`,
          }}
          aria-hidden="true"
        />
      </section>

      <section className={styles.grid}>
        <label className={styles.field}>
          <span>Nombre de la app</span>
          <input
            type="text"
            value={value.appName}
            maxLength={40}
            onChange={(event) => updateField("appName", event.currentTarget.value)}
            placeholder="I love leo"
          />
        </label>

        <label className={styles.field}>
          <span>Logo (URL)</span>
          <input
            type="text"
            value={value.logoUrl}
            onChange={(event) => updateField("logoUrl", event.currentTarget.value)}
            placeholder="https://... o /loveleo.png"
          />
        </label>

        <label className={styles.field}>
          <span>Subir logo</span>
          <input type="file" accept="image/*" onChange={handleLogoUpload} />
        </label>

        <label className={styles.field}>
          <span>Opacidad logo de fondo ({Math.round(value.watermarkOpacity * 100)}%)</span>
          <input
            type="range"
            min={0.04}
            max={0.35}
            step={0.01}
            value={value.watermarkOpacity}
            onChange={(event) =>
              updateField("watermarkOpacity", Number(event.currentTarget.value))
            }
          />
        </label>
      </section>

      <section className={styles.colors}>
        <article className={styles.colorField}>
          <span>Color principal</span>
          <div className={styles.colorRow}>
            <input
              type="color"
              value={value.brandPrimary}
              onChange={(event) => updateColor("brandPrimary", event.currentTarget.value)}
              aria-label="Color principal"
            />
            <p className={styles.colorCode}>{value.brandPrimary}</p>
          </div>
        </article>

        <article className={styles.colorField}>
          <span>Color secundario</span>
          <div className={styles.colorRow}>
            <input
              type="color"
              value={value.brandSecondary}
              onChange={(event) => updateColor("brandSecondary", event.currentTarget.value)}
              aria-label="Color secundario"
            />
            <p className={styles.colorCode}>{value.brandSecondary}</p>
          </div>
        </article>

        <article className={styles.colorField}>
          <span>Fondo de la web</span>
          <div className={styles.colorRow}>
            <input
              type="color"
              value={value.pageBackground}
              onChange={(event) => updateColor("pageBackground", event.currentTarget.value)}
              aria-label="Color de fondo de la web"
            />
            <p className={styles.colorCode}>{value.pageBackground}</p>
          </div>
        </article>
      </section>

      <footer className={styles.footer}>
        <button
          type="button"
          className={styles.resetButton}
          onClick={() => {
            onReset();
            setFeedback("Marca restaurada a valores por defecto.");
          }}
        >
          Restaurar valores por defecto
        </button>
        <p className={styles.feedback}>{feedback}</p>
      </footer>
    </section>
  );
}
