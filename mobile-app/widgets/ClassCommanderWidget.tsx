import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { WidgetSnapshotData } from '@/types/widget';

interface ClassCommanderWidgetProps {
  snapshot: WidgetSnapshotData;
}

export function ClassCommanderWidget({ snapshot }: ClassCommanderWidgetProps) {
  const { activeClass, isAllCompleted, totalTodayClasses } = snapshot;

  const isSafe = snapshot.overallPercentage >= 75;
  const statusColor = isSafe ? '#10B981' : '#EF4444';

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#0F172A',
        borderRadius: 16,
        padding: 12,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
      clickAction="OPEN_APP"
    >
      {/* Header Bar */}
      <FlexWidget
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: 'match_parent',
        }}
      >
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextWidget
            text="CLASS COMMANDER"
            style={{
              color: '#38BDF8',
              fontSize: 10,
              fontWeight: 'bold',
              letterSpacing: 0.5,
            }}
          />
          <TextWidget
            text={` • ${snapshot.dateFormatted} `}
            style={{
              color: '#94A3B8',
              fontSize: 10,
              fontWeight: '500',
            }}
          />
        </FlexWidget>

        <FlexWidget
          style={{
            backgroundColor: isSafe ? '#064E3B' : '#7F1D1D',
            borderRadius: 6,
            paddingHorizontal: 6,
            paddingVertical: 2,
          }}
        >
          <TextWidget
            text={`${snapshot.overallPercentage.toFixed(1)}% Overall `}
            style={{
              color: statusColor,
              fontSize: 10,
              fontWeight: 'bold',
            }}
          />
        </FlexWidget>
      </FlexWidget>

      {/* Main Content Area */}
      {totalTodayClasses === 0 ? (
        <FlexWidget
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingVertical: 8,
          }}
        >
          <TextWidget
            text="No Classes Scheduled Today"
            style={{
              color: '#F8FAFC',
              fontSize: 14,
              fontWeight: 'bold',
            }}
          />
          <TextWidget
            text="Enjoy your day off or review upcoming lectures."
            style={{
              color: '#64748B',
              fontSize: 11,
              marginTop: 4,
            }}
          />
        </FlexWidget>
      ) : isAllCompleted || !activeClass ? (
        <FlexWidget
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingVertical: 8,
          }}
        >
          <TextWidget
            text="All Classes Completed Today"
            style={{
              color: '#34D399',
              fontSize: 14,
              fontWeight: 'bold',
            }}
          />
          <TextWidget
            text={`${snapshot.markedTodayClasses} of ${totalTodayClasses} logged • ${snapshot.totalSafeBunks} safe bunks remaining `}
            style={{
              color: '#94A3B8',
              fontSize: 11,
              marginTop: 4,
            }}
          />
        </FlexWidget>
      ) : (
        /* Active Class Card */
        <FlexWidget
          style={{
            flex: 1,
            backgroundColor: '#1E293B',
            borderRadius: 10,
            padding: 8,
            marginVertical: 4,
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {/* Top row: Timing & Safety Status */}
          <FlexWidget
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: 'match_parent',
            }}
          >
            <TextWidget
              text={`${activeClass.startTime} - ${activeClass.endTime} • ${activeClass.type.toUpperCase()} `}
              style={{
                color: '#60A5FA',
                fontSize: 11,
                fontWeight: 'bold',
              }}
            />

            <FlexWidget
              style={{
                backgroundColor:
                  activeClass.safeBunks > 0
                    ? '#064E3B'
                    : activeClass.safeBunks === 0
                      ? '#78350F'
                      : '#7F1D1D',
                borderRadius: 4,
                paddingHorizontal: 5,
                paddingVertical: 1,
              }}
            >
              <TextWidget
                text={
                  activeClass.safeBunks > 0
                    ? `+${activeClass.safeBunks} SAFE BUNKS `
                    : activeClass.safeBunks === 0
                      ? '0 BUFFER (BORDERLINE) '
                      : `NEED ${activeClass.classesToAttend} CLASSES `
                }
                style={{
                  color:
                    activeClass.safeBunks > 0
                      ? '#34D399'
                      : activeClass.safeBunks === 0
                        ? '#FBBF24'
                        : '#F87171',
                  fontSize: 9,
                  fontWeight: 'bold',
                }}
              />
            </FlexWidget>
          </FlexWidget>

          {/* Middle: Subject Name & Room */}
          <FlexWidget style={{ marginVertical: 2 }}>
            <TextWidget
              text={
                activeClass.subjectCode
                  ? `${activeClass.subjectName} (${activeClass.subjectCode}) `
                  : `${activeClass.subjectName} `
              }
              style={{
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 'bold',
              }}
              truncate="END"
              maxLines={1}
            />
            {activeClass.room ? (
              <TextWidget
                text={`Room: ${activeClass.room} `}
                style={{
                  color: '#94A3B8',
                  fontSize: 10,
                }}
              />
            ) : null}
          </FlexWidget>

          {/* Bottom Action Row: 1-Tap Attendance */}
          {activeClass.status === 'unmarked' ? (
            <FlexWidget
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'flex-start',
                marginTop: 2,
              }}
            >
              <FlexWidget
                style={{
                  backgroundColor: '#2563EB',
                  borderRadius: 6,
                  paddingVertical: 4,
                  paddingHorizontal: 12,
                  marginRight: 8,
                }}
                clickAction="MARK_ATTENDED"
                clickActionData={{ slotId: activeClass.slotId }}
              >
                <TextWidget
                  text="Attended"
                  style={{
                    color: '#FFFFFF',
                    fontSize: 11,
                    fontWeight: 'bold',
                  }}
                />
              </FlexWidget>

              <FlexWidget
                style={{
                  backgroundColor: '#334155',
                  borderRadius: 6,
                  paddingVertical: 4,
                  paddingHorizontal: 12,
                }}
                clickAction="MARK_BUNKED"
                clickActionData={{ slotId: activeClass.slotId }}
              >
                <TextWidget
                  text="Bunked"
                  style={{
                    color: '#F87171',
                    fontSize: 11,
                    fontWeight: 'bold',
                  }}
                />
              </FlexWidget>
            </FlexWidget>
          ) : (
            <FlexWidget
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 2,
              }}
            >
              <TextWidget
                text={`Marked: ${activeClass.status.toUpperCase()} `}
                style={{
                  color: activeClass.status === 'present' ? '#34D399' : '#F87171',
                  fontSize: 11,
                  fontWeight: 'bold',
                }}
              />
            </FlexWidget>
          )}
        </FlexWidget>
      )}

      {/* Footer / Upcoming Queue */}
      <FlexWidget
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: 'match_parent',
        }}
      >
        {snapshot.upcomingClasses.length > 0 ? (
          <TextWidget
            text={`Up Next: ${snapshot.upcomingClasses[0].startTime} ${snapshot.upcomingClasses[0].subjectName} `}
            style={{
              color: '#64748B',
              fontSize: 10,
              fontWeight: '500',
            }}
            truncate="END"
            maxLines={1}
          />
        ) : (
          <TextWidget
            text="Should I Bunk? • Attendance Commander "
            style={{
              color: '#475569',
              fontSize: 10,
            }}
          />
        )}
      </FlexWidget>
    </FlexWidget>
  );
}
