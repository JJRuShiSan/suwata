import type { Metadata } from "next";
import { ComingSoon } from "@/components/nav/coming-soon";

export const metadata: Metadata = { title: "New entry" };

export default function Page() {
  return <ComingSoon title="New entry" />;
}
