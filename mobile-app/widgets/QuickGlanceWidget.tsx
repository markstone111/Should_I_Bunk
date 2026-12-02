import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { WidgetSnapshotData } from '@/types/widget';

interface QuickGlanceWidgetProps {
  snapshot: WidgetSnapshotData;
}

export function QuickGlanceWidget({ snapshot }: QuickGlanceWidgetProps) {
  const { activeClass, isAllCompleted, totalTodayClasses } = snapshot;

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#0F172A',
        borderRadius: 16,
        padding: 10,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
      clickAction="OPEN_APP"
    >
      {/* Top Header */}
      <FlexWidget
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: 'match_parent',
        }}
      >
        <TextWidget
          text="NEXT CLASS"
          style={{
            color: '#38BDF8',
            fontSize: 9,
            fontWeight: 'bold',
            letterSpacing: 0.5,
          }}
        />
        <TextWidget
          text={`${snapshot.overallPercentage.toFixed(0)}% `}
          style={{
            color: snapshot.overallPercentage >= 75 ? '#34D399' : '#F87171',
            fontSize: 10,
            fontWeight: 'bold',
          }}
        />
      </FlexWidget>

      {/* Main Body */}
      {totalTodayClasses === 0 ? (
        <FlexWidget
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <TextWidget
            text="No Classes Today"
            style={{
              color: '#F8FAFC',
              fontSize: 12,
              fontWeight: 'bold',
              textAlign: 'center',
            }}
          />
          <TextWidget
            text="Day Off"
            style={{
              color: '#64748B',
              fontSize: 10,
              textAlign: 'center',
            }}
          />
        </FlexWidget>
      ) : isAllCompleted || !activeClass ? (
        <FlexWidget
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <TextWidget
            text="All Done Today"
            style={{
              color: '#34D399',
              fontSize: 12,
              fontWeight: 'bold',
              textAlign: 'center',
            }}
          />
          <TextWidget
            text={`${snapshot.totalSafeBunks} safe bunks left `}
            style={{
              color: '#94A3B8',
              fontSize: 9,
              textAlign: 'center',
            }}
          />
        </FlexWidget>
      ) : (
        <FlexWidget
          style={{
            flex: 1,
            justifyContent: 'center',
            flexDirection: 'column',
          }}
        >
          <TextWidget
            text={`${activeClass.startTime} - ${activeClass.endTime} `}
            style={{
              color: '#60A5FA',
              fontSize: 10,
              fontWeight: 'bold',
            }}
          />
          <TextWidget
            text={`${activeClass.subjectName} `}
            style={{
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 'bold',
            }}
            truncate="END"
            maxLines={1}
          />
          <TextWidget
            text={
              activeClass.safeBunks > 0
                ? `+${activeClass.safeBunks} Safe Bunks `
                : activeClass.safeBunks === 0
                  ? 'Borderline Buffer '
                  : `Need ${activeClass.classesToAttend} classes `
            }
            style={{
              color:
                activeClass.safeBunks > 0
                  ? '#34D399'
                  : activeClass.safeBunks === 0
                    ? '#FBBF24'
                    : '#F87171',
              fontSize: 10,
              fontWeight: 'bold',
            }}
          />
        </FlexWidget>
      )}

      {/* Action Row */}
      {activeClass && activeClass.status === 'unmarked' ? (
        <FlexWidget
          style={{
            flexDirection: 'row',
            width: 'match_parent',
            justifyContent: 'space-between',
          }}
        >
          <FlexWidget
            style={{
              backgroundColor: '#2563EB',
              borderRadius: 6,
              paddingVertical: 4,
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 4,
            }}
            clickAction="MARK_ATTENDED"
            clickActionData={{ slotId: activeClass.slotId }}
          >
            <TextWidget
              text="Attend"
              style={{
                color: '#FFFFFF',
                fontSize: 10,
                fontWeight: 'bold',
              }}
            />
          </FlexWidget>
          <FlexWidget
            style={{
              backgroundColor: '#334155',
              borderRadius: 6,
              paddingVertical: 4,
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            clickAction="MARK_BUNKED"
            clickActionData={{ slotId: activeClass.slotId }}
          >
            <TextWidget
              text="Bunk"
              style={{
                color: '#F87171',
                fontSize: 10,
                fontWeight: 'bold',
              }}
            />
          </FlexWidget>
        </FlexWidget>
      ) : activeClass ? (
        <FlexWidget
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            width: 'match_parent',
          }}
        >
          <TextWidget
            text={`Marked: ${activeClass.status.toUpperCase()} `}
            style={{
              color: activeClass.status === 'present' ? '#34D399' : '#F87171',
              fontSize: 9,
              fontWeight: 'bold',
            }}
          />
        </FlexWidget>
      ) : (
        <FlexWidget
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            width: 'match_parent',
          }}
        >
          <TextWidget
            text="Tap to Open "
            style={{
              color: '#64748B',
              fontSize: 9,
            }}
          />
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
