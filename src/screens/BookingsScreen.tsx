
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { sessions } from '../data/sessions';
import { useBookingStore } from '../store/bookingStore';
import { useFeedbackStore } from '../store/feedbackStore';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import FeedbackCard from '../components/FeedbackCard';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import type { BookingStatus } from '../types/tutoring';

type TabNavigation = BottomTabNavigationProp<TabParamList>;
type StackNavigation = NativeStackNavigationProp<RootStackParamList>;

const statusColors: Record<
  BookingStatus,
  { light: string; dark: string; textLight: string; textDark: string }
> = {
  Pending: {
    light: '#FEF3C7',
    dark: '#493A1D',
    textLight: '#92400E',
    textDark: '#FDE68A',
  },
  Confirmed: {
    light: '#D1FAE5',
    dark: '#17452E',
    textLight: '#047857',
    textDark: '#86EFAC',
  },
  Completed: {
    light: '#DBEAFE',
    dark: '#1E3A5F',
    textLight: '#1D4ED8',
    textDark: '#93C5FD',
  },
  Cancelled: {
    light: '#FEE2E2',
    dark: '#4C2020',
    textLight: '#B91C1C',
    textDark: '#FCA5A5',
  },
};

export default function BookingsScreen() {
  const navigation = useNavigation<TabNavigation>();
  const stackNavigation = navigation.getParent<StackNavigation>();

  const { user } = useAuth();
  const { colors, theme } = useTheme();

  const bookings = useBookingStore((state) => state.bookings);
  const loading = useBookingStore((state) => state.loading);
  const fetchBookings = useBookingStore((state) => state.fetchBookings);
  const cancelBooking = useBookingStore((state) => state.cancelBooking);

  const feedback = useFeedbackStore((state) => state.feedback);
  const fetchFeedback = useFeedbackStore((state) => state.fetchFeedback);
  const addFeedback = useFeedbackStore((state) => state.addFeedback);

  const [cancelling, setCancelling] = useState(false);
  const [submittingFeedbackId, setSubmittingFeedbackId] =
    useState<number | null>(null);

  const isDark = theme === 'dark';

  useEffect(() => {
    if (!user) return;

    fetchBookings(user.id).catch((error) => {
      Alert.alert(
        'Unable to Load Bookings',
        error instanceof Error
          ? error.message
          : 'Please check your internet connection and try again.',
      );
    });

    fetchFeedback(user.id).catch((error) => {
      Alert.alert(
        'Unable to Load Feedback',
        error instanceof Error ? error.message : 'Please try again.',
      );
    });
  }, [user?.id, fetchBookings, fetchFeedback]);

  const myBookings = bookings
    .flatMap((booking) => {
      if (booking.user_id !== user?.id) return [];

      if (
        booking.status !== 'Pending' &&
        booking.status !== 'Completed'
      ) {
        return [];
      }

      const session = sessions.find(
        (item) => item.id === booking.session_id,
      );

      if (!session) return [];

      return [{ booking, session }];
    })
    .sort((a, b) => {
      const order: Record<BookingStatus, number> = {
        Pending: 0,
        Confirmed: 1,
        Completed: 2,
        Cancelled: 3,
      };

      return order[a.booking.status] - order[b.booking.status];
    });

  const handleCancel = (bookingId: number) => {
    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this booking?',
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Cancel Booking',
          style: 'destructive',
          onPress: async () => {
            try {
              setCancelling(true);
              await cancelBooking(bookingId);
              Alert.alert('Cancelled', 'Your booking has been cancelled.');
            } catch (error) {
              Alert.alert(
                'Cancellation Failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to cancel your booking.',
              );
            } finally {
              setCancelling(false);
            }
          },
        },
      ],
    );
  };

  const handleFeedbackSubmit = async (
    bookingId: number,
    rating: number,
    comment: string,
  ) => {
    if (!user) return;

    try {
      setSubmittingFeedbackId(bookingId);

      await addFeedback({
        booking_id: bookingId,
        user_id: user.id,
        rating,
        comment: comment || null,
      });

      Alert.alert(
        'Feedback Submitted!',
        'Thank you for rating your tutoring experience.',
      );
    } catch (error) {
      Alert.alert(
        'Submission Failed',
        error instanceof Error
          ? error.message
          : 'Unable to submit your feedback. Please try again.',
      );
      throw error;
    } finally {
      setSubmittingFeedbackId(null);
    }
  };

  const handleBookAgain = (sessionId: number) => {
    if (!stackNavigation) {
      Alert.alert(
        'Navigation Error',
        'Unable to open the booking form. Please try again.',
      );
      return;
    }

    stackNavigation.navigate('BookSession', { sessionId });
  };

  const handleViewDetails = (sessionId: number) => {
    if (!stackNavigation) {
      Alert.alert('Navigation Error', 'Unable to open session details.');
      return;
    }

    stackNavigation.navigate('SessionDetails', { sessionId });
  };

  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.secondaryText }]}>
          Loading your bookings...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: colors.text }]}>
        My Bookings
      </Text>

      <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
        View and manage your tutoring sessions.
      </Text>

      <Text style={[styles.count, { color: colors.secondaryText }]}>
        {myBookings.length} booked session(s)
      </Text>

      {myBookings.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No bookings yet
          </Text>

          <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
            Your booked tutoring sessions will appear here.
          </Text>
        </View>
      ) : (
        myBookings.map(({ booking, session }) => {
          const status = booking.status ?? 'Pending';
          const badge = statusColors[status];

          const existingFeedback = feedback.find(
            (item) => item.booking_id === booking.id,
          );

          return (
            <View
              key={booking.id}
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable onPress={() => handleViewDetails(session.id)}>
                <View style={styles.cardHeader}>
                  <View style={[styles.avatar, { backgroundColor: session.color || '#64748B' }]}>
                    <Text style={styles.avatarText}>
                      {session.subject.charAt(0)}
                    </Text>
                  </View>

                  <View style={styles.headingInfo}>
                    <Text style={[styles.subject, { color: colors.text }]}>
                      {session.subject}
                    </Text>

                    <Text
                      style={[
                        styles.category,
                        { color: colors.secondaryText },
                      ]}
                    >
                      {session.category}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.status,
                      {
                        backgroundColor: isDark ? badge.dark : badge.light,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color: isDark
                            ? badge.textDark
                            : badge.textLight,
                        },
                      ]}
                    >
                      {status}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.detail, { color: colors.text }]}>
                  Tutor: {session.tutor}
                </Text>

                <Text style={[styles.detail, { color: colors.text }]}>
                  {session.day} · {session.start_time} - {session.end_time}
                </Text>

                <Text
                  style={[styles.detail, { color: colors.secondaryText }]}
                >
                  {session.room}
                </Text>

                <View
                  style={[
                    styles.topicBox,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <Text
                    style={[
                      styles.topicLabel,
                      { color: colors.secondaryText },
                    ]}
                  >
                    Topic to discuss
                  </Text>

                  <Text style={[styles.topic, { color: colors.text }]}>
                    {booking.topic}
                  </Text>
                </View>

                <Text
                  style={[styles.viewDetails, { color: colors.primary }]}
                >
                  View Session Details →
                </Text>
              </Pressable>

              {status === 'Pending' && (
                <Pressable
                  style={[
                    styles.cancelButton,
                    { opacity: cancelling ? 0.5 : 1 },
                  ]}
                  disabled={cancelling}
                  onPress={() => handleCancel(booking.id)}
                >
                  <Text style={styles.cancelText}>
                    {cancelling ? 'Cancelling...' : 'Cancel Booking'}
                  </Text>
                </Pressable>
              )}

              {status === 'Completed' && (
                <>
                  <FeedbackCard
                    bookingId={booking.id}
                    existingFeedback={existingFeedback}
                    submitting={submittingFeedbackId === booking.id}
                    onSubmit={handleFeedbackSubmit}
                  />

                  <Pressable
                    style={[
                      styles.bookAgainButton,
                      { backgroundColor: colors.primary },
                    ]}
                    onPress={() => handleBookAgain(session.id)}
                  >
                    <Text style={styles.bookAgainText}>Book Again</Text>
                  </Pressable>
                </>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 18,
    paddingBottom: 30,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    marginTop: 12,
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 5,
    marginBottom: 18,
  },
  count: {
    fontSize: 12,
    marginBottom: 12,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 25,
    alignItems: 'center',
    marginTop: 15,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },
  card: {
    borderRadius: 15,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: 'bold',
  },
  headingInfo: {
    flex: 1,
    marginLeft: 11,
  },
  subject: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  category: {
    fontSize: 12,
    marginTop: 3,
  },
  status: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  detail: {
    fontSize: 13,
    marginBottom: 7,
  },
  topicBox: {
    padding: 12,
    borderRadius: 9,
    marginTop: 7,
  },
  topicLabel: {
    fontSize: 11,
    marginBottom: 5,
  },
  topic: {
    fontSize: 13,
    fontWeight: '600',
  },
  viewDetails: {
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 13,
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 9,
    padding: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  cancelText: {
    color: '#DC2626',
    fontWeight: 'bold',
    fontSize: 13,
  },
  bookAgainButton: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 14,
  },
  bookAgainText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
});


