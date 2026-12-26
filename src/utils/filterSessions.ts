import type { Category, TutorSession } from '../types/tutoring';

export function filterSessions(
  sessions: TutorSession[],
  query: string,
  category: Category | 'All',
): TutorSession[] {
  const searchText = query.trim().toLowerCase();

  return sessions.filter((session) => {
    const matchesSearch =
      session.subject.toLowerCase().includes(searchText) ||
      session.tutor.toLowerCase().includes(searchText);

    const matchesCategory =
      category === 'All' || session.category === category;

    return matchesSearch && matchesCategory;
  });
}