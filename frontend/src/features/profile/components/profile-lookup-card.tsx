import type { FormEvent } from 'react';

type Props = {
  userId: string;
  zoneId: string;
  onUserIdChange: (value: string) => void;
  onZoneIdChange: (value: string) => void;
  onRead: () => Promise<boolean>;
  loading: boolean;
  error: string;
};

export default function ProfileLookupCard({
  userId,
  zoneId,
  onUserIdChange,
  onZoneIdChange,
  onRead,
  loading,
  error,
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
      className="relative z-30 mb-[-12px] w-[clamp(220px,62%,420px)] max-w-full self-end rounded-t-[12px] rounded-b-none border border-b-0 border-[#5c91c3]/75 bg-gradient-to-br from-[#1b477d] via-[#163b6a] to-[#0d2b52] px-1 pb-1 pt-1 shadow-[0_5px_14px_rgba(56,130,230,.16)]"
    >
      <form
        onSubmit={submit}
        className="grid grid-cols-[minmax(0,1.05fr)_minmax(0,.72fr)_minmax(72px,.78fr)] items-center gap-1"
      >
        <label className="block min-w-0">
          <span className="sr-only">Game ID</span>
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            maxLength={20}
            value={userId}
            onChange={(event) => onUserIdChange(event.target.value.replace(/\D/g, '').slice(0, 20))}
            placeholder="masukan id"
            aria-label="Game ID MLBB"
            data-testid="input-game-id"
            className="h-5 w-full min-w-0 rounded-[8px] border border-[#8bb6d8]/75 bg-[#071f3c]/90 px-2 text-[clamp(13px,1.4vw,15px)] font-semibold text-[#eaf6ff] shadow-[inset_0_1px_4px_rgba(0,0,0,.3)] outline-none transition placeholder:font-medium placeholder:text-[#b6dff5]/75 focus:border-[#d9efff] focus:ring-1 focus:ring-[#5c91c3]/45 sm:px-3"
            style={{ height: 20, minHeight: 20, boxSizing: 'border-box', paddingBlock: 0, fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif", letterSpacing: '.015em' }}
          />
        </label>

        <label className="block min-w-0">
          <span className="sr-only">Server / Zone ID</span>
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            maxLength={10}
            value={zoneId}
            onChange={(event) => onZoneIdChange(event.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="server"
            aria-label="Server ID MLBB"
            data-testid="input-zone-id"
            className="h-5 w-full min-w-0 rounded-[8px] border border-[#8bb6d8]/75 bg-[#071f3c]/90 px-2 text-[clamp(13px,1.4vw,15px)] font-semibold text-[#eaf6ff] shadow-[inset_0_1px_4px_rgba(0,0,0,.3)] outline-none transition placeholder:font-medium placeholder:text-[#b6dff5]/75 focus:border-[#d9efff] focus:ring-1 focus:ring-[#5c91c3]/45 sm:px-3"
            style={{ height: 20, minHeight: 20, boxSizing: 'border-box', paddingBlock: 0, fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif", letterSpacing: '.015em' }}
          />
        </label>

        <button
          type="submit"
          disabled={!canRead}
          data-testid="button-read-profile"
          className="inline-flex h-5 w-full min-w-0 items-center justify-center rounded-[8px] border border-[#8bb6d8]/90 bg-gradient-to-b from-[#a4eaff] to-[#42aee8] px-1.5 text-[clamp(11px,1.15vw,12px)] font-extrabold text-[#062747] shadow-[0_1px_0_rgba(5,26,51,.4)] transition hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55"
          style={{ height: 20, minHeight: 20, boxSizing: 'border-box', lineHeight: 1, paddingBlock: 0, fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif" }}
        >
          {loading ? 'Memuat…' : 'Muat Profil'}
        </button>
      </form>

      {error && (
        <p role="alert" aria-live="polite" className="absolute right-0 top-full z-30 mt-1 w-full rounded-lg border border-[#ffaaaa]/25 bg-[#4b1720]/95 px-2 py-1.5 text-xs leading-4 text-[#ffd0d0] shadow-lg">
          {error}
        </p>
      )}
    </section>
  );
}
