import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';

import type { TutorSession } from '../types/tutoring';
import { useTheme } from '../context/ThemeContext';

type SessionCardProps = {
  session: TutorSession;
  booked: boolean;
  conflict?: boolean;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onPress: () => void;
};

function getTextColor(hex: string) {
  const value = hex.replace('#', '');
  const r = parseInt(value.substring(0, 2), 16);
  const g = parseInt(value.substring(2, 4), 16);
  const b = parseInt(value.substring(4, 6), 16);

  return r * 0.299 + g * 0.587 + b * 0.114 > 150
    ? '#263238'
    : '#FFFFFF';
}

export default function SessionCard({
  session,
  booked,
  conflict = false,
  isFavorite,
  onToggleFavorite,
  onPress,
}: SessionCardProps) {
  const { colors, theme } = useTheme();

  const subjectColor = session.color || '#64748B';
  const subjectTextColor = getTextColor(subjectColor);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      <Pressable
        onPress={onToggleFavorite}
        hitSlop={8}
        style={({ pressed }) => [
          styles.favoriteButton,
          pressed && styles.favoritePressed,
        ]}
      >
        <Text
          style={[
            styles.favoriteIcon,
            { color: isFavorite ? '#E11D48' : colors.secondaryText },
          ]}
        >
          {isFavorite ? '♥' : '♡'}
        </Text>
      </Pressable>

      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.cardContent,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.header}>
          <View
            style={[
              styles.initialCircle,
              { backgroundColor: subjectColor },
            ]}
          >
            <Text style={[styles.initial, { color: subjectTextColor }]}>
              {session.subject.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.titleContainer}>
            <Text style={[styles.subject, { color: colors.text }]}>
              {session.subject}
            </Text>

            <View
              style={[
                styles.categoryBadge,
                { backgroundColor: subjectColor },
              ]}
            >
              <Text style={[styles.category, { color: subjectTextColor }]}>
                {session.category}
              </Text>
            </View>
          </View>

          <View style={styles.statusContainer}>
            {booked && (
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor:
                      theme === 'dark' ? '#17452E' : '#DCFCE7',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color: theme === 'dark' ? '#86EFAC' : '#166534',
                    },
                  ]}
                >
                  Booked
                </Text>
              </View>
            )}

            {conflict && (
              <View style={styles.conflictBadge}>
                <Text style={styles.conflictBadgeText}>Conflict</Text>
              </View>
            )}
          </View>
        </View>

        <Text style={[styles.tutor, { color: colors.text }]}>
          Tutor: {session.tutor}
        </Text>

        <Text style={[styles.schedule, { color: colors.text }]}>
          {session.day} • {session.start_time} - {session.end_time}
        </Text>

        <Text style={[styles.room, { color: colors.secondaryText }]}>
          {session.room}
        </Text>

        <Text
          style={[styles.description, { color: colors.secondaryText }]}
          numberOfLines={2}
        >
          {session.description}
        </Text>

        <Text style={[styles.seats, { color: colors.secondaryText }]}>
          {session.seats} seats available
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 5,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  cardContent: {
    padding: 16,
  },
  pressed: {
    opacity: 0.85,
  },
  favoriteButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 2,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: 'rgba(128,128,128,0.10)',
  },
  favoritePressed: {
    opacity: 0.6,
  },
  favoriteIcon: {
    fontSize: 23,
    fontWeight: 'bold',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingRight: 34,
  },
  initialCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  titleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  subject: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 5,
  },
  category: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusContainer: {
    alignItems: 'flex-end',
    gap: 5,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  conflictBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  conflictBadgeText: {
    color: '#B91C1C',
    fontSize: 11,
    fontWeight: 'bold',
  },
  tutor: {
    fontSize: 13,
    marginBottom: 5,
  },
  schedule: {
    fontSize: 13,
    marginBottom: 5,
  },
  room: {
    fontSize: 13,
    marginBottom: 8,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
  },
  seats: {
    fontSize: 12,
    marginTop: 10,
  },
});
