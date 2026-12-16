import type { Metadata } from "next";
import { BuilderClient } from "@/components/ClientOnly";

export const metadata: Metadata = { title: "Worksheet builder · OpenKuta" };

export default function BuilderPage() {
  return <BuilderClient />;
}
