import { PageFade } from "@/components/motion/fade-in";
import { Sidebar } from "@/components/layout/sidebar";
import { requireUser } from "@/lib/auth/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen">
      <Sidebar userName={user.name || user.email} userEmail={user.email} userImage={user.image} />
      {/* The page sits on a sheet of paper, a step above the desk the sidebar lies on. */}
      <main className="my-3 mr-3 min-w-0 flex-1 rounded-3xl bg-surface/60 px-12 py-11 ring-1 ring-border/50">
        <div className="mx-auto max-w-6xl">
          <PageFade>{children}</PageFade>
        </div>
      </main>
    </div>
  );
}
