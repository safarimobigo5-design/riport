import { useEffect, useMemo, useState } from 'react';
import { FilePlus2, Trash2 } from 'lucide-react';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import {
  getEthiopianMonthName,
  REPORT_TYPE_LABELS,
  STATUS_LABELS,
  type MonthlyReport,
  type ReportStatus,
  type ReportType,
} from '../lib/reportSchema';
import { deleteDraftReport, subscribeMyReports } from '../lib/reportsApi';

interface DashboardPageProps {
  onNavigate: (path: string) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user } = useAuth();
  const toast = useToast();
  const [reports, setReports] = useState<MonthlyReport[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeMyReports(
      user.uid,
      (items) => {
        setReports(items);
        setLoadError(null);
      },
      (err) => {
        setLoadError(err.message);
        setReports([]);
      },
    );
    return () => unsub();
  }, [user]);

  const filtered = useMemo(() => {
    if (!reports) return [];
    return reports.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (typeFilter !== 'all' && r.reportType !== typeFilter) return false;
      return true;
    });
  }, [reports, statusFilter, typeFilter]);

  async function handleDeleteDraft(id: string) {
    setDeletingId(id);
    try {
      await deleteDraftReport(id);
      toast.success('ረቂቁ ተሰርዟል · Draft deleted');
      setConfirmDeleteId(null);
    } catch {
      toast.error('መሰረዝ አልተሳካም · Delete failed');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#172822]">የኔ ሪፖርቶች</h1>
          <p className="text-sm text-[#5B6B65]">My monthly reports</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/reports/new?type=operator')}
            className="inline-flex items-center gap-2 rounded-lg border border-[#1E5643] bg-white px-4 py-2 text-sm font-semibold text-[#1E5643] transition-colors hover:bg-[#F4F1EA] whitespace-nowrap"
          >
            <FilePlus2 className="size-4" />
            <span>የኦፕሬተር ሪፖርት · Operator report</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/reports/new?type=supervisor')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E5643] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#174334] whitespace-nowrap"
          >
            <FilePlus2 className="size-4" />
            <span>አዲስ ሪፖርት · Staff report</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#E3DFD6] bg-[#F4F1EA] p-1">
          {(
            [
              { key: 'all', label: 'ሁሉም · All' },
              { key: 'draft', label: 'ረቂቅ · Draft' },
              { key: 'submitted', label: 'ቀርቧል · Submitted' },
              { key: 'approved', label: 'ጸድቋል · Approved' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.key
                  ? 'bg-white text-[#172822] shadow-xs'
                  : 'text-[#5B6B65] hover:text-[#172822]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-[#E3DFD6] bg-[#F4F1EA] p-1">
          {(
            [
              { key: 'all', label: 'ሁሉም አይነት · All' },
              { key: 'supervisor', label: 'ተቆጣጣሪ · Staff' },
              { key: 'operator', label: 'ኦፕሬተር · Operator' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTypeFilter(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === tab.key
                  ? 'bg-white text-[#172822] shadow-xs'
                  : 'text-[#5B6B65] hover:text-[#172822]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loadError ? (
        <div className="rounded-xl border border-[#DC2626]/30 bg-white p-6 text-sm text-[#991B1B]">
          ሪፖርቶችን መጫን አልተቻለም · Unable to load reports: {loadError}
        </div>
      ) : reports === null ? (
        <div className="divide-y divide-[#ECE8DF] rounded-xl border border-[#E3DFD6] bg-white">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="flex items-center justify-between p-4">
              <div className="space-y-2">
                <div className="h-4 w-36 animate-pulse rounded bg-[#ECE8DF]" />
                <div className="h-3 w-52 animate-pulse rounded bg-[#F4F1EA]" />
              </div>
              <div className="h-8 w-28 animate-pulse rounded bg-[#F4F1EA]" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D8D3C8] bg-white px-6 py-12 text-center">
          <p className="font-serif text-base font-semibold text-[#172822]">
            {reports.length === 0
              ? 'እስካሁን ሪፖርት የለም · No reports yet'
              : 'በዚህ ሁኔታ ሪፖርት የለም · No matching reports'}
          </p>
          <p className="mt-1 text-sm text-[#5B6B65]">
            {reports.length === 0
              ? 'የመጀመሪያውን ወርሃዊ ሪፖርትዎን ለመፍጠር ከላይ ያለውን ቁልፍ ይጫኑ።'
              : 'ሌላ ማጣሪያ ይምረጡ ወይም አዲስ ሪፖርት ይፍጠሩ።'}
          </p>
          {reports.length === 0 ? (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('/reports/new?type=operator')}
                className="rounded-lg border border-[#1E5643] bg-white px-4 py-2 text-sm font-semibold text-[#1E5643] hover:bg-[#F4F1EA]"
              >
                የኦፕሬተር ሪፖርት · Operator report
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/reports/new?type=supervisor')}
                className="rounded-lg bg-[#1E5643] px-4 py-2 text-sm font-semibold text-white hover:bg-[#174334]"
              >
                የመምህር / ተቆጣጣሪ ሪፖርት · Staff report
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <ul className="divide-y divide-[#ECE8DF] rounded-xl border border-[#E3DFD6] bg-white">
          {filtered.map((report) => {
            const st = STATUS_LABELS[report.status];
            const typeMeta = REPORT_TYPE_LABELS[report.reportType];
            const isConfirmingDelete = confirmDeleteId === report.id;
            const isOp = report.reportType === 'operator';

            return (
              <li
                key={report.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-[#FAF8F4]/60"
              >
                <div className="min-w-0">
                  <p className="font-serif text-base font-bold text-[#172822]">
                    {getEthiopianMonthName(report.reportMonth)}{' '}
                    <span className="font-mono tabular-nums">{report.reportYear}</span>
                    <span className="ml-2 font-sans text-xs font-medium text-[#5B6B65]">
                      · {typeMeta.am}
                    </span>
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5B6B65]">
                    <span
                      className={`font-medium ${
                        report.status === 'approved'
                          ? 'text-[#16A34A]'
                          : report.status === 'submitted'
                            ? 'text-[#B45309]'
                            : 'text-[#5B6B65]'
                      }`}
                    >
                      {st.am} · {st.en}
                    </span>
                    <span aria-hidden="true">·</span>
                    {isOp ? (
                      <>
                        <span className="font-mono tabular-nums">
                          ከማእከሉ: {report.received}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          ያስመዘገቡ: {report.newlyRegistered}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          ተማሪዎች: {report.students.active_students.length}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-mono tabular-nums">
                          Active: {report.activeStudents}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Khatm: {report.khatmCount}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Qaida: {report.qaidaCount}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/reports/${report.id}`)}
                    className="rounded-lg border border-[#D8D3C8] bg-white px-3 py-1.5 text-xs font-medium text-[#172822] hover:bg-[#F4F1EA] whitespace-nowrap"
                  >
                    ተመልከት · View
                  </button>

                  {report.status !== 'approved' ? (
                    <button
                      type="button"
                      onClick={() => onNavigate(`/reports/${report.id}/edit`)}
                      className="rounded-lg bg-[#1E5643] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#174334] whitespace-nowrap"
                    >
                      አስተካክል · Edit
                    </button>
                  ) : null}

                  {report.status === 'draft' ? (
                    isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === report.id}
                          onClick={() => void handleDeleteDraft(report.id)}
                          className="rounded-lg bg-[#DC2626] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#B91C1C] disabled:opacity-50 whitespace-nowrap"
                        >
                          አረጋግጥ · Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg px-2 py-1.5 text-xs font-medium text-[#5B6B65] hover:bg-[#F4F1EA] whitespace-nowrap"
                        >
                          ተው
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(report.id)}
                        aria-label="Delete draft"
                        className="grid size-8 place-items-center rounded-lg border border-transparent text-[#5B6B65] hover:border-[#E3DFD6] hover:bg-[#F4F1EA] hover:text-[#991B1B]"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
