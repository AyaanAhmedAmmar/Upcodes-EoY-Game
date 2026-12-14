import { Volume2, VolumeX } from 'lucide-react';
import type { GameSession } from '../types/party';
import { UpCodesPinLogo } from './UpCodesPinLogo';

interface TopBarProps {
  game: GameSession | null;
  playerCount: number;
  playerName: string | null;
  isAdmin: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onPrimaryHostAction: () => void;
}

export function TopBar({
  game,
  playerCount,
  playerName,
  isAdmin,
  muted,
  onToggleMute,
  onPrimaryHostAction,
}: TopBarProps) {
  const phaseSummary = (() => {
    if (!game) return 'Party Setup';
    if (game.status === 'lobby') return `Lobby · ${playerCount} joined`;
    if (game.status === 'voting') {
      return `Question ${game.currentQuestionIndex + 1} of ${game.questions.length} · Live Voting`;
    }
    if (game.status === 'results') {
      return `Question ${game.currentQuestionIndex + 1} of ${game.questions.length} · Top 3 Reveal`;
    }
    return `Grand Finale · ${game.questions.length} Awards`;
  })();

  return (
    <header className="sticky top-0 z-30 pointer-events-none pt-3 px-3 sm:px-6 lg:px-8">
      <div className="pointer-events-auto max-w-7xl mx-auto party-card border-[3px] border-[#0F1E3D] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Brand Lockup with Official UpCodes Pin Mark */}
        <a
          href="#top"
          onClick={(e) => e.preventDefault()}
          className="inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F1E3D] whitespace-nowrap shrink-0"
        >
          <UpCodesPinLogo className="w-11 h-11 sm:w-12 sm:h-12 shrink-0" />
          <span>UpCodes Party</span>
        </a>

        {/* Zone 2: Phase Status & Sound Toggle */}
        <div className="hidden md:flex items-center gap-4 text-sm text-[#4A5670] min-w-0">
          <span className="inline-flex items-center px-3 py-1 rounded-xl bg-[#0F1E3D] party-eyebrow truncate tabular-nums">
            {phaseSummary}
          </span>
          {playerName && (
            <>
              <span aria-hidden="true" className="text-[#4A5670]/40 font-bold">
                ·
              </span>
              <span className="truncate max-w-[180px] text-[#0F1E3D] font-bold">
                Playing as {playerName}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-[#4A5670]/40 font-bold">
            ·
          </span>
          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#DCE3F2] bg-[#F5F7FB] text-[#0F1E3D] hover:border-[#2F6BFF] hover:text-[#2F6BFF] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF] min-h-[44px]"
            aria-label={muted ? 'Unmute party sound effects' : 'Mute party sound effects'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{muted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            className="md:hidden p-2.5 min-h-[48px] min-w-[48px] rounded-2xl border-2 border-[#DCE3F2] inline-flex items-center justify-center text-[#0F1E3D] hover:border-[#2F6BFF] hover:text-[#2F6BFF] transition-colors cursor-pointer"
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={onPrimaryHostAction}
            className="party-btn-primary px-4 sm:px-5 min-h-[48px] py-2 text-sm whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
          >
            {isAdmin ? 'Host Setup' : 'Host Sign In'}
          </button>
        </div>
      </div>
    </header>
  );
}
