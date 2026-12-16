import type { Metadata } from "next";
import { AreaSelectScreen } from "@/components/screens/area-select-screen";

export const metadata: Metadata = { title: "Select area · Overwatch Ghost" };

export default function AreaPage() {
  return <AreaSelectScreen />;
}
