import { useState, type FormEvent } from 'react';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';

interface ProfilePageProps {
  onNavigate: (path: string) => void;
}

export function ProfilePage({ onNavigate }: ProfilePageProps) {
  const { user, profile, isAdmin, saveProfile } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState(profile?.fullName ?? user?.displayName ?? '');
  const [roleTitle, setRoleTitle] = useState(profile?.roleTitle ?? '');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('ስም ያስፈልጋል · Full name is required');
      return;
    }
    setBusy(true);
    try {
      await saveProfile(fullName, roleTitle);
      toast.success('መገለጫ ተቀምጧል · Profile updated');
      onNavigate('/dashboard');
    } catch {
      toast.error('ማስቀመጥ አልተሳካም · Update failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#172822]">መገለጫ · My profile</h1>
        <p className="text-sm text-[#5B6B65]">
          Set your default name and role title used when starting a new monthly report.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5 rounded-xl border border-[#E3DFD6] bg-white p-6">
        <div className="space-y-1 text-xs text-[#5B6B65]">
          <div>Account: {user?.email}</div>
          <div>Access: {isAdmin ? 'Reviewer / Admin' : 'Staff / Teacher'}</div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-name" className="block text-sm font-medium text-[#172822]">
            ሙሉ ስም · Full name
          </label>
          <input
            id="profile-name"
            type="text"
            required
            maxLength={200}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white px-3 text-sm text-[#172822] focus:border-[#1E5643] focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-role" className="block text-sm font-medium text-[#172822]">
            ሚና · Role title
          </label>
          <input
            id="profile-role"
            type="text"
            maxLength={200}
            placeholder="e.g. ተቆጣጣሪ · Supervisor or ኦፕሬተር · Operator"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            className="h-9 w-full rounded-md border border-[#D8D3C8] bg-white px-3 text-sm text-[#172822] focus:border-[#1E5643] focus:outline-none"
          />
          <div className="flex flex-wrap gap-2 pt-1">
            {['መምህር · Teacher', 'ተቆጣጣሪ · Supervisor', 'ኦፕሬተር · Operator'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRoleTitle(preset)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  roleTitle === preset
                    ? 'border-[#1E5643] bg-[#F4F1EA] text-[#1E5643]'
                    : 'border-[#D8D3C8] bg-white text-[#5B6B65] hover:text-[#172822]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="rounded-lg px-4 py-2 text-sm font-medium text-[#5B6B65] hover:bg-[#F4F1EA]"
          >
            ተመለስ · Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[#1E5643] px-5 py-2 text-sm font-semibold text-white hover:bg-[#174334] disabled:opacity-50"
          >
            {busy ? 'በማስቀመጥ ላይ…' : 'አስቀምጥ · Save profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
