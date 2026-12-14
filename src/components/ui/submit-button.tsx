"use client";

import { useFormStatus } from "react-dom";
import { Button } from "./button";

/** Disabled while its form's action runs, so a double click cannot submit twice. */
export function SubmitButton({
  pendingLabel,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
