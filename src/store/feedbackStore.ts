
import { create } from 'zustand';
import type { SessionFeedback } from '../types/tutoring';
import { supabase } from '../config/supabase';

type NewFeedback = {
  booking_id: number;
  user_id: string;
  rating: number;
  comment?: string | null;
};

type FeedbackStore = {
  feedback: SessionFeedback[];
  loading: boolean;
  fetchFeedback: (userId: string) => Promise<void>;
  addFeedback: (feedback: NewFeedback) => Promise<void>;
};

export const useFeedbackStore = create<FeedbackStore>((set) => ({
  feedback: [],
  loading: false,

  fetchFeedback: async (userId) => {
    set({ loading: true });

    try {
      const { data, error } = await supabase
        .from('session_feedback')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      set({ feedback: (data ?? []) as SessionFeedback[] });
    } catch (error) {
      console.error('Unable to fetch feedback:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  addFeedback: async (newFeedback) => {
    const { data, error } = await supabase
      .from('session_feedback')
      .insert(newFeedback)
      .select()
      .single();

    if (error) throw error;

    set((state) => ({
      feedback: [data as SessionFeedback, ...state.feedback],
    }));
  },
}));
