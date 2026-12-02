import { z } from 'zod';

export const ETHIOPIAN_MONTHS = [
  'መስከረም',
  'ጥቅምት',
  'ኅዳር',
  'ታኅሣሥ',
  'ጥር',
  'የካቲት',
  'መጋቢት',
  'ሚያዝያ',
  'ግንቦት',
  'ሰኔ',
  'ሐምሌ',
  'ነሐሴ',
  'ጳጉሜ',
] as const;

export function getEthiopianMonthName(month: number): string {
  return ETHIOPIAN_MONTHS[month - 1] ?? String(month);
}

export function toEthiopianDate(date: Date): { year: number; month: number; day: number } {
  const gy = date.getFullYear();
  const gm = date.getMonth() + 1;
  const gd = date.getDate();
  const a = Math.floor((14 - gm) / 12);
  const y = gy + 4800 - a;
  const m = gm + 12 * a - 3;
  const jdn =
    gd +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;
  const r = (((jdn - 1723856) % 1461) + 1461) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const ethYear = 4 * Math.floor((jdn - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460);
  const ethMonth = Math.floor(n / 30) + 1;
  const ethDay = (n % 30) + 1;
  return { year: ethYear, month: ethMonth, day: ethDay };
}

export const STUDENT_CATEGORIES = [
  'active_students',
  'handed_over',
  'received',
  'returned_students',
  'dropped_out',
  'newly_registered',
  'remaining',
  'khatm',
  'qaida',
] as const;

export type StudentCategory = (typeof STUDENT_CATEGORIES)[number];

export interface StudentEntry {
  name: string;
  phone: string;
  reason?: string;
}

export type StudentsMap = Record<StudentCategory, StudentEntry[]>;

const nonNegCount = z.number().int().min(0).max(100000);
const shortText = z.string().trim().max(200);
const longText = z.string().trim().max(5000);

const studentEntrySchema = z.object({
  name: z.string().trim().max(200),
  phone: z.string().trim().max(30),
  reason: z.string().trim().max(1000).optional(),
});

const studentArraySchema = z.array(studentEntrySchema).max(200).default([]);

export const studentsMapSchema = z.object({
  active_students: studentArraySchema,
  handed_over: studentArraySchema,
  received: studentArraySchema,
  returned_students: studentArraySchema,
  dropped_out: studentArraySchema,
  newly_registered: studentArraySchema,
  remaining: studentArraySchema,
  khatm: studentArraySchema,
  qaida: studentArraySchema,
});

export function emptyStudentsMap(): StudentsMap {
  return {
    active_students: [],
    handed_over: [],
    received: [],
    returned_students: [],
    dropped_out: [],
    newly_registered: [],
    remaining: [],
    khatm: [],
    qaida: [],
  };
}

export function cleanStudentsMap(raw: unknown): StudentsMap {
  const parsed = studentsMapSchema.safeParse(raw);
  const base = parsed.success ? parsed.data : emptyStudentsMap();
  const cleaned = emptyStudentsMap();
  for (const key of STUDENT_CATEGORIES) {
    cleaned[key] = base[key]
      .filter((s) => s.name !== '' || s.phone !== '' || (s.reason ?? '') !== '')
      .map((s) => (s.reason ? { name: s.name, phone: s.phone, reason: s.reason } : { name: s.name, phone: s.phone }));
  }
  return cleaned;
}

export const reportTypeSchema = z.enum(['supervisor', 'operator']).default('supervisor');
export type ReportType = z.infer<typeof reportTypeSchema>;

export const REPORT_TYPE_LABELS: Record<ReportType, { am: string; en: string }> = {
  supervisor: { am: 'መምህር / ተቆጣጣሪ', en: 'Staff & Supervisor' },
  operator: { am: 'ኦፕሬተር', en: 'Operator' },
};

export const reportFormSchema = z.object({
  reportType: reportTypeSchema,
  staffName: shortText.min(1, 'ስም ያስፈልጋል · Staff name is required'),
  staffRole: shortText,
  reportMonth: z.number().int().min(1, 'ወር ይምረጡ · Invalid month').max(13, 'ወር ይምረጡ · Invalid month'),
  reportYear: z
    .number()
    .int()
    .min(1900, 'ዓ.ም ትክክል አይደለም (1900–2200) · Invalid Ethiopian year')
    .max(2200, 'ዓ.ም ትክክል አይደለም (1900–2200) · Invalid Ethiopian year'),
  submissionDate: z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/, 'ቀን ትክክል አይደለም · Invalid submission date'),
  activeStudents: nonNegCount,
  shift1Students: nonNegCount,
  shift2Students: nonNegCount,
  handedOver: nonNegCount,
  received: nonNegCount,
  returnedStudents: nonNegCount,
  droppedOut: nonNegCount,
  targetQuota: nonNegCount,
  newlyRegistered: nonNegCount,
  remaining: nonNegCount,
  movementNotes: longText,
  khatmCount: nonNegCount,
  khatmNames: longText,
  qaidaCount: nonNegCount,
  qaidaNames: longText,
  challenges: longText,
  solutions: longText,
  reflection: longText,
  students: studentsMapSchema.transform(cleanStudentsMap),
});

