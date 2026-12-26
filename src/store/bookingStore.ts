
import { create } from 'zustand';
import type { Booking } from '../types/tutoring';
import { supabase } from '../config/supabase';

type NewBooking = Omit<Booking, 'id' | 'created_at' | 'status'>;

type BookingStore = {
  bookings: Booking[];
  loading: boolean;
  fetchBookings: (userId: string) => Promise<void>;
  addBooking: (booking: NewBooking) => Promise<void>;
  cancelBooking: (bookingId: number) => Promise<void>;
  checkInBooking: (bookingId: number) => Promise<void>;
};

export const useBookingStore = create<BookingStore>((set) => ({
  bookings: [],
  loading: false,

  fetchBookings: async (userId) => {
    set({ loading: true });

    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      set({ bookings: (data ?? []) as Booking[] });
    } catch (error) {
      console.error('Unable to fetch bookings:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  addBooking: async (booking) => {
    const { data, error } = await supabase
      .from('bookings')
      .insert(booking)
      .select()
      .single();

    if (error) throw error;

    set((state) => ({
      bookings: [data as Booking, ...state.bookings],
    }));
  },

  cancelBooking: async (bookingId) => {
    const { data, error } = await supabase
      .from('bookings')
      .update({ status: 'Cancelled' })
      .eq('id', bookingId)
      .select()
      .single();

    if (error) throw error;

    set((state) => ({
      bookings: state.bookings.map((booking) =>
        booking.id === bookingId
          ? (data as Booking)
          : booking,
      ),
    }));
  },

  checkInBooking: async (bookingId) => {
    const { error } = await supabase
      .from('bookings')
      .update({ checked_in: true })
      .eq('id', bookingId);

    if (error) throw error;

    set((state) => ({
      bookings: state.bookings.map((booking) =>
        booking.id === bookingId
          ? { ...booking, checked_in: true }
          : booking,
      ),
    }));
  },
}));
