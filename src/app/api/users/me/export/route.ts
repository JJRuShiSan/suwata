import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { badRequest } from "@/lib/api/errors";
import { handleApiError } from "@/lib/api/response";
import { exportAccount, exportEntriesMarkdown } from "@/services/account.service";

/**
 * Download everything (?format=json) or the journal as Markdown (?format=markdown).
 * Sent as a file, never cached.
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const format = request.nextUrl.searchParams.get("format") ?? "json";
    const stamp = new Date().toISOString().slice(0, 10);
    const headers = (type: string, name: string) => ({
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    });

    if (format === "json") {
      const data = await exportAccount(user.id);
      return new NextResponse(JSON.stringify(data, null, 2), {
        headers: headers("application/json; charset=utf-8", `suwata-export-${stamp}.json`),
      });
    }
    if (format === "markdown") {
      return new NextResponse(await exportEntriesMarkdown(user.id), {
        headers: headers("text/markdown; charset=utf-8", `suwata-journal-${stamp}.md`),
      });
    }
    throw badRequest("Choose json or markdown.");
  } catch (err) {
    return handleApiError(err);
  }
}
