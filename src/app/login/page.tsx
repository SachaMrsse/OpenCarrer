import { redirect } from "next/navigation";
import { signupOpen } from "@/lib/auth/owner";
import { getSession } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  const allowSignup = await signupOpen();
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-primary" />
          <span className="text-sm font-semibold tracking-tight">Career OS</span>
        </div>
        <LoginForm allowSignup={allowSignup} />
        <p className="mt-8 text-xs text-muted-foreground">
          Tes données restent sur ton serveur. Aucun compte externe n&apos;est requis.
        </p>
      </div>
    </main>
  );
}
