
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { sessions } from '../data/sessions';
import SessionCard from '../components/SessionCard';
import { useBookingStore } from '../store/bookingStore';
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList } from '../navigation/types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const categories = [
  'All',
  'Programming',
  'Math',
  'Science',
  'Languages',
  'Business',
];

export default function SessionsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();

  const bookings = useBookingStore((state) => state.bookings);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredSessions = sessions.filter((session) => {
    const matchesSearch =
      session.subject.toLowerCase().includes(search.toLowerCase()) ||
      session.tutor.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      selectedCategory === 'All' ||
      session.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.heading, { color: colors.text }]}>
        Find a Tutor
      </Text>

      <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
        Discover available peer tutoring sessions.
      </Text>

      <TextInput
        style={[
          styles.search,
          {
            backgroundColor: colors.input,
            borderColor: colors.border,
            color: colors.text,
          },
        ]}
        placeholder="Search subject or tutor..."
        placeholderTextColor={colors.secondaryText}
        value={search}
        onChangeText={setSearch}
      />

      <View style={styles.categories}>
        {categories.map((category) => {
          const selected = selectedCategory === category;

          return (
            <Pressable
              key={category}
              style={[
                styles.categoryButton,
                {
                  backgroundColor: selected
                    ? colors.primary
                    : colors.card,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setSelectedCategory(category)}
            >
              <Text
                style={[
                  styles.categoryText,
                  {
                    color: selected ? '#FFFFFF' : colors.text,
                  },
                ]}
              >
                {category}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.count, { color: colors.secondaryText }]}>
        {filteredSessions.length} sessions available
      </Text>

      {filteredSessions.length > 0 ? (
        filteredSessions.map((session) => {
          const booked = bookings.some(
            (booking) =>
              booking.session_id === session.id &&
              booking.status !== 'Completed' &&
              booking.status !== 'Cancelled',
          );

          return (
            <SessionCard
              key={session.id}
              session={session}
              booked={booked}
              onPress={() =>
                navigation.navigate('SessionDetails', {
                  sessionId: session.id,
                })
              }
            />
          );
        })
      ) : (
        <Text style={[styles.empty, { color: colors.secondaryText }]}>
          No tutoring sessions found.
        </Text>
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
    paddingBottom: 24,
  },
  heading: {
    fontSize: 25,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 5,
    marginBottom: 16,
  },
  search: {
    height: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
    marginBottom: 12,
  },
  categoryButton: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  count: {
    fontSize: 11,
    marginBottom: 10,
  },
  empty: {
    textAlign: 'center',
    marginTop: 35,
  },
});