export type ReportFormValues = z.infer<typeof reportFormSchema>;
export type ReportStatus = 'draft' | 'submitted' | 'approved';

export interface MonthlyReport extends ReportFormValues {
  id: string;
  userId: string;
  status: ReportStatus;
  feedback: string;
  reviewedBy: string;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SectionAField {
  key: keyof Pick<
    ReportFormValues,
    | 'activeStudents'
    | 'handedOver'
    | 'received'
    | 'returnedStudents'
    | 'droppedOut'
    | 'targetQuota'
    | 'newlyRegistered'
    | 'remaining'
  >;
  studentCategory?: StudentCategory;
  no: number;
  label: { am: string; en: string };
}

export const SECTION_A_FIELDS: SectionAField[] = [
  {
    key: 'activeStudents',
    studentCategory: 'active_students',
    no: 1,
    label: { am: 'በዚህ ወር የነበሩ ተማሪዎች', en: 'Active students this month' },
  },
  {
    key: 'handedOver',
    studentCategory: 'handed_over',
    no: 3,
    label: { am: 'ለተቆጣጣሪ ያስረከብኳቸው ተማሪዎች', en: 'Handed over to another supervisor' },
  },
  {
    key: 'received',
    studentCategory: 'received',
    no: 4,
    label: { am: 'ከተቆጣጣሪ የተቀበልኳቸው ተማሪዎች', en: 'Received from another supervisor' },
  },
  {
    key: 'returnedStudents',
    studentCategory: 'returned_students',
    no: 5,
    label: { am: 'የተመለሱ ተማሪዎች', en: 'Returned students' },
  },
  {
    key: 'droppedOut',
    studentCategory: 'dropped_out',
    no: 6,
    label: { am: 'ያቋረጡ ተማሪዎች', en: 'Dropped out students' },
  },
  {
    key: 'targetQuota',
    no: 7,
    label: { am: 'ከማዕከሉ የተሰጠኝ ቁጥር', en: 'Target / quota from the center' },
  },
  {
    key: 'newlyRegistered',
    studentCategory: 'newly_registered',
    no: 8,
    label: { am: 'ያስመዘገብኳቸው ተማሪዎች', en: 'Newly registered by me' },
  },
  {
    key: 'remaining',
    studentCategory: 'remaining',
    no: 9,
    label: { am: 'በኔ ኃላፊነት የሚቀሩ ተማሪዎች', en: 'Remaining under my responsibility' },
  },
];

export const SECTION_C_FIELDS: Array<{
  key: 'challenges' | 'solutions' | 'reflection';
  no: number;
  label: { am: string; en: string };
}> = [
  { key: 'challenges', no: 12, label: { am: 'ያጋጠሙ ችግሮች', en: 'Challenges encountered' } },
  { key: 'solutions', no: 13, label: { am: 'የወሰድኳቸው መፍትሄዎች', en: 'Solutions taken' } },
  { key: 'reflection', no: 14, label: { am: 'የግል ሀሳብ', en: 'Personal reflection / suggestions' } },
];

export const STATUS_LABELS: Record<ReportStatus, { am: string; en: string }> = {
  draft: { am: 'ረቂቅ', en: 'Draft' },
  submitted: { am: 'ለአድሚን ተልኳል', en: 'Sent to Admin' },
  approved: { am: 'ጸድቋል', en: 'Approved' },
};

export function createInitialReport(
  date: Date,
  staffName: string,
  staffRole: string,
  reportType: ReportType = 'supervisor',
): ReportFormValues {
  const eth = toEthiopianDate(date);
  return {
    reportType,
    staffName: staffName.slice(0, 200),
    staffRole: (staffRole || (reportType === 'operator' ? 'ኦፕሬተር · Operator' : '')).slice(0, 200),
    reportMonth: eth.month,
    reportYear: eth.year,
    submissionDate: date.toISOString().slice(0, 10),
    activeStudents: 0,
    shift1Students: 0,
    shift2Students: 0,
    handedOver: 0,
    received: 0,
    returnedStudents: 0,
    droppedOut: 0,
    targetQuota: 0,
    newlyRegistered: 0,
    remaining: 0,
    movementNotes: '',
    khatmCount: 0,
    khatmNames: '',
    qaidaCount: 0,
    qaidaNames: '',
    challenges: '',
    solutions: '',
    reflection: '',
    students: emptyStudentsMap(),
  };
}

export function computeShiftTotal(r: Pick<ReportFormValues, 'shift1Students' | 'shift2Students'>): number {
  return r.shift1Students + r.shift2Students;
}

export function computeSuggestedRemaining(
  r: Pick<
    ReportFormValues,
    'activeStudents' | 'received' | 'returnedStudents' | 'newlyRegistered' | 'handedOver' | 'droppedOut'
  >,
): number {
  const raw = r.activeStudents + r.received + r.returnedStudents + r.newlyRegistered - r.handedOver - r.droppedOut;
  return Math.max(0, raw);
}

export interface AdminTotals {
  reports: number;
  active: number;
  khatm: number;
  qaida: number;
  returned: number;
  dropped: number;
  remaining: number;
  received: number;
  registered: number;
}

export function computeAdminTotals(reports: MonthlyReport[]): AdminTotals {
  return reports.reduce<AdminTotals>(
    (acc, r) => ({
      reports: acc.reports + 1,
      active: acc.active + r.activeStudents,
      khatm: acc.khatm + r.khatmCount,
      qaida: acc.qaida + r.qaidaCount,
      returned: acc.returned + r.returnedStudents,
      dropped: acc.dropped + r.droppedOut,
      remaining: acc.remaining + r.remaining,
      received: acc.received + r.received,
      registered: acc.registered + r.newlyRegistered,
    }),
    {
      reports: 0,
      active: 0,
      khatm: 0,
      qaida: 0,
      returned: 0,
      dropped: 0,
      remaining: 0,
      received: 0,
      registered: 0,
    },
  );
}

function formatStudentListForCsv(entries: StudentEntry[]): string {
  return entries
    .map((s) => {
      const base = s.phone === '' ? s.name : `${s.name} (${s.phone})`;
      return s.reason && s.reason !== '' ? `${base} — የማቋረጥ ምክንያት: ${s.reason}` : base;
    })
    .join('; ');
}

function csvCell(val: string | number): string {
  const str = String(val);
  return /[",\n\r]/u.test(str) ? `"${str.replaceAll('"', '""')}"` : str;
}

export function reportsToCsv(reports: MonthlyReport[]): string {
  const headers = [
    'የሪፖርት አይነት / Type',
    'ወር / Month',
    'ዓ.ም / Year',
    'ስም / Name',
    'ሚና / Role',
    'የቀረበበት ቀን / Submitted',
    'ሁኔታ / Status',
    'በዚህ ወር የነበሩ / Active',
    'ፈረቃ 1 / Shift 1',
    'ፈረቃ 2 / Shift 2',
    'ድምር ፈረቃ / Shift total',
    'ያስረከብኳቸው / Handed over',
    'የተቀበልኳቸው / Received',
    'የተመለሱ / Returned',
    'ያቋረጡ / Dropped',
    'ከማዕከሉ የተሰጠ / Quota',
    'ያስመዘገብኳቸው / Registered',
    'የሚቀሩ / Remaining',
    'ያኸተሙ / Khatm',
    'ቃኢዳ የጨረሱ / Qaida',
    'ያጋጠሙ ችግሮች / Challenges',
    'መፍትሄዎች / Solutions',
    'የግል ሀሳብ / Reflection',
    'አስተያየት / Feedback',
    ...STUDENT_CATEGORIES.map((cat) => `ተማሪዎች / Students: ${cat}`),
  ];

  const rows = reports.map((r) =>
    [
      `${REPORT_TYPE_LABELS[r.reportType].am} (${REPORT_TYPE_LABELS[r.reportType].en})`,
      getEthiopianMonthName(r.reportMonth),
      r.reportYear,
      r.staffName,
      r.staffRole,
      r.submissionDate,
      r.status,
      r.activeStudents,
      r.shift1Students,
      r.shift2Students,
      computeShiftTotal(r),
      r.handedOver,
      r.received,
      r.returnedStudents,
      r.droppedOut,
      r.targetQuota,
      r.newlyRegistered,
      r.remaining,
      r.khatmCount,
      r.qaidaCount,
      r.challenges,
      r.solutions,
      r.reflection,
      r.feedback,
      ...STUDENT_CATEGORIES.map((cat) => formatStudentListForCsv(r.students[cat] ?? [])),
    ]
      .map(csvCell)
      .join(','),
  );

  return `\uFEFF${[headers.map(csvCell).join(','), ...rows].join('\r\n')}`;
}
