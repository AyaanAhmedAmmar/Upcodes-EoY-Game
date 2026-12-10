import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  LogOut,
  Monitor,
  Play,
  RotateCcw,
  Settings,
  Trophy,
} from 'lucide-react';
import type { GameSession } from '../types/party';

interface HostCommandBarProps {
  game: GameSession | null;
  playerCount: number;
  currentRoundVotesCount: number;
  presentationMode: boolean;
  busy: boolean;
  onTogglePresentationMode: () => void;
  onOpenSetup: () => void;
  onStartRound: (questionIndex: number) => Promise<void>;
  onRevealResults: () => Promise<void>;
  onFinishGame: () => Promise<void>;
  onResetParty: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function HostCommandBar({
  game,
  playerCount,
  currentRoundVotesCount,
  presentationMode,
  busy,
  onTogglePresentationMode,
  onOpenSetup,
  onStartRound,
  onRevealResults,
  onFinishGame,
  onResetParty,
  onSignOut,
}: HostCommandBarProps) {
  const [linkCopied, setLinkCopied] = useState(false);

  if (!game) return null;

  const isLastQuestion = game.currentQuestionIndex >= game.questions.length - 1;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2200);
    } catch {
      // Ignore if clipboard API unavailable
    }
  };

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 border-t border-amber-400/35 bg-[#071529]/95 backdrop-blur-md shadow-2xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Live Host Telemetry & Utilities */}
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <span className="font-mono font-semibold text-amber-300 uppercase tracking-wide whitespace-nowrap">
            Host Dock
          </span>
          <span aria-hidden="true" className="text-sky-300/30">
            ·
          </span>
          <span className="font-mono text-sky-200 tabular-nums whitespace-nowrap">
            {game.status === 'voting'
              ? `${currentRoundVotesCount} / ${Math.max(playerCount, currentRoundVotesCount)} voted`
              : `${playerCount} in lobby`}
          </span>

          <div className="hidden sm:flex items-center gap-2 ml-2">
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-300/25 text-sky-100 hover:bg-[#122B4D] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {linkCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{linkCopied ? 'Link Copied' : 'Copy Invite Link'}</span>
            </button>

            <button
              type="button"
              onClick={onTogglePresentationMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                presentationMode
                  ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                  : 'border-sky-300/25 text-sky-100 hover:bg-[#122B4D]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>{presentationMode ? 'Exit Screen-Share' : 'Screen-Share Mode'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSetup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-300/25 text-sky-100 hover:bg-[#122B4D] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Roster & Questions</span>
            </button>

            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sky-300/80 hover:text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
              title="Sign out of Host Controls"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Right: Primary Authoritative Game Pacing Controls */}
        <div className="flex items-center gap-2.5 ml-auto">
          {game.status === 'lobby' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onStartRound(0)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#0B1F3A] font-bold text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Question 1 ({game.roundDurationSec}s)</span>
            </button>
          )}

          {game.status === 'voting' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onRevealResults()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#0B1F3A] font-bold text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>Reveal Results Now</span>
            </button>
          )}

          {game.status === 'results' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onStartRound(game.currentQuestionIndex)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-sky-300/25 text-sky-100 hover:bg-[#122B4D] disabled:opacity-60 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay Round</span>
              </button>

              {isLastQuestion ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onFinishGame()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#0B1F3A] font-bold text-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Trophy className="w-4 h-4" />
                  <span>Show Grand Finale</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onStartRound(game.currentQuestionIndex + 1)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#0B1F3A] font-bold text-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>
                    Start Question {game.currentQuestionIndex + 2} ({game.roundDurationSec}s)
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </>
          )}

          {game.status === 'finished' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onResetParty()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#0B1F3A] font-bold text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Start New Party Session</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
