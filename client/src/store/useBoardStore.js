import { create } from 'zustand';

export const useBoardStore = create((set) => ({
  q: '',
  tag: '',
  blockedOnly: false,
  setQ: (q) => set({ q }),
  setTag: (tag) => set((state) => ({ tag: state.tag === tag ? '' : tag })),
  setBlockedOnly: (blockedOnly) => set({ blockedOnly }),
  toggleBlockedOnly: () => set((state) => ({ blockedOnly: !state.blockedOnly })),
  resetFilters: () => set({ q: '', tag: '', blockedOnly: false }),
}));
