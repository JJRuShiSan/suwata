import type { Metadata } from "next";
import { JournalsBoard } from "@/components/journals/journals-board";

export const metadata: Metadata = { title: "Journals" };

export default function JournalsPage() {
  return <JournalsBoard />;
}
