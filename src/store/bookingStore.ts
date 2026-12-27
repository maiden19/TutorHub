
import { create } from 'zustand';
import type { Booking } from '../types/tutoring';
import {
  bookingService,
  type NewBooking,
} from '../services/bookingService';

type BookingStore = {
  bookings: Booking[];
  loading: boolean;
  fetchBookings: (userId: string) => Promise<void>;
  addBooking: (booking: NewBooking) => Promise<void>;
  cancelBooking: (bookingId: number) => Promise<void>;
  checkInBooking: (bookingId: number) => Promise<void>;
  hideBooking: (bookingId: number) => Promise<void>;
};

export const useBookingStore = create<BookingStore>((set) => ({
  bookings: [],
  loading: false,

  fetchBookings: async (userId) => {
    set({ loading: true });

    try {
      const bookings = await bookingService.fetchBookings(userId);
      set({ bookings });
    } catch (error) {
      console.error('Unable to fetch bookings:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  addBooking: async (booking) => {
    const newBooking = await bookingService.addBooking(booking);

    set((state) => ({
      bookings: [newBooking, ...state.bookings],
    }));
  },

  cancelBooking: async (bookingId) => {
    await bookingService.cancelBooking(bookingId);

    set((state) => ({
      bookings: state.bookings.filter(
        (booking) => booking.id !== bookingId,
      ),
    }));
  },

  checkInBooking: async (bookingId) => {
    await bookingService.checkInBooking(bookingId);

    set((state) => ({
      bookings: state.bookings.map((booking) =>
        booking.id === bookingId
          ? { ...booking, checked_in: true }
          : booking,
      ),
    }));
  },

  hideBooking: async (bookingId) => {
    await bookingService.hideBooking(bookingId);

    set((state) => ({
      bookings: state.bookings.filter(
        (booking) => booking.id !== bookingId,
      ),
    }));
  },
}));
