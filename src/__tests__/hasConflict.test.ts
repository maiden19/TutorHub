import { describe, expect, it } from '@jest/globals';
import { hasConflict } from '../utils/hasConflict';
import type { TutorSession } from '../types/tutoring';

const createSession = (
  overrides: Partial<TutorSession> = {},
): TutorSession => ({
  id: 1,
  subject: 'Data Structures',
  tutor: 'Ana Cruz',
  category: 'Programming',
  description: 'Test session',
  day: 'Mon',
  start_time: '15:00',
  end_time: '16:30',
  room: 'ICT Lab 2',
  lat: 8.4542,
  lng: 124.6319,
  seats: 5,
  color: '#2563EB',
  ...overrides,
});

describe('hasConflict', () => {
  it('detects overlapping sessions', () => {
    const candidate = createSession({
      id: 2,
      subject: 'Calculus 1',
      start_time: '15:30',
      end_time: '17:00',
    });

    const booked = createSession();

    expect(hasConflict(candidate, [booked])).toEqual(booked);
  });

  it('allows sessions with touching times', () => {
    const candidate = createSession({
      start_time: '16:30',
      end_time: '18:00',
    });

    const booked = createSession();

    expect(hasConflict(candidate, [booked])).toBeNull();
  });

  it('does not detect conflicts on different days', () => {
    const candidate = createSession({ day: 'Tue' });
    const booked = createSession({ day: 'Mon' });

    expect(hasConflict(candidate, [booked])).toBeNull();
  });

  it('returns null when there are no booked sessions', () => {
    const candidate = createSession();

    expect(hasConflict(candidate, [])).toBeNull();
  });
});
