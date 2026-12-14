import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { UPCOMING } from "@/lib/navigation";

export default function Page() {
  return <ModulePlaceholder item={UPCOMING.find((n) => n.href === "/growth")!} />;
}
