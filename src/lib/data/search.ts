import "server-only";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { listCompanies, listContacts } from "./crm";

const { applications, companies } = schema;

/** One query across companies, people and applications, for the sidebar search. */
export async function searchEverything(userId: string, q: string) {
  const term = `%${q.trim()}%`;
  const [people, orgs, apps] = await Promise.all([
    listContacts(userId, q),
    listCompanies(userId, q),
    db
      .select({
        id: applications.id,
        title: applications.title,
        kind: applications.kind,
        status: applications.status,
        company: companies.name,
        companyId: applications.companyId,
      })
      .from(applications)
      .leftJoin(companies, eq(companies.id, applications.companyId))
      .where(
        and(
          eq(applications.userId, userId),
          or(ilike(applications.title, term), ilike(companies.name, term), ilike(applications.notes, term)),
        ),
      )
      .orderBy(desc(applications.updatedAt))
      .limit(50),
  ]);
  return { people: people.slice(0, 50), orgs: orgs.slice(0, 50), apps };
}
