import type { Metadata } from "next";
import { PracticeClient } from "@/components/ClientOnly";

export const metadata: Metadata = { title: "Student practice · OpenKuta" };

export default function PracticePage() {
  return <PracticeClient />;
}
