const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export type DateOrder = 'same' | 'forward' | 'backward';

export interface InclusionOptions {
  includeStart: boolean;
  includeEnd: boolean;
}

export interface HolidayParseResult {
  dates: string[];
  invalid: string[];
}

export interface DateDifferenceInput extends InclusionOptions {
  startDate: string;
  endDate: string;
  holidaysText?: string;
}

export interface DateDifferenceResult {
  valid: boolean;
  error?: string;
  startDate: string;
  endDate: string;
  order: DateOrder;
  rawDays: number;
  naturalDays: number;
  weeks: number;
  remainingDaysAfterWeeks: number;
  workdays: number;
  weekendDays: number;
  excludedHolidayWeekdays: number;
  holidayDates: string[];
  invalidHolidayInputs: string[];
  includedStartDate: string;
  includedEndDate: string;
  summary: string;
}

export interface CountdownInput extends InclusionOptions {
  today: string;
  targetDate: string;
  eventName?: string;
  holidaysText?: string;
}

export interface CountdownResult extends DateDifferenceResult {
  eventName: string;
  tense: 'today' | 'future' | 'past';
}

export interface DateTimeDifferenceInput {
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
}

export interface DateTimeDifferenceResult {
  valid: boolean;
  error?: string;
  signedMinutes: number;
  absoluteMinutes: number;
  days: number;
  hours: number;
  minutes: number;
  summary: string;
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateText: string, amount: number): string {
  const date = parseIsoDate(dateText);
  if (!date) {
    return '';
  }
  date.setDate(date.getDate() + amount);
  return toIsoDate(date);
}

export function parseIsoDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

export function formatChineseDate(dateText: string): string {
  const date = parseIsoDate(dateText);
  if (!date) {
    return dateText;
  }
  return `${dateText} ${WEEKDAY_NAMES[date.getDay()]}`;
}

