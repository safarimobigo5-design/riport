import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  cleanStudentsMap,
  computeShiftTotal,
  computeSuggestedRemaining,
  ETHIOPIAN_MONTHS,
  reportFormSchema,
  SECTION_A_FIELDS,
  SECTION_C_FIELDS,
  type ReportFormValues,
  type StudentCategory,
  type StudentEntry,
} from '../lib/reportSchema';
import { useToast } from './ToastContext';

interface ReportFormProps {
  initial: ReportFormValues;
  busy: boolean;
  submitError?: string | null;
  onSave: (values: ReportFormValues, submit: boolean) => Promise<void> | void;
  onCancel?: () => void;
}

function BilingualLabel({ am, en }: { am: string; en: string }) {
  return (
    <span className="flex flex-col">
      <span className="text-sm font-medium text-[#172822]">{am}</span>
      <span className="text-xs text-[#5B6B65]">{en}</span>
    </span>
  );
}

function StudentRosterEditor({
  label,
  students,
  onChange,
  showReason = false,
}: {
  label: string;
  students: StudentEntry[];
  onChange: (next: StudentEntry[]) => void;
  showReason?: boolean;
}) {
  function updateItem(idx: number, patch: Partial<StudentEntry>) {
    onChange(students.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  return (
    <div className="mt-2.5 space-y-2 sm:pl-9">
      {students.map((student, idx) => (
        <div key={idx} className="grid grid-cols-[minmax(0,1fr)_minmax(0,9.5rem)_auto] gap-2">
          <input
            type="text"
            aria-label={`${label} — ስም · Name ${idx + 1}`}
            placeholder="የተማሪ ስም · Student name"
            maxLength={200}
            value={student.name}
            onChange={(e) => updateItem(idx, { name: e.target.value })}
            className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white px-3 text-sm text-[#172822] placeholder:text-[#8A9791] focus:border-[#1E5643] focus:outline-none"
          />
          <input
            type="tel"
            inputMode="tel"
            aria-label={`${label} — ስልክ · Phone ${idx + 1}`}
            placeholder="ስልክ · Phone"
            maxLength={30}
            value={student.phone}
            onChange={(e) => updateItem(idx, { phone: e.target.value })}
            className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white px-3 text-sm tabular-nums text-[#172822] placeholder:text-[#8A9791] focus:border-[#1E5643] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onChange(students.filter((_, i) => i !== idx))}
            aria-label={`ሰርዝ · Remove ${idx + 1}`}
            className="grid size-9 place-items-center rounded-md border border-transparent text-[#5B6B65] transition-colors hover:border-[#E3DFD6] hover:bg-[#F4F1EA] hover:text-[#991B1B]"
          >
            <Trash2 className="size-4" />
          </button>
          {showReason ? (
            <textarea
              aria-label={`${label} — የማቋረጥ ምክንያት ${idx + 1}`}
              placeholder="የማቋረጥ ምክንያት · Reason for dropping out"
              rows={2}
              maxLength={1000}
              value={student.reason ?? ''}
              onChange={(e) => updateItem(idx, { reason: e.target.value })}
              className="col-span-2 w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#172822] placeholder:text-[#8A9791] focus:border-[#1E5643] focus:outline-none"
            />
          ) : null}
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange([...students, { name: '', phone: '' }])}
        className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D3C8] bg-white px-3 py-1.5 text-xs font-medium text-[#172822] transition-colors hover:bg-[#F4F1EA] whitespace-nowrap shrink-0"
      >
        <Plus className="size-3.5" />
        <span>ተማሪ ጨምር · Add student</span>
      </button>
    </div>
  );
}

export function ReportForm({ initial, busy, submitError, onSave, onCancel }: ReportFormProps) {
  const toast = useToast();
  const [validationError, setValidationError] = useState<string | null>(null);
  const [form, setForm] = useState<ReportFormValues>(() => ({
    ...initial,
    students: cleanStudentsMap(initial.students),
  }));

  function setInt(field: keyof ReportFormValues, raw: string) {
    const num = raw === '' ? 0 : Math.max(0, Math.floor(Number(raw)));
    setForm((prev) => ({ ...prev, [field]: Number.isFinite(num) ? num : 0 }));
  }

  function setText(field: keyof ReportFormValues, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function setStudentList(category: StudentCategory, next: StudentEntry[]) {
    setForm((prev) => ({
      ...prev,
      students: {
        ...prev.students,
        [category]: next,
      },
    }));
  }

  function setReportType(nextType: 'supervisor' | 'operator') {
    setForm((prev) => {
      let nextRole = prev.staffRole;
      if (nextType === 'operator' && (!nextRole || nextRole.includes('መምህር') || nextRole.includes('ተቆጣጣሪ'))) {
        nextRole = 'ኦፕሬተር · Operator';
      } else if (nextType === 'supervisor' && nextRole === 'ኦፕሬተር · Operator') {
        nextRole = 'ተቆጣጣሪ · Supervisor';
      }
      return {
        ...prev,
        reportType: nextType,
        staffRole: nextRole,
      };
    });
  }

  function handleAction(submit: boolean) {
    setValidationError(null);
    const parsed = reportFormSchema.safeParse(form);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const msg = issue?.message ?? 'እባክዎ ቅጹን ያረጋግጡ · Please check the form';
      setValidationError(msg);
      toast.error(msg);
      if (issue?.path[0] === 'staffName') {
        const el = document.getElementById('staff-name');
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el?.focus();
      }
      return;
    }
    void onSave(parsed.data, submit);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    handleAction(true);
  }

  const suggestedRemaining = computeSuggestedRemaining(form);
  const shiftTotal = computeShiftTotal(form);
  const isOperator = form.reportType === 'operator';

  const renderNumberInput = (field: keyof ReportFormValues, id: string) => (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={0}
      max={100000}
      placeholder="0"
      value={form[field] === 0 ? '' : String(form[field])}
      onChange={(e) => setInt(field, e.target.value)}
      className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white px-3 text-right font-mono text-sm font-semibold tabular-nums text-[#172822] placeholder:text-[#8A9791] focus:border-[#1E5643] focus:outline-none sm:w-28"
    />
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {/* Report Type Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3DFD6] bg-white px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-[#172822]">የሪፖርት አይነት · Report type</p>
          <p className="text-xs text-[#5B6B65]">
            Choose between Staff/Supervisor report or Operator report
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#E3DFD6] bg-[#F4F1EA] p-1">
          <button
            type="button"
            onClick={() => setReportType('supervisor')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              !isOperator
                ? 'bg-white text-[#172822] shadow-xs'
                : 'text-[#5B6B65] hover:text-[#172822]'
            }`}
          >
            መምህር / ተቆጣጣሪ · Staff &amp; Supervisor
          </button>
          <button
            type="button"
            onClick={() => setReportType('operator')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              isOperator
                ? 'bg-white text-[#172822] shadow-xs'
                : 'text-[#5B6B65] hover:text-[#172822]'
            }`}
          >
            ኦፕሬተር · Operator
          </button>
        </div>
      </div>

      {/* Section 1: Report Details */}
      <section className="rounded-xl border border-[#E3DFD6] bg-white p-5 sm:p-7">
        <header className="mb-5 flex items-baseline gap-3 border-b border-[#E3DFD6] pb-3.5">
          <span className="font-mono text-sm font-semibold text-[#1E5643]">01.</span>
          <div>
            <h2 className="font-serif text-lg font-bold text-[#172822]">
              {isOperator ? 'የኦፕሬተር ሪፖርት መረጃ' : 'የሪፖርቱ መረጃ'}
            </h2>
            <p className="text-xs text-[#5B6B65]">
              {isOperator
                ? 'Operator report details · Ethiopian Calendar'
                : 'Report details · Ethiopian Calendar'}
            </p>
          </div>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label htmlFor="report-month" className="block">
              <BilingualLabel am="ወር" en="Month (E.C.)" />
            </label>
            <select
              id="report-month"
              value={form.reportMonth}
              onChange={(e) => setInt('reportMonth', e.target.value)}
              className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white px-3 text-sm text-[#172822] focus:border-[#1E5643] focus:outline-none"
            >
              {ETHIOPIAN_MONTHS.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name} ({idx + 1})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-year" className="block">
              <BilingualLabel am="ዓ.ም" en="Year (E.C.)" />
            </label>
            <input
              id="report-year"
              type="number"
              min={1900}
              max={2200}
              value={form.reportYear}
              onChange={(e) => setInt('reportYear', e.target.value)}
              className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white px-3 font-mono text-sm tabular-nums text-[#172822] focus:border-[#1E5643] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="submission-date" className="block">
              <BilingualLabel am="የቀረበበት ቀን" en="Submission date" />
            </label>
            <input
              id="submission-date"
              type="date"
              value={form.submissionDate}
              onChange={(e) => setText('submissionDate', e.target.value)}
              className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white px-3 font-mono text-sm tabular-nums text-[#172822] focus:border-[#1E5643] focus:outline-none"
            />
          </div>

          <div className="hidden lg:block" />

          <div className="space-y-1.5 sm:col-span-1 lg:col-span-2">
            <label htmlFor="staff-name" className="block">
              <BilingualLabel
                am={isOperator ? 'የኦፕሬተር ስም' : 'ሪፖርቱን ያዘጋጀው ስም'}
                en={isOperator ? 'Operator full name' : 'Prepared by (full name)'}
              />
            </label>
            <input
              id="staff-name"
              type="text"
              maxLength={200}
              placeholder="ሙሉ ስም ያስገቡ · Enter full name"
              value={form.staffName}
              onChange={(e) => setText('staffName', e.target.value)}
              className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white px-3 text-sm text-[#172822] placeholder:text-[#8A9791] focus:border-[#1E5643] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-1 lg:col-span-2">
            <label htmlFor="staff-role" className="block">
              <BilingualLabel
                am="ሚና"
                en={isOperator ? 'Role (e.g. ኦፕሬተር / Operator)' : 'Role (e.g. ተቆጣጣሪ / Supervisor)'}
              />
            </label>
            <input
              id="staff-role"
              type="text"
              maxLength={200}
              value={form.staffRole}
              onChange={(e) => setText('staffRole', e.target.value)}
              className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white px-3 text-sm text-[#172822] focus:border-[#1E5643] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {isOperator ? (
        <>
          {/* Operator Section 2: Counts & Student Directory */}
          <section className="rounded-xl border border-[#E3DFD6] bg-white p-5 sm:p-7">
            <header className="mb-4 flex items-baseline gap-3 border-b border-[#E3DFD6] pb-3.5">
              <span className="font-mono text-sm font-semibold text-[#1E5643]">02.</span>
              <div>
                <h2 className="font-serif text-lg font-bold text-[#172822]">
                  የኦፕሬተር ስራ እና የተማሪዎች ዝርዝር
                </h2>
                <p className="text-xs text-[#5B6B65]">
                  Received from center, registered students, and student names &amp; phone numbers
                </p>
              </div>
            </header>

            <div className="divide-y divide-[#ECE8DF]">
              {/* 1. Received from the center */}
              {(() => {
                const list = form.students.received;
                const nonEmpty = list.filter((s) => s.name.trim() !== '' || s.phone.trim() !== '').length;
                return (
                  <div className="py-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="w-6 shrink-0 pt-0.5 font-mono text-xs font-semibold tabular-nums text-[#5B6B65]">
                          01
                        </span>
                        <label htmlFor="op-received" className="min-w-0">
                          <BilingualLabel
                            am="ከማእከሉ የተቀበልኩት"
                            en="Received from the center"
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-2">
                        {nonEmpty > 0 && form.received !== nonEmpty ? (
                          <button
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, received: nonEmpty }))}
                            className="text-xs font-medium text-[#1E5643] underline decoration-[#1E5643]/40 underline-offset-2 whitespace-nowrap"
                          >
                            Sync ({nonEmpty})
                          </button>
                        ) : null}
                        {renderNumberInput('received', 'op-received')}
                      </div>
                    </div>
                    <StudentRosterEditor
                      label="Received from the center"
                      students={list}
                      onChange={(next) => setStudentList('received', next)}
                    />
                  </div>
                );
              })()}

              {/* 2. Newly registered */}
              {(() => {
                const list = form.students.newly_registered;
                const nonEmpty = list.filter((s) => s.name.trim() !== '' || s.phone.trim() !== '').length;
                return (
                  <div className="py-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="w-6 shrink-0 pt-0.5 font-mono text-xs font-semibold tabular-nums text-[#5B6B65]">
                          02
                        </span>
                        <label htmlFor="op-registered" className="min-w-0">
                          <BilingualLabel
                            am="ያስመዘገብኩት"
                            en="Newly registered by me"
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-2">
                        {nonEmpty > 0 && form.newlyRegistered !== nonEmpty ? (
                          <button
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, newlyRegistered: nonEmpty }))}
                            className="text-xs font-medium text-[#1E5643] underline decoration-[#1E5643]/40 underline-offset-2 whitespace-nowrap"
                          >
                            Sync ({nonEmpty})
                          </button>
                        ) : null}
                        {renderNumberInput('newlyRegistered', 'op-registered')}
                      </div>
                    </div>
                    <StudentRosterEditor
                      label="Newly registered"
                      students={list}
                      onChange={(next) => setStudentList('newly_registered', next)}
                    />
                  </div>
                );
              })()}

              {/* 3. Students' names & phone numbers */}
              <div className="py-4">
                <div className="flex items-start gap-3">
                  <span className="w-6 shrink-0 pt-0.5 font-mono text-xs font-semibold tabular-nums text-[#5B6B65]">
                    03
                  </span>
                  <div>
                    <BilingualLabel
                      am="የተማሪዎች ስም እና ቁጥር"
                      en="Student names and phone numbers"
                    />
                  </div>
                </div>
                <StudentRosterEditor
                  label="Student names and phone numbers"
                  students={form.students.active_students}
                  onChange={(next) => setStudentList('active_students', next)}
                />
              </div>
            </div>
          </section>

          {/* Operator Section 3: Challenges & Solutions */}
          <section className="rounded-xl border border-[#E3DFD6] bg-white p-5 sm:p-7">
            <header className="mb-5 flex items-baseline gap-3 border-b border-[#E3DFD6] pb-3.5">
              <span className="font-mono text-sm font-semibold text-[#1E5643]">03.</span>
              <div>
                <h2 className="font-serif text-lg font-bold text-[#172822]">
                  ችግሮች እና መፍትሄዎች
                </h2>
                <p className="text-xs text-[#5B6B65]">Challenges encountered &amp; solutions taken</p>
              </div>
            </header>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-start gap-2.5">
                  <span className="pt-0.5 font-mono text-xs font-semibold tabular-nums text-[#5B6B65]">
                    04.
                  </span>
                  <label htmlFor="op-challenges">
                    <BilingualLabel am="ያጋጠሙኝ ችግሮች" en="Challenges I encountered" />
                  </label>
                </div>
                <textarea
                  id="op-challenges"
                  rows={4}
                  maxLength={5000}
                  value={form.challenges}
                  onChange={(e) => setText('challenges', e.target.value)}
                  className="w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#172822] focus:border-[#1E5643] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-start gap-2.5">
                  <span className="pt-0.5 font-mono text-xs font-semibold tabular-nums text-[#5B6B65]">
                    05.
                  </span>
                  <label htmlFor="op-solutions">
                    <BilingualLabel am="የወሰድኩት መፍትሄ" en="Solutions I took" />
                  </label>
                </div>
                <textarea
                  id="op-solutions"
                  rows={4}
                  maxLength={5000}
                  value={form.solutions}
                  onChange={(e) => setText('solutions', e.target.value)}
                  className="w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#172822] focus:border-[#1E5643] focus:outline-none"
                />
              </div>
            </div>
          </section>
        </>
      ) : (
        <>

      {/* Section A: Student Counts & Movement */}
      <section className="rounded-xl border border-[#E3DFD6] bg-white p-5 sm:p-7">
        <header className="mb-4 flex items-baseline gap-3 border-b border-[#E3DFD6] pb-3.5">
          <span className="font-mono text-sm font-semibold text-[#1E5643]">ሀ.</span>
          <div>
            <h2 className="font-serif text-lg font-bold text-[#172822]">የተማሪዎች ብዛት እና እንቅስቃሴ</h2>
            <p className="text-xs text-[#5B6B65]">Section A — Student counts &amp; movement</p>
          </div>
        </header>

        <div className="divide-y divide-[#ECE8DF]">
          {/* Row 1: Active students */}
          {SECTION_A_FIELDS.slice(0, 1).map((field) => {
            const roster = field.studentCategory ? form.students[field.studentCategory] : [];
            const nonEmptyCount = roster.filter((s) => s.name.trim() !== '' || s.phone.trim() !== '').length;
            return (
              <div key={field.key} className="py-3.5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="w-6 shrink-0 pt-0.5 font-mono text-xs font-semibold tabular-nums text-[#5B6B65]">
                      {String(field.no).padStart(2, '0')}
                    </span>
                    <label htmlFor={field.key} className="min-w-0">
                      <BilingualLabel am={field.label.am} en={field.label.en} />
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    {nonEmptyCount > 0 && form[field.key] !== nonEmptyCount ? (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, [field.key]: nonEmptyCount }))}
                        className="text-xs font-medium text-[#1E5643] underline decoration-[#1E5643]/40 underline-offset-2 hover:decoration-[#1E5643] whitespace-nowrap"
                      >
                        Sync ({nonEmptyCount})
                      </button>
                    ) : null}
                    {renderNumberInput(field.key, field.key)}
                  </div>
                </div>
                {field.studentCategory ? (
                  <StudentRosterEditor
                    label={field.label.en}
                    students={roster}
                    onChange={(next) => setStudentList(field.studentCategory!, next)}
                  />
                ) : null}
              </div>
            );
          })}

          {/* Row 2: Students across both shifts */}
          <div className="py-4">
            <div className="flex items-start gap-3">
              <span className="w-6 shrink-0 pt-0.5 font-mono text-xs font-semibold tabular-nums text-[#5B6B65]">
                02
              </span>
              <BilingualLabel am="በ2ቱ ፈረቃ ያሉኝ ተማሪዎች" en="Students across both shifts" />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3 sm:pl-9">
              <div className="space-y-1">
                <label htmlFor="shift1" className="block text-xs font-medium text-[#5B6B65]">
                  ፈረቃ 1 · Shift 1
                </label>
                {renderNumberInput('shift1Students', 'shift1')}
              </div>
              <div className="space-y-1">
                <label htmlFor="shift2" className="block text-xs font-medium text-[#5B6B65]">
                  ፈረቃ 2 · Shift 2
                </label>
                {renderNumberInput('shift2Students', 'shift2')}
              </div>
              <div className="space-y-1">
                <span className="block text-xs font-medium text-[#5B6B65]">ድምር · Total</span>
                <div className="flex h-9 w-full items-center justify-end rounded-md border border-[#E3DFD6] bg-[#FAF8F4] px-3 font-mono text-sm font-bold tabular-nums text-[#1E5643] sm:w-28">
                  {shiftTotal}
                </div>
              </div>
            </div>
          </div>

          {/* Rows 3..9 */}
          {SECTION_A_FIELDS.slice(1).map((field) => {
            const roster = field.studentCategory ? form.students[field.studentCategory] : [];
            const nonEmptyCount = roster.filter((s) => s.name.trim() !== '' || s.phone.trim() !== '').length;
            const isRemaining = field.key === 'remaining';

            return (
              <div key={field.key} className="py-3.5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="w-6 shrink-0 pt-0.5 font-mono text-xs font-semibold tabular-nums text-[#5B6B65]">
                      {String(field.no).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <label htmlFor={field.key} className="block">
                        <BilingualLabel am={field.label.am} en={field.label.en} />
                      </label>
                      {isRemaining && form.remaining !== suggestedRemaining ? (
                        <div className="mt-1 flex items-center gap-2 text-xs text-[#5B6B65]">
                          <span>Calculated balance: {suggestedRemaining}</span>
                          <button
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, remaining: suggestedRemaining }))}
                            className="font-medium text-[#1E5643] underline decoration-[#1E5643]/40 underline-offset-2 hover:decoration-[#1E5643]"
                          >
                            Apply {suggestedRemaining}
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {nonEmptyCount > 0 && form[field.key] !== nonEmptyCount ? (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, [field.key]: nonEmptyCount }))}
                        className="text-xs font-medium text-[#1E5643] underline decoration-[#1E5643]/40 underline-offset-2 hover:decoration-[#1E5643] whitespace-nowrap"
                      >
                        Sync ({nonEmptyCount})
                      </button>
                    ) : null}
                    {renderNumberInput(field.key, field.key)}
                  </div>
                </div>
                {field.studentCategory ? (
                  <StudentRosterEditor
                    label={field.label.en}
                    students={roster}
                    showReason={field.studentCategory === 'dropped_out'}
                    onChange={(next) => setStudentList(field.studentCategory!, next)}
                  />
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="mt-5 space-y-1.5 border-t border-[#ECE8DF] pt-4">
          <label htmlFor="movement-notes" className="block">
            <BilingualLabel am="የተማሪዎች ስም / ማስታወሻ (አማራጭ)" en="Student names / movement notes (optional)" />
          </label>
          <textarea
            id="movement-notes"
            rows={3}
            maxLength={5000}
            value={form.movementNotes}
            onChange={(e) => setText('movementNotes', e.target.value)}
            className="w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#172822] focus:border-[#1E5643] focus:outline-none"
          />
        </div>
      </section>

      {/* Section B: Completions */}
      <section className="rounded-xl border border-[#E3DFD6] bg-white p-5 sm:p-7">
        <header className="mb-5 flex items-baseline gap-3 border-b border-[#E3DFD6] pb-3.5">
          <span className="font-mono text-sm font-semibold text-[#1E5643]">ለ.</span>
          <div>
            <h2 className="font-serif text-lg font-bold text-[#172822]">የትምህርት ደረጃ ማጠናቀቂያ</h2>
            <p className="text-xs text-[#5B6B65]">Section B — Khatm &amp; Qaida completions</p>
          </div>
        </header>

        <div className="grid gap-8 md:grid-cols-2">
          {(
            [
              {
                no: 10,
                countField: 'khatmCount',
                namesField: 'khatmNames',
                category: 'khatm',
                am: 'ያኸተሙ ተማሪዎች',
                en: 'Completed Quran / Khatm',
              },
              {
                no: 11,
                countField: 'qaidaCount',
                namesField: 'qaidaNames',
                category: 'qaida',
                am: 'ቃኢዳ የጨረሱ ተማሪዎች',
                en: 'Completed Qaida',
              },
            ] as const
          ).map((item) => {
            const list = form.students[item.category];
            const nonEmptyCount = list.filter((s) => s.name.trim() !== '' || s.phone.trim() !== '').length;
            return (
              <div key={item.countField} className="space-y-3 border-t border-[#ECE8DF] pt-4 md:border-t-0 md:pt-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="pt-0.5 font-mono text-xs font-semibold tabular-nums text-[#5B6B65]">
                      {item.no}.
                    </span>
                    <label htmlFor={item.countField}>
                      <BilingualLabel am={item.am} en={item.en} />
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    {nonEmptyCount > 0 && form[item.countField] !== nonEmptyCount ? (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, [item.countField]: nonEmptyCount }))}
                        className="text-xs font-medium text-[#1E5643] underline decoration-[#1E5643]/40 underline-offset-2 whitespace-nowrap"
                      >
                        Sync ({nonEmptyCount})
                      </button>
                    ) : null}
                    {renderNumberInput(item.countField, item.countField)}
                  </div>
                </div>

                <StudentRosterEditor
                  label={item.en}
                  students={list}
                  onChange={(next) => setStudentList(item.category, next)}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Section C: Narrative & Reflection */}
      <section className="rounded-xl border border-[#E3DFD6] bg-white p-5 sm:p-7">
        <header className="mb-5 flex items-baseline gap-3 border-b border-[#E3DFD6] pb-3.5">
          <span className="font-mono text-sm font-semibold text-[#1E5643]">ሐ.</span>
          <div>
            <h2 className="font-serif text-lg font-bold text-[#172822]">ዝርዝር መግለጫዎች</h2>
            <p className="text-xs text-[#5B6B65]">Section C — Narrative &amp; reflection</p>
          </div>
        </header>

        <div className="space-y-5">
          {SECTION_C_FIELDS.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <div className="flex items-start gap-2.5">
                <span className="pt-0.5 font-mono text-xs font-semibold tabular-nums text-[#5B6B65]">
                  {field.no}.
                </span>
                <label htmlFor={field.key}>
                  <BilingualLabel am={field.label.am} en={field.label.en} />
                </label>
              </div>
              <textarea
                id={field.key}
                rows={4}
                maxLength={5000}
                value={form[field.key]}
                onChange={(e) => setText(field.key, e.target.value)}
                className="w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#172822] focus:border-[#1E5643] focus:outline-none"
              />
            </div>
          ))}
        </div>
      </section>
        </>
      )}

      {validationError || submitError ? (
        <div
          role="alert"
          className="rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
        >
          {validationError ?? submitError}
        </div>
      ) : null}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        {onCancel ? (
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-medium text-[#5B6B65] hover:bg-[#EFECE4] hover:text-[#172822] disabled:opacity-50 whitespace-nowrap"
          >
            ተመለስ · Cancel
          </button>
        ) : null}
        <button
          type="button"
          disabled={busy}
          onClick={() => handleAction(false)}
          className="rounded-lg border border-[#D8D3C8] bg-white px-4 py-2 text-sm font-medium text-[#172822] transition-colors hover:bg-[#F4F1EA] disabled:opacity-50 whitespace-nowrap"
        >
          {busy ? 'በማስቀመጥ ላይ…' : 'ረቂቅ አስቀምጥ · Save draft'}
        </button>
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-[#1E5643] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#174334] disabled:opacity-50 whitespace-nowrap"
        >
          {busy ? 'በመላክ ላይ…' : 'አቅርብ (ለአድሚን ላክ) · Submit to Admin'}
        </button>
      </div>
    </form>
  );
}
