import type { FormEvent } from 'react';
import type { MlbbStalkResponse } from '@/features/profile/api/mlbb-stalk';

type Props = {
  userId: string;
  zoneId: string;
  onUserIdChange: (value: string) => void;
  onZoneIdChange: (value: string) => void;
  onRead: () => Promise<boolean>;
  loading: boolean;
  error: string;
  profile: MlbbStalkResponse | null;
};

export default function ProfileLookupCard({
  userId,
  zoneId,
  onUserIdChange,
  onZoneIdChange,
  onRead,
  loading,
  error,
  profile,
}: Props) {
  const canRead = !loading && /^\d+$/.test(userId.trim()) && /^\d+$/.test(zoneId.trim());

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canRead) void onRead();
  };

  return (
    <section
      aria-label="Form Game ID dan Server ID Mobile Legends"
      data-testid="profile-lookup-card"
      className="relative z-10 ml-auto mt-5 w-full max-w-[650px] rounded-[18px] border border-[#5c91c3]/80 bg-gradient-to-br from-[#183f73] via-[#102d57] to-[#071a36] p-3 shadow-[0_8px_28px_rgba(28,91,170,.28)] sm:p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold tracking-[.16em] text-[#b9d9f2] sm:text-[11px]">PROFIL AKUN MLBB</p>
          <p className="mt-1 text-[11px] text-[#d5e8f8]/75">Masukkan Game ID dan Server ID untuk memuat profil.</p>
        </div>
        {profile && (
          <span className="shrink-0 rounded-full border border-[#70d99a]/30 bg-[#0a392b]/55 px-2.5 py-1 text-[9px] font-bold text-[#8df0b1]">
            Profil dimuat
          </span>
        )}
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,.82fr)_auto] sm:items-end">
        <label className="block min-w-0">
          <span className="mb-1.5 block text-[10px] font-bold text-[#e6f2ff]">GAME ID</span>
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            maxLength={20}
            value={userId}
            onChange={(event) => onUserIdChange(event.target.value.replace(/\D/g, '').slice(0, 20))}
            placeholder="Masukkan ID"
            aria-label="Game ID MLBB"
            data-testid="input-game-id"
            className="h-11 w-full min-w-0 rounded-[9px] border border-[#ffe17a]/90 bg-[#f2d15b] px-3 text-sm font-semibold text-[#283344] shadow-inner outline-none transition placeholder:font-medium placeholder:text-[#667080] focus:border-white focus:ring-2 focus:ring-[#9bdcff]/65"
          />
        </label>

        <label className="block min-w-0">
          <span className="mb-1.5 block text-[10px] font-bold text-[#e6f2ff]">SERVER / ZONE ID</span>
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            maxLength={10}
            value={zoneId}
            onChange={(event) => onZoneIdChange(event.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="Server ID"
            aria-label="Server ID MLBB"
            data-testid="input-zone-id"
            className="h-11 w-full min-w-0 rounded-[9px] border border-[#ffe17a]/90 bg-[#f2d15b] px-3 text-sm font-semibold text-[#283344] shadow-inner outline-none transition placeholder:font-medium placeholder:text-[#667080] focus:border-white focus:ring-2 focus:ring-[#9bdcff]/65"
          />
        </label>

        <button
          type="submit"
          disabled={!canRead}
          data-testid="button-read-profile"
          className="inline-flex h-11 w-full items-center justify-center rounded-[9px] border border-[#9bdcff]/80 bg-gradient-to-b from-[#a4e5ff] to-[#48b8ea] px-4 text-xs font-extrabold text-[#09223b] shadow-[0_3px_0_rgba(5,26,51,.55)] transition hover:brightness-105 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 sm:w-auto"
        >
          {loading ? 'Memuat…' : 'Muat Profil'}
        </button>
      </form>

      {error && (
        <p role="alert" aria-live="polite" className="mt-2.5 rounded-lg border border-[#ffaaaa]/25 bg-[#4b1720]/45 px-3 py-2 text-[11px] leading-5 text-[#ffd0d0]">
          {error}
        </p>
      )}
    </section>
  );
}
