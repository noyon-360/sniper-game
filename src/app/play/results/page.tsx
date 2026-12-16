import type { Metadata } from "next";
import { ResultsScreen } from "@/components/screens/results-screen";

export const metadata: Metadata = { title: "Results · Overwatch Ghost" };

export default function ResultsPage() {
  return <ResultsScreen />;
}
