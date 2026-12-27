import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type FavoriteStore = {
  favoriteIds: number[];
  toggleFavorite: (sessionId: number) => void;
  clearFavorites: () => void;
};

export const useFavoriteStore = create<FavoriteStore>()(
  persist(
    (set) => ({
      favoriteIds: [],

      toggleFavorite: (sessionId) =>
        set((state) => ({
          favoriteIds: state.favoriteIds.includes(sessionId)
            ? state.favoriteIds.filter((id) => id !== sessionId)
            : [...state.favoriteIds, sessionId],
        })),

      clearFavorites: () => set({ favoriteIds: [] }),
    }),
    {
      name: 'tutorhub-favorites',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
