import { QueryClient } from "@tanstack/react-query";
import { isApiClientError } from "@/lib/api/client";

/** Don't retry errors that won't change on retry (signed out, not found, bad input). */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (isApiClientError(error) && error.status >= 400 && error.status < 500) return false;
  return failureCount < 2;
}

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: true, // the Community feed refreshes on focus (README)
        retry: shouldRetry,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
