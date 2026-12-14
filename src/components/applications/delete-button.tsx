"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { deleteApplicationAction } from "@/app/(app)/applications/actions";

export function DeleteApplicationButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label="Supprimer la candidature"
      disabled={pending}
      onClick={() => confirmAndRun()}
      className="text-muted-foreground hover:text-danger disabled:opacity-50"
    >
      <Trash2 className="size-3.5" />
    </button>
  );
  function confirmAndRun() {
    if (window.confirm("Supprimer cette candidature et son historique ?")) start(() => deleteApplicationAction(id));
  }
}
