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
  'h-[15px] min-h-[15px] w-full min-w-0 box-border rounded-[3px] border-[0.3px] border-[#8bb6d8]/80 bg-[#082342] px-[2px] py-0 text-[8px] font-semibold leading-[15px] tracking-normal text-[#eaf6ff] shadow-[inset_0_1px_2px_rgba(0,0,0,.28)] outline-none transition placeholder:font-medium placeholder:text-[#b6dff5]/75 focus:border-[#d9efff] focus:ring-1 focus:ring-[#8bb6d8]/25';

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
      className="absolute right-0 top-[2.1%] z-10 w-[155px] min-w-[155px] max-w-[155px] h-[47.5px] -translate-y-1/2 rounded-[5px] border border-[#5c91c3]/80 bg-gradient-to-br from-[#1b477d] via-[#163b6a] to-[#0d2b52] p-[2px] shadow-[0_4px_14px_rgba(56,130,230,.14)]"
    >
      <form
        onSubmit={submit}
        className="grid grid-cols-[65px_40px_40px] items-start gap-[2px]"
      >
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
            style={{ height: 15, minHeight: 15, boxSizing: 'border-box', paddingBlock: 0, paddingTop: 1, lineHeight: '15px', fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif" }}
        />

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
            style={{ height: 15, minHeight: 15, boxSizing: 'border-box', paddingBlock: 0, paddingTop: 1, lineHeight: '15px', fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif" }}
        />

        <button
            type="submit"
            disabled={!canRead}
            data-testid="button-read-profile"
            className="inline-flex h-[15px] min-h-[15px] w-full min-w-0 box-border items-center justify-center whitespace-nowrap rounded-[3px] border-[0.3px] border-[#8bb6d8]/90 bg-gradient-to-b from-[#a4eaff] to-[#42aee8] px-1 py-0 text-[5px] font-extrabold leading-none text-[#062747] shadow-[0_1px_0_rgba(5,26,51,.4)] transition-[filter,transform] duration-150 ease-out hover:brightness-110 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-55"
            style={{ height: 15, minHeight: 15, boxSizing: 'border-box', lineHeight: 1, fontSize: '5px', paddingBlock: 0, fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif" }}
          >
            <span className="relative top-[1px]">{loading ? 'Memuat…' : 'Muat Profil'}</span>
        </button>
      </form>

      {error && (
        <p
          role="alert"
          aria-live="polite"
          className="absolute right-0 top-full z-30 mt-1 w-full rounded-[5px] border border-[#ffaaaa]/25 bg-[#4b1720]/95 px-2 py-1.5 text-xs leading-4 text-[#ffd0d0] shadow-lg"
        >
          {error}
        </p>
      )}
    </section>
  );
}
