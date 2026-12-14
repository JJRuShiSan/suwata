"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Me } from "@/types/users";
import { sessionUserKey } from "./use-session-user";

/** Upload a new profile photo; the cached profile (and so the navbar) updates. */
export function useUploadAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (photo: File) => {
      const form = new FormData();
      form.set("photo", photo);
      return api.put<Me>("/api/users/me/avatar", form);
    },
    onSuccess: (me) => queryClient.setQueryData(sessionUserKey, me),
  });
}

export function useRemoveAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete<Me>("/api/users/me/avatar"),
    onSuccess: (me) => queryClient.setQueryData(sessionUserKey, me),
  });
}

/** Delete the account at once. The caller leaves for the sign-in page on success. */
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (confirm: string) => api.delete("/api/users/me", { body: { confirm } }),
    onSuccess: () => queryClient.clear(),
  });
}
