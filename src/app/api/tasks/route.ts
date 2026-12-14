import { requireUser } from "@/lib/api/auth";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { createTask, listTasks } from "@/services/tasks.service";
import { createTaskSchema } from "@/validators/tasks.validator";

/** The member's open tasks and those finished today, each with its sub-tasks. */
export async function GET() {
  try {
    const user = await requireUser();
    return apiSuccess(await listTasks(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}

/** Add a task, or a sub-task with parentId. Retrying with the same clientId returns the same one. */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await createTask(user.id, parsed.data), 201);
  } catch (err) {
    return handleApiError(err);
  }
}
