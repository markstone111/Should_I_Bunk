// mobile-app/utils/WidgetSyncService.ts

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TodayClassItem, OverallStats, AttendanceStatus, Subject, TimetableSlot } from '@/types/attendance';
import { WidgetSnapshotData, WidgetClassItem } from '@/types/widget';
import { calculateSubjectStats, calculateOverallStats } from '@/utils/attendanceCalculator';

const WIDGET_SNAPSHOT_KEY = '@should_i_bunk_widget_snapshot';
const APP_STORAGE_KEY = 'shouldIBunkData';

export class WidgetSyncService {
  /**
   * Constructs a structured, lightweight snapshot from the active state
   */
  static buildSnapshot(
    todayClasses: TodayClassItem[],
    overallStats: OverallStats
  ): WidgetSnapshotData {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const formattedDate = now.toLocaleDateString('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

    const items: WidgetClassItem[] = todayClasses.map((item) => {
      const [startH, startM] = item.slot.startTime.split(':').map((n) => parseInt(n, 10) || 0);
      const [endH, endM] = item.slot.endTime.split(':').map((n) => parseInt(n, 10) || 0);
      const startMin = startH * 60 + startM;
      const endMin = endH * 60 + endM;

      const isOngoing = currentMinutes >= startMin && currentMinutes < endMin;
      const status = item.todayRecord ? item.todayRecord.status : 'unmarked';

      return {
        slotId: item.slot.id,
        subjectId: item.subject.id,
        subjectName: item.subject.name,
        subjectCode: item.subject.code || '',
        color: item.subject.color || '#3B82F6',
        startTime: item.slot.startTime,
        endTime: item.slot.endTime,
        room: item.slot.room,
        type: item.slot.type,
        weight: item.slot.type === 'lab' ? 2 : 1,
        safeBunks: item.stats.safeBunks,
        classesToAttend: item.stats.classesToAttend,
        status,
        isOngoing,
      };
    });

    // Determine the active class:
    // 1. Ongoing class right now
    // 2. Next unmarked class in the future
    // 3. Most recent class
    let activeClass: WidgetClassItem | null = null;
    const ongoing = items.find((i) => i.isOngoing && i.status === 'unmarked');
    if (ongoing) {
      activeClass = ongoing;
    } else {
      const nextUnmarked = items.find((i) => i.status === 'unmarked');
      if (nextUnmarked) {
        activeClass = nextUnmarked;
      } else if (items.length > 0) {
        activeClass = items[items.length - 1]; // All marked, show last one
      }
    }

    // Remaining upcoming classes (excluding the active one)
    const upcomingClasses = items.filter(
      (i) => i.slotId !== activeClass?.slotId && i.status === 'unmarked'
    ).slice(0, 2);

    const markedCount = items.filter((i) => i.status !== 'unmarked').length;
    const isAllCompleted = items.length > 0 && markedCount === items.length;

    return {
      lastUpdated: now.toISOString(),
      dateFormatted: formattedDate,
      overallPercentage: overallStats.overallPercentage,
      totalSafeBunks: overallStats.totalSafeBunksAvailable,
      dangerSubjectsCount: overallStats.dangerSubjectsCount,
      totalTodayClasses: items.length,
      markedTodayClasses: markedCount,
      activeClass,
      upcomingClasses,
      isAllCompleted,
    };
  }

  /**
   * Persists the snapshot to storage
   */
  static async saveSnapshot(snapshot: WidgetSnapshotData): Promise<void> {
    try {
      await AsyncStorage.setItem(WIDGET_SNAPSHOT_KEY, JSON.stringify(snapshot));
    } catch (error) {
      console.warn('WidgetSyncService.saveSnapshot failed:', error);
    }
  }

  /**
   * Retrieves the current snapshot
   */
  static async getSnapshot(): Promise<WidgetSnapshotData | null> {
    try {
      const json = await AsyncStorage.getItem(WIDGET_SNAPSHOT_KEY);
      if (!json) return null;
      return JSON.parse(json) as WidgetSnapshotData;
    } catch {
      return null;
    }
  }

  /**
   * Full synchronization: builds snapshot, persists, and signals native widget update
   */
  static async syncWidgetData(
    todayClasses: TodayClassItem[],
    overallStats: OverallStats
  ): Promise<WidgetSnapshotData> {
    const snapshot = this.buildSnapshot(todayClasses, overallStats);
    await this.saveSnapshot(snapshot);

    if (Platform.OS === 'android') {
      try {
        // Dynamic import to prevent bundler failures on web/iOS
        const { requestWidgetUpdate } = await import('react-native-android-widget');
        const { ClassCommanderWidget } = await import('@/widgets/ClassCommanderWidget');
        const { QuickGlanceWidget } = await import('@/widgets/QuickGlanceWidget');

        await requestWidgetUpdate({
          widgetName: 'ClassCommander',
          renderWidget: () => ClassCommanderWidget({ snapshot }),
        });

        await requestWidgetUpdate({
          widgetName: 'QuickGlance',
          renderWidget: () => QuickGlanceWidget({ snapshot }),
        });
      } catch (e) {
        // Ignored on environments without widget registration
      }
    }

    return snapshot;
  }

  /**
   * Headless action handler: marks attendance for a slot from the Android home screen
   */
  static async markAttendanceFromWidget(
    slotId: string,
    status: AttendanceStatus
  ): Promise<WidgetSnapshotData | null> {
    try {
      const rawData = await AsyncStorage.getItem(APP_STORAGE_KEY);
      if (!rawData) return null;

      const state = JSON.parse(rawData);
      const subjects: Subject[] = state.subjects || [];
      const timetableSlots: TimetableSlot[] = state.timetableSlots || [];

      const slot = timetableSlots.find((s) => s.id === slotId);
      if (!slot) return null;

      const subject = subjects.find((s) => s.id === slot.subjectId);
      if (!subject) return null;

      const todayStr = new Date().toISOString().split('T')[0];
      const records = subject.attendanceRecords || [];

      // Match record by timetableSlotId or startTime
      const existingIndex = records.findIndex(
        (r) =>
          r.date === todayStr &&
          (r.timetableSlotId ? r.timetableSlotId === slot.id : r.timeSlot === slot.startTime)
      );

      if (existingIndex >= 0) {
        records[existingIndex].status = status;
        records[existingIndex].timetableSlotId = slot.id;
      } else {
        const todayRecordsCount = records.filter((r) => r.date === todayStr).length;
        records.push({
          id: `${subject.id}-${todayStr}-${Date.now()}`,
          date: todayStr,
          slotIndex: todayRecordsCount,
          timeSlot: slot.startTime,
          type: slot.type,
          weight: slot.type === 'lab' ? 2 : 1,
          status,
          timetableSlotId: slot.id,
        });
      }

      subject.attendanceRecords = records;

      // Recompute stats
      const updatedSubjects = subjects.map((s) => (s.id === subject.id ? subject : s));
      const overallStats = calculateOverallStats(updatedSubjects);

      // Save back to AsyncStorage
      state.subjects = updatedSubjects;
      await AsyncStorage.setItem(APP_STORAGE_KEY, JSON.stringify(state));

      // Build updated todayClasses
      const today = new Date();
      const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay();
      const todaySlots = timetableSlots
        .filter((s) => s.dayOfWeek === dayOfWeek)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      const updatedTodayClasses: TodayClassItem[] = todaySlots.map((s) => {
        const sub = updatedSubjects.find((x) => x.id === s.subjectId)!;
        const stats = calculateSubjectStats(sub);
        const todayRecord = (sub.attendanceRecords || []).find(
          (r) =>
            r.date === todayStr &&
            (r.timetableSlotId ? r.timetableSlotId === s.id : r.timeSlot === s.startTime)
        );
        return { slot: s, subject: sub, stats, todayRecord };
      });

      // Synchronize and update widget
      return await this.syncWidgetData(updatedTodayClasses, overallStats);
    } catch (error) {
      console.warn('markAttendanceFromWidget failed:', error);
      return null;
    }
  }
}
