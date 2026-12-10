import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Clock, Search, X } from 'lucide-react';
import type { GameSession } from '../types/party';
import { getInitials } from '../utils/tally';
import { playStampSound, playTickSound } from '../utils/sound';

interface VotingStageViewProps {
  game: GameSession;
  playerName: string;
  isJoinedInCurrentSession: boolean;
  selectedNominee: string | null;
  totalVotesCast: number;
  lobbyCount: number;
  muted: boolean;
  presentationMode: boolean;
  onJoinMidGame: (name: string) => Promise<void>;
  onCastVote: (nomineeName: string) => Promise<void>;
  onTimerExpiredAsHost?: () => void;
}

export function VotingStageView({
  game,
  playerName,
  isJoinedInCurrentSession,
  selectedNominee,
  totalVotesCast,
  lobbyCount,
  muted,
  presentationMode,
  onJoinMidGame,
  onCastVote,
  onTimerExpiredAsHost,
}: VotingStageViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [optimisticPick, setOptimisticPick] = useState<string | null>(selectedNominee);
  const [savingVote, setSavingVote] = useState(false);
  const [voteError, setVoteError] = useState('');
  const [lateName, setLateName] = useState(playerName);
  const [joiningLate, setJoiningLate] = useState(false);

  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, game.roundEndsAt - Date.now())
  );

  const lastTickSecRef = useRef<number | null>(null);
  const expiredTriggeredRef = useRef<boolean>(false);

  // Sync optimistic state when Firestore confirms or round changes
  useEffect(() => {
    setOptimisticPick(selectedNominee);
  }, [selectedNominee, game.currentQuestionIndex, game.sessionVersion]);

  // Reset search & expiry tracker whenever a new question round begins
  useEffect(() => {
    setSearchTerm('');
    setVoteError('');
    lastTickSecRef.current = null;
    expiredTriggeredRef.current = false;
    setRemainingMs(Math.max(0, game.roundEndsAt - Date.now()));
  }, [game.currentQuestionIndex, game.roundEndsAt, game.sessionVersion]);

  // Synchronized countdown loop anchored to game.roundEndsAt
  useEffect(() => {
    const updateTimer = () => {
      const left = Math.max(0, game.roundEndsAt - Date.now());
      setRemainingMs(left);

      const secLeft = Math.ceil(left / 1000);
      if (secLeft > 0 && secLeft <= 5 && lastTickSecRef.current !== secLeft) {
        lastTickSecRef.current = secLeft;
        playTickSound(muted, secLeft <= 3);
      }

      if (left <= 0 && !expiredTriggeredRef.current) {
        expiredTriggeredRef.current = true;
        if (onTimerExpiredAsHost) {
          onTimerExpiredAsHost();
        }
      }
    };

    updateTimer();
    const timer = window.setInterval(updateTimer, 100);
    return () => window.clearInterval(timer);
  }, [game.roundEndsAt, muted, onTimerExpiredAsHost]);

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const totalDurationMs = Math.max(1000, game.roundDurationSec * 1000);
  const progressRatio = Math.min(1, Math.max(0, remainingMs / totalDurationMs));
  const isTimeUp = remainingMs <= 0;
  const isUrgent = !isTimeUp && secondsLeft <= 5;

  const currentQuestion =
    game.questions[game.currentQuestionIndex] || `Question ${game.currentQuestionIndex + 1}`;

  const sortedNominees = useMemo(() => {
    const sorted = [...game.nominees].sort((a, b) => a.localeCompare(b));
    const q = searchTerm.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((name) => name.toLowerCase().includes(q));
  }, [game.nominees, searchTerm]);

  const handleSelectNominee = async (nomineeName: string) => {
    if (isTimeUp || !isJoinedInCurrentSession || savingVote) return;
    if (optimisticPick === nomineeName) return;

    const previous = optimisticPick;
    setOptimisticPick(nomineeName);
    setVoteError('');
    setSavingVote(true);
    playStampSound(muted);

    try {
      await onCastVote(nomineeName);
    } catch {
      setOptimisticPick(previous);
      setVoteError('Vote could not be saved — time may have expired.');
    } finally {
      setSavingVote(false);
    }
  };

  const handleLateJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lateName.trim();
    if (!trimmed) return;
    setJoiningLate(true);
    try {
      await onJoinMidGame(trimmed);
    } finally {
      setJoiningLate(false);
    }
  };

  const expectedVoters = Math.max(lobbyCount, totalVotesCast);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
      {/* Question & Synchronized 20s Countdown Header */}
      <div className="rounded-2xl border border-sky-300/20 bg-[#122B4D]/95 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-sky-200/85 tabular-nums">
              <span className="text-amber-300 font-semibold">
                Question {game.currentQuestionIndex + 1} of {game.questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {totalVotesCast} {expectedVoters > 0 ? `of ${expectedVoters}` : ''} votes cast
              </span>
              {optimisticPick && !presentationMode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300">Ballot stamped: {optimisticPick}</span>
                </>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight">
              {currentQuestion}
            </h1>
          </div>

          {/* High-Contrast Architectural Timer */}
          <div
            className={`shrink-0 rounded-xl border px-5 py-4 min-w-[180px] flex items-center justify-between gap-4 transition-colors ${
              isTimeUp
                ? 'bg-[#0B1F3A] border-amber-400/50 text-amber-300'
                : isUrgent
                  ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                  : 'bg-[#0B1F3A] border-sky-300/25 text-white'
            }`}
          >
            <div>
              <p className="text-xs font-mono uppercase tracking-wide opacity-80 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{isTimeUp ? 'Time Up' : isUrgent ? 'Final Seconds' : 'Time Left'}</span>
              </p>
              <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums leading-none mt-1">
                {String(secondsLeft).padStart(2, '0')}s
              </p>
            </div>
            <div className="w-12 h-12 relative flex items-center justify-center shrink-0">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke="rgba(148, 197, 255, 0.2)"
                  strokeWidth="4"
                />
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke={isUrgent || isTimeUp ? '#F59E0B' : '#2563EB'}
                  strokeWidth="4"
                  strokeDasharray={2 * Math.PI * 18}
                  strokeDashoffset={(1 - progressRatio) * 2 * Math.PI * 18}
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Precision Linear Progress Bar */}
        <div className="mt-6 h-2 w-full rounded-full bg-[#071529] overflow-hidden">
          <div
            className={`h-full transition-colors ${
              isUrgent || isTimeUp ? 'bg-amber-400' : 'bg-[#2563EB]'
            }`}
            style={{
              transform: `scaleX(${progressRatio})`,
              transformOrigin: 'left center',
            }}
          />
        </div>
      </div>

      {/* Presentation Mode Live Participation Display vs Guest Ballot Sheet */}
      {presentationMode ? (
        <div className="rounded-2xl border border-sky-300/20 bg-[#122B4D]/80 p-10 text-center space-y-4">
          <p className="font-mono text-xs uppercase tracking-widest text-amber-300">
            Screen-Share Presentation Mode
          </p>
          <p className="font-display text-3xl sm:text-4xl font-bold text-white tabular-nums">
            {totalVotesCast} {expectedVoters > 0 ? `/ ${expectedVoters}` : ''} Ballots Stamped
          </p>
          <p className="text-sm text-sky-200/80 max-w-lg mx-auto">
            Votes are coming in live on everyone&apos;s devices. The Top 3 Podium will reveal automatically when the timer reaches 00s.
          </p>
        </div>
      ) : !isJoinedInCurrentSession ? (
        <div className="vellum-sheet rounded-2xl border border-slate-200 p-8 max-w-lg mx-auto text-slate-900 shadow-xl">
          <p className="text-xs font-mono text-slate-500 mb-2">QUICK CHECK-IN</p>
          <h2 className="font-display text-2xl font-bold mb-2">
            Enter your name to cast your vote
          </h2>
          <p className="text-sm text-slate-600 mb-5">
            Voting is live right now — enter your name and jump straight into the ballot.
          </p>
          <form onSubmit={handleLateJoin} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              maxLength={50}
              value={lateName}
              onChange={(e) => setLateName(e.target.value)}
              placeholder="Your name"
              autoFocus
              className="flex-1 px-4 py-3 rounded-lg border border-slate-300 bg-white text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="submit"
              disabled={joiningLate || !lateName.trim()}
              className="px-5 py-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white font-semibold text-sm whitespace-nowrap cursor-pointer"
            >
              {joiningLate ? 'Joining...' : 'Join & Vote'}
            </button>
          </form>
        </div>
      ) : (
        <div className="vellum-sheet rounded-2xl border border-slate-200 p-5 sm:p-7 text-slate-900 shadow-xl">
          {/* Ballot Toolbar: Instant Filter + Selection Status */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-200">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                disabled={isTimeUp}
                placeholder={`Quick filter ${game.nominees.length} teammates...`}
                aria-label="Filter teammate choices"
                className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear filter"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 text-sm">
              {isTimeUp ? (
                <span className="font-semibold text-amber-700">
                  Voting closed · Preparing Top 3 Podium...
                </span>
              ) : optimisticPick ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8]">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Voted for {optimisticPick} (tap another to switch)</span>
                </span>
              ) : (
                <span className="text-slate-600">
                  Tap one teammate below to lock in your vote
                </span>
              )}
            </div>
          </div>

          {voteError && (
            <div className="mb-4 px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {voteError}
            </div>
          )}

          {/* 40-Choice High-Speed Grid */}
          {sortedNominees.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              No teammate matches &ldquo;{searchTerm}&rdquo;.{' '}
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="text-[#2563EB] font-semibold underline cursor-pointer"
              >
                Show all {game.nominees.length}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {sortedNominees.map((nominee) => {
                const isSelected = optimisticPick === nominee;
                return (
                  <motion.button
                    key={nominee}
                    type="button"
                    disabled={isTimeUp}
                    whileTap={!isTimeUp ? { scale: 0.97 } : undefined}
                    onClick={() => void handleSelectNominee(nominee)}
                    className={`group relative min-h-[54px] px-3 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                      isSelected
                        ? 'bg-[#2563EB] border-[#1D4ED8] text-white shadow-md'
                        : isTimeUp
                          ? 'bg-slate-50 border-slate-200 text-slate-400'
                          : 'bg-white border-slate-200 hover:border-[#2563EB] hover:bg-blue-50/50 text-slate-900'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg font-mono text-xs font-semibold flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-amber-400 text-[#0B1F3A]'
                          : 'bg-slate-100 text-slate-700 group-hover:bg-[#2563EB]/10 group-hover:text-[#1D4ED8]'
                      }`}
                    >
                      {isSelected ? <Check className="w-4 h-4 stroke-[2.5]" /> : getInitials(nominee)}
                    </span>
                    <span className="text-sm font-semibold leading-tight truncate flex-1">
                      {nominee}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
