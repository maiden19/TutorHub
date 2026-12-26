
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import type { SessionFeedback } from '../types/tutoring';

type Props = {
  bookingId: number;
  existingFeedback?: SessionFeedback;
  submitting: boolean;
  onSubmit: (
    bookingId: number,
    rating: number,
    comment: string,
  ) => Promise<void>;
};

export default function FeedbackCard({
  bookingId,
  existingFeedback,
  submitting,
  onSubmit,
}: Props) {
  const { colors } = useTheme();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert('Rating Required', 'Please select a star rating.');
      return;
    }

    try {
      await onSubmit(bookingId, rating, comment.trim());
    } catch {
      // The parent component displays the submission error.
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          borderColor: colors.border,
        },
      ]}
    >
      {existingFeedback ? (
        <>
          <Text style={[styles.title, { color: colors.text }]}>
            Your Feedback
          </Text>

          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Text
                key={star}
                style={styles.star}
              >
                {star <= existingFeedback.rating ? '★' : '☆'}
              </Text>
            ))}
          </View>

          {existingFeedback.comment ? (
            <Text style={[styles.comment, { color: colors.secondaryText }]}>
              "{existingFeedback.comment}"
            </Text>
          ) : null}

          <Text style={styles.successText}>
            ✓ Thank you for your feedback!
          </Text>
        </>
      ) : (
        <>
          <Text style={[styles.title, { color: colors.text }]}>
            Rate Your Session
          </Text>

          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            How was your tutoring experience?
          </Text>

          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable
                key={star}
                onPress={() => setRating(star)}
                disabled={submitting}
                style={styles.starButton}
              >
                <Text
                  style={[
                    styles.star,
                    { color: star <= rating ? '#F5B942' : '#B8B8B8' },
                  ]}
                >
                  {star <= rating ? '★' : '☆'}
                </Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholder="Write an optional comment..."
            placeholderTextColor={colors.secondaryText}
            value={comment}
            onChangeText={setComment}
            multiline
            maxLength={300}
            editable={!submitting}
          />

          <Pressable
            style={[
              styles.submitButton,
              { opacity: submitting ? 0.5 : 1 },
            ]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            <Text style={styles.submitText}>
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
  },
  title: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 5,
  },
  stars: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 12,
  },
  starButton: {
    paddingHorizontal: 5,
  },
  star: {
    fontSize: 32,
    color: '#F5B942',
  },
  input: {
    minHeight: 75,
    borderWidth: 1,
    borderRadius: 9,
    padding: 11,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  submitButton: {
    backgroundColor: '#DB4F91',
    padding: 12,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 12,
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  comment: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 10,
  },
  successText: {
    color: '#059669',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 12,
  },
});
