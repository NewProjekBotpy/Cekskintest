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

const fieldClassName =
  'h-[18px] min-h-[18px] w-full min-w-0 box-border rounded-[6px] border border-[#8bb6d8]/80 bg-[#082342] px-2 py-0 text-[5px] font-semibold leading-none tracking-normal text-[#eaf6ff] shadow-[inset_0_1px_2px_rgba(0,0,0,.28)] outline-none transition placeholder:font-medium placeholder:text-[#b6dff5]/75 focus:border-[#d9efff] focus:ring-1 focus:ring-[#8bb6d8]/25';

export default function ProfileLookupCard({
  userId,
  zoneId,
  onUserIdChange,
  onZoneIdChange,
  onRead,
  loading,
  error,
}: Props) {
  const canRead =
    !loading &&
    /^\d+$/.test(userId.trim()) &&
    /^\d+$/.test(zoneId.trim());

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canRead) void onRead();
  };

  return (
    <section
      aria-label="Form Game ID dan Server ID Mobile Legends"
      data-testid="profile-lookup-card"
      className="relative z-10 mb-[-14px] ml-auto mr-0 w-[min(78%,460px)] max-w-full rounded-[12px] border border-[#5c91c3]/80 bg-gradient-to-br from-[#1b477d] via-[#163b6a] to-[#0d2b52] p-[6px] shadow-[0_4px_14px_rgba(56,130,230,.14)]"
    >
      <form
        onSubmit={submit}
        className="grid grid-cols-[minmax(0,1.12fr)_minmax(0,.72fr)_minmax(88px,.9fr)] items-end gap-[6px]"
      >
        <label className="flex min-w-0 flex-col gap-[2px]">
          <span className="block h-[8px] leading-[8px] text-[7px] font-bold tracking-[.08em] text-[#c9e7ff]">GAME ID</span>
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            maxLength={20}
            value={userId}
            onChange={(event) =>
              onUserIdChange(event.target.value.replace(/\D/g, '').slice(0, 20))
            }
            placeholder="Game ID"
            aria-label="Game ID MLBB"
            data-testid="input-game-id"
            className={fieldClassName}
            style={{ height: 18, minHeight: 18, boxSizing: 'border-box', paddingBlock: 0, fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif" }}
          />
        </label>

        <label className="flex min-w-0 flex-col gap-[2px]">
          <span className="block h-[8px] leading-[8px] text-[7px] font-bold tracking-[.08em] text-[#c9e7ff]">SERVER</span>
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            maxLength={10}
            value={zoneId}
            onChange={(event) =>
              onZoneIdChange(event.target.value.replace(/\D/g, '').slice(0, 10))
            }
            placeholder="Server"
            aria-label="Server ID MLBB"
            data-testid="input-zone-id"
            className={fieldClassName}
            style={{ height: 18, minHeight: 18, boxSizing: 'border-box', paddingBlock: 0, fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif" }}
          />
        </label>

        <div className="flex min-w-0 flex-col gap-[2px]">
          <span className="block h-[8px] text-center leading-[8px] text-[7px] font-bold tracking-[.08em] text-[#c9e7ff]">AKSI</span>
          <button
            type="submit"
            disabled={!canRead}
            data-testid="button-read-profile"
            className="inline-flex h-[18px] min-h-[18px] w-full min-w-0 box-border items-center justify-center whitespace-nowrap rounded-[6px] border border-[#8bb6d8]/90 bg-gradient-to-b from-[#a4eaff] to-[#42aee8] px-1 py-0 text-[4px] font-extrabold leading-none text-[#062747] shadow-[0_1px_0_rgba(5,26,51,.4)] transition hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55"
            style={{ height: 18, minHeight: 18, boxSizing: 'border-box', lineHeight: 1, paddingBlock: 0, fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif" }}
          >
            {loading ? 'Memuat…' : 'Muat Profil'}
          </button>
        </div>
      </form>

      {error && (
        <p
          role="alert"
          aria-live="polite"
          className="absolute right-0 top-full z-30 mt-1 w-full rounded-lg border border-[#ffaaaa]/25 bg-[#4b1720]/95 px-2 py-1.5 text-xs leading-4 text-[#ffd0d0] shadow-lg"
        >
          {error}
        </p>
      )}
    </section>
  );
}
