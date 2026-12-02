import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, FileDown, Pencil, Printer } from 'lucide-react';
import { useAuth } from '../components/AuthContext';
import { PrintableReportSheet } from '../components/PrintableReportSheet';
import { useToast } from '../components/ToastContext';
import { exportElementToPdf } from '../lib/pdfExport';
import { getEthiopianMonthName, reportFormSchema, type MonthlyReport } from '../lib/reportSchema';
import { fetchReportById, reviewReport, saveReport } from '../lib/reportsApi';

interface ReportDetailPageProps {
  reportId: string;
  onNavigate: (path: string) => void;
}

export function ReportDetailPage({ reportId, onNavigate }: ReportDetailPageProps) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchReportById(reportId)
      .then((doc) => {
        if (!active) return;
        setReport(doc);
        setFeedback(doc?.feedback ?? '');
      })
      .catch(() => {
        if (active) setReport(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reportId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-48 animate-pulse rounded bg-[#ECE8DF]" />
        <div className="h-96 animate-pulse rounded-xl border border-[#E3DFD6] bg-white" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="rounded-xl border border-[#E3DFD6] bg-white p-8 text-center">
        <p className="font-serif text-lg font-bold text-[#172822]">
          ሪፖርቱ አልተገኘም · Report not found
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/dashboard')}
          className="mt-4 rounded-lg bg-[#1E5643] px-4 py-2 text-sm font-medium text-white"
        >
          ወደ ዳሽቦርድ ተመለስ · Back
        </button>
      </div>
    );
  }

  async function handleReview(approve: boolean) {
    if (!user || !report) return;
    setBusy(true);
    try {
      await reviewReport(report.id, approve, feedback, user.uid);
      const refreshed = await fetchReportById(report.id);
      if (refreshed) {
        setReport(refreshed);
        setFeedback(refreshed.feedback);
      }
      toast.success(approve ? 'ጸድቋል · Report approved' : 'ተመልሷል · Report reopened');
    } catch {
      toast.error('አልተሳካም · Review action failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitDraft() {
    if (!user || !report) return;
    setBusy(true);
    try {
      const parsed = reportFormSchema.parse(report);
      await saveReport(parsed, 'submitted', report.id, user.uid);
      const refreshed = await fetchReportById(report.id);
      if (refreshed) {
        setReport(refreshed);
      }
      toast.success('ሪፖርቱ ለአድሚን ተልኳል · Sent to Admin for review');
    } catch {
      toast.error('መላክ አልተሳካም · Failed to submit report');
    } finally {
      setBusy(false);
    }
  }

  async function handleDownloadPdf() {
    if (!sheetRef.current || !report) return;
    setPdfBusy(true);
    try {
      const monthName = getEthiopianMonthName(report.reportMonth);
      const staff = report.staffName.trim() || 'report';
      const filename = `${staff}-${monthName}-${report.reportYear}.pdf`;
      await exportElementToPdf(sheetRef.current, filename);
      toast.success('ፒዲኤፍ ወርዷል · PDF downloaded');
    } catch {
      toast.error('ፒዲኤፍ ማውረድ አልተሳካም · PDF export failed');
    } finally {
      setPdfBusy(false);
    }
  }

  const canOwnerEdit = report.status !== 'approved' && report.userId === user?.uid;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate(isAdmin && report.userId !== user?.uid ? '/admin' : '/dashboard')}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D8D3C8] bg-white px-3.5 py-2 text-xs font-medium text-[#172822] hover:bg-[#F4F1EA] whitespace-nowrap"
        >
          <ArrowLeft className="size-3.5" />
          <span>ተመለስ · Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {canOwnerEdit ? (
            <button
              type="button"
              onClick={() => onNavigate(`/reports/${report.id}/edit`)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D8D3C8] bg-white px-3.5 py-2 text-xs font-medium text-[#172822] hover:bg-[#F4F1EA] whitespace-nowrap"
            >
              <Pencil className="size-3.5" />
              <span>አስተካክል · Edit</span>
            </button>
          ) : null}
          {report.status === 'draft' && report.userId === user?.uid ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSubmitDraft()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E5643] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174334] disabled:opacity-50 whitespace-nowrap"
            >
              <span>{busy ? 'በመላክ ላይ…' : 'ለአድሚን ላክ · Submit to Admin'}</span>
            </button>
          ) : null}
          <button
            type="button"
            disabled={pdfBusy}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E5643] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174334] disabled:opacity-50 whitespace-nowrap"
          >
            <FileDown className="size-3.5" />
            <span>{pdfBusy ? 'በማውረድ ላይ…' : 'ፒዲኤፍ አውርድ · Download PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D3C8] bg-white px-4 py-2 text-xs font-semibold text-[#172822] hover:bg-[#F4F1EA] whitespace-nowrap"
          >
            <Printer className="size-3.5" />
            <span>አትም · Print</span>
          </button>
        </div>
      </div>

      {/* Status & Admin Delivery Banner */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3DFD6] bg-white px-5 py-3.5 text-sm">
        <div>
          {report.status === 'submitted' ? (
            <p className="font-medium text-[#92400E]">
              ሪፖርቱ ለአድሚን (ገምጋሚ) ተልኳል · Sent to Admin and awaiting review
            </p>
          ) : report.status === 'approved' ? (
            <p className="font-medium text-[#166534]">
              ይህ ሪፖርት በአድሚን ጸድቋል · Approved by Admin
            </p>
          ) : (
            <p className="font-medium text-[#5B6B65]">
              ረቂቅ — ወደ አድሚን ገና አልተላከም · Draft (click Submit to Admin when ready)
            </p>
          )}
        </div>
        {isAdmin && report.status !== 'draft' ? (
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="text-xs font-semibold text-[#1E5643] underline decoration-[#1E5643]/40 underline-offset-2 hover:decoration-[#1E5643] whitespace-nowrap"
          >
            ወደ ገምጋሚ ገጽ ሂድ · Open Admin review
          </button>
        ) : null}
      </div>

      <div ref={sheetRef} data-pdf-root="true">
        <PrintableReportSheet report={report} />
      </div>

      {isAdmin && report.status !== 'draft' ? (
        <section className="no-print space-y-4 rounded-xl border border-[#E3DFD6] bg-white p-6">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#172822]">ግምገማ · Reviewer decision</h2>
            <p className="text-xs text-[#5B6B65]">
              Approve the report or reopen it with comments so the staff member can edit.
            </p>
          </div>
          <textarea
            aria-label="Feedback"
            rows={3}
            maxLength={5000}
            placeholder="አስተያየት (አማራጭ) · Reviewer feedback (optional)"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#172822] focus:border-[#1E5643] focus:outline-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleReview(true)}
              className="rounded-lg bg-[#1E5643] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174334] disabled:opacity-50 whitespace-nowrap"
            >
              {report.status === 'approved' ? 'አስተያየት አዘምን · Update approval' : 'አጽድቅ · Approve'}
            </button>
            {report.status === 'approved' ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleReview(false)}
                className="rounded-lg border border-[#D8D3C8] bg-white px-4 py-2 text-xs font-medium text-[#172822] hover:bg-[#F4F1EA] disabled:opacity-50 whitespace-nowrap"
              >
                ማጽደቅ ሰርዝ · Reopen for editing
              </button>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
