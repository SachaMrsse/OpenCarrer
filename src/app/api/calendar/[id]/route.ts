import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { applicationIcs } from "@/lib/data/applications";

/** The follow-up of one application as an .ics file (opens in any calendar app). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Non connecté", { status: 401 });
  const user = session.user;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new Response("Not found", { status: 404 });
  const file = await applicationIcs(user.id, id.data);
  if (!file) return new Response("Aucune date de suivi.", { status: 404 });
  return new Response(file.ics, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="${file.name}"`,
    },
  });
}
