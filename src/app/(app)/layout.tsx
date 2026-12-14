import { PageFade } from "@/components/motion/fade-in";
import { Sidebar } from "@/components/layout/sidebar";
import { requireUser } from "@/lib/auth/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen">
      <Sidebar userName={user.name || user.email} />
      <main className="min-w-0 flex-1 px-10 py-10">
        <div className="mx-auto max-w-6xl">
          <PageFade>{children}</PageFade>
        </div>
      </main>
    </div>
  );
}
