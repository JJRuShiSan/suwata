import { beforeEach, describe, expect, it, vi } from "vitest";

/** Storage and the database stood in for, to check what happens when storage fails. */
const storage = { list: vi.fn(), remove: vi.fn(), upload: vi.fn(), download: vi.fn() };
const dbUpdate = vi.fn();
const currentPath = vi.fn(async (): Promise<{ path: string | null }[]> => [{ path: null }]);
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ storage: { from: () => storage } }) }));
vi.mock("@/db", () => ({
  db: {
    update: () => ({ set: () => ({ where: async () => dbUpdate() }) }),
    select: () => ({ from: () => ({ where: () => ({ limit: currentPath }) }) }),
  },
}));
vi.mock("./users.service", () => ({ getMe: vi.fn() }));

const { removeAllAvatarFiles } = await import("./avatars.service");

beforeEach(() => vi.clearAllMocks());

describe("removeAllAvatarFiles", () => {
  it("keeps the photo the profile points at, if one was saved meanwhile", async () => {
    currentPath.mockResolvedValue([{ path: "u1/avatar-2.jpg" }]);
    storage.list
      .mockResolvedValueOnce({ data: [{ name: "avatar-1.png" }, { name: "avatar-2.jpg" }], error: null })
      .mockResolvedValueOnce({ data: [{ name: "avatar-2.jpg" }], error: null });
    storage.remove.mockResolvedValue({ data: [], error: null });
    await removeAllAvatarFiles("u1");
    expect(storage.remove).toHaveBeenCalledOnce();
    expect(storage.remove).toHaveBeenCalledWith(["u1/avatar-1.png"]);
    currentPath.mockResolvedValue([{ path: null }]);
  });

  it("clears the profile's photo, then removes every file in the member's folder", async () => {
    storage.list
      .mockResolvedValueOnce({ data: [{ name: "avatar-1.png" }, { name: "avatar-2.jpg" }], error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    storage.remove.mockResolvedValue({ data: [], error: null });
    await removeAllAvatarFiles("u1");
    expect(dbUpdate).toHaveBeenCalledOnce();
    expect(storage.list).toHaveBeenCalledWith("u1", { limit: 100 });
    expect(storage.remove).toHaveBeenCalledWith(["u1/avatar-1.png", "u1/avatar-2.jpg"]);
  });

  it("throws when storage fails, so the account is never deleted with photos left", async () => {
    storage.list.mockResolvedValueOnce({ data: null, error: { message: "down" } });
    await expect(removeAllAvatarFiles("u1")).rejects.toMatchObject({ code: "INTERNAL_ERROR" });

    storage.list.mockResolvedValueOnce({ data: [{ name: "avatar-1.png" }], error: null });
    storage.remove.mockResolvedValueOnce({ data: null, error: { message: "denied" } });
    await expect(removeAllAvatarFiles("u1")).rejects.toMatchObject({ code: "INTERNAL_ERROR" });
  });
});
