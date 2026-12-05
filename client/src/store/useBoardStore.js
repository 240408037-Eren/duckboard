import { create } from 'zustand';

export const useBoardStore = create((set) => ({
  q: '',
  tag: '',
  blockedOnly: false,
  assigneeId: '',
  priority: '',
  sort: 'newest',
  setQ: (q) => set({ q }),
  setTag: (tag) => set((state) => ({ tag: state.tag === tag ? '' : tag })),
  setBlockedOnly: (blockedOnly) => set({ blockedOnly }),
  toggleBlockedOnly: () => set((state) => ({ blockedOnly: !state.blockedOnly })),
  setAssigneeId: (assigneeId) =>
    set((state) => ({ assigneeId: state.assigneeId === assigneeId ? '' : assigneeId })),
  setPriority: (priority) => set({ priority }),
  setSort: (sort) => set({ sort }),
  resetFilters: () =>
    set({
      q: '',
      tag: '',
      blockedOnly: false,
      assigneeId: '',
      priority: '',
      sort: 'newest',
    }),
}));
