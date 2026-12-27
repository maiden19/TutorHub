import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type RecentlyViewedStore = {
  recentlyViewedIds: number[];
  addRecentlyViewed: (sessionId: number) => void;
  clearRecentlyViewed: () => void;
};

export const useRecentlyViewedStore = create<RecentlyViewedStore>()(
  persist(
    (set) => ({
      recentlyViewedIds: [],

      addRecentlyViewed: (sessionId) =>
        set((state) => ({
          recentlyViewedIds: [
            sessionId,
            ...state.recentlyViewedIds.filter((id) => id !== sessionId),
          ].slice(0, 10),
        })),

      clearRecentlyViewed: () => set({ recentlyViewedIds: [] }),
    }),
    {
      name: 'tutorhub-recently-viewed',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
