import { BrowserView } from "@/components/shell/browser-only";
import type { Metadata } from "next";
import { BirthdaysView } from "@/components/views/birthdays-view";

export const metadata: Metadata = { title: "Birthdays" };

export default function Page() {
  return (
    <BrowserView>
      <BirthdaysView />
    </BrowserView>
  );
}
