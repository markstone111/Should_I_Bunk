import {
  simulateBunkLadder,
  simulateRecoveryLadder,
  simulateSemesterForecast,
} from '@/utils/simulationEngine';
import { Subject } from '@/types/attendance';

function makeSimSubject(attended: number, total: number, targetPercentage = 75): Subject {
  return {
    id: 'sim-1',
    name: 'Operating Systems',
    targetPercentage,
    importance: 'Medium',
    professorStrictness: 'Medium',
    attendanceMethod: 'roll_call',
    hasUpcomingTest: false,
    attendanceRecords: [],
    totalClasses: total,
    attendedClasses: attended,
  };
}

describe('simulationEngine - ladders and semester forecasts', () => {
  it('simulates monotonic percentage decline across consecutive bunks', () => {
    const subject = makeSimSubject(9, 10, 75);
    const ladder = simulateBunkLadder(subject, 5);

    expect(ladder).toHaveLength(6); // 0..5
    expect(ladder[0].projectedPercentage).toBe(90);
    expect(ladder[0].status).toBe('safe');
    expect(ladder[2].projectedPercentage).toBe(75);
    expect(ladder[2].status).toBe('safe');
    expect(ladder[3].projectedPercentage).toBe(69.2); // 9/13
    expect(ladder[3].status).toBe('danger');
    expect(ladder[5].projectedPercentage).toBe(60); // 9/15
    expect(ladder[5].status).toBe('danger');

    // Verify warning band (target - 5 <= pct < target, e.g. 15/21 = 71.4%)
    const borderlineSubject = makeSimSubject(15, 20, 75);
    const borderlineLadder = simulateBunkLadder(borderlineSubject, 2);
    expect(borderlineLadder[1].projectedPercentage).toBe(71.4);
    expect(borderlineLadder[1].status).toBe('warning');
    expect(borderlineLadder[2].projectedPercentage).toBe(68.2);
    expect(borderlineLadder[2].status).toBe('danger');
  });

  it('simulates monotonic recovery until target threshold is reached', () => {
    const deficit = makeSimSubject(5, 10, 75); // 50%
    const recovery = simulateRecoveryLadder(deficit, 12);

    expect(recovery).toHaveLength(13);
    expect(recovery[0].isTargetReached).toBe(false);
    // Need C = ceil((7.5 - 5)/0.25) = 10 consecutive classes => 15/20 = 75%
    expect(recovery[9].isTargetReached).toBe(false);
    expect(recovery[10].projectedPercentage).toBe(75);
    expect(recovery[10].isTargetReached).toBe(true);
    expect(recovery[12].projectedPercentage).toBeGreaterThan(75);
  });

  it('computes accurate end-of-semester forecast bounds and remaining bunk allowance', () => {
    const subject = makeSimSubject(15, 20, 75); // 75% now, 20 remaining => total 40, need 30 attended => max 5 bunks
    const forecast = simulateSemesterForecast(subject, 20, 3);

    expect(forecast.bestCasePercentage).toBe(87.5); // 35/40
    expect(forecast.plannedCasePercentage).toBe(80); // 32/40
    expect(forecast.worstCasePercentage).toBe(37.5); // 15/40
    expect(forecast.maxBunksAllowedInRemaining).toBe(5);
    expect(forecast.canAchieveTarget).toBe(true);
  });

  it('flags canAchieveTarget as false when mathematically unreachable', () => {
    const deepDeficit = makeSimSubject(2, 20, 75); // With 2 remaining: max 4/22 = 18.2% < 75%
    const forecast = simulateSemesterForecast(deepDeficit, 2, 0);
    expect(forecast.canAchieveTarget).toBe(false);
    expect(forecast.maxBunksAllowedInRemaining).toBe(0);
  });
});
