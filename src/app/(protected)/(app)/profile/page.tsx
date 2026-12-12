import type { Metadata } from "next";
import { signOut } from "@/app/(auth)/actions";
import { ComingSoon } from "@/components/nav/coming-soon";

export const metadata: Metadata = { title: "Profile" };

/** Stand-in until Profile is built. Sign out works already, so accounts can be switched. */
export default function ProfilePage() {
  return (
    <ComingSoon title="Profile">
      <form action={signOut} className="mt-4">
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center rounded-control bg-accent px-4 text-base font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover active:translate-y-px"
        >
          Sign out
        </button>
      </form>
    </ComingSoon>
  );
}
