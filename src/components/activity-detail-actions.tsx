"use client";

import { useRouter } from "next/navigation";

import styles from "@/app/activity/[id]/page.module.css";
import { DeleteActivityButton } from "@/components/delete-activity-button";

type ActivityDetailActionsProps = {
  activityId: string;
};

export function ActivityDetailActions({ activityId }: ActivityDetailActionsProps) {
  const router = useRouter();

  return (
    <div className={styles.actionsRow}>
      <DeleteActivityButton
        activityId={activityId}
        onDeleted={() => {
          router.push("/?tab=entrenos");
          router.refresh();
        }}
      />
    </div>
  );
}
