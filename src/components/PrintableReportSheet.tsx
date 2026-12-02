import { Fragment } from 'react';
import {
  computeShiftTotal,
  getEthiopianMonthName,
  SECTION_A_FIELDS,
  SECTION_C_FIELDS,
  STATUS_LABELS,
  type MonthlyReport,
  type StudentEntry,
} from '../lib/reportSchema';

function MetaCell({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border-b border-[#ECE8DF] py-2.5">
      <div className="text-xs text-[#5B6B65]">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-[#172822]">
        {value === '' ? '—' : value}
      </div>
    </div>
  );
}

function LegacyNamesList({ text }: { text: string }) {
  const lines = text
    .split(/\r?\n/u)
    .map((l) => l.trim())
    .filter((l) => l !== '');
  if (lines.length === 0) return null;
  return (
    <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-sm text-[#172822]">
      {lines.map((line, i) => (
        <li key={`${line}-${i}`}>{line}</li>
      ))}
    </ol>
  );
}

function StudentRosterTable({ students }: { students: StudentEntry[] }) {
  if (students.length === 0) return null;
  return (
    <table className="mt-1.5 mb-2 w-full border-collapse text-xs">
      <thead>
        <tr className="text-left text-[#5B6B65]">
          <th className="w-8 py-1 font-normal">#</th>
          <th className="py-1 font-normal">ስም · Name</th>
          <th className="py-1 text-right font-normal">ስልክ · Phone</th>
        </tr>
      </thead>
      <tbody>
        {students.map((student, idx) => (
          <tr key={`${student.name}-${idx}`} className="border-t border-dashed border-[#E3DFD6]">
            <td className="py-1.5 font-mono tabular-nums text-[#5B6B65]">{idx + 1}</td>
            <td className="py-1.5 text-[#172822]">
              <span>{student.name || '—'}</span>
              {student.reason && student.reason !== '' ? (
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[#5B6B65]">
                  የማቋረጥ ምክንያት: {student.reason}
                </p>
              ) : null}
            </td>
            <td className="py-1.5 text-right font-mono tabular-nums text-[#172822]">
              {student.phone || '—'}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PrintableReportSheet({ report }: { report: MonthlyReport }) {
  const statusLabel = STATUS_LABELS[report.status];
  const shiftTotal = computeShiftTotal(report);
  const isOperator = report.reportType === 'operator';

  if (isOperator) {
    return (
      <article className="print-sheet rounded-xl border border-[#E3DFD6] bg-white p-6 text-[#172822] sm:p-10">
        <header className="border-b-2 border-[#1E5643] pb-4 text-center">
          <h1 className="font-serif text-2xl font-bold text-[#172822]">የኦፕሬተር ወርሃዊ ሪፖርት</h1>
          <p className="mt-0.5 text-sm text-[#5B6B65]">Operator Monthly Report</p>
          <p className="mt-2 text-xs font-medium text-[#5B6B65]">
            {statusLabel.am} · {statusLabel.en}
          </p>
        </header>

        <div className="mt-4 grid grid-cols-2 gap-x-6 sm:grid-cols-5">
          <MetaCell label="ወር / Month" value={getEthiopianMonthName(report.reportMonth)} />
          <MetaCell label="ዓ.ም / Year (E.C.)" value={report.reportYear} />
          <MetaCell label="ስም / Operator" value={report.staffName} />
          <MetaCell label="ሚና / Role" value={report.staffRole || 'ኦፕሬተር · Operator'} />
          <MetaCell label="የቀረበበት ቀን / Date" value={report.submissionDate} />
        </div>

        <h2 className="mt-8 font-serif text-lg font-bold text-[#172822]">
          ሀ. የተማሪዎች ቅበላ እና ምዝገባ
        </h2>
        <table className="mt-2 w-full border-collapse text-sm">
          <tbody>
            <tr className="border-b border-[#E3DFD6]">
              <td className="w-8 py-2.5 font-mono text-xs tabular-nums text-[#5B6B65]">1</td>
              <td className="py-2.5">
                ከማእከሉ የተቀበልኩት <span className="text-[#5B6B65]">· Received from the center</span>
              </td>
              <td className="py-2.5 text-right font-mono font-semibold tabular-nums">
                {report.received}
              </td>
            </tr>
            {report.students.received.length > 0 ? (
              <tr className="border-b border-[#E3DFD6]">
                <td />
                <td colSpan={2} className="pb-2">
                  <StudentRosterTable students={report.students.received} />
                </td>
              </tr>
            ) : null}

            <tr className="border-b border-[#E3DFD6]">
              <td className="w-8 py-2.5 font-mono text-xs tabular-nums text-[#5B6B65]">2</td>
              <td className="py-2.5">
                ያስመዘገብኩት <span className="text-[#5B6B65]">· Newly registered by me</span>
              </td>
              <td className="py-2.5 text-right font-mono font-semibold tabular-nums">
                {report.newlyRegistered}
              </td>
            </tr>
            {report.students.newly_registered.length > 0 ? (
              <tr className="border-b border-[#E3DFD6]">
                <td />
                <td colSpan={2} className="pb-2">
                  <StudentRosterTable students={report.students.newly_registered} />
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>

        <h2 className="mt-8 font-serif text-lg font-bold text-[#172822]">
          ለ. የተማሪዎች ስም እና ቁጥር · Student names &amp; phone numbers
        </h2>
        {report.students.active_students.length > 0 ? (
          <div className="mt-2">
            <StudentRosterTable students={report.students.active_students} />
          </div>
        ) : (
          <p className="mt-2 text-sm text-[#5B6B65]">—</p>
        )}

        <h2 className="mt-8 font-serif text-lg font-bold text-[#172822]">
          ሐ. ችግሮች እና መፍትሄዎች
        </h2>
        <div className="mt-3 space-y-4">
          <div>
            <p className="text-sm font-semibold">
              4. ያጋጠሙኝ ችግሮች{' '}
              <span className="font-normal text-[#5B6B65]">· Challenges encountered</span>
            </p>
            <p className="mt-1 min-h-8 whitespace-pre-wrap border-b border-dashed border-[#D8D3C8] pb-2 text-sm text-[#172822]">
              {report.challenges === '' ? '—' : report.challenges}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold">
              5. የወሰድኩት መፍትሄ{' '}
              <span className="font-normal text-[#5B6B65]">· Solutions taken</span>
            </p>
            <p className="mt-1 min-h-8 whitespace-pre-wrap border-b border-dashed border-[#D8D3C8] pb-2 text-sm text-[#172822]">
              {report.solutions === '' ? '—' : report.solutions}
            </p>
          </div>
        </div>

        {report.feedback !== '' ? (
          <div className="mt-8 rounded-lg border border-[#E3DFD6] bg-[#FAF8F4] p-4">
            <p className="text-sm font-semibold text-[#172822]">
              የገምጋሚ አስተያየት · Reviewer feedback
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-[#172822]">{report.feedback}</p>
          </div>
        ) : null}

        <footer className="mt-14 grid grid-cols-2 gap-10 text-xs text-[#5B6B65]">
          <div className="border-t border-[#172822] pt-2">
            ያዘጋጀው ፊርማ · Prepared by signature
          </div>
          <div className="border-t border-[#172822] pt-2">
            ያጸደቀው ፊርማ · Approved by signature
          </div>
        </footer>
      </article>
    );
  }

  return (
    <article className="print-sheet rounded-xl border border-[#E3DFD6] bg-white p-6 text-[#172822] sm:p-10">
      <header className="border-b-2 border-[#1E5643] pb-4 text-center">
        <h1 className="font-serif text-2xl font-bold text-[#172822]">ወርሃዊ ሪፖርት ማቅረቢያ ቅጽ</h1>
        <p className="mt-0.5 text-sm text-[#5B6B65]">Monthly Staff &amp; Supervisor Report</p>
        <p className="mt-2 text-xs font-medium text-[#5B6B65]">
          {statusLabel.am} · {statusLabel.en}
        </p>
      </header>

      <div className="mt-4 grid grid-cols-2 gap-x-6 sm:grid-cols-5">
        <MetaCell label="ወር / Month" value={getEthiopianMonthName(report.reportMonth)} />
        <MetaCell label="ዓ.ም / Year (E.C.)" value={report.reportYear} />
        <MetaCell label="ስም / Name" value={report.staffName} />
        <MetaCell label="ሚና / Role" value={report.staffRole} />
        <MetaCell label="የቀረበበት ቀን / Date" value={report.submissionDate} />
      </div>

      {/* Section A */}
      <h2 className="mt-8 font-serif text-lg font-bold text-[#172822]">
        ሀ. የተማሪዎች ብዛት እና እንቅስቃሴ
      </h2>
      <table className="mt-2 w-full border-collapse text-sm">
        <tbody>
          {SECTION_A_FIELDS.slice(0, 1).map((field) => {
            const roster = field.studentCategory ? report.students[field.studentCategory] : [];
            return (
              <Fragment key={field.key}>
                <tr className="border-b border-[#E3DFD6]">
                  <td className="w-8 py-2.5 font-mono text-xs tabular-nums text-[#5B6B65]">
                    {field.no}
                  </td>
                  <td className="py-2.5">
                    {field.label.am}{' '}
                    <span className="text-[#5B6B65]">· {field.label.en}</span>
                  </td>
                  <td className="py-2.5 text-right font-mono font-semibold tabular-nums">
                    {report[field.key]}
                  </td>
                </tr>
                {roster.length > 0 ? (
                  <tr className="border-b border-[#E3DFD6]">
                    <td />
                    <td colSpan={2} className="pb-2">
                      <StudentRosterTable students={roster} />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}

          <tr className="border-b border-[#E3DFD6]">
            <td className="w-8 py-2.5 font-mono text-xs tabular-nums text-[#5B6B65]">2</td>
            <td className="py-2.5">
              በ2ቱ ፈረቃ ያሉኝ ተማሪዎች{' '}
              <span className="font-mono text-xs tabular-nums text-[#5B6B65]">
                · ፈረቃ 1: {report.shift1Students} · ፈረቃ 2: {report.shift2Students}
              </span>
            </td>
            <td className="py-2.5 text-right font-mono font-semibold tabular-nums">
              {shiftTotal}
            </td>
          </tr>

          {SECTION_A_FIELDS.slice(1).map((field) => {
            const roster = field.studentCategory ? report.students[field.studentCategory] : [];
            return (
              <Fragment key={field.key}>
                <tr className="border-b border-[#E3DFD6]">
                  <td className="w-8 py-2.5 font-mono text-xs tabular-nums text-[#5B6B65]">
                    {field.no}
                  </td>
                  <td className="py-2.5">
                    {field.label.am}{' '}
                    <span className="text-[#5B6B65]">· {field.label.en}</span>
                  </td>
                  <td className="py-2.5 text-right font-mono font-semibold tabular-nums">
                    {report[field.key]}
                  </td>
                </tr>
                {roster.length > 0 ? (
                  <tr className="border-b border-[#E3DFD6]">
                    <td />
                    <td colSpan={2} className="pb-2">
                      <StudentRosterTable students={roster} />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>

      {report.movementNotes !== '' ? (
        <p className="mt-3 whitespace-pre-wrap text-sm text-[#172822]">
          <span className="font-semibold">ማስታወሻ · Notes: </span>
          {report.movementNotes}
        </p>
      ) : null}

      {/* Section B */}
      <h2 className="mt-8 font-serif text-lg font-bold text-[#172822]">ለ. የትምህርት ደረጃ ማጠናቀቂያ</h2>
      <div className="mt-3 grid gap-6 sm:grid-cols-2 print:grid-cols-2">
        <div>
          <p className="text-sm font-semibold">
            10. ያኸተሙ ተማሪዎች · Khatm —{' '}
            <span className="font-mono tabular-nums text-[#1E5643]">{report.khatmCount}</span>
          </p>
          <StudentRosterTable students={report.students.khatm} />
          <LegacyNamesList text={report.khatmNames} />
          {report.students.khatm.length === 0 && report.khatmNames === '' ? (
            <p className="mt-1 text-xs text-[#5B6B65]">—</p>
          ) : null}
        </div>
        <div>
          <p className="text-sm font-semibold">
            11. ቃኢዳ የጨረሱ ተማሪዎች · Qaida —{' '}
            <span className="font-mono tabular-nums text-[#1E5643]">{report.qaidaCount}</span>
          </p>
          <StudentRosterTable students={report.students.qaida} />
          <LegacyNamesList text={report.qaidaNames} />
          {report.students.qaida.length === 0 && report.qaidaNames === '' ? (
            <p className="mt-1 text-xs text-[#5B6B65]">—</p>
          ) : null}
        </div>
      </div>

      {/* Section C */}
      <h2 className="mt-8 font-serif text-lg font-bold text-[#172822]">ሐ. ዝርዝር መግለጫዎች</h2>
      <div className="mt-3 space-y-4">
        {SECTION_C_FIELDS.map((field) => (
          <div key={field.key}>
            <p className="text-sm font-semibold">
              {field.no}. {field.label.am}{' '}
              <span className="font-normal text-[#5B6B65]">· {field.label.en}</span>
            </p>
            <p className="mt-1 min-h-8 whitespace-pre-wrap border-b border-dashed border-[#D8D3C8] pb-2 text-sm text-[#172822]">
              {report[field.key] === '' ? '—' : report[field.key]}
            </p>
          </div>
        ))}
      </div>

      {report.feedback !== '' ? (
        <div className="mt-8 rounded-lg border border-[#E3DFD6] bg-[#FAF8F4] p-4">
          <p className="text-sm font-semibold text-[#172822]">
            የገምጋሚ አስተያየት · Reviewer feedback
          </p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-[#172822]">{report.feedback}</p>
        </div>
      ) : null}

      <footer className="mt-14 grid grid-cols-2 gap-10 text-xs text-[#5B6B65]">
        <div className="border-t border-[#172822] pt-2">
          ያዘጋጀው ፊርማ · Prepared by signature
        </div>
        <div className="border-t border-[#172822] pt-2">
          ያጸደቀው ፊርማ · Approved by signature
        </div>
      </footer>
    </article>
  );
}
