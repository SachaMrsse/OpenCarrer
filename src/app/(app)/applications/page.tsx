import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { NAV } from "@/lib/navigation";

export default function Page() {
  return <ModulePlaceholder item={NAV.find((n) => n.href === "/applications")!} />;
}
