import type { Metadata } from "next";
import { LoadoutScreen } from "@/components/screens/loadout-screen";

export const metadata: Metadata = { title: "Loadout · Overwatch Ghost" };

export default function LoadoutPage() {
  return <LoadoutScreen />;
}
