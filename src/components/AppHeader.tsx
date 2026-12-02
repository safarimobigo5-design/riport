import { LogOut } from 'lucide-react';
import { useAuth } from './AuthContext';

export type AppRoute =
  | { name: 'landing' }
  | { name: 'dashboard' }
  | { name: 'new' }
  | { name: 'view'; id: string }
  | { name: 'edit'; id: string }
  | { name: 'admin' }
  | { name: 'profile' };

interface AppHeaderProps {
  route: AppRoute;
  onNavigate: (path: string) => void;
}

export function AppHeader({ route, onNavigate }: AppHeaderProps) {
  const { user, isAdmin, logout } = useAuth();

  if (!user) return null;

  async function handleSignOut() {
    await logout();
    onNavigate('/');
  }

  const navLinkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors duration-150 pb-0.5 border-b-2 ${
      active
        ? 'border-[#1E5643] text-[#172822]'
        : 'border-transparent text-[#5B6B65] hover:text-[#172822] hover:border-[#C5BFB2]'
    }`;

  return (
    <header className="no-print border-b border-[#E3DFD6] bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="/dashboard"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/dashboard');
          }}
          className="font-serif text-lg font-bold tracking-tight text-[#1E5643] whitespace-nowrap shrink-0"
        >
          ወርሃዊ ሪፖርት
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto">
          <a
            href="/dashboard"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/dashboard');
            }}
            className={navLinkClass(route.name === 'dashboard')}
          >
            የኔ ሪፖርቶች
          </a>
          <a
            href="/reports/new"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/reports/new');
            }}
            className={navLinkClass(route.name === 'new')}
          >
            አዲስ ሪፖርት
          </a>
          {isAdmin ? (
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/admin');
              }}
              className={navLinkClass(route.name === 'admin')}
            >
              ገምጋሚ · Admin
            </a>
          ) : null}
          <a
            href="/profile"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/profile');
            }}
            className={navLinkClass(route.name === 'profile')}
          >
            መገለጫ · Profile
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D3C8] bg-white px-3.5 py-2 text-xs font-medium text-[#172822] transition-colors duration-150 hover:bg-[#F4F1EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5643] whitespace-nowrap shrink-0"
          >
            <LogOut className="size-3.5" />
            <span>ውጣ · Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
