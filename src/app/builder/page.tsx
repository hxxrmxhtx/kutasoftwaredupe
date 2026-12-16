import type { Metadata } from "next";
import { BuilderClient } from "@/components/ClientOnly";

export const metadata: Metadata = { title: "Worksheet builder · Practice Problem Generator" };

export default function BuilderPage() {
  return <BuilderClient />;
}