export function parseHolidayText(text = ''): HolidayParseResult {
  const tokens = text
    .split(/[\s,，;；、]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  const dates = new Set<string>();
  const invalid: string[] = [];

  for (const token of tokens) {
    if (parseIsoDate(token)) {
      dates.add(token);
    } else {
      invalid.push(token);
    }
  }

  return {
    dates: [...dates].sort(),
    invalid
  };
}

export function calculateDateDifference(input: DateDifferenceInput): DateDifferenceResult {
  const start = parseIsoDate(input.startDate);
  const end = parseIsoDate(input.endDate);

  if (!start || !end) {
    return emptyDateResult(input, '请选择有效的开始日期和结束日期。');
  }

  const signedDays = Math.round((stripTime(end).getTime() - stripTime(start).getTime()) / DAY_MS);
  const order: DateOrder = signedDays === 0 ? 'same' : signedDays > 0 ? 'forward' : 'backward';
  const from = signedDays <= 0 ? input.endDate : input.startDate;
  const to = signedDays <= 0 ? input.startDate : input.endDate;
  const includeFrom = signedDays <= 0 ? input.includeEnd : input.includeStart;
  const includeTo = signedDays <= 0 ? input.includeStart : input.includeEnd;
  const range = buildIncludedRange(from, to, includeFrom, includeTo);
  const holidays = parseHolidayText(input.holidaysText);
  const holidaySet = new Set(holidays.dates);

  let workdays = 0;
  let weekendDays = 0;
  let excludedHolidayWeekdays = 0;

  for (const dateText of range) {
    const date = parseIsoDate(dateText);
    if (!date) {
      continue;
    }
    const weekend = isWeekend(date);
    const holiday = holidaySet.has(dateText);
    if (weekend) {
      weekendDays += 1;
    } else if (holiday) {
      excludedHolidayWeekdays += 1;
    } else {
      workdays += 1;
    }
  }

  const naturalDays = range.length;
  const weeks = Math.floor(naturalDays / 7);
  const remainingDaysAfterWeeks = naturalDays % 7;
  const rawDays = Math.abs(signedDays);
  const includedStartDate = range[0] ?? '';
  const includedEndDate = range[range.length - 1] ?? '';
  const summary = buildDateSummary({
    startDate: input.startDate,
    endDate: input.endDate,
    order,
    rawDays,
    naturalDays,
    workdays,
    includeStart: input.includeStart,
    includeEnd: input.includeEnd
  });

  return {
    valid: true,
    startDate: input.startDate,
    endDate: input.endDate,
    order,
    rawDays,
    naturalDays,
    weeks,
    remainingDaysAfterWeeks,
    workdays,
    weekendDays,
    excludedHolidayWeekdays,
    holidayDates: holidays.dates,
    invalidHolidayInputs: holidays.invalid,
    includedStartDate,
    includedEndDate,
    summary
  };
}

export function calculateCountdown(input: CountdownInput): CountdownResult {
  const eventName = input.eventName?.trim() || '目标日期';
  const result = calculateDateDifference({
    startDate: input.today,
    endDate: input.targetDate,
    includeStart: input.includeStart,
    includeEnd: input.includeEnd,
    holidaysText: input.holidaysText
  });

  const tense: CountdownResult['tense'] =
    result.order === 'same' ? 'today' : result.order === 'forward' ? 'future' : 'past';
  const directionText = tense === 'today' ? '就在今天' : tense === 'future' ? '还有' : '已经过去';
  const summary =
    tense === 'today'
      ? `${eventName}就在今天。`
      : `${eventName}${directionText} ${result.naturalDays} 天，按当前规则计算工作日为 ${result.workdays} 天。`;

  return {
    ...result,
    eventName,
    tense,
    summary
  };
}

export function calculateDateTimeDifference(input: DateTimeDifferenceInput): DateTimeDifferenceResult {
  const start = parseDateTime(input.startDate, input.startTime);
  const end = parseDateTime(input.endDate, input.endTime);

  if (!start || !end) {
    return {
      valid: false,
      error: '请选择有效的开始日期、开始时间、结束日期和结束时间。',
      signedMinutes: 0,
      absoluteMinutes: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      summary: ''
    };
  }

  const signedMinutes = Math.round((end.getTime() - start.getTime()) / (60 * 1000));
  const absoluteMinutes = Math.abs(signedMinutes);
  const days = Math.floor(absoluteMinutes / (24 * 60));
  const hours = Math.floor((absoluteMinutes % (24 * 60)) / 60);
  const minutes = absoluteMinutes % 60;
  const direction = signedMinutes === 0 ? '刚好相同' : signedMinutes > 0 ? '相差' : '结束时间早于开始时间，相差';

  return {
    valid: true,
    signedMinutes,
    absoluteMinutes,
    days,
    hours,
    minutes,
    summary: `${direction} ${days} 天 ${hours} 小时 ${minutes} 分钟。`
  };
}

export function buildPlainTextReport(
  diff: DateDifferenceResult,
  countdown: CountdownResult,
  timeDiff: DateTimeDifferenceResult
): string {
  const lines = [
    '日期天数计算器结果',
    '',
    `两个日期：${formatChineseDate(diff.startDate)} 到 ${formatChineseDate(diff.endDate)}`,
    `自然日：${diff.naturalDays} 天`,
    `原始间隔：${diff.rawDays} 天`,
    `工作日：${diff.workdays} 天`,
    `周末：${diff.weekendDays} 天`,
    `已排除节假日工作日：${diff.excludedHolidayWeekdays} 天`,
    '',
    `倒计时：${countdown.summary}`,
    '',
    `精确时间差：${timeDiff.valid ? timeDiff.summary : timeDiff.error}`
  ];

  if (diff.invalidHolidayInputs.length > 0) {
    lines.push('', `未识别的节假日输入：${diff.invalidHolidayInputs.join('、')}`);
  }

  return lines.join('\n');
}

function emptyDateResult(input: Pick<DateDifferenceInput, 'startDate' | 'endDate'>, error: string): DateDifferenceResult {
  return {
    valid: false,
    error,
    startDate: input.startDate,
    endDate: input.endDate,
    order: 'same',
    rawDays: 0,
    naturalDays: 0,
    weeks: 0,
    remainingDaysAfterWeeks: 0,
    workdays: 0,
    weekendDays: 0,
    excludedHolidayWeekdays: 0,
    holidayDates: [],
    invalidHolidayInputs: [],
    includedStartDate: '',
    includedEndDate: '',
    summary: ''
  };
}

function stripTime(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseDateTime(dateText: string, timeText: string): Date | null {
  const date = parseIsoDate(dateText);
  if (!date || !/^\d{2}:\d{2}$/.test(timeText)) {
    return null;
  }
  const [hours, minutes] = timeText.split(':').map(Number);
  if (hours > 23 || minutes > 59) {
    return null;
  }
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes);
}

function buildIncludedRange(from: string, to: string, includeFrom: boolean, includeTo: boolean): string[] {
  const start = parseIsoDate(from);
  const end = parseIsoDate(to);
  if (!start || !end) {
    return [];
  }

  const result: string[] = [];
  let cursor = stripTime(start);
  const last = stripTime(end);

  while (cursor.getTime() <= last.getTime()) {
    const dateText = toIsoDate(cursor);
    const isFirst = dateText === from;
    const isLast = dateText === to;
    if ((!isFirst || includeFrom) && (!isLast || includeTo)) {
      result.push(dateText);
    }
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
  }

  return result;
}

function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

function buildDateSummary(input: {
  startDate: string;
  endDate: string;
  order: DateOrder;
  rawDays: number;
  naturalDays: number;
  workdays: number;
  includeStart: boolean;
  includeEnd: boolean;
}): string {
  const includeText = `${input.includeStart ? '包含' : '不包含'}开始日，${input.includeEnd ? '包含' : '不包含'}结束日`;
  if (input.order === 'same') {
    return `两个日期是同一天；按“${includeText}”规则，自然日为 ${input.naturalDays} 天。`;
  }
  const direction = input.order === 'forward' ? '相差' : '结束日期早于开始日期，反向相差';
  return `${formatChineseDate(input.startDate)} 到 ${formatChineseDate(input.endDate)} ${direction} ${input.rawDays} 天；按“${includeText}”规则计为 ${input.naturalDays} 个自然日，工作日为 ${input.workdays} 天。`;
}
