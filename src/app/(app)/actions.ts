"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { clearDemoData, seedDemoData } from "@/lib/demo/seed";

export async function loadDemoAction() {
  const user = await requireUser();
  await seedDemoData(user.id);
  revalidatePath("/");
}

export async function clearDemoAction() {
  const user = await requireUser();
  await clearDemoData(user.id);
  revalidatePath("/");
}
