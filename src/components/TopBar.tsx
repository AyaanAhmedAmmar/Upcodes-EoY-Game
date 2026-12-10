import { Volume2, VolumeX } from 'lucide-react';
import type { GameSession } from '../types/party';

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
    <header className="sticky top-0 z-30 border-b border-sky-300/15 bg-[#071529]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => e.preventDefault()}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          UpCodes Party
        </a>

        {/* Zone 2: Clean Unboxed Phase Metadata & Audio Control */}
        <div className="hidden md:flex items-center gap-6 text-sm text-sky-200/85 min-w-0">
          <span className="truncate font-medium tabular-nums">{phaseSummary}</span>
          {playerName && (
            <>
              <span aria-hidden="true" className="text-sky-400/40">
                ·
              </span>
              <span className="truncate max-w-[180px] text-slate-300">
                Playing as {playerName}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-sky-400/40">
            ·
          </span>
          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center gap-1.5 text-sky-200/80 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 rounded"
            aria-label={muted ? 'Unmute party sound effects' : 'Mute party sound effects'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{muted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            className="md:hidden p-2.5 text-sky-200/85 hover:text-white transition-colors cursor-pointer"
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={onPrimaryHostAction}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {isAdmin ? 'Host Setup' : 'Host Sign In'}
          </button>
        </div>
      </div>
    </header>
  );
}
