const memoryStorage = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => memoryStorage.get(key) ?? null),
    setItem: jest.fn(async (key: string, val: string) => {
      memoryStorage.set(key, val);
    }),
    removeItem: jest.fn(async (key: string) => {
      memoryStorage.delete(key);
    }),
  },
}));

const mockRequestWidgetUpdate = jest.fn(async () => undefined);

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

jest.mock('react-native-android-widget', () => ({
  requestWidgetUpdate: mockRequestWidgetUpdate,
}));

jest.mock('@/widgets/ClassCommanderWidget', () => ({
  ClassCommanderWidget: jest.fn(({ snapshot }) => ({ name: 'ClassCommander', snapshot })),
}));

jest.mock('@/widgets/QuickGlanceWidget', () => ({
  QuickGlanceWidget: jest.fn(({ snapshot }) => ({ name: 'QuickGlance', snapshot })),
}));

import { WidgetSyncService } from '@/utils/WidgetSyncService';
import { Subject, TimetableSlot, TodayClassItem, OverallStats } from '@/types/attendance';
import { calculateSubjectStats } from '@/utils/attendanceCalculator';

describe('WidgetSyncService - snapshot & multi-slot 1-to-1 binding', () => {
  beforeEach(() => {
    memoryStorage.clear();
    jest.clearAllMocks();
    jest.useFakeTimers();
    // Monday 2026-11-23 at 09:30 local time
    jest.setSystemTime(new Date('2026-11-23T09:30:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const baseSubject: Subject = {
    id: 'sub-se',
    name: 'Software Engineering',
    code: 'SE301',
    color: '#3B82F6',
    targetPercentage: 75,
    importance: 'Medium',
    professorStrictness: 'Medium',
    attendanceMethod: 'roll_call',
    hasUpcomingTest: false,
    attendanceRecords: [
      {
        id: 'old-1',
        date: '2026-11-20',
        slotIndex: 0,
        type: 'lecture',
        weight: 1,
        status: 'present',
      },
      {
        id: 'old-2',
        date: '2026-11-21',
        slotIndex: 0,
        type: 'lecture',
        weight: 1,
        status: 'present',
      },
      {
        id: 'old-3',
        date: '2026-11-22',
        slotIndex: 0,
        type: 'lecture',
        weight: 1,
        status: 'present',
      },
    ],
  };

  const todayOfWeek = new Date('2026-11-23T09:30:00.000Z').getDay() || 7;

  const morningSlot: TimetableSlot = {
    id: 'slot-morning',
    subjectId: 'sub-se',
    dayOfWeek: todayOfWeek,
    startTime: '09:00',
    endTime: '10:00',
    type: 'lecture',
    room: 'LH-1',
  };

  const afternoonSlot: TimetableSlot = {
    id: 'slot-afternoon',
    subjectId: 'sub-se',
    dayOfWeek: todayOfWeek,
    startTime: '14:00',
    endTime: '15:00',
    type: 'lab',
    room: 'Lab-2',
  };

  it('builds snapshot identifying next unmarked activeClass and upcoming queue', () => {
    const stats = calculateSubjectStats(baseSubject);
    const todayClasses: TodayClassItem[] = [
      { slot: morningSlot, subject: baseSubject, stats },
      { slot: afternoonSlot, subject: baseSubject, stats },
    ];
    const overall: OverallStats = {
      totalSubjects: 1,
      totalClasses: 3,
      attendedClasses: 3,
      overallPercentage: 100,
      safeSubjectsCount: 1,
      dangerSubjectsCount: 0,
      warningSubjectsCount: 0,
      totalSafeBunksAvailable: 1,
    };

    const snapshot = WidgetSyncService.buildSnapshot(todayClasses, overall);
    expect(snapshot.totalTodayClasses).toBe(2);
    expect(snapshot.markedTodayClasses).toBe(0);
    expect(snapshot.isAllCompleted).toBe(false);
    expect(snapshot.activeClass?.slotId).toBe('slot-morning');
    expect(snapshot.upcomingClasses.map((u) => u.slotId)).toEqual(['slot-afternoon']);
  });

  it('marks only the targeted slot when two slots of the same subject exist on the same day', async () => {
    const initialAppState = {
      subjects: [JSON.parse(JSON.stringify(baseSubject))],
      timetableSlots: [morningSlot, afternoonSlot],
    };
    memoryStorage.set('shouldIBunkData', JSON.stringify(initialAppState));

    // Mark morning class as present from headless widget
    const afterMorning = await WidgetSyncService.markAttendanceFromWidget(
      'slot-morning',
      'present'
    );

    expect(afterMorning).not.toBeNull();
    expect(afterMorning?.markedTodayClasses).toBe(1);
    expect(afterMorning?.isAllCompleted).toBe(false);
    // Afternoon slot MUST remain unmarked and become the active next class!
    expect(afterMorning?.activeClass?.slotId).toBe('slot-afternoon');
    expect(afterMorning?.activeClass?.status).toBe('unmarked');
    expect(mockRequestWidgetUpdate).toHaveBeenCalledTimes(2);

    // Mark afternoon lab slot as absent independently
    const afterAfternoon = await WidgetSyncService.markAttendanceFromWidget(
      'slot-afternoon',
      'absent'
    );

    expect(afterAfternoon?.markedTodayClasses).toBe(2);
    expect(afterAfternoon?.isAllCompleted).toBe(true);

    // Verify persisted records kept distinct 1-to-1 timetableSlotId entries
    const savedState = JSON.parse(memoryStorage.get('shouldIBunkData')!);
    const todayStr = new Date().toISOString().split('T')[0];
    const todayRecords = savedState.subjects[0].attendanceRecords.filter(
      (r: { date: string }) => r.date === todayStr
    );
    expect(todayRecords).toHaveLength(2);
    expect(
      todayRecords.find((r: { timetableSlotId?: string }) => r.timetableSlotId === 'slot-morning')
        ?.status
    ).toBe('present');
    expect(
      todayRecords.find((r: { timetableSlotId?: string }) => r.timetableSlotId === 'slot-afternoon')
        ?.status
    ).toBe('absent');
  });

  it('returns null safely when storage is empty', async () => {
    const result = await WidgetSyncService.markAttendanceFromWidget('non-existent', 'present');
    expect(result).toBeNull();
  });
});
