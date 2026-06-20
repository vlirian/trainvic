"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

import styles from "@/app/page.module.css";

type DeleteActivityButtonProps = {
  activityId: string;
  compact?: boolean;
  onDeleted?: () => void;
};

export function DeleteActivityButton({
  activityId,
  compact = false,
  onDeleted,
}: DeleteActivityButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  async function handleDelete() {
    const accepted = window.confirm(
      "Se va a borrar este entreno de forma permanente. ¿Quieres continuar?",
    );

    if (!accepted) {
      return;
    }

    const response = await fetch(`/api/activities/${activityId}`, { method: "DELETE" });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      window.alert(payload?.error ?? "No se pudo borrar el entreno.");
      return;
    }

    if (onDeleted) {
      onDeleted();
      return;
    }

    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      className={compact ? styles.deleteButtonCompact : styles.deleteButton}
      disabled={isPending}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void handleDelete();
      }}
    >
      {isPending ? "Borrando..." : "Borrar entreno"}
    </button>
  );
}
