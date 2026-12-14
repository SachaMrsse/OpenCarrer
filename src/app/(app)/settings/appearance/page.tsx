import { ThemePicker } from "@/components/settings/theme-picker";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getHiddenWidgets, WIDGETS } from "@/lib/data/settings";
import { saveWidgetsAction } from "../actions";

export default async function AppearancePage() {
  const user = await requireUser();
  const hidden = await getHiddenWidgets(user.id);

  return (
    <div className="max-w-xl space-y-10">
      <section>
        <h2 className="text-sm font-medium">Thème</h2>
        <p className="mb-3 mt-1 text-sm text-muted-foreground">Enregistré dans ce navigateur.</p>
        <ThemePicker />
      </section>
      <section>
        <h2 className="text-sm font-medium">Widgets du dashboard</h2>
        <p className="mb-3 mt-1 text-sm text-muted-foreground">
          Masque ce qui ne t&apos;est pas utile. Enregistré dans ton profil.
        </p>
        <form action={saveWidgetsAction} className="space-y-2.5">
          {WIDGETS.map((w) => (
            <label key={w.id} className="flex items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                name="visible"
                value={w.id}
                defaultChecked={!hidden.includes(w.id)}
                className="size-4 accent-[var(--primary)]"
              />
              {w.label}
            </label>
          ))}
          <Button type="submit" size="sm" className="mt-2">
            Enregistrer
          </Button>
        </form>
      </section>
    </div>
  );
}
