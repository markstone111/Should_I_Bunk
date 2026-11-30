import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { WidgetSyncService } from '@/utils/WidgetSyncService';
import { ClassCommanderWidget } from './ClassCommanderWidget';
import { QuickGlanceWidget } from './QuickGlanceWidget';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const { widgetInfo, widgetAction, clickAction, clickActionData, renderWidget } = props;

  let snapshot = await WidgetSyncService.getSnapshot();

  if (widgetAction === 'WIDGET_CLICK') {
    if (clickAction === 'MARK_ATTENDED' && clickActionData?.slotId) {
      snapshot = await WidgetSyncService.markAttendanceFromWidget(
        clickActionData.slotId as string,
        'present'
      );
    } else if (clickAction === 'MARK_BUNKED' && clickActionData?.slotId) {
      snapshot = await WidgetSyncService.markAttendanceFromWidget(
        clickActionData.slotId as string,
        'absent'
      );
    }
  }

  const finalSnapshot = snapshot || {
    lastUpdated: new Date().toISOString(),
    dateFormatted: 'Today',
    overallPercentage: 0,
    totalSafeBunks: 0,
    dangerSubjectsCount: 0,
    totalTodayClasses: 0,
    markedTodayClasses: 0,
    activeClass: null,
    upcomingClasses: [],
    isAllCompleted: false,
  };

  switch (widgetInfo.widgetName) {
    case 'ClassCommander':
      renderWidget(<ClassCommanderWidget snapshot={finalSnapshot} />);
      break;
    case 'QuickGlance':
      renderWidget(<QuickGlanceWidget snapshot={finalSnapshot} />);
      break;
    default:
      renderWidget(<ClassCommanderWidget snapshot={finalSnapshot} />);
      break;
  }
}
