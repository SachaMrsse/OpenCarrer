"use client";

import { useT } from "@/lib/i18n/client";
import { Send } from "lucide-react";
import { useActionState, useState } from "react";
import { sendOutlookAction } from "@/app/(app)/inbox/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** New message from the connected Outlook account. Nothing leaves until "Envoyer" is clicked. */
export function ComposeForm({ from, to = "", subject = "" }: { from: string; to?: string; subject?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(sendOutlookAction, null);
  const [format, setFormat] = useState<"text" | "html">("text");
  // Cleared after a successful send: a new key remounts the fields empty.
  const [round, setRound] = useState(0);
  const [lastOk, setLastOk] = useState<typeof state>(null);
  if (state?.ok && state !== lastOk) {
    setLastOk(state);
    setRound((r) => r + 1);
  }

  return (
    <form action={action} className="space-y-3" key={round}>
      <p className="text-xs text-muted-foreground">
        {t("De :")} <span className="text-foreground">{from}</span>
      </p>
      <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
        <div className="space-y-1">
          <Label htmlFor="to">À</Label>
          <Input
            id="to"
            name="to"
            defaultValue={round === 0 ? to : ""}
            placeholder={t("prenom@entreprise.fr")}
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="subject">{t("Objet")}</Label>
          <Input id="subject" name="subject" defaultValue={round === 0 ? subject : ""} required maxLength={250} />
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label htmlFor="body">{t("Message")}</Label>
          <Select
            name="format"
            value={format}
            onChange={(e) => setFormat(e.target.value as "text" | "html")}
            aria-label={t("Format")}
            className="h-7 w-40 text-xs"
          >
            <option value="text">{t("Texte")}</option>
            <option value="html">{t("HTML (nettoyé)")}</option>
          </Select>
        </div>
        <Textarea
          id="body"
          name="body"
          rows={10}
          required
          className={cn("leading-relaxed", format === "html" && "text-xs")}
          placeholder={format === "html" ? "<p>Bonjour,</p>" : "Bonjour,"}
        />
        {format === "html" && (
          <p className="text-xs text-muted-foreground">
            {t("Scripts, formulaires et attributs dangereux sont retirés avant l'envoi.")}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="ink" disabled={pending}>
          <Send className="size-4" /> {pending ? "Envoi…" : t("Envoyer")}
        </Button>
        {state && !pending && (
          <span role="status" className={cn("text-sm", state.ok ? "text-success" : "text-danger")}>
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
