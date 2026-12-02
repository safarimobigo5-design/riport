import { useEffect, useMemo, useState } from 'react';
import { FileDown, Search, ShieldCheck, ShieldOff } from 'lucide-react';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import {
  computeAdminTotals,
  ETHIOPIAN_MONTHS,
  getEthiopianMonthName,
  REPORT_TYPE_LABELS,
  reportsToCsv,
  STATUS_LABELS,
  type MonthlyReport,
  type ReportType,
} from '../lib/reportSchema';
import {
  grantAdminRole,
  listAdmins,
  listAllStaffProfiles,
  revokeAdminRole,
  subscribeReviewReports,
  type AdminUserRecord,
  type UserProfile,
} from '../lib/reportsApi';

interface AdminReviewPageProps {
  onNavigate: (path: string) => void;
}

export function AdminReviewPage({ onNavigate }: AdminReviewPageProps) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [reports, setReports] = useState<MonthlyReport[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [monthFilter, setMonthFilter] = useState<number>(0);
  const [yearFilter, setYearFilter] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<'all' | 'submitted' | 'approved'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [staffProfiles, setStaffProfiles] = useState<UserProfile[]>([]);
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [roleBusyUid, setRoleBusyUid] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    const unsub = subscribeReviewReports(
      (items) => {
        setReports(items);
        setLoadError(null);
      },
      (err) => {
        setLoadError(err.message);
        setReports([]);
      },
    );

    Promise.all([listAllStaffProfiles(), listAdmins()])
      .then(([profiles, adminList]) => {
        setStaffProfiles(profiles);
        setAdmins(adminList);
      })
      .catch(() => {
        // Non-blocking if directory hasn't been populated yet
      });

    return () => unsub();
  }, [isAdmin]);

  const availableYears = useMemo(() => {
    if (!reports) return [];
    return Array.from(new Set(reports.map((r) => r.reportYear))).sort((a, b) => b - a);
  }, [reports]);

  const filtered = useMemo(() => {
    if (!reports) return [];
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (monthFilter !== 0 && r.reportMonth !== monthFilter) return false;
      if (yearFilter !== 0 && r.reportYear !== yearFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (typeFilter !== 'all' && r.reportType !== typeFilter) return false;
      if (q !== '' && !r.staffName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [reports, monthFilter, yearFilter, statusFilter, typeFilter, searchQuery]);

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-[#E3DFD6] bg-white p-8 text-center">
        <p className="font-serif text-lg font-bold text-[#172822]">
          ይህ ገጽ ለገምጋሚዎች ብቻ ነው · Reviewers only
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

  const totals = computeAdminTotals(filtered);

  function handleExportCsv() {
    const csv = reportsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'monthly-reports.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function toggleAdminAccess(profile: UserProfile, currentlyAdmin: boolean) {
    if (!user) return;
    setRoleBusyUid(profile.uid);
    try {
      if (currentlyAdmin) {
        await revokeAdminRole(profile.uid);
        setAdmins((prev) => prev.filter((a) => a.uid !== profile.uid));
        toast.success(`Reviewer removed: ${profile.fullName}`);
      } else {
        await grantAdminRole(profile.uid, profile.email, profile.fullName, user.uid);
        setAdmins((prev) => [
          ...prev.filter((a) => a.uid !== profile.uid),
          {
            uid: profile.uid,
            email: profile.email,
            fullName: profile.fullName,
            grantedBy: user.uid,
            createdAt: new Date().toISOString(),
          },
        ]);
        toast.success(`Reviewer added: ${profile.fullName}`);
      }
    } catch {
      toast.error('ሚና መቀየር አልተሳካም · Role update failed');
    } finally {
      setRoleBusyUid(null);
    }
  }

  const metrics =
    typeFilter === 'operator'
      ? [
          { am: 'የኦፕሬተር ሪፖርቶች', en: 'Operator reports', value: totals.reports },
          { am: 'ከማእከሉ የተቀበሉ', en: 'Received from center', value: totals.received },
          { am: 'ያስመዘገቡ', en: 'Registered', value: totals.registered },
        ]
      : [
          { am: 'ሪፖርቶች', en: 'Reports', value: totals.reports },
          { am: 'ንቁ ተማሪዎች', en: 'Active students', value: totals.active },
          { am: 'ያኸተሙ', en: 'Khatm', value: totals.khatm },
          { am: 'ቃኢዳ', en: 'Qaida', value: totals.qaida },
          { am: 'የተመለሱ / ያቋረጡ', en: 'Returned / Dropped', value: `${totals.returned} / ${totals.dropped}` },
          { am: 'ከማእከሉ / የተመዘገቡ', en: 'Received / Reg.', value: `${totals.received} / ${totals.registered}` },
        ];

  const adminUidSet = new Set(admins.map((a) => a.uid));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#172822]">ገምጋሚ · Admin review</h1>
          <p className="text-sm text-[#5B6B65]">Submitted and approved monthly reports</p>
        </div>
        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1E5643] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#174334] disabled:opacity-50 whitespace-nowrap"
        >
          <FileDown className="size-4" />
          <span>Excel / CSV ላክ · Export</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(Number(e.target.value))}
          className="h-9 rounded-md border border-[#D8D3C8] bg-white px-3 text-sm text-[#172822] focus:border-[#1E5643] focus:outline-none"
        >
          <option value={0}>ሁሉም ወራት · All months</option>
          {ETHIOPIAN_MONTHS.map((m, idx) => (
            <option key={m} value={idx + 1}>
              {m}
            </option>
          ))}
        </select>

        <select
          aria-label="Year"
          value={yearFilter}
          onChange={(e) => setYearFilter(Number(e.target.value))}
          className="h-9 rounded-md border border-[#D8D3C8] bg-white px-3 font-mono text-sm tabular-nums text-[#172822] focus:border-[#1E5643] focus:outline-none"
        >
          <option value={0}>ሁሉም ዓመታት · All years</option>
          {availableYears.map((y) => (
            <option key={y} value={y}>
              {y} ዓ.ም
            </option>
          ))}
        </select>

        <div className="inline-flex items-center gap-1 rounded-lg border border-[#E3DFD6] bg-[#F4F1EA] p-1">
          {(
            [
              { key: 'all', label: 'ሁሉም · All' },
              { key: 'submitted', label: 'ቀርቧል · Submitted' },
              { key: 'approved', label: 'ጸድቋል · Approved' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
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
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === tab.key
                  ? 'bg-white text-[#172822] shadow-xs'
                  : 'text-[#5B6B65] hover:text-[#172822]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-[#8A9791]" />
          <input
            type="text"
            placeholder="በስም ፈልግ · Search staff name"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white pr-3 pl-9 text-sm text-[#172822] placeholder:text-[#8A9791] focus:border-[#1E5643] focus:outline-none"
          />
        </div>
      </div>

      {/* KPI Strip */}
      <div
        className={`grid grid-cols-2 gap-3 ${
          typeFilter === 'operator' ? 'md:grid-cols-3' : 'md:grid-cols-3 lg:grid-cols-6'
        }`}
      >
        {metrics.map((m) => (
          <div key={m.en} className="rounded-xl border border-[#E3DFD6] bg-white p-4">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#1E5643]">{m.value}</p>
            <p className="mt-1 text-sm font-medium text-[#172822]">{m.am}</p>
            <p className="text-xs text-[#5B6B65]">{m.en}</p>
          </div>
        ))}
      </div>

      {/* Reports List */}
      {loadError ? (
        <div className="rounded-xl border border-[#DC2626]/30 bg-white p-6 text-sm text-[#991B1B]">
          ሪፖርቶችን መጫን አልተቻለም · Error loading reports: {loadError}
        </div>
      ) : reports === null ? (
        <div className="divide-y divide-[#ECE8DF] rounded-xl border border-[#E3DFD6] bg-white">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between p-4">
              <div className="h-4 w-64 animate-pulse rounded bg-[#ECE8DF]" />
              <div className="h-8 w-24 animate-pulse rounded bg-[#F4F1EA]" />
            </div>
          ))}
        </div>
      ) : (
        <ul className="divide-y divide-[#ECE8DF] rounded-xl border border-[#E3DFD6] bg-white">
          {filtered.length === 0 ? (
            <li className="p-8 text-center text-sm text-[#5B6B65]">
              ሪፖርት የለም · No submitted reports match your filters
            </li>
          ) : (
            filtered.map((report) => {
              const st = STATUS_LABELS[report.status];
              const typeMeta = REPORT_TYPE_LABELS[report.reportType];
              const isOp = report.reportType === 'operator';
              return (
                <li
                  key={report.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-[#FAF8F4]/60"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#172822]">
                      {report.staffName}{' '}
                      <span className="text-[#5B6B65]">
                        · {getEthiopianMonthName(report.reportMonth)}{' '}
                        <span className="font-mono tabular-nums">{report.reportYear}</span>
                      </span>
                      <span className="ml-2 text-xs text-[#5B6B65]">· {typeMeta.am}</span>
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5B6B65]">
                      <span
                        className={`font-medium ${
                          report.status === 'approved' ? 'text-[#16A34A]' : 'text-[#B45309]'
                        }`}
                      >
                        {st.am} · {st.en}
                      </span>
                      {report.staffRole ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{report.staffRole}</span>
                        </>
                      ) : null}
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
                  <button
                    type="button"
                    onClick={() => onNavigate(`/reports/${report.id}`)}
                    className="rounded-lg border border-[#D8D3C8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#172822] hover:bg-[#F4F1EA] whitespace-nowrap"
                  >
                    ገምግም · Review
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}

      {/* Reviewer Access Management */}
      {staffProfiles.length > 0 ? (
        <section className="rounded-xl border border-[#E3DFD6] bg-white p-6">
          <div className="mb-4 border-b border-[#ECE8DF] pb-3">
            <h2 className="font-serif text-lg font-bold text-[#172822]">
              ገምጋሚዎች · Reviewer access
            </h2>
            <p className="text-xs text-[#5B6B65]">
              Grant or revoke supervisor review permissions for signed-in staff members.
            </p>
          </div>
          <ul className="divide-y divide-[#ECE8DF]">
            {staffProfiles.map((member) => {
              const isPrimaryAdmin = member.email === BOOTSTRAPPED_ADMIN_EMAIL;
              const hasRole = isPrimaryAdmin || adminUidSet.has(member.uid);
              return (
                <li
                  key={member.uid}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-[#172822]">{member.fullName}</p>
                    <p className="text-xs text-[#5B6B65]">
                      {member.email} · {member.roleTitle || 'Staff'}
                    </p>
                  </div>
                  {isPrimaryAdmin ? (
                    <span className="text-xs font-medium text-[#1E5643]">
                      Primary admin
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={roleBusyUid === member.uid}
                      onClick={() => void toggleAdminAccess(member, hasRole)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        hasRole
                          ? 'border-[#D8D3C8] bg-white text-[#991B1B] hover:bg-[#FEF2F2]'
                          : 'border-[#D8D3C8] bg-white text-[#1E5643] hover:bg-[#F4F1EA]'
                      }`}
                    >
                      {hasRole ? (
                        <>
                          <ShieldOff className="size-3.5" />
                          <span>Revoke reviewer</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="size-3.5" />
                          <span>Make reviewer</span>
                        </>
                      )}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
