import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/primitives";
import { ChangePassword } from "./change-password";

export const metadata: Metadata = { title: "My account" };

export default function AccountPage() {
  return (
    <div className="max-w-md">
      <PageHeader eyebrow="Account" title="Change password" subtitle="Pick something you'll remember. Other devices will be signed out." />
      <ChangePassword />
    </div>
  );
}
