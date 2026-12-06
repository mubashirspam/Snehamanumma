import type { Metadata } from "next";
import { FamilyExplorer } from "@/components/tree/family-explorer";

export const metadata: Metadata = { title: "Family tree" };

export default function Page() {
  return <FamilyExplorer mode="tree" />;
}
