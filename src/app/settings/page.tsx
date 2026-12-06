import { BrowserView } from "@/components/shell/browser-only";
import type { Metadata } from "next";
import { SettingsView } from "@/components/views/settings-view";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <BrowserView>
      <SettingsView />
    </BrowserView>
  );
}
