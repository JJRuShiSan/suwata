import type { Metadata } from "next";
import { ComingSoon } from "@/components/nav/coming-soon";

export const metadata: Metadata = { title: "To-Do" };

export default function Page() {
  return <ComingSoon title="To-Do" />;
}
