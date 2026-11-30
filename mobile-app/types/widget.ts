// mobile-app/types/widget.ts

import { AttendanceStatus, ClassType } from './attendance';

export interface WidgetClassItem {
  slotId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  color: string;
  startTime: string;
  endTime: string;
  room?: string;
  type: ClassType;
  weight: number;
  safeBunks: number;
  classesToAttend: number;
  status: AttendanceStatus | 'unmarked';
  isOngoing: boolean;
}

export interface WidgetSnapshotData {
  lastUpdated: string; // ISO string
  dateFormatted: string; // e.g. "Wed, 21 Nov"
  overallPercentage: number;
  totalSafeBunks: number;
  dangerSubjectsCount: number;
  totalTodayClasses: number;
  markedTodayClasses: number;
  activeClass: WidgetClassItem | null; // Next upcoming or ongoing class
  upcomingClasses: WidgetClassItem[]; // Next 1-2 queued classes
  isAllCompleted: boolean;
}

export type WidgetClickAction = 'MARK_ATTENDED' | 'MARK_BUNKED' | 'MARK_CANCELLED' | 'OPEN_APP';

export interface WidgetActionPayload {
  action: WidgetClickAction;
  slotId?: string;
  subjectId?: string;
}
