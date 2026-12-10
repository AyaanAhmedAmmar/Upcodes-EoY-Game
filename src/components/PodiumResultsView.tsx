import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { Award, ChevronDown, ChevronUp, Crown } from 'lucide-react';
import { EMBLEM_IMAGE_PATH } from '../constants/partyDefaults';
import type { GameSession, PodiumGroup, RoundVote } from '../types/party';
import { getInitials, tallyRoundVotes } from '../utils/tally';
import { playRevealFanfare } from '../utils/sound';

interface PodiumResultsViewProps {
  game: GameSession;
  roundVotes: RoundVote[];
  muted: boolean;
  isAdmin: boolean;
}

export function PodiumResultsView({
  game,
  roundVotes,
  muted,
  isAdmin,
}: PodiumResultsViewProps) {
  const [breakdownOpen, setBreakdownOpen] = useState(true);
  const [breakdownFilter, setBreakdownFilter] = useState<'voted' | 'all'>('voted');
  const [emblemFailed, setEmblemFailed] = useState(false);

  const { totalVotes, ranked, votedOnly, podium } = useMemo(
    () => tallyRoundVotes(roundVotes, game.nominees),
    [roundVotes, game.nominees]
  );

  // Trigger reveal fanfare & Blueprint-Gold confetti once per question result reveal
  useEffect(() => {
    if (totalVotes === 0) return;
    playRevealFanfare(muted);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setTimeout(() => {
      void confetti({
        particleCount: 70,
        spread: 68,
        origin: { y: 0.55 },
        colors: ['#F59E0B', '#FCD34D', '#2563EB', '#93C5FD', '#FFFFFF'],
      });
    }, 520);

    return () => window.clearTimeout(timer);
    // Fire only when arriving at a specific question result
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.currentQuestionIndex, game.sessionVersion]);

  const currentQuestion =
    game.questions[game.currentQuestionIndex] || `Question ${game.currentQuestionIndex + 1}`;
  const isLastQuestion = game.currentQuestionIndex >= game.questions.length - 1;

  const firstPlace: PodiumGroup | undefined = podium.find((g) => g.rank === 1);
  const secondPlace: PodiumGroup | undefined = podium.find((g) => g.rank === 2);
  const thirdPlace: PodiumGroup | undefined = podium.find((g) => g.rank === 3);

  const visibleBreakdown = breakdownFilter === 'voted' ? votedOnly : ranked;
  const maxVotes = votedOnly[0]?.votes || 1;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-8">
      {/* Header Title Block */}
      <div className="rounded-2xl border border-sky-300/20 bg-[#122B4D]/95 p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-sky-200/80 tabular-nums">
            <span className="text-amber-300 font-semibold">
              Question {game.currentQuestionIndex + 1} of {game.questions.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>Official Results</span>
            <span aria-hidden="true">·</span>
            <span>
              {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'} recorded
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight">
            {currentQuestion}
          </h1>
        </div>

        <div className="shrink-0 flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl overflow-hidden border border-amber-400/40 bg-[#0B1F3A] shrink-0">
            {!emblemFailed ? (
              <img
                src={EMBLEM_IMAGE_PATH}
                alt="UpCodes Blueprint Gold Award Emblem"
                referrerPolicy="no-referrer"
                onError={() => setEmblemFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-amber-400">
                <Award className="w-8 h-8" />
              </div>
            )}
          </div>
          <div className="text-left">
            <p className="text-xs font-mono text-amber-300">DISCUSSION PAUSE</p>
            <p className="text-sm text-sky-100/85 max-w-[200px]">
              {isAdmin
                ? isLastQuestion
                  ? 'Advance to Grand Finale when ready.'
                  : `Start Question ${game.currentQuestionIndex + 2} when done discussing.`
                : isLastQuestion
                  ? 'Waiting for Host to open the Grand Finale.'
                  : `Waiting for Host to start Question ${game.currentQuestionIndex + 2}.`}
            </p>
          </div>
        </div>
      </div>

      {/* Top 3 Architectural Podium Reveal */}
      {totalVotes === 0 ? (
        <div className="rounded-2xl border border-dashed border-sky-300/25 bg-[#122B4D]/70 p-12 text-center">
          <p className="font-display text-2xl font-bold text-white mb-2">
            No votes were cast this round
          </p>
          <p className="text-sm text-sky-200/75 max-w-md mx-auto">
            {isAdmin
              ? 'You can replay this question from the Host bar below or continue to the next question.'
              : 'Hang tight — the host can re-run this round or move on to the next question.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-sky-300/20 bg-[#122B4D]/80 px-4 sm:px-8 pt-10 pb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-end max-w-5xl mx-auto">
            {/* 2nd Place (Left on Desktop, 2nd on Mobile) */}
            <div className="order-2 md:order-1">
              {secondPlace ? (
                <motion.div
                  initial={{ opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-xl border border-sky-300/25 bg-[#0B1F3A]/95 p-6 text-center flex flex-col justify-between md:min-h-[240px]"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-sky-300 mb-3">
                      2ND PLACE {secondPlace.nominees.length > 1 ? '· TIED' : ''}
                    </p>
                    <div className="w-12 h-12 rounded-xl bg-[#1B3B66] text-sky-100 font-mono font-semibold text-sm mx-auto flex items-center justify-center mb-3">
                      {secondPlace.nominees.length === 1
                        ? getInitials(secondPlace.nominees[0].name)
                        : `${secondPlace.nominees.length}×`}
                    </div>
                    <div className="space-y-1">
                      {secondPlace.nominees.map((nominee) => (
                        <h3
                          key={nominee.name}
                          className="font-display text-xl font-bold text-white leading-snug"
                        >
                          {nominee.name}
                        </h3>
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 pt-4 border-t border-sky-300/15 font-mono text-sm text-sky-200 tabular-nums">
                    {secondPlace.votes} {secondPlace.votes === 1 ? 'vote' : 'votes'} ·{' '}
                    {secondPlace.percentage}%
                  </div>
                </motion.div>
              ) : (
                <div className="hidden md:block" />
              )}
            </div>

            {/* 1st Place (Center, Elevated with Metallic Gold Approval Stamp) */}
            <div className="order-1 md:order-2">
              {firstPlace && (
                <motion.div
                  initial={{ opacity: 0, y: 36, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.45, delay: 0.48, ease: [0.16, 1, 0.3, 1] }}
                  className="relative rounded-2xl border-2 border-amber-400/80 vellum-sheet p-7 text-center text-slate-900 shadow-2xl md:min-h-[305px] flex flex-col justify-between"
                >
                  <motion.span
                    initial={{ opacity: 0, scale: 1.4, rotate: -14 }}
                    animate={{ opacity: 1, scale: 1, rotate: -5 }}
                    transition={{ duration: 0.28, delay: 0.78 }}
                    className="gold-stamp absolute -top-4 right-5 px-3 py-1 rounded text-xs font-mono font-bold uppercase tracking-wider shadow-sm"
                  >
                    #1 Most Likely
                  </motion.span>

                  <div className="pt-2">
                    <div className="w-16 h-16 rounded-2xl bg-[#0B1F3A] text-amber-400 mx-auto flex items-center justify-center mb-4 shadow-md">
                      <Crown className="w-8 h-8" />
                    </div>
                    <p className="font-mono text-xs font-semibold text-amber-700 mb-2">
                      {firstPlace.nominees.length > 1
                        ? `CO-WINNERS (${firstPlace.nominees.length}-WAY TIE)`
                        : '1ST PLACE WINNER'}
                    </p>
                    <div className="space-y-1.5">
                      {firstPlace.nominees.map((nominee) => (
                        <h2
                          key={nominee.name}
                          className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight"
                        >
                          {nominee.name}
                        </h2>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-200 font-mono text-base font-semibold text-[#1D4ED8] tabular-nums">
                    {firstPlace.votes} {firstPlace.votes === 1 ? 'vote' : 'votes'} ·{' '}
                    {firstPlace.percentage}%
                  </div>
                </motion.div>
              )}
            </div>

            {/* 3rd Place (Right on Desktop, 3rd on Mobile) */}
            <div className="order-3">
              {thirdPlace ? (
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-xl border border-sky-300/20 bg-[#0B1F3A]/85 p-6 text-center flex flex-col justify-between md:min-h-[200px]"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-sky-300/80 mb-3">
                      3RD PLACE {thirdPlace.nominees.length > 1 ? '· TIED' : ''}
                    </p>
                    <div className="w-11 h-11 rounded-xl bg-[#122B4D] text-sky-200 font-mono font-semibold text-xs mx-auto flex items-center justify-center mb-3">
                      {thirdPlace.nominees.length === 1
                        ? getInitials(thirdPlace.nominees[0].name)
                        : `${thirdPlace.nominees.length}×`}
                    </div>
                    <div className="space-y-1">
                      {thirdPlace.nominees.map((nominee) => (
                        <h3
                          key={nominee.name}
                          className="font-display text-lg font-bold text-white leading-snug"
                        >
                          {nominee.name}
                        </h3>
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 pt-4 border-t border-sky-300/15 font-mono text-sm text-sky-200/85 tabular-nums">
                    {thirdPlace.votes} {thirdPlace.votes === 1 ? 'vote' : 'votes'} ·{' '}
                    {thirdPlace.percentage}%
                  </div>
                </motion.div>
              ) : (
                <div className="hidden md:block" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Expandable Full Vote Breakdown */}
      <div className="vellum-sheet rounded-2xl border border-slate-200 text-slate-900 shadow-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setBreakdownOpen((prev) => !prev)}
            className="inline-flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-[#2563EB] transition-colors">
              Full Vote Breakdown
            </h3>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {votedOnly.length} of {game.nominees.length} received votes
            </span>
            {breakdownOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {breakdownOpen && (
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setBreakdownFilter('voted')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  breakdownFilter === 'voted'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Received Votes ({votedOnly.length})
              </button>
              <button
                type="button"
                onClick={() => setBreakdownFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  breakdownFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All {game.nominees.length} Choices
              </button>
            </div>
          )}
        </div>

        {breakdownOpen && (
          <div className="p-6">
            {visibleBreakdown.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                No votes cast in this round yet.
              </p>
            ) : (
              <div className="grid md:grid-cols-2 gap-x-8 gap-y-3.5">
                {visibleBreakdown.map((item) => {
                  const isLeader = item.votes > 0 && item.rank === 1;
                  const barWidth = item.votes > 0 ? Math.max(4, (item.votes / maxVotes) * 100) : 0;
                  return (
                    <div key={item.name} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="font-mono text-xs text-slate-400 w-6 shrink-0 tabular-nums">
                            {item.votes > 0 ? `#${item.rank}` : '—'}
                          </span>
                          <span
                            className={`truncate ${
                              isLeader ? 'font-bold text-slate-950' : 'font-medium text-slate-800'
                            }`}
                          >
                            {item.name}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-slate-600 shrink-0 tabular-nums">
                          {item.votes} {item.votes === 1 ? 'vote' : 'votes'} · {item.percentage}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isLeader ? 'bg-amber-500' : 'bg-[#2563EB]'
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
