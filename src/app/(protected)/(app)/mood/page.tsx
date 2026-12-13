import type { Metadata } from "next";
import { MoodBoard } from "@/components/mood/mood-board";

export const metadata: Metadata = { title: "Mood" };

export default function MoodPage() {
  return <MoodBoard />;
}
