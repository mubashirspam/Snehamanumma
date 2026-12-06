import type { Metadata } from "next";
import { FamilyExplorer } from "@/components/tree/family-explorer";

export const metadata: Metadata = { title: "Family map" };

export default function Page() {
  return <FamilyExplorer mode="map" />;
}
