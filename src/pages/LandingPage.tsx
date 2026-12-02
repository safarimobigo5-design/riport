import { BookOpenCheck, ClipboardCheck, FileDown, ShieldCheck } from 'lucide-react';
import { useAuth } from '../components/AuthContext';

const CAPABILITIES = [
  {
    icon: ClipboardCheck,
    am: 'ወርሃዊ ሪፖርት ማቅረብ',
    en: 'Submit structured monthly student & shift reports from phone or desktop.',
  },
  {
    icon: BookOpenCheck,
    am: 'የኸትም እና የቃኢዳ ክትትል',
    en: 'Track Khatm and Qaida completions with student names and phone numbers.',
  },
  {
    icon: ShieldCheck,
    am: 'የገምጋሚ ማጽደቂያ',
    en: 'Supervisors review submitted reports, leave feedback, and approve records.',
  },
  {
    icon: FileDown,
    am: 'ማተም እና ወደ Excel መላክ',
    en: 'Print official Amharic/English forms or export filtered data to CSV.',
  },
];

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function LandingPage() {
  const { signInWithGoogle, authBusy, authError } = useAuth();

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <div className="mx-auto flex max-w-5xl flex-col gap-14 px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#5B6B65]">
            ለሰራተኞች እና ተቆጣጣሪዎች · For staff &amp; supervisors
          </p>

          <h1 className="mt-3 font-serif text-4xl font-bold leading-tight text-[#172822] sm:text-5xl">
            ወርሃዊ ሪፖርት
            <span className="mt-2 block font-sans text-2xl font-medium text-[#5B6B65] sm:text-3xl">
              Monthly Staff &amp; Supervisor Report
            </span>
          </h1>

          <p className="mt-5 text-base leading-relaxed text-[#5B6B65] sm:text-lg">
            የተማሪዎችን ብዛት፣ እንቅስቃሴ፣ የኸትም እና የቃኢዳ ማጠናቀቂያን በአንድ ቦታ ይመዝግቡ። One structured
            workspace for monthly student counts, completions, and supervisor review.
          </p>

          <div className="mt-8 flex flex-col items-start gap-3">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-3 rounded-lg bg-[#1E5643] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#174334] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5643] disabled:opacity-60 whitespace-nowrap"
            >
              <span className="grid size-6 place-items-center rounded bg-white">
                <GoogleMark />
              </span>
              <span>{authBusy ? 'በመግባት ላይ · Signing in…' : 'በGoogle ይግቡ · Continue with Google'}</span>
            </button>
            {authError ? (
              <p className="text-xs font-medium text-[#991B1B]">
                መግባት አልተሳካም · Sign-in failed: {authError}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.en}
                className="flex gap-4 rounded-xl border border-[#E3DFD6] bg-white p-5"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#F4F1EA] text-[#1E5643]">
                  <Icon className="size-5" />
                </span>
                <div>
                  <h2 className="font-serif text-base font-bold text-[#172822]">{item.am}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#5B6B65]">{item.en}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
