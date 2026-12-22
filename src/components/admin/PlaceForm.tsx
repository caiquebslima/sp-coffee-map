"use client";

import { useActionState } from "react";
import { save } from "@/app/admin/actions";

export function PlaceForm({ children }: { children: React.ReactNode }) {
  const [error, action, saving] = useActionState(save, null);
  return (
    // React resets a form after its action; blocking that keeps what was typed when saving fails.
    <form action={action} onReset={(e) => e.preventDefault()}>
      {children}
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="button primary" disabled={saving}>
        {saving ? "Salvando…" : "Salvar"}
      </button>
    </form>
  );
}
