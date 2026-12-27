import type { Booking } from '../types/tutoring';
import { supabase } from '../config/supabase';

export type NewBooking = Omit<
  Booking,
  'id' | 'created_at' | 'status'
>;

export const bookingService = {
  async fetchBookings(userId: string): Promise<Booking[]> {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data ?? []) as Booking[];
  },

  async addBooking(booking: NewBooking): Promise<Booking> {
    const { data, error } = await supabase
      .rpc('create_session_booking', {
        p_session_id: booking.session_id,
        p_student_id: booking.student_id,
        p_topic: booking.topic,
      })
      .single();

    if (error) throw error;

    return data as Booking;
  },

  async cancelBooking(bookingId: number): Promise<Booking> {
    const { data, error } = await supabase
      .from('bookings')
      .update({ status: 'Cancelled' })
      .eq('id', bookingId)
      .select()
      .single();

    if (error) throw error;

    return data as Booking;
  },

  async hideBooking(bookingId: number): Promise<void> {
    const { error } = await supabase
      .from('bookings')
      .update({ hidden_at: new Date().toISOString() })
      .eq('id', bookingId);

    if (error) throw error;
  },

  async checkInBooking(bookingId: number): Promise<void> {
    const { error } = await supabase
      .from('bookings')
      .update({ checked_in: true })
      .eq('id', bookingId);

    if (error) throw error;
  },
};
