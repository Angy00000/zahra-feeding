"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/admin/actions";

/** Formulaire d'administration avec message de retour. */
export function AdminForm({
  action, children, className = "", resetOnSuccess = false, confirm,
}: {
  action: (p: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirm?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref} action={formAction} className={className}
      onSubmit={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
    >
      {children}
      {state?.error ? <p className="mt-2 text-sm text-danger" role="alert">{state.error}</p> : null}
      {state?.message ? <p className="mt-2 text-sm text-success">{state.message}</p> : null}
    </form>
  );
}

export function Submit({ children, className = "btn-primary", pendingLabel = "Enregistrement…" }: { children: React.ReactNode; className?: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={className}>{pending ? pendingLabel : children}</button>;
}

export function ConfirmButton({ children, message, className = "text-sm text-danger underline" }: { children: React.ReactNode; message: string; className?: string }) {
  return (
    <button type="submit" className={className} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
