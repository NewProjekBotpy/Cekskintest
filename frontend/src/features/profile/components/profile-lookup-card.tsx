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
      className="absolute right-0 top-[-76px] z-10 w-[clamp(250px,60%,570px)] max-w-full rounded-t-[20px] border border-b-0 border-[#5c91c3]/90 bg-gradient-to-br from-[#234f8f] via-[#1b427b] to-[#123263] px-2.5 pb-3 pt-2.5 shadow-[0_8px_22px_rgba(15,72,145,.32)]"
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
            className="h-10 w-full min-w-0 rounded-[7px] border border-[#ffe17a] bg-[#f2d15b] px-2 text-[clamp(9px,1.15vw,13px)] font-semibold text-[#283344] shadow-inner outline-none transition placeholder:font-medium placeholder:text-[#77715f] focus:border-white focus:ring-2 focus:ring-[#9bdcff]/65 sm:px-3"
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
            className="h-10 w-full min-w-0 rounded-[7px] border border-[#ffe17a] bg-[#f2d15b] px-2 text-[clamp(9px,1.15vw,13px)] font-semibold text-[#283344] shadow-inner outline-none transition placeholder:font-medium placeholder:text-[#77715f] focus:border-white focus:ring-2 focus:ring-[#9bdcff]/65 sm:px-3"
          />
        </label>

        <button
          type="submit"
          disabled={!canRead}
          data-testid="button-read-profile"
          className="inline-flex h-9 w-full min-w-0 items-center justify-center rounded-[6px] border border-[#9bdcff]/80 bg-gradient-to-b from-[#a4e5ff] to-[#48b8ea] px-1.5 text-[clamp(8px,1vw,11px)] font-extrabold text-[#09223b] shadow-[0_2px_0_rgba(5,26,51,.55)] transition hover:brightness-105 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55"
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
