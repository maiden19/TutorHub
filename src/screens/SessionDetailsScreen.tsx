import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  Share,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

import { sessions } from '../data/sessions';
import { distanceM } from '../utils/distance';
import { useBookingStore } from '../store/bookingStore';
import { useRecentlyViewedStore } from '../store/recentlyViewedStore';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'SessionDetails'
>;

const CHECK_IN_RADIUS = 200;

export default function SessionDetailsScreen({
  route,
  navigation,
}: Props) {
  const { sessionId } = route.params;
  const { user } = useAuth();
  const { colors, theme } = useTheme();

  const isDark = theme === 'dark';

  const bookings = useBookingStore((state) => state.bookings);
  const checkInBooking = useBookingStore(
    (state) => state.checkInBooking,
  );
  const cancelBooking = useBookingStore(
    (state) => state.cancelBooking,
  );
  const addRecentlyViewed = useRecentlyViewedStore(
    (state) => state.addRecentlyViewed,
  );

  const [checkingIn, setCheckingIn] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [settingReminder, setSettingReminder] = useState(false);
  const [reminderId, setReminderId] = useState<string | null>(null);
  const [reminderLoaded, setReminderLoaded] = useState(false);
  const [distance, setDistance] = useState<number | null>(null);
  const [sharing, setSharing] = useState(false);

  const session = sessions.find(
    (item) => item.id === sessionId,
  );

  const booking = bookings.find(
    (item) =>
      item.session_id === sessionId &&
      item.user_id === user?.id,
  );

  useEffect(() => {
    if (session) {
      addRecentlyViewed(session.id);
    }
  }, [session?.id, addRecentlyViewed]);

  useEffect(() => {
    let active = true;

    const loadReminder = async () => {
      try {
        if (!booking) {
          if (active) {
            setReminderId(null);
            setReminderLoaded(true);
          }
          return;
        }

        const scheduled =
          await Notifications.getAllScheduledNotificationsAsync();

        const existing = scheduled.find(
          (item) =>
            String(item.content.data?.bookingId) ===
            String(booking.id),
        );

        if (active) {
          setReminderId(existing?.identifier ?? null);
        }
      } catch (error) {
        console.error('Unable to load reminder:', error);
      } finally {
        if (active) {
          setReminderLoaded(true);
        }
      }
    };

    setReminderLoaded(false);
    loadReminder();

    return () => {
      active = false;
    };
  }, [booking?.id]);

  if (!session) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background },
        ]}
      >
        <Text style={[styles.notFound, { color: colors.text }]}>
          Session not found.
        </Text>
      </View>
    );
  }

  const handleShare = async () => {
    if (sharing) return;

    try {
      setSharing(true);

      const message = [
        'Check out this TutorHub session!',
        '',
        `Subject: ${session.subject}`,
        `Tutor: ${session.tutor}`,
        `Category: ${session.category}`,
        `Schedule: ${session.day}, ${session.start_time} - ${session.end_time}`,
        `Room: ${session.room}`,
        '',
        session.description,
        '',
        'Shared from TutorHub.',
      ].join('\n');

      await Share.share({
        title: `TutorHub - ${session.subject}`,
        message,
      });
    } catch (error) {
      console.error('Share session error:', error);
      Alert.alert(
        'Sharing Failed',
        'Unable to share this session. Please try again.',
      );
    } finally {
      setSharing(false);
    }
  };

  const handleCheckIn = async () => {
    if (!booking) {
      Alert.alert('Not Booked', 'You need to book this session first.');
      return;
    }

    if (booking.checked_in) {
      Alert.alert(
        'Already Checked In',
        'You have already checked in for this session.',
      );
      return;
    }

    try {
      setCheckingIn(true);

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert(
          'Location Permission Required',
          'Please allow location access to check in.',
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const distanceInMeters = distanceM(
        position.coords.latitude,
        position.coords.longitude,
        session.lat,
        session.lng,
      );

      setDistance(distanceInMeters);

      if (distanceInMeters > CHECK_IN_RADIUS) {
        Alert.alert(
          'Too Far from the Room',
          `You are approximately ${Math.round(
            distanceInMeters,
          )} meters away. You must be within 200 meters to check in.`,
        );
        return;
      }

      await checkInBooking(booking.id);

      Alert.alert(
        'Check-In Successful',
        'Your attendance has been recorded.',
      );
    } catch (error) {
      console.error('Check-in error:', error);

      Alert.alert(
        'Check-In Failed',
        'Unable to save your attendance. Please try again.',
      );
    } finally {
      setCheckingIn(false);
    }
  };

  const handleReminder = async () => {
    if (!booking) {
      Alert.alert(
        'Not Booked',
        'Book this session before setting a reminder.',
      );
      return;
    }

    if (!reminderLoaded || settingReminder) {
      return;
    }

    try {
      setSettingReminder(true);

      if (reminderId) {
        await Notifications.cancelScheduledNotificationAsync(
          reminderId,
        );

        setReminderId(null);

        Alert.alert(
          'Reminder Cancelled',
          `Your ${session.subject} reminder has been cancelled.`,
        );
        return;
      }

      const permission =
        await Notifications.requestPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Notification Permission Required',
          'Please allow notifications to receive session reminders.',
        );
        return;
      }

      const identifier =
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'TutorHub Session Reminder',
            body: `Your ${session.subject} session with ${session.tutor} is coming up at ${session.room}.`,
            sound: true,
            data: {
              bookingId: booking.id,
            },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: 5,
          },
        });

      setReminderId(identifier);

      Alert.alert(
        'Reminder Set',
        `You will receive a test notification for your ${session.subject} session in 5 seconds.`,
      );
    } catch (error) {
      console.error('Reminder error:', error);

      Alert.alert(
        'Reminder Failed',
        'Unable to update your reminder. Please try again.',
      );
    } finally {
      setSettingReminder(false);
    }
  };

  const handleCancel = () => {
    if (!booking || cancelling) return;

    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this tutoring session?',
      [
        {
          text: 'Keep Booking',
          style: 'cancel',
        },
        {
          text: 'Cancel Booking',
          style: 'destructive',
          onPress: async () => {
            try {
              setCancelling(true);

              await cancelBooking(booking.id);

              if (reminderId) {
                await Notifications.cancelScheduledNotificationAsync(
                  reminderId,
                );
                setReminderId(null);
              }

              Alert.alert(
                'Booking Cancelled',
                'Your tutoring session booking has been cancelled.',
              );
            } catch (error) {
              console.error('Cancel booking error:', error);

              Alert.alert(
                'Cancellation Failed',
                'Unable to cancel your booking. Please try again.',
              );
            } finally {
              setCancelling(false);
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
      contentContainerStyle={styles.content}
    >
      <View
        style={[
          styles.colorBar,
          { backgroundColor: session.color },
        ]}
      />

      <Text style={[styles.category, { color: colors.secondaryText }]}>
        {session.category}
      </Text>

      <Text style={[styles.title, { color: colors.text }]}>
        {session.subject}
      </Text>

      <Text style={[styles.tutor, { color: colors.secondaryText }]}>
        Tutor: {session.tutor}
      </Text>

      <Pressable
        style={[
          styles.shareButton,
          {
            backgroundColor: colors.card,
            borderColor: colors.primary,
          },
          sharing && styles.disabledButton,
        ]}
        disabled={sharing}
        onPress={handleShare}
      >
        <Text style={[styles.shareText, { color: colors.primary }]}>
          {sharing ? 'Opening Share...' : 'Share Session'}
        </Text>
      </Pressable>

      {booking && (
        <View
          style={[
            styles.bookedBanner,
            {
              backgroundColor: isDark ? '#173A2C' : '#ECFDF5',
              borderColor: isDark ? '#276749' : '#A7F3D0',
            },
          ]}
        >
          <Text
            style={[
              styles.bookedTitle,
              { color: isDark ? '#86EFAC' : '#047857' },
            ]}
          >
            {booking.checked_in
              ? 'You have checked in!'
              : 'You booked this session'}
          </Text>

          <Text
            style={[
              styles.bookedDescription,
              { color: isDark ? '#BBF7D0' : '#065F46' },
            ]}
          >
            {booking.checked_in
              ? 'Your attendance has been recorded.'
              : 'Your booking is confirmed. See you at the session!'}
          </Text>
        </View>
      )}

      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.label, { color: colors.secondaryText }]}>
          Description
        </Text>
        <Text style={[styles.value, { color: colors.text }]}>
          {session.description}
        </Text>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.label, { color: colors.secondaryText }]}>
          Schedule
        </Text>
        <Text style={[styles.value, { color: colors.text }]}>
          {session.day}, {session.start_time} - {session.end_time}
        </Text>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.label, { color: colors.secondaryText }]}>
          Room
        </Text>
        <Text style={[styles.value, { color: colors.text }]}>
          {session.room}
        </Text>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.label, { color: colors.secondaryText }]}>
          Available Seats
        </Text>
        <Text style={[styles.value, { color: colors.text }]}>
          {session.seats} seats
        </Text>
      </View>

      {booking ? (
        <>
          <View style={[styles.topicBox, { backgroundColor: colors.card }]}>
            <Text style={[styles.label, { color: colors.secondaryText }]}>
              Your Topic
            </Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {booking.topic}
            </Text>
          </View>

          <View
            style={[
              styles.checkInCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.checkInTitle, { color: colors.text }]}>
              Session Check-In
            </Text>

            <Text
              style={[
                styles.checkInDescription,
                { color: colors.secondaryText },
              ]}
            >
              You must be within 200 meters of the session room to check in.
            </Text>

            {distance !== null && (
              <Text
                style={[
                  styles.distanceText,
                  { color: colors.secondaryText },
                ]}
              >
                Your last measured distance: {Math.round(distance)} meters
              </Text>
            )}

            <Pressable
              style={[
                styles.checkInButton,
                { backgroundColor: colors.primary },
                (booking.checked_in || checkingIn) &&
                  styles.disabledButton,
              ]}
              disabled={booking.checked_in || checkingIn}
              onPress={handleCheckIn}
            >
              <Text style={styles.buttonText}>
                {checkingIn
                  ? 'Checking Location...'
                  : booking.checked_in
                    ? 'Already Checked In'
                    : 'Check In'}
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={[
              styles.reminderButton,
              {
                backgroundColor: colors.card,
                borderColor: colors.primary,
              },
              (settingReminder || !reminderLoaded) &&
                styles.disabledButton,
            ]}
            disabled={settingReminder || !reminderLoaded}
            onPress={handleReminder}
          >
            <Text style={[styles.reminderText, { color: colors.primary }]}>
              {!reminderLoaded
                ? 'Checking Reminder...'
                : settingReminder
                  ? 'Updating Reminder...'
                  : reminderId
                    ? 'Cancel Reminder'
                    : 'Remind Me'}
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.cancelButton,
              cancelling && styles.disabledButton,
            ]}
            disabled={cancelling}
            onPress={handleCancel}
          >
            <Text style={styles.cancelText}>
              {cancelling ? 'Cancelling...' : 'Cancel Booking'}
            </Text>
          </Pressable>
        </>
      ) : (
        <Pressable
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={() =>
            navigation.navigate('BookSession', {
              sessionId: session.id,
            })
          }
        >
          <Text style={styles.buttonText}>Book This Session</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 35,
  },
  notFound: {
    padding: 20,
    fontSize: 16,
  },
  colorBar: {
    height: 8,
    borderRadius: 8,
    marginBottom: 20,
  },
  category: {
    fontSize: 14,
    marginBottom: 8,
  },
  title: {
    fontSize: 27,
    fontWeight: 'bold',
  },
  tutor: {
    fontSize: 15,
    marginTop: 10,
  },
  shareButton: {
    borderWidth: 1,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 18,
  },
  shareText: {
    fontSize: 14,
    fontWeight: '700',
  },
  bookedBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    marginTop: 20,
  },
  bookedTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  bookedDescription: {
    fontSize: 13,
    marginTop: 5,
  },
  section: {
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 7,
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
  },
  topicBox: {
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  checkInCard: {
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
  },
  checkInTitle: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  checkInDescription: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  distanceText: {
    fontSize: 12,
    marginTop: 10,
  },
  button: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },
  checkInButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 15,
  },
  disabledButton: {
    opacity: 0.55,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  reminderButton: {
    borderWidth: 1,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  reminderText: {
    fontSize: 14,
    fontWeight: '600',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#DC2626',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  cancelText: {
    color: '#DC2626',
    fontWeight: 'bold',
    fontSize: 14,
  },
});

