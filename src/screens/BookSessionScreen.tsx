
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { sessions } from '../data/sessions';
import type { RootStackParamList } from '../navigation/types';
import { useBookingStore } from '../store/bookingStore';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { hasConflict } from '../utils/hasConflict';
import type { TutorSession } from '../types/tutoring';

type Props = NativeStackScreenProps<RootStackParamList, 'BookSession'>;

export default function BookSessionScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const session = sessions.find((item) => item.id === sessionId);

  const addBooking = useBookingStore((state) => state.addBooking);
  const bookings = useBookingStore((state) => state.bookings);
  const { user } = useAuth();
  const { colors } = useTheme();

  const [studentId, setStudentId] = useState(
    String(user?.user_metadata?.student_id ?? '')
      .replace(/\D/g, '')
      .slice(0, 10),
  );
  const [topic, setTopic] = useState('');
  const [studentIdError, setStudentIdError] = useState('');
  const [topicError, setTopicError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeBookedSessions = useMemo(() => {
    return bookings
      .filter(
        (booking) =>
          booking.status === 'Pending' ||
          booking.status === 'Confirmed',
      )
      .filter((booking) => booking.session_id !== sessionId)
      .map((booking) =>
        sessions.find((item) => item.id === booking.session_id),
      )
      .filter((item): item is TutorSession => item !== undefined);
  }, [bookings, sessionId]);

  const conflictingSession = session
    ? hasConflict(session, activeBookedSessions)
    : null;

  const handleBooking = async () => {
    const cleanStudentId = studentId.trim();
    const cleanTopic = topic.trim();

    const validStudentId = /^\d{10}$/.test(cleanStudentId);
    const validTopic = cleanTopic.length >= 5;

    setStudentIdError(
      validStudentId ? '' : 'A student ID has 10 digits.',
    );
    setTopicError(
      validTopic ? '' : 'Describe the topic in at least 5 characters.',
    );

    if (!validStudentId || !validTopic) return;

    if (!user) {
      Alert.alert('Login Required', 'Please log in before booking.');
      return;
    }

    if (!session || submitting) return;

    try {
      setSubmitting(true);

      await addBooking({
        user_id: user.id,
        session_id: sessionId,
        student_id: cleanStudentId,
        topic: cleanTopic,
        checked_in: false,
      });

      Alert.alert(
        'Booking Successful',
        `Your new booking for ${session.subject} has been saved.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (error: unknown) {
      console.error('Booking save error:', error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : error && typeof error === 'object' && 'message' in error
            ? String(error.message)
            : 'Unable to save your booking. Please try again.';

      Alert.alert('Booking Failed', errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (!session) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Session not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: colors.text }]}>
        Book a Session
      </Text>

      <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
        {session.subject}
      </Text>

      {conflictingSession && (
        <View style={styles.conflictWarning}>
          <Text style={styles.conflictTitle}>Schedule Conflict</Text>
          <Text style={styles.conflictMessage}>
            You already have an active booking for{' '}
            <Text style={styles.conflictStrong}>
              {conflictingSession.subject}
            </Text>
            {' '}on {conflictingSession.day} from{' '}
            {conflictingSession.start_time} to{' '}
            {conflictingSession.end_time}.
          </Text>
          <Text style={styles.conflictMessage}>
            This session overlaps with your existing booking. Continue only
            if you still want to book this session.
          </Text>
        </View>
      )}

      <Text style={[styles.label, { color: colors.text }]}>
        Student ID
      </Text>

      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.input,
            borderColor: studentIdError ? '#DC2626' : colors.border,
            color: colors.text,
          },
        ]}
        placeholder="Enter your 10-digit student ID"
        placeholderTextColor={colors.secondaryText}
        value={studentId}
        onChangeText={(value) => {
          const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
          setStudentId(digitsOnly);

          if (studentIdError) {
            setStudentIdError(
              digitsOnly.length === 10
                ? ''
                : 'A student ID has 10 digits.',
            );
          }
        }}
        keyboardType="number-pad"
        maxLength={10}
      />

      {!!studentIdError && (
        <Text style={styles.error}>{studentIdError}</Text>
      )}

      <Text style={[styles.label, { color: colors.text }]}>
        Topic to Discuss
      </Text>

      <TextInput
        style={[
          styles.input,
          styles.topicInput,
          {
            backgroundColor: colors.input,
            borderColor: topicError ? '#DC2626' : colors.border,
            color: colors.text,
          },
        ]}
        placeholder="What would you like help with?"
        placeholderTextColor={colors.secondaryText}
        value={topic}
        onChangeText={(value) => {
          setTopic(value);

          if (topicError) {
            setTopicError(
              value.trim().length >= 5
                ? ''
                : 'Describe the topic in at least 5 characters.',
            );
          }
        }}
        multiline
        textAlignVertical="top"
      />

      {!!topicError && (
        <Text style={styles.error}>{topicError}</Text>
      )}

      <Pressable
        style={[
          styles.button,
          {
            backgroundColor: conflictingSession ? '#B45309' : colors.primary,
            opacity: submitting ? 0.6 : 1,
          },
        ]}
        onPress={handleBooking}
        disabled={submitting}
      >
        <Text style={styles.buttonText}>
          {submitting
            ? 'Saving Booking...'
            : conflictingSession
              ? 'Book anyway'
              : 'Submit Booking'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 30,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 8,
    marginBottom: 24,
  },
  conflictWarning: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  conflictTitle: {
    color: '#92400E',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  conflictMessage: {
    color: '#78350F',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 4,
  },
  conflictStrong: {
    fontWeight: 'bold',
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
  },
  topicInput: {
    height: 110,
  },
  error: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
  },
  button: {
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 28,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
