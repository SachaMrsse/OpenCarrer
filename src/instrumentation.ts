/** Runs once when the Robin server starts: the scheduled emails ticker. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startScheduler } = await import("@/lib/outreach/scheduler");
  startScheduler();
}
