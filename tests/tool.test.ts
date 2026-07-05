import { describe, expect, it } from 'vitest';
import {
  addDays,
  calculateCountdown,
  calculateDateDifference,
  calculateDateTimeDifference,
  parseHolidayText
} from '../src/lib/core/tool';

describe('date calculator core', () => {
  it('calculates exclusive start and inclusive end natural days', () => {
    const result = calculateDateDifference({
      startDate: '2026-01-01',
      endDate: '2026-01-03',
      includeStart: false,
      includeEnd: true
    });

    expect(result.valid).toBe(true);
    expect(result.rawDays).toBe(2);
    expect(result.naturalDays).toBe(2);
    expect(result.includedStartDate).toBe('2026-01-02');
    expect(result.includedEndDate).toBe('2026-01-03');
  });

  it('supports including both boundary dates', () => {
    const result = calculateDateDifference({
      startDate: '2026-01-01',
      endDate: '2026-01-03',
      includeStart: true,
      includeEnd: true
    });

    expect(result.naturalDays).toBe(3);
  });

  it('excludes weekends and custom holiday weekdays from workdays', () => {
    const result = calculateDateDifference({
      startDate: '2026-01-01',
      endDate: '2026-01-07',
      includeStart: true,
      includeEnd: true,
      holidaysText: '2026-01-05'
    });

    expect(result.weekendDays).toBe(2);
    expect(result.excludedHolidayWeekdays).toBe(1);
    expect(result.workdays).toBe(4);
  });

  it('handles reverse date ranges with a stable absolute count', () => {
    const result = calculateDateDifference({
      startDate: '2026-02-10',
      endDate: '2026-02-01',
      includeStart: false,
      includeEnd: true
    });

    expect(result.order).toBe('backward');
    expect(result.rawDays).toBe(9);
    expect(result.naturalDays).toBe(9);
  });

  it('parses holiday input and reports invalid tokens', () => {
    const result = parseHolidayText('2026-10-01, bad, 2026-02-30 2026-10-01');

    expect(result.dates).toEqual(['2026-10-01']);
    expect(result.invalid).toEqual(['bad', '2026-02-30']);
  });

  it('calculates countdown direction and event wording', () => {
    const result = calculateCountdown({
      today: '2026-07-01',
      targetDate: '2026-07-10',
      eventName: '考试',
      includeStart: false,
      includeEnd: true
    });

    expect(result.tense).toBe('future');
    expect(result.summary).toContain('考试还有 9 天');
  });

  it('calculates date time difference in days hours and minutes', () => {
    const result = calculateDateTimeDifference({
      startDate: '2026-07-01',
      startTime: '09:30',
      endDate: '2026-07-03',
      endTime: '11:45'
    });

    expect(result.valid).toBe(true);
    expect(result.absoluteMinutes).toBe(3015);
    expect(result.days).toBe(2);
    expect(result.hours).toBe(2);
    expect(result.minutes).toBe(15);
  });

  it('adds days using local calendar dates', () => {
    expect(addDays('2026-02-27', 2)).toBe('2026-03-01');
  });
});
