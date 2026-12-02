import { useEffect, useState } from 'react';
import { useAuth } from '../components/AuthContext';
import { ReportForm } from '../components/ReportForm';
import { useToast } from '../components/ToastContext';
import {
  createInitialReport,
  reportFormSchema,
  type MonthlyReport,
  type ReportFormValues,
} from '../lib/reportSchema';
import { fetchReportById, saveReport } from '../lib/reportsApi';

interface ReportEditorPageProps {
  reportId: string | null;
  onNavigate: (path: string) => void;
}

export function ReportEditorPage({ reportId, onNavigate }: ReportEditorPageProps) {
  const { user, profile } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(reportId !== null);
  const [existing, setExisting] = useState<MonthlyReport | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (reportId === null) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetchReportById(reportId)
      .then((doc) => {
        if (!active) return;
        if (!doc) {
          setNotFound(true);
        } else {
          setExisting(doc);
        }
      })
      .catch(() => {
        if (active) setNotFound(true);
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
        <div className="h-8 w-64 animate-pulse rounded bg-[#ECE8DF]" />
        <div className="h-72 animate-pulse rounded-xl border border-[#E3DFD6] bg-white" />
      </div>
    );
  }

  if (reportId !== null && (notFound || existing === null)) {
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
          ወደ ዳሽቦርድ ተመለስ · Back to reports
        </button>
      </div>
    );
  }

  if (existing && existing.status === 'approved') {
    return (
      <div className="rounded-xl border border-[#E3DFD6] bg-white p-8 text-center">
        <p className="font-serif text-lg font-bold text-[#172822]">
          የጸደቀ ሪፖርት ሊስተካከል አይችልም · Approved reports cannot be edited
        </p>
        <button
          type="button"
          onClick={() => onNavigate(`/reports/${existing.id}`)}
          className="mt-4 rounded-lg bg-[#1E5643] px-4 py-2 text-sm font-medium text-white"
        >
          ሪፖርቱን ተመልከት · View report
        </button>
      </div>
    );
  }

  const params = new URLSearchParams(window.location.search);
  const requestedType = params.get('type');
  const profileIsOperator =
    (profile?.roleTitle ?? '').includes('ኦፕሬተር') ||
    (profile?.roleTitle ?? '').toLowerCase().includes('operator');
  const defaultType =
    requestedType === 'operator' || (requestedType !== 'supervisor' && profileIsOperator)
      ? 'operator'
      : 'supervisor';

  const initialValues: ReportFormValues = existing
    ? reportFormSchema.parse(existing)
    : createInitialReport(
        new Date(),
        profile?.fullName || user?.displayName || '',
        profile?.roleTitle || '',
        defaultType,
      );

  async function handleSave(values: ReportFormValues, submit: boolean) {
    if (!user) {
      toast.error('እባክዎ መጀመሪያ ይግቡ · Please sign in first');
      return;
    }
    setBusy(true);
    setSubmitError(null);
    try {
      const savedId = await saveReport(
        values,
        submit ? 'submitted' : 'draft',
        reportId,
        user.uid,
      );
      toast.success(
        submit
          ? 'ሪፖርቱ ለአድሚን ተልኳል · Sent to Admin for review'
          : 'ረቂቅ ተቀምጧል · Draft saved',
      );
      onNavigate(`/reports/${savedId}`);
    } catch (err) {
      let detail = err instanceof Error ? err.message : String(err);
      try {
        const parsed = JSON.parse(detail) as { error?: string };
        if (parsed.error) detail = parsed.error;
      } catch {
        // plain string message
      }
      const msg = `ማስቀመጥ አልተሳካም · Save failed: ${detail}`;
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#172822]">
          {reportId ? 'ሪፖርት አስተካክል · Edit report' : 'ወርሃዊ ሪፖርት ማቅረቢያ ቅጽ'}
        </h1>
        <p className="text-sm text-[#5B6B65]">
          {reportId
            ? 'Update your student counts or reflections before approval'
            : 'Monthly Staff & Supervisor Report'}
        </p>
      </div>

      <ReportForm
        initial={initialValues}
        busy={busy}
        submitError={submitError}
        onSave={handleSave}
        onCancel={() => onNavigate(reportId ? `/reports/${reportId}` : '/dashboard')}
      />
    </div>
  );
}
