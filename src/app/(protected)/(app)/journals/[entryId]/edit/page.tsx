import type { Metadata } from "next";
import { EditEntry } from "@/components/journals/edit-entry";

export const metadata: Metadata = { title: "Edit entry" };

export default async function EditEntryPage({ params }: { params: Promise<{ entryId: string }> }) {
  const { entryId } = await params;
  return <EditEntry entryId={entryId} />;
}
