import { evaluateBunkDecision } from '@/utils/predictionEngine';
import { Subject, AttendanceRecord } from '@/types/attendance';

function buildSubjectWithCounts(
  attended: number,
  absent: number,
  overrides: Partial<Subject> = {}
): Subject {
  const records: AttendanceRecord[] = [
    ...Array.from({ length: attended }, (_, i) => ({
      id: `p-${i}`,
      date: '2026-11-10',
      slotIndex: i,
      type: 'lecture' as const,
      weight: 1,
      status: 'present' as const,
    })),
    ...Array.from({ length: absent }, (_, i) => ({
      id: `a-${i}`,
      date: '2026-11-11',
      slotIndex: i,
      type: 'lecture' as const,
      weight: 1,
      status: 'absent' as const,
    })),
  ];

  return {
    id: 'sub-test',
    name: 'Algorithms',
    targetPercentage: 75,
    importance: 'Medium',
    professorStrictness: 'Medium',
    attendanceMethod: 'roll_call',
    hasUpcomingTest: false,
    attendanceRecords: records,
    ...overrides,
  };
}

describe('predictionEngine - zero-failure decision invariant', () => {
  it('never recommends bunking when no attendance data exists', () => {
    const empty = buildSubjectWithCounts(0, 0);
    const result = evaluateBunkDecision(empty);
    expect(result.safeToBunk).toBe(false);
    expect(result.verdict).toBe('DO_NOT_BUNK');
    expect(result.safetyScore).toBe(0);
  });

  it('strictly forbids bunking when already below target (CRITICAL_DEFICIT), even with lenient factors', () => {
    const deficit = buildSubjectWithCounts(5, 3, {
      // 62.5% < 75%
      professorStrictness: 'Low',
      importance: 'Low',
      attendanceMethod: 'roll_call',
      hasUpcomingTest: false,
    });

    const result = evaluateBunkDecision(deficit);
    expect(result.safeToBunk).toBe(false);
    expect(result.verdict).toBe('CRITICAL_DEFICIT');
    expect(result.safetyScore).toBe(0);
    expect(result.currentBuffer).toBe(0);
    expect(result.classesNeededToRecover).toBeGreaterThan(0);
  });

  it('strictly forbids bunking when skipping crosses below target (0 buffer edge case)', () => {
    // 3/4 = 75%, skipping next 1x lecture drops to 3/5 = 60% < 75%
    const borderline = buildSubjectWithCounts(3, 1, {
      professorStrictness: 'Low',
      importance: 'Low',
      attendanceMethod: 'roll_call',
    });

    const result = evaluateBunkDecision(borderline);
    expect(result.safeToBunk).toBe(false);
    expect(result.verdict).toBe('DO_NOT_BUNK');
    expect(result.projectedPercentageAfterBunk).toBeLessThan(75);
  });

  it('accounts for 2x lab weight crossing below threshold even when 1x lecture would be safe', () => {
    // 8/10 = 80%. Missing 1x lecture => 8/11 = 72.7% (<75%),Wait: 9/11 = 81.8% -> missing 2x lab: 9/13 = 69.2% < 75%!
    const subject = buildSubjectWithCounts(9, 2, {
      // 9/11 = 81.8%
      professorStrictness: 'Low',
      attendanceMethod: 'roll_call',
    });

    const lectureDecision = evaluateBunkDecision(subject, { classType: 'lecture' }); // 9/12 = 75% (Safe!)
    const labDecision = evaluateBunkDecision(subject, { classType: 'lab' }); // 9/13 = 69.2% (Forbidden!)

    expect(lectureDecision.safeToBunk).toBe(true);
    expect(labDecision.safeToBunk).toBe(false);
    expect(labDecision.verdict).toBe('DO_NOT_BUNK');
  });

  it('returns SAFE_TO_BUNK with high score when comfortable buffer and low risk', () => {
    const comfortable = buildSubjectWithCounts(12, 1, {
      // 92.3%, buffer = 3
      professorStrictness: 'Low',
      importance: 'Low',
      attendanceMethod: 'roll_call',
      hasUpcomingTest: false,
    });

    const result = evaluateBunkDecision(comfortable);
    expect(result.safeToBunk).toBe(true);
    expect(result.verdict).toBe('SAFE_TO_BUNK');
    expect(result.safetyScore).toBeGreaterThanOrEqual(70);
    expect(result.currentBuffer).toBe(3);
  });

  it('penalizes thin buffer + biometric + strict prof + upcoming test', () => {
    // 9/11 = 81.8% (buffer = 1). 9/12 = 75% >= 75%, so Tier 2 factors evaluate risk:
    // base 55 - 18(biometric) - 15(high strict) - 12(high imp) - 22(test) => clamped 10 -> DO_NOT_BUNK
    const riskyWithOneBuffer = buildSubjectWithCounts(9, 2, {
      professorStrictness: 'High',
      importance: 'High',
      attendanceMethod: 'biometric',
      hasUpcomingTest: true,
    });

    const result = evaluateBunkDecision(riskyWithOneBuffer, { classType: 'lecture' });
    expect(result.currentBuffer).toBe(1);
    expect(result.safetyScore).toBeLessThan(45);
    expect(result.verdict).toBe('DO_NOT_BUNK');
    expect(result.safeToBunk).toBe(false);
  });
});
