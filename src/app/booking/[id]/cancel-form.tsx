"use client";

import { useActionState } from "react";
import { cancelAppointment } from "./actions";

export function CancelForm({ id, token }: { id: string; token: string }) {
  const [message, action, pending] = useActionState(cancelAppointment, null);

  return (
    <form action={action} className="step-block">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="token" value={token} />
      <div className="btn-row">
        <button className="btn btn--secondary" type="submit" disabled={pending}>
          {pending ? "İptal ediliyor…" : "Randevuyu iptal et"}
        </button>
      </div>
      {message ? (
        <p className="notice" role="alert">
          {message}
        </p>
      ) : null}
    </form>
  );
}
