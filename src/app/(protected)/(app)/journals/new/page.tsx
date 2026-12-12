import type { Metadata } from "next";
import { EntryEditor } from "@/components/journals/entry-editor";

export const metadata: Metadata = { title: "New entry" };

export default function NewEntryPage() {
  return <EntryEditor />;
}
