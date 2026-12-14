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
    <footer className="fixed bottom-0 inset-x-0 z-40 pointer-events-none pb-3 px-3 sm:px-6 lg:px-8">
      <div className="pointer-events-auto max-w-7xl mx-auto party-card border-[3px] border-[#0F1E3D] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Live Host Telemetry & Utilities */}
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <span className="inline-flex items-center px-3 py-1 rounded-xl bg-[#0F1E3D] party-eyebrow whitespace-nowrap">
            Host Dock
          </span>
          <span aria-hidden="true" className="text-[#4A5670]/40 font-bold">
            ·
          </span>
          <span className="font-display font-bold text-[#0F1E3D] tabular-nums whitespace-nowrap">
            {game.status === 'voting'
              ? `${currentRoundVotesCount} / ${Math.max(playerCount, currentRoundVotesCount)} voted`
              : `${playerCount} in lobby`}
          </span>

          <div className="hidden sm:flex items-center gap-2 ml-1">
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-2xl border-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                linkCopied
                  ? 'border-[#0F1E3D] bg-[#FFC24B] text-[#0F1E3D]'
                  : 'border-[#DCE3F2] bg-[#F5F7FB] text-[#0F1E3D] hover:border-[#2F6BFF] hover:text-[#2F6BFF]'
              }`}
            >
              {linkCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{linkCopied ? 'Link Copied' : 'Copy Invite Link'}</span>
            </button>

            <button
              type="button"
              onClick={onTogglePresentationMode}
              className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-2xl border-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                presentationMode
                  ? 'border-[#0F1E3D] bg-[#FFC24B] text-[#0F1E3D]'
                  : 'border-[#DCE3F2] bg-[#F5F7FB] text-[#0F1E3D] hover:border-[#2F6BFF] hover:text-[#2F6BFF]'
              }`}
            >
              <Monitor className="w-4 h-4" />
              <span>{presentationMode ? 'Exit Screen-Share' : 'Screen-Share Mode'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSetup}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-2xl border-2 border-[#DCE3F2] bg-[#F5F7FB] text-[#0F1E3D] hover:border-[#2F6BFF] hover:text-[#2F6BFF] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>Roster & Questions</span>
            </button>

            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-2xl text-[#4A5670] hover:text-[#0F1E3D] hover:bg-[#DCE3F2]/50 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              title="Sign out of Host Controls"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Right: Primary Authoritative Game Pacing Controls */}
        <div className="flex items-center gap-3 ml-auto">
          {game.status === 'lobby' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onStartRound(0)}
              className="party-btn-primary inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 text-sm whitespace-nowrap cursor-pointer"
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
              className="party-btn-primary inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 text-sm whitespace-nowrap cursor-pointer"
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
                className="inline-flex items-center gap-1.5 min-h-[48px] px-4 py-2.5 rounded-2xl border-[3px] border-[#0F1E3D] bg-[#F5F7FB] text-[#0F1E3D] hover:bg-[#DCE3F2]/60 disabled:opacity-60 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay Round</span>
              </button>

              {isLastQuestion ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onFinishGame()}
                  className="party-btn-primary inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 text-sm whitespace-nowrap cursor-pointer"
                >
                  <Trophy className="w-4 h-4" />
                  <span>Show Grand Finale</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onStartRound(game.currentQuestionIndex + 1)}
                  className="party-btn-primary inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 text-sm whitespace-nowrap cursor-pointer"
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
              className="party-btn-primary inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 text-sm whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Start New Party Session</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
