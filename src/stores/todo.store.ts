import { create } from "zustand";

/**
 * UI-only (README → State boundaries): the task open in the detail panel, the task whose
 * name should take focus when it opens, and the task whose sub-tasks were all just
 * ticked (it offers to tick the task too).
 */
type TodoState = {
  selectedId: string | null;
  focusId: string | null;
  offerId: string | null;
  /** Open a task; choosing the open one again closes it. */
  toggle: (id: string) => void;
  /** Open a task (or none). With `focus`, its name field takes focus. */
  select: (id: string | null, focus?: boolean) => void;
  focused: () => void;
  offer: (id: string | null) => void;
};

export const useTodoStore = create<TodoState>()((set) => ({
  selectedId: null,
  focusId: null,
  offerId: null,
  toggle: (id) => set((s) => ({ selectedId: s.selectedId === id ? null : id, focusId: null })),
  select: (id, focus = false) => set({ selectedId: id, focusId: focus ? id : null }),
  focused: () => set({ focusId: null }),
  offer: (id) => set({ offerId: id }),
}));
