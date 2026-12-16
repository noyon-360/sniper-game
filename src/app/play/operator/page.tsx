import type { Metadata } from "next";
import { OperatorSelectScreen } from "@/components/screens/operator-select-screen";

export const metadata: Metadata = { title: "Select operator · Overwatch Ghost" };

export default function OperatorPage() {
  return <OperatorSelectScreen />;
}
