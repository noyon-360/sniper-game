import type { Metadata } from "next";
import { BriefingScreen } from "@/components/screens/briefing-screen";

export const metadata: Metadata = { title: "Mission briefing · Overwatch Ghost" };

export default function BriefingPage() {
  return <BriefingScreen />;
}
