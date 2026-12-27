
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
type BookingFilter = 'All' | 'Pending' | 'Confirmed' | 'Completed';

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
  const hideBooking = useBookingStore((state) => state.hideBooking);

  const feedback = useFeedbackStore((state) => state.feedback);
  const fetchFeedback = useFeedbackStore((state) => state.fetchFeedback);
  const addFeedback = useFeedbackStore((state) => state.addFeedback);

  const [cancelling, setCancelling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [activeFilter, setActiveFilter] = useState<BookingFilter>('All');
  const [submittingFeedbackId, setSubmittingFeedbackId] =
    useState<number | null>(null);

  const isDark = theme === 'dark';

  useEffect(() => {
    if (!user) return;

    fetchBookings(user.id).catch((error) => {
      Alert.alert(
        'Unable to Load Bookings',
        error instanceof Error ? error.message : 'Please try again.',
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
      if (booking.user_id !== user?.id || booking.hidden_at) {
        return [];
      }

      if (
        !['Pending', 'Confirmed', 'Completed'].includes(booking.status)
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

  const filteredBookings = myBookings.filter(({ booking }) => {
    if (activeFilter === 'All') return true;
    return booking.status === activeFilter;
  });

  const toggleSelection = (bookingId: number) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);

      if (next.has(bookingId)) {
        next.delete(bookingId);
      } else {
        next.add(bookingId);
      }

      return next;
    });
  };

  const handleFilterChange = (filter: BookingFilter) => {
    setActiveFilter(filter);
    setSelectedIds(new Set());
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0 || deleting) return;

    Alert.alert(
      'Delete Selected Bookings',
      `Hide ${selectedIds.size} selected booking(s) from your app? Their database records will be preserved.`,
      [
        { text: 'Keep Bookings', style: 'cancel' },
        {
          text: 'Delete Selected',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);

            try {
              const idsToDelete = Array.from(selectedIds);

              for (const id of idsToDelete) {
                await hideBooking(id);
              }

              setSelectedIds(new Set());
              setSelectionMode(false);

              Alert.alert(
                'Bookings Deleted',
                'Selected bookings are now hidden from your app. Their records remain in Supabase.',
              );
            } catch (error) {
              Alert.alert(
                'Delete Failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to hide some bookings. Please try again.',
              );
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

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
                error instanceof Error ? error.message : 'Please try again.',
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
        error instanceof Error ? error.message : 'Please try again.',
      );
      throw error;
    } finally {
      setSubmittingFeedbackId(null);
    }
  };

  const handleBookAgain = (sessionId: number) => {
    if (!stackNavigation) {
      Alert.alert('Navigation Error', 'Unable to open the booking form.');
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
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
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
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: colors.text }]}>
          My Bookings
        </Text>

        <Pressable
          onPress={() => {
            setSelectionMode((value) => !value);
            setSelectedIds(new Set());
          }}
          style={[
            styles.selectModeButton,
            { backgroundColor: colors.primary, borderColor: colors.primary },
          ]}
        >
          <Text style={styles.selectModeText}>
            {selectionMode ? 'Cancel' : 'Select'}
          </Text>
        </Pressable>
      </View>

      <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
        View and manage your tutoring sessions.
      </Text>

      <View style={styles.summaryGrid}>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.summaryValue, { color: colors.primary }]}>{myBookings.length}</Text>
          <Text style={[styles.summaryLabel, { color: colors.secondaryText }]}>Total Bookings</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.summaryValue, { color: colors.primary }]}>{myBookings.filter(({ booking }) => booking.status === 'Pending').length}</Text>
          <Text style={[styles.summaryLabel, { color: colors.secondaryText }]}>Pending</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.summaryValue, { color: colors.primary }]}>{myBookings.filter(({ booking }) => booking.status === 'Confirmed').length}</Text>
          <Text style={[styles.summaryLabel, { color: colors.secondaryText }]}>Confirmed</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.summaryValue, { color: colors.primary }]}>{myBookings.filter(({ booking }) => booking.status === 'Completed').length}</Text>
          <Text style={[styles.summaryLabel, { color: colors.secondaryText }]}>Completed</Text>
        </View>
      </View>
      <Text style={[styles.count, { color: colors.secondaryText }]}>
        {filteredBookings.length} booked session(s)
      </Text>

      <View style={styles.filterRow}>
        {(['All', 'Pending', 'Confirmed', 'Completed'] as BookingFilter[]).map(
          (filter) => {
            const isActive = activeFilter === filter;

            return (
              <Pressable
                key={filter}
                onPress={() => handleFilterChange(filter)}
                style={[
                  styles.filterButton,
                  {
                    backgroundColor: isActive ? colors.primary : colors.card,
                    borderColor: isActive ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: isActive ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {filter}
                </Text>
              </Pressable>
            );
          },
        )}
      </View>

      {selectionMode && (
        <View style={styles.selectionHeader}>
          <Text style={[styles.selectionInfo, { color: colors.secondaryText }]}>
            {selectedIds.size > 0
              ? `${selectedIds.size} booking(s) selected`
              : 'Select bookings to delete'}
          </Text>

          <Pressable
            disabled={selectedIds.size === 0 || deleting}
            onPress={handleDeleteSelected}
            style={[
              styles.deleteButton,
              { opacity: selectedIds.size === 0 || deleting ? 0.45 : 1 },
            ]}
          >
            <Text style={styles.deleteButtonText}>
              {deleting ? 'Deleting...' : 'Delete Selected'}
            </Text>
          </Pressable>
        </View>
      )}

      {filteredBookings.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No bookings found
          </Text>
          <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
            {activeFilter === 'All'
              ? 'Your booked tutoring sessions will appear here.'
              : `You have no ${activeFilter.toLowerCase()} bookings.`}
          </Text>
        </View>
      ) : (
        filteredBookings.map(({ booking, session }) => {
          const status = booking.status ?? 'Pending';
          const badge = statusColors[status];
          const isSelected = selectedIds.has(booking.id);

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
                  borderColor: isSelected ? colors.primary : colors.border,
                  borderWidth: isSelected ? 2 : 1,
                },
              ]}
            >
              {selectionMode && (
                <View style={styles.selectionRow}>
                  <Pressable
                    onPress={() => toggleSelection(booking.id)}
                    style={styles.checkboxArea}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        {
                          backgroundColor: isSelected
                            ? colors.primary
                            : 'transparent',
                          borderColor: isSelected
                            ? colors.primary
                            : colors.secondaryText,
                        },
                      ]}
                    >
                      {isSelected && (
                        <Text style={styles.checkmark}>âœ“</Text>
                      )}
                    </View>

                    <Text style={[styles.selectLabel, { color: colors.secondaryText }]}>
                      Select
                    </Text>
                  </Pressable>
                </View>
              )}

              <Pressable onPress={() => handleViewDetails(session.id)}>
                <View style={styles.cardHeader}>
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: session.color || '#64748B' },
                    ]}
                  >
                    <Text style={styles.avatarText}>
                      {session.subject.charAt(0)}
                    </Text>
                  </View>

                  <View style={styles.headingInfo}>
                    <Text style={[styles.subject, { color: colors.text }]}>
                      {session.subject}
                    </Text>
                    <Text style={[styles.category, { color: colors.secondaryText }]}>
                      {session.category}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.status,
                      { backgroundColor: isDark ? badge.dark : badge.light },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: isDark ? badge.textDark : badge.textLight },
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
                  {session.day} Â· {session.start_time} - {session.end_time}
                </Text>
                <Text style={[styles.detail, { color: colors.secondaryText }]}>
                  {session.room}
                </Text>

                <View style={[styles.topicBox, { backgroundColor: colors.background }]}>
                  <Text style={[styles.topicLabel, { color: colors.secondaryText }]}>
                    Topic to discuss
                  </Text>
                  <Text style={[styles.topic, { color: colors.text }]}>
                    {booking.topic}
                  </Text>
                </View>

                <Text style={[styles.viewDetails, { color: colors.primary }]}>
                  View Session Details â†’
                </Text>
              </Pressable>

              {status === 'Pending' && (
                <Pressable
                  style={[styles.cancelButton, { opacity: cancelling ? 0.5 : 1 }]}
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
                    style={[styles.bookAgainButton, { backgroundColor: colors.primary }]}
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
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
  },
  selectModeButton: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  selectModeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 5,
    marginBottom: 12,
  },
  count: {
    fontSize: 12,
    marginBottom: 12,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  summaryCard: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: '45%',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  summaryLabel: {
    fontSize: 12,
    marginTop: 5,
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 15,
  },
  filterButton: {
    flexGrow: 1,
    flexBasis: '20%',
    paddingVertical: 10,
    paddingHorizontal: 5,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  selectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 8,
  },
  selectionInfo: {
    fontSize: 12,
    flex: 1,
  },
  deleteButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 8,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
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
    elevation: 2,
  },
  selectionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  checkboxArea: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
  },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  selectLabel: {
    fontSize: 12,
    marginLeft: 7,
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

