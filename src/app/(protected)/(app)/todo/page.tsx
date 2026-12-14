import type { Metadata } from "next";
import { TodoBoard } from "@/components/todo/todo-board";

export const metadata: Metadata = { title: "To-Do" };

export default function Page() {
  return <TodoBoard />;
}
