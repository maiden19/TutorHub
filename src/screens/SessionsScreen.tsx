import React, { useMemo, useState } from 'react';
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
import { useFavoriteStore } from '../store/favoriteStore';
import { useRecentlyViewedStore } from '../store/recentlyViewedStore';
import { useFilterStore } from '../store/useFilterStore';
import { useTheme } from '../context/ThemeContext';
import { filterSessions } from '../utils/filterSessions';
import { hasConflict } from '../utils/hasConflict';

import type { RootStackParamList } from '../navigation/types';
import type { Category, TutorSession } from '../types/tutoring';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type SortOption = 'Default' | 'Subject A-Z' | 'Tutor A-Z' | 'Day of Week';

const categories: (Category | 'All')[] = [
  'All',
  'Programming',
  'Math',
  'Science',
  'Languages',
  'Business',
];

const sortOptions: SortOption[] = [
  'Default',
  'Subject A-Z',
  'Tutor A-Z',
  'Day of Week',
];

const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function SessionsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();

  const bookings = useBookingStore((state) => state.bookings);
  const favoriteIds = useFavoriteStore((state) => state.favoriteIds);
  const toggleFavorite = useFavoriteStore((state) => state.toggleFavorite);
  const recentlyViewedIds = useRecentlyViewedStore(
    (state) => state.recentlyViewedIds,
  );
  const clearRecentlyViewed = useRecentlyViewedStore(
    (state) => state.clearRecentlyViewed,
  );

  const search = useFilterStore((state) => state.search);
  const setSearch = useFilterStore((state) => state.setSearch);

  const [selectedCategory, setSelectedCategory] =
    useState<Category | 'All'>('All');
  const [showFavorites, setShowFavorites] = useState(false);
  const [sortOption, setSortOption] = useState<SortOption>('Default');

  const filteredSessions = useMemo(() => {
    const results = filterSessions(sessions, search, selectedCategory);

    const visibleResults = showFavorites
      ? results.filter((session) => favoriteIds.includes(session.id))
      : results;

    return [...visibleResults].sort((a, b) => {
      switch (sortOption) {
        case 'Subject A-Z':
          return a.subject.localeCompare(b.subject);

        case 'Tutor A-Z':
          return a.tutor.localeCompare(b.tutor);

        case 'Day of Week':
          return (
            dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day) ||
            a.start_time.localeCompare(b.start_time)
          );

        default:
          return 0;
      }
    });
  }, [search, selectedCategory, showFavorites, favoriteIds, sortOption]);

  const recentlyViewedSessions = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => sessions.find((session) => session.id === id))
        .filter((session): session is TutorSession => session !== undefined),
    [recentlyViewedIds],
  );

  const activeBookedSessions = useMemo(() => {
    return bookings
      .filter(
        (booking) =>
          booking.status === 'Pending' ||
          booking.status === 'Confirmed',
      )
      .map((booking) =>
        sessions.find((item) => item.id === booking.session_id),
      )
      .filter((item): item is TutorSession => item !== undefined);
  }, [bookings]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="always"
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
              style={({ pressed }) => [
                styles.categoryButton,
                {
                  backgroundColor: selected ? colors.primary : colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
              onPress={() => setSelectedCategory(category)}
            >
              <Text
                style={[
                  styles.categoryText,
                  { color: selected ? '#FFFFFF' : colors.text },
                ]}
              >
                {category}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        style={[
          styles.favoriteFilter,
          {
            backgroundColor: showFavorites ? colors.primary : colors.card,
            borderColor: colors.border,
          },
        ]}
        onPress={() => setShowFavorites((current) => !current)}
      >
        <Text
          style={{
            color: showFavorites ? '#FFFFFF' : colors.text,
            fontWeight: '600',
            fontSize: 13,
          }}
        >
          Favorites ({favoriteIds.length})
        </Text>
      </Pressable>

      {!showFavorites && recentlyViewedSessions.length > 0 && (
        <View style={styles.recentSection}>
          <View style={styles.recentHeader}>
            <Text style={[styles.recentTitle, { color: colors.text }]}>
              Recently Viewed
            </Text>

            <Pressable onPress={clearRecentlyViewed}>
              <Text style={[styles.recentClear, { color: colors.primary }]}>
                Clear
              </Text>
            </Pressable>
          </View>

          {recentlyViewedSessions.map((session) => (
            <Pressable
              key={session.id}
              onPress={() =>
                navigation.navigate('SessionDetails', {
                  sessionId: session.id,
                })
              }
              style={({ pressed }) => [
                styles.recentCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.recentColor,
                  { backgroundColor: session.color },
                ]}
              />

              <View style={styles.recentDetails}>
                <Text
                  style={[styles.recentSubject, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {session.subject}
                </Text>

                <Text
                  style={[styles.recentMeta, { color: colors.secondaryText }]}
                  numberOfLines={1}
                >
                  {session.tutor} · {session.category}
                </Text>

                <Text
                  style={[styles.recentMeta, { color: colors.secondaryText }]}
                >
                  {session.day} · {session.start_time}
                </Text>
              </View>

              <Text style={[styles.viewText, { color: colors.primary }]}>
                View
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.sortHeader}>
        <Text style={[styles.sortTitle, { color: colors.text }]}>
          Sort Sessions
        </Text>
        <Text style={[styles.count, { color: colors.secondaryText }]}>
          {filteredSessions.length} sessions available
        </Text>
      </View>

      <View style={styles.sortOptions}>
        {sortOptions.map((option) => {
          const selected = sortOption === option;

          return (
            <Pressable
              key={option}
              onPress={() => setSortOption(option)}
              style={[
                styles.sortButton,
                {
                  backgroundColor: selected ? colors.primary : colors.card,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.sortText,
                  { color: selected ? '#FFFFFF' : colors.text },
                ]}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {filteredSessions.length > 0 ? (
        filteredSessions.map((session) => {
          const booked = bookings.some(
            (booking) =>
              booking.session_id === session.id &&
              booking.status !== 'Completed' &&
              booking.status !== 'Cancelled',
          );

          const conflict =
            hasConflict(
              session,
              activeBookedSessions.filter(
                (bookedSession) => bookedSession.id !== session.id,
              ),
            ) !== null;

          return (
            <SessionCard
              key={session.id}
              session={session}
              booked={booked}
              conflict={conflict}
              isFavorite={favoriteIds.includes(session.id)}
              onToggleFavorite={() => toggleFavorite(session.id)}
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
          {showFavorites
            ? 'No favorite tutors yet. Tap the heart on a session to save it.'
            : 'No sessions match your search.'}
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
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  favoriteFilter: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginBottom: 12,
  },
  recentSection: {
    marginTop: 8,
    marginBottom: 16,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  recentTitle: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  recentClear: {
    fontSize: 12,
    fontWeight: '600',
  },
  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  recentColor: {
    width: 5,
    height: 42,
    borderRadius: 5,
    marginRight: 12,
  },
  recentDetails: {
    flex: 1,
  },
  recentSubject: {
    fontSize: 14,
    fontWeight: '700',
  },
  recentMeta: {
    fontSize: 11,
    marginTop: 3,
  },
  viewText: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 8,
  },
  sortHeader: {
    marginTop: 5,
    marginBottom: 8,
  },
  sortTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  sortOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 14,
  },
  sortButton: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  sortText: {
    fontSize: 11,
    fontWeight: '600',
  },
  count: {
    fontSize: 11,
  },
  empty: {
    textAlign: 'center',
    marginTop: 35,
    lineHeight: 20,
  },
});
