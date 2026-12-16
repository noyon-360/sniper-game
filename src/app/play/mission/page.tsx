import type { Metadata } from "next";
import { MissionScreen } from "@/components/screens/mission-screen";

export const metadata: Metadata = { title: "Mission · Overwatch Ghost" };

export default function MissionPage() {
  return <MissionScreen />;
}
