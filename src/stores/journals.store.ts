import { create } from "zustand";

/** UI-only: which Journals tab is showing (README → State boundaries). */
export type JournalsTab = "mine" | "community";

export const useJournalsStore = create<{ tab: JournalsTab; setTab: (tab: JournalsTab) => void }>()((set) => ({
  tab: "mine",
  setTab: (tab) => set({ tab }),
}));
