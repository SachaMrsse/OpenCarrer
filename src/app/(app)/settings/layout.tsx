import { PageHeader } from "@/components/layout/page-header";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { SignOutButton } from "@/components/settings/sign-out-button";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHeader eyebrow="Compte" title="Paramètres" actions={<SignOutButton />} />
      <SettingsTabs />
      {children}
    </>
  );
}
