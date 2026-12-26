
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Category } from '../types/tutoring';

type FilterState = {
  search: string;
  category: Category | 'All';
  setSearch: (search: string) => void;
  setCategory: (category: Category | 'All') => void;
  clearFilters: () => void;
};

export const useFilterStore = create<FilterState>()(
  persist(
    (set) => ({
      search: '',
      category: 'All',

      setSearch: (search) => set({ search }),

      setCategory: (category) => set({ category }),

      clearFilters: () =>
        set({
          search: '',
          category: 'All',
        }),
    }),
    {
      name: 'tutorhub-filters-v1',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
