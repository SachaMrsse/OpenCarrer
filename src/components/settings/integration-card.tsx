"use client";

import { useActionState, useState, useTransition } from "react";
import {
  createTestDraftAction,
  removeIntegrationAction,
  saveIntegrationAction,
  testIntegrationAction,
  type ActionResult,
} from "@/app/(app)/settings/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { IntegrationStatus } from "@/lib/integrations/types";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./status-badge";

export interface IntegrationCardProps {
  id: string;
  name: string;
  category: string;
  description: string;
  capabilities: string[];
  requiresSecret: boolean;
  secretLabel: string;
  secretPlaceholder: string;
  fields: { key: string; label: string; placeholder: string; type?: string }[];
  setup: string[];
  costNote?: string;
  available: boolean;
  availableInPhase?: number;
  /** Connected through an OAuth redirect (Microsoft) instead of a pasted key. */
  oauth?: boolean;
  view: {
    status: IntegrationStatus;
    source: "user" | "env" | null;
    secretHint: string | null;
    config: Record<string, string>;
    lastCheckedAt: string | null;
    lastMessage: string | null;
  };
}

export function IntegrationCard(p: IntegrationCardProps) {
  const [saveState, saveAction, saving] = useActionState<ActionResult | null, FormData>(saveIntegrationAction, null);
  const [other, setOther] = useState<ActionResult | null>(null);
  const [busy, startTransition] = useTransition();
  const result = other ?? saveState;
  const configured = Boolean(p.view.source);

  return (
    <div className="py-5">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-medium">{p.name}</h3>
            <span className="text-xs text-muted-foreground">{p.category}</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
          <p className="mt-1.5 text-xs text-muted-foreground/80">{p.capabilities.join(" · ")}</p>
        </div>
        {p.available ? (
          <StatusBadge
            status={p.view.status}
            untested={configured && p.view.status === "not_configured" && !p.view.lastCheckedAt}
          />
        ) : (
          <span className="shrink-0 text-xs text-muted-foreground">Phase {p.availableInPhase}</span>
        )}
      </div>

      <ol className="mt-4 max-w-xl list-decimal space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
        {p.setup.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      {p.costNote && <p className="mt-2 max-w-xl text-xs text-muted-foreground/80">{p.costNote}</p>}

      {p.available && p.oauth && (
        <div className="mt-4 space-y-3">
          {p.view.config.user && p.view.source === "user" && (
            <p className="text-sm">
              Boîte connectée : <span className="font-medium">{p.view.config.user}</span>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <a href="/api/oauth/microsoft/start" className={buttonVariants({ variant: "primary", size: "sm" })}>
              {p.view.source === "user" ? "Reconnecter avec Microsoft" : "Se connecter avec Microsoft"}
            </a>
            {p.view.source === "user" && (
              <>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => startTransition(async () => setOther(await testIntegrationAction(p.id)))}
                >
                  Tester
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => startTransition(async () => setOther(await createTestDraftAction(p.id)))}
                >
                  Créer un brouillon de test
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={() => startTransition(async () => setOther(await removeIntegrationAction(p.id)))}
                >
                  Déconnecter
                </Button>
              </>
            )}
          </div>
          {(other || p.view.lastMessage) && (
            <p className={cn("text-xs", other ? (other.ok ? "text-success" : "text-danger") : "text-muted-foreground")}>
              {other?.message ?? p.view.lastMessage}
            </p>
          )}
        </div>
      )}

      {p.available && !p.oauth && (
        <form
          action={(fd) => {
            setOther(null);
            saveAction(fd);
          }}
          className="mt-4 grid max-w-xl gap-3"
        >
          <input type="hidden" name="provider" value={p.id} />
          {p.fields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={`${p.id}-${f.key}`}>{f.label}</Label>
              <Input
                id={`${p.id}-${f.key}`}
                name={f.key}
                type={f.type ?? "text"}
                defaultValue={p.view.config[f.key] ?? ""}
                placeholder={f.placeholder}
              />
            </div>
          ))}
          {p.requiresSecret && (
            <div className="space-y-1.5">
              <Label htmlFor={`${p.id}-secret`}>{p.secretLabel}</Label>
              <Input
                id={`${p.id}-secret`}
                name="secret"
                type="password"
                autoComplete="off"
                placeholder={
                  p.view.secretHint ? `${p.view.secretHint} (laisser vide pour garder)` : p.secretPlaceholder
                }
              />
              {p.view.source === "env" && (
                <p className="text-xs text-muted-foreground">
                  Clé lue depuis le serveur (.env). Une clé saisie ici la remplace pour ton compte.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button type="submit" variant="primary" size="sm" disabled={saving || busy}>
              {saving ? "Vérification…" : "Enregistrer et tester"}
            </Button>
            {configured && (
              <Button
                type="button"
                size="sm"
                disabled={saving || busy}
                onClick={() => startTransition(async () => setOther(await testIntegrationAction(p.id)))}
              >
                {busy ? "Test…" : "Tester"}
              </Button>
            )}
            {p.id === "email" && p.view.status === "connected" && (
              <Button
                type="button"
                size="sm"
                disabled={saving || busy}
                onClick={() => startTransition(async () => setOther(await createTestDraftAction(p.id)))}
              >
                Créer un brouillon de test
              </Button>
            )}
            {p.requiresSecret && p.view.source === "user" && (
              <Button
                type="button"
                size="sm"
                variant="danger"
                disabled={saving || busy}
                onClick={() => startTransition(async () => setOther(await removeIntegrationAction(p.id)))}
              >
                Retirer
              </Button>
            )}
          </div>

          {(result || p.view.lastMessage) && (
            <p
              className={cn("text-xs", result ? (result.ok ? "text-success" : "text-danger") : "text-muted-foreground")}
            >
              {result?.message ?? p.view.lastMessage}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
