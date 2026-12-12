import { BrowserView } from "@/components/shell/browser-only";
import type { Metadata } from "next";
import { RelationsView } from "@/components/views/relations-view";

export const metadata: Metadata = { title: "Relations" };

export default function Page() {
  return (
    <BrowserView>
      <RelationsView />
    </BrowserView>
  );
}
