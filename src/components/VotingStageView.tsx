import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Clock, Search, X } from 'lucide-react';
import type { GameSession } from '../types/party';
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
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7">
      {/* Top Round Eyebrow + Countdown Clock */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <p className="party-eyebrow">
            ROUND {game.currentQuestionIndex + 1} OF {game.questions.length}
          </p>
          <p className="text-sm sm:text-base font-semibold text-[#F5F7FB] tabular-nums">
            {totalVotesCast} {expectedVoters > 0 ? `of ${expectedVoters}` : ''} votes cast
            {optimisticPick && !presentationMode ? ` · Your vote: ${optimisticPick}` : ''}
          </p>
        </div>

        {/* Game-Show Countdown Clock */}
        <div
          className={`inline-flex items-center gap-4 px-5 py-3 rounded-2xl border-4 border-[#0F1E3D] shadow-[0_6px_0_#0F1E3D] transition-colors ${
            isUrgent || isTimeUp
              ? 'bg-[#FFC24B] text-[#0F1E3D]'
              : 'bg-[#0F1E3D] text-[#F5F7FB]'
          }`}
        >
          <div className="text-left">
            <p
              className={`text-[12px] font-bold uppercase tracking-[0.08em] flex items-center gap-1.5 ${
                isUrgent || isTimeUp ? 'text-[#0F1E3D]' : 'text-[#FFC24B]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{isTimeUp ? 'Time Up' : isUrgent ? 'Final Seconds' : 'Time Left'}</span>
            </p>
            <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums leading-none mt-0.5">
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
                stroke={isUrgent || isTimeUp ? 'rgba(15, 30, 61, 0.2)' : 'rgba(245, 247, 251, 0.2)'}
                strokeWidth="5"
              />
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke={isUrgent || isTimeUp ? '#0F1E3D' : '#FFC24B'}
                strokeWidth="5"
                strokeDasharray={2 * Math.PI * 18}
                strokeDashoffset={(1 - progressRatio) * 2 * Math.PI * 18}
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </motion.div>

      {/* Signature Tilted Question / Prompt Card with 12px Gold Left Border & Tilted "?" Badge */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.08, ease: 'easeOut' }}
        className="relative pt-3"
      >
        <div className="party-card border-l-[12px] border-[#FFC24B] -rotate-1 p-6 sm:p-9 lg:p-10 relative">
          {/* Tilted Gold "?" Corner Badge */}
          <div
            aria-hidden="true"
            className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl bg-[#FFC24B] text-[#0F1E3D] border-4 border-[#0F1E3D] shadow-[0_5px_0_#0F1E3D] -rotate-8 flex items-center justify-center font-display text-3xl sm:text-4xl font-bold absolute -top-6 right-5 sm:right-8"
          >
            ?
          </div>

          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#4A5670] mb-2 pr-14">
            Question {game.currentQuestionIndex + 1} of {game.questions.length}
          </p>
          <h1 className="font-display text-[26px] sm:text-[34px] lg:text-[40px] font-bold text-[#0F1E3D] leading-[1.15] pr-10">
            {currentQuestion}
          </h1>

          {/* Linear Countdown Strip */}
          <div className="mt-6 h-3 w-full rounded-full bg-[#DCE3F2] overflow-hidden">
            <div
              className={`h-full rounded-full transition-colors ${
                isUrgent || isTimeUp ? 'bg-[#E0473B]' : 'bg-[#2F6BFF]'
              }`}
              style={{
                transform: `scaleX(${progressRatio})`,
                transformOrigin: 'left center',
              }}
            />
          </div>
        </div>
      </motion.div>

      {/* Presentation Mode Live Participation vs Voting Tiles */}
      {presentationMode ? (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: 'easeOut' }}
          className="party-panel p-10 text-center space-y-4"
        >
          <p className="party-eyebrow">SCREEN-SHARE PRESENTATION MODE</p>
          <p className="font-display text-4xl sm:text-5xl font-bold text-[#F5F7FB] tabular-nums">
            {totalVotesCast} {expectedVoters > 0 ? `/ ${expectedVoters}` : ''} Ballots Stamped
          </p>
          <p className="text-base text-[#B9C6E4] max-w-lg mx-auto">
            Votes are coming in live on everyone&apos;s devices. The Top 3 Podium will reveal automatically when the timer reaches 00s.
          </p>
        </motion.div>
      ) : !isJoinedInCurrentSession ? (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: 'easeOut' }}
          className="party-card p-7 sm:p-8 max-w-lg mx-auto"
        >
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#4A5670] mb-1">
            Quick Check-In
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1E3D] mb-2">
            Enter your name to cast your vote
          </h2>
          <p className="text-base text-[#4A5670] mb-5">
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
              className="party-input flex-1 px-4 min-h-[52px] text-base font-semibold"
            />
            <button
              type="submit"
              disabled={joiningLate || !lateName.trim()}
              className="party-btn-primary px-6 min-h-[52px] text-base whitespace-nowrap cursor-pointer"
            >
              {joiningLate ? 'Joining...' : 'Join & Vote'}
            </button>
          </form>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: 'easeOut' }}
          className="space-y-5"
        >
          {/* Search & Status Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-5 h-5 text-[#4A5670] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                disabled={isTimeUp}
                placeholder={`Quick filter ${game.nominees.length} teammates...`}
                aria-label="Filter teammate choices"
                className="party-input w-full pl-11 pr-10 min-h-[50px] text-base font-semibold placeholder:text-[#4A5670]/70 disabled:opacity-60"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#4A5670] hover:text-[#0F1E3D] cursor-pointer"
                  aria-label="Clear filter"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="text-sm sm:text-base font-semibold text-[#F5F7FB]">
              {isTimeUp ? (
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F1E3D] text-[#FFC24B]">
                  Voting closed · Preparing Top 3 Podium...
                </span>
              ) : optimisticPick ? (
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFC24B] text-[#0F1E3D] font-bold shadow-[0_4px_0_#0F1E3D]">
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Your vote: {optimisticPick} (tap another to switch)</span>
                </span>
              ) : (
                <span>Tap one teammate below to lock in your vote</span>
              )}
            </div>
          </div>

          {voteError && (
            <div className="px-4 py-3 rounded-2xl bg-[#F5F7FB] border-3 border-[#E0473B] text-sm font-bold text-[#E0473B]">
              {voteError}
            </div>
          )}

          {/* Paper-White Voting Tiles Grid */}
          {sortedNominees.length === 0 ? (
            <div className="party-card p-10 text-center text-[#4A5670] text-base">
              No teammate matches &ldquo;{searchTerm}&rdquo;.{' '}
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="text-[#2F6BFF] font-bold underline cursor-pointer"
              >
                Show all {game.nominees.length}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-3.5">
              {sortedNominees.map((nominee) => {
                const isSelected = optimisticPick === nominee;
                return (
                  <button
                    key={nominee}
                    type="button"
                    disabled={isTimeUp}
                    onClick={() => void handleSelectNominee(nominee)}
                    className={`min-h-[60px] px-4 py-3 text-left flex flex-col justify-center gap-1 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC24B] ${
                      isSelected
                        ? 'party-vote-tile-selected'
                        : isTimeUp
                          ? 'party-vote-tile opacity-60'
                          : 'party-vote-tile'
                    }`}
                  >
                    <span className="font-display text-base sm:text-lg font-bold leading-snug break-words">
                      {nominee}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.06em] text-[#0F1E3D]">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Your vote</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      {/* Round Progress Pill Bars at the Bottom */}
      <div
        aria-label={`Round ${game.currentQuestionIndex + 1} of ${game.questions.length}`}
        className="pt-3 flex items-center justify-center gap-2.5 max-w-md mx-auto"
      >
        {game.questions.map((_, idx) => {
          const isFinished = idx < game.currentQuestionIndex;
          const isCurrent = idx === game.currentQuestionIndex;
          return (
            <span
              key={idx}
              className={`h-2.5 flex-1 rounded-full transition-colors ${
                isCurrent
                  ? 'bg-[#FFC24B] shadow-[0_2px_0_#0F1E3D]'
                  : isFinished
                    ? 'bg-[#FFC24B]/45'
                    : 'bg-white/25'
              }`}
            />
          );
        })}
      </div>
    </section>
  );
}
