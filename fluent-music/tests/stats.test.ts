import { describe, expect, it } from 'vitest';
import { computeStats } from '../src/lib/stats';
import { track } from './helpers';

const DAY = 86_400_000;
const NOW = new Date(2026, 9, 25, 15, 0, 0).getTime();

describe('computeStats', () => {
  const a = track({ id: 'a', artist: 'A1' });
  const b = track({ id: 'b', artist: 'B1' });
  const byId = { a, b };
  const listens = [
    { id: 'a', at: NOW - 1000, sec: 200 },
    { id: 'a', at: NOW - DAY, sec: 200 },
    { id: 'b', at: NOW - 10 * DAY, sec: 100 },
    { id: 'gone', at: NOW - 1000, sec: 500 },
  ];
  it('counts only songs that still exist and respects the range', () => {
    const w = computeStats(listens, byId, 'week', NOW);
    expect(w.count).toBe(2);
    expect(w.seconds).toBe(400);
    expect(w.tracks[0]).toMatchObject({ n: 2 });
    expect(computeStats(listens, byId, 'day', NOW).count).toBe(1);
    expect(computeStats(listens, byId, 'month', NOW).count).toBe(3);
    expect(computeStats(listens, byId, 'year', NOW).artists.map((x) => x.name)).toEqual(['A1', 'B1']);
  });
  it('buckets: 24 hours, 7 days, 30 days, 12 months - each sums to the count', () => {
    const lens = { day: 24, week: 7, month: 30, year: 12 } as const;
    for (const r of ['day', 'week', 'month', 'year'] as const) {
      const s = computeStats(listens, byId, r, NOW);
      expect(s.series).toHaveLength(lens[r]);
      expect(s.series.reduce((x, p) => x + p.n, 0)).toBe(s.count);
    }
    const w = computeStats(listens, byId, 'week', NOW).series;
    expect(w[6].n).toBe(1); // today
    expect(w[5].n).toBe(1); // yesterday
    expect(computeStats(listens, byId, 'day', NOW).series[14].n).toBe(1); // 14:59 falls in the 14:00 bucket
  });
  it('adds streaks, hours, unique songs and the previous-period comparison', () => {
    const w = computeStats(listens, byId, 'week', NOW);
    expect(w.uniqueTracks).toBe(1);
    expect(w.activeDays).toBe(2);
    expect(w.streak).toBe(2); // today + yesterday
    expect(w.bestStreak).toBe(2);
    expect(w.hours.reduce((x, y) => x + y, 0)).toBe(2);
    expect(w.weekdays.reduce((x, y) => x + y, 0)).toBe(2);
    expect(w.prevCount).toBe(1); // the song heard 10 days ago falls in the previous 7 days
    expect(computeStats(listens, byId, 'day', NOW).prevCount).toBe(1); // yesterday
  });
});
