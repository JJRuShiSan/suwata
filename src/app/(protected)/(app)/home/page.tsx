import type { Metadata } from "next";
import { HomeBoard } from "@/components/home/home-board";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return <HomeBoard />;
}
