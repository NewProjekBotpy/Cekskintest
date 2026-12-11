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
      className="relative z-10 col-start-1 row-start-1 -mt-[76px] w-[clamp(250px,60%,570px)] max-w-full justify-self-end self-start rounded-t-[20px] border border-b-0 border-[#78caff]/75 bg-gradient-to-br from-[#1b477d] via-[#163b6a] to-[#0d2b52] px-2.5 pb-3 pt-2.5 shadow-[0_8px_24px_rgba(21,105,177,.3)]"
    >
      <form
        onSubmit={submit}
        className="grid grid-cols-[minmax(0,1.18fr)_minmax(0,.78fr)_minmax(68px,.82fr)] items-center gap-1.5 sm:gap-2"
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
            className="h-10 w-full min-w-0 rounded-[7px] border border-[#8bd4ff]/75 bg-[#071f3c]/90 px-2 text-[clamp(9px,1.15vw,13px)] font-semibold text-[#eaf6ff] shadow-[inset_0_1px_5px_rgba(0,0,0,.35)] outline-none transition placeholder:font-medium placeholder:text-[#b6dff5]/75 focus:border-[#ffffff] focus:ring-2 focus:ring-[#54c5ff]/55 sm:px-3"
            style={{ fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif", letterSpacing: '.015em' }}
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
            className="h-10 w-full min-w-0 rounded-[7px] border border-[#8bd4ff]/75 bg-[#071f3c]/90 px-2 text-[clamp(9px,1.15vw,13px)] font-semibold text-[#eaf6ff] shadow-[inset_0_1px_5px_rgba(0,0,0,.35)] outline-none transition placeholder:font-medium placeholder:text-[#b6dff5]/75 focus:border-[#ffffff] focus:ring-2 focus:ring-[#54c5ff]/55 sm:px-3"
            style={{ fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif", letterSpacing: '.015em' }}
          />
        </label>

        <button
          type="submit"
          disabled={!canRead}
          data-testid="button-read-profile"
          className="inline-flex h-9 w-full min-w-0 items-center justify-center rounded-[6px] border border-[#b8edff]/90 bg-gradient-to-b from-[#a4eaff] to-[#42aee8] px-1.5 text-[clamp(8px,1vw,11px)] font-extrabold text-[#062747] shadow-[0_2px_0_rgba(5,26,51,.55)] transition hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55"
          style={{ fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif" }}
        >
          {loading ? 'Memuat…' : 'Muat Profil'}
        </button>
      </form>

      {error && (
        <p role="alert" aria-live="polite" className="absolute right-0 top-full z-30 mt-1 w-full rounded-lg border border-[#ffaaaa]/25 bg-[#4b1720]/95 px-2 py-1.5 text-[10px] leading-4 text-[#ffd0d0] shadow-lg">
          {error}
        </p>
      )}
    </section>
  );
}
