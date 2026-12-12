"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Me } from "@/types/users";
import type { UpdateMeInput } from "@/validators/users.validator";

export const sessionUserKey = ["users", "me"] as const;

/**
 * The signed-in member. Cached for the whole session (staleTime: Infinity);
 * useUpdateMe refreshes it. On a 401, `error.code` is "UNAUTHORIZED".
 */
export function useSessionUser() {
  return useQuery({
    queryKey: sessionUserKey,
    queryFn: ({ signal }) => api.get<Me>("/api/users/me", { signal }),
    staleTime: Infinity,
  });
}

/** Edit profile fields. On success the cached session user is replaced with the saved one. */
export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: UpdateMeInput) => api.patch<Me>("/api/users/me", changes),
    onSuccess: (me) => queryClient.setQueryData(sessionUserKey, me),
  });
}
