import { getSession } from "@/lib/auth/session";
import { buildExport, EXPORTS, type ExportType } from "@/lib/export/xlsx";

const NAMES: Record<ExportType, string> = {
  applications: "candidatures",
  contacts: "personnes",
  companies: "entreprises",
  all: "career-os",
};

export async function GET(_req: Request, { params }: { params: Promise<{ type: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Non connecté", { status: 401 });
  const { type } = await params;
  if (!(EXPORTS as readonly string[]).includes(type)) return new Response("Export inconnu", { status: 404 });
  const buf = await buildExport(session.user.id, type as ExportType);
  const file = `${new Date().toISOString().slice(0, 10)}_${NAMES[type as ExportType]}.xlsx`;
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "no-store",
    },
  });
}
