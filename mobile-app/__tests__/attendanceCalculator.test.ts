import {
  calculateSafeBunks,
  calculateClassesToAttend,
  calculateSubjectStats,
  calculateOverallStats,
  getRecordsForDate,
} from '@/utils/attendanceCalculator';
import { Subject, AttendanceRecord } from '@/types/attendance';

function makeSubject(overrides: Partial<Subject> = {}): Subject {
  return {
    id: 'sub-1',
    name: 'Software Engineering',
    code: 'SE301',
    targetPercentage: 75,
    importance: 'Medium',
    professorStrictness: 'Medium',
    attendanceMethod: 'roll_call',
    hasUpcomingTest: false,
    attendanceRecords: [],
    ...overrides,
  };
}

function makeRecord(overrides: Partial<AttendanceRecord> = {}): AttendanceRecord {
  return {
    id: 'rec-1',
    date: '2026-11-23',
    slotIndex: 0,
    type: 'lecture',
    weight: 1,
    status: 'present',
    ...overrides,
  };
}

describe('attendanceCalculator - pure math formulas', () => {
  describe('calculateSafeBunks', () => {
    it('returns 0 for empty or zero-attended classes', () => {
      expect(calculateSafeBunks(0, 0, 75)).toBe(0);
      expect(calculateSafeBunks(0, 10, 75)).toBe(0);
    });

    it('returns 0 when target >= 100 and 999 when target <= 0', () => {
      expect(calculateSafeBunks(10, 10, 100)).toBe(0);
      expect(calculateSafeBunks(5, 10, 0)).toBe(999);
    });

    it('returns 0 when below target threshold', () => {
      expect(calculateSafeBunks(7, 10, 75)).toBe(0);
    });

    it('computes exact integer bunk buffer matching B = floor((A - T*N)/T)', () => {
      // 9/10 = 90%, target 75%: floor((9 - 7.5)/0.75) = 2 (9/12 = 75%)
      expect(calculateSafeBunks(9, 10, 75)).toBe(2);
      // 3/4 = 75%, target 75%: 0 bunks (3/5 = 60% < 75%)
      expect(calculateSafeBunks(3, 4, 75)).toBe(0);
      // 10/10 = 100%, target 75%: floor((10 - 7.5)/0.75) = 3 (10/13 = 76.9% >= 75%)
      expect(calculateSafeBunks(10, 10, 75)).toBe(3);
    });
  });

  describe('calculateClassesToAttend', () => {
    it('returns 0 when already at or above target or total is 0', () => {
      expect(calculateClassesToAttend(0, 0, 75)).toBe(0);
      expect(calculateClassesToAttend(3, 4, 75)).toBe(0);
      expect(calculateClassesToAttend(9, 10, 75)).toBe(0);
    });

    it('returns 999 when target is 100% and a class was missed', () => {
      expect(calculateClassesToAttend(9, 10, 100)).toBe(999);
      expect(calculateClassesToAttend(10, 10, 100)).toBe(0);
    });

    it('computes exact recovery count matching C = ceil((T*N - A)/(1 - T))', () => {
      // 2/4 = 50%, target 75%: ceil((3 - 2)/0.25) = 4 => (2+4)/(4+4) = 6/8 = 75%
      expect(calculateClassesToAttend(2, 4, 75)).toBe(4);
      // 5/8 = 62.5%, target 75%: ceil((6 - 5)/0.25) = 4 => 9/12 = 75%
      expect(calculateClassesToAttend(5, 8, 75)).toBe(4);
    });
  });

  describe('calculateSubjectStats', () => {
    it('handles present, absent, duty_leave, cancelled, and 2x lab weights correctly', () => {
      const subject = makeSubject({
        targetPercentage: 75,
        attendanceRecords: [
          makeRecord({ id: '1', status: 'present', weight: 1 }),
          makeRecord({ id: '2', status: 'duty_leave', weight: 1 }),
          makeRecord({ id: '3', status: 'present', type: 'lab', weight: 2 }),
          makeRecord({ id: '4', status: 'absent', weight: 1 }),
          makeRecord({ id: '5', status: 'cancelled', weight: 2 }), // completely excluded
        ],
      });

      const stats = calculateSubjectStats(subject);
      // weighted total = 1 + 1 + 2 + 1 = 5; attended = 1 + 1 + 2 = 4 => 80%
      expect(stats.totalClasses).toBe(5);
      expect(stats.attendedClasses).toBe(4);
      expect(stats.absentClasses).toBe(1);
      expect(stats.dutyLeaveCount).toBe(1);
      expect(stats.cancelledCount).toBe(1);
      expect(stats.percentage).toBe(80);
      expect(stats.status).toBe('safe');
      expect(stats.safeBunks).toBe(0); // floor((4 - 3.75)/0.75) = 0
      expect(stats.classesToAttend).toBe(0);
    });

    it('assigns warning when within 5% below target and danger when more than 5% below', () => {
      const warningSubject = makeSubject({
        targetPercentage: 75,
        attendanceRecords: [
          ...Array.from({ length: 18 }, (_, i) => makeRecord({ id: `p-${i}`, status: 'present' })),
          ...Array.from({ length: 7 }, (_, i) => makeRecord({ id: `a-${i}`, status: 'absent' })),
        ], // 18/25 = 72%
      });
      expect(calculateSubjectStats(warningSubject).status).toBe('warning');

      const dangerSubject = makeSubject({
        targetPercentage: 75,
        attendanceRecords: [
          makeRecord({ id: 'p-1', status: 'present' }),
          makeRecord({ id: 'a-1', status: 'absent' }),
        ], // 50%
      });
      expect(calculateSubjectStats(dangerSubject).status).toBe('danger');
    });

    it('falls back to legacy totalClasses/attendedClasses when records array is empty', () => {
      const legacy = makeSubject({
        attendanceRecords: [],
        totalClasses: 20,
        attendedClasses: 17,
      });
      const stats = calculateSubjectStats(legacy);
      expect(stats.totalClasses).toBe(20);
      expect(stats.attendedClasses).toBe(17);
      expect(stats.percentage).toBe(85);
    });
  });

  describe('calculateOverallStats & getRecordsForDate', () => {
    it('aggregates active subjects and ignores archived subjects', () => {
      const activeSafe = makeSubject({
        id: 's1',
        attendanceRecords: Array.from({ length: 10 }, (_, i) =>
          makeRecord({ id: `s1-${i}`, status: i < 9 ? 'present' : 'absent' })
        ),
      });
      const activeDanger = makeSubject({
        id: 's2',
        attendanceRecords: [
          makeRecord({ id: 's2-1', status: 'present' }),
          makeRecord({ id: 's2-2', status: 'absent' }),
        ],
      });
      const archived = makeSubject({
        id: 's3',
        isArchived: true,
        attendanceRecords: Array.from({ length: 20 }, (_, i) =>
          makeRecord({ id: `s3-${i}`, status: 'absent' })
        ),
      });

      const overall = calculateOverallStats([activeSafe, activeDanger, archived]);
      expect(overall.totalSubjects).toBe(2);
      expect(overall.totalClasses).toBe(12);
      expect(overall.attendedClasses).toBe(10);
      expect(overall.safeSubjectsCount).toBe(1);
      expect(overall.dangerSubjectsCount).toBe(1);
      expect(overall.totalSafeBunksAvailable).toBe(2);
    });

    it('filters by date and sorts by slotIndex ascending', () => {
      const subject = makeSubject({
        attendanceRecords: [
          makeRecord({ id: 'r2', date: '2026-11-23', slotIndex: 2 }),
          makeRecord({ id: 'other', date: '2026-11-22', slotIndex: 0 }),
          makeRecord({ id: 'r0', date: '2026-11-23', slotIndex: 0 }),
        ],
      });
      const result = getRecordsForDate(subject, '2026-11-23');
      expect(result.map((r) => r.id)).toEqual(['r0', 'r2']);
    });
  });
});
