import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { ChevronDown, ChevronUp, Crown } from 'lucide-react';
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

  const { totalVotes, ranked, votedOnly, podium } = useMemo(
    () => tallyRoundVotes(roundVotes, game.nominees),
    [roundVotes, game.nominees]
  );

  // Trigger reveal fanfare & game-show gold/blue confetti once per question result reveal
  useEffect(() => {
    if (totalVotes === 0) return;
    playRevealFanfare(muted);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setTimeout(() => {
      void confetti({
        particleCount: 80,
        spread: 72,
        origin: { y: 0.5 },
        colors: ['#FFC24B', '#F5F7FB', '#2F6BFF', '#0F1E3D'],
      });
    }, 350);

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
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 lg:py-10 space-y-8">
      {/* Header Title Block */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="text-center space-y-3 max-w-4xl mx-auto"
      >
        <p className="party-eyebrow">
          ROUND {game.currentQuestionIndex + 1} OF {game.questions.length} · OFFICIAL RESULTS ·{' '}
          {totalVotes} {totalVotes === 1 ? 'VOTE' : 'VOTES'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#F5F7FB] leading-tight">
          {currentQuestion}
        </h1>
        <p className="font-hand text-2xl text-[#FFC24B]">
          {isAdmin
            ? isLastQuestion
              ? 'Ready to reveal the Grand Finale whenever you are!'
              : `Discuss the verdict, then launch Round ${game.currentQuestionIndex + 2}!`
            : isLastQuestion
              ? 'Waiting for Host to open the Grand Finale...'
              : `Waiting for Host to start Round ${game.currentQuestionIndex + 2}...`}
        </p>
      </motion.div>

      {/* Top 3 Podium Reveal — Large Gold Winner Card with Rotated "APPROVED" Stamp */}
      {totalVotes === 0 ? (
        <div className="party-card p-12 text-center max-w-2xl mx-auto">
          <p className="font-display text-3xl font-bold text-[#0F1E3D] mb-2">
            No votes were cast this round
          </p>
          <p className="text-base text-[#4A5670] max-w-md mx-auto">
            {isAdmin
              ? 'You can replay this question from the Host bar below or continue to the next question.'
              : 'Hang tight — the host can re-run this round or move on to the next question.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end max-w-5xl mx-auto pt-4">
          {/* 2nd Place (Left on Desktop) */}
          <div className="order-2 md:order-1">
            {secondPlace ? (
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.2, ease: 'easeOut' }}
                className="party-card p-6 text-center flex flex-col justify-between md:min-h-[245px]"
              >
                <div>
                  <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#4A5670] mb-3">
                    2nd Place {secondPlace.nominees.length > 1 ? '· Tied' : ''}
                  </p>
                  <div className="w-12 h-12 rounded-2xl bg-[#0F1E3D] text-[#F5F7FB] font-display font-bold text-base mx-auto flex items-center justify-center mb-3">
                    {secondPlace.nominees.length === 1
                      ? getInitials(secondPlace.nominees[0].name)
                      : `${secondPlace.nominees.length}×`}
                  </div>
                  <div className="space-y-1 min-w-0">
                    {secondPlace.nominees.map((nominee) => (
                      <h3
                        key={nominee.name}
                        className={`font-display font-bold text-[#0F1E3D] leading-snug break-words ${
                          nominee.name.length > 18 ? 'text-xl' : 'text-2xl'
                        }`}
                      >
                        {nominee.name}
                      </h3>
                    ))}
                  </div>
                </div>
                <div className="mt-5 pt-4 border-t-2 border-[#DCE3F2] font-display text-base font-bold text-[#2F6BFF] tabular-nums">
                  {secondPlace.votes} {secondPlace.votes === 1 ? 'vote' : 'votes'} ·{' '}
                  {secondPlace.percentage}%
                </div>
              </motion.div>
            ) : (
              <div className="hidden md:block" />
            )}
          </div>

          {/* 1st Place Winner (Large Gold Card that Pops In with Rotated APPROVED Stamp) */}
          <div className="order-1 md:order-2">
            {firstPlace && (
              <motion.div
                initial={{ opacity: 0, scale: 0.6, rotate: -5 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 18,
                  delay: 0.1,
                }}
                className="relative rounded-[24px] bg-[#FFC24B] border-4 border-[#0F1E3D] shadow-[0_10px_0_#0F1E3D] p-7 sm:p-8 text-center text-[#0F1E3D] md:min-h-[325px] flex flex-col justify-between"
              >
                <span className="party-stamp absolute -top-5 right-4 px-3.5 py-1.5 text-xs sm:text-sm font-bold uppercase tracking-[0.1em]">
                  APPROVED
                </span>

                <div className="pt-3">
                  <div className="w-16 h-16 rounded-2xl bg-[#0F1E3D] text-[#FFC24B] mx-auto flex items-center justify-center mb-4 shadow-[0_4px_0_rgba(15,30,61,0.3)]">
                    <Crown className="w-8 h-8" />
                  </div>
                  <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#0F1E3D] mb-2">
                    {firstPlace.nominees.length > 1
                      ? `Co-Winners (${firstPlace.nominees.length}-Way Tie)`
                      : 'Winner · 1st Place'}
                  </p>
                  <div className="space-y-1.5 min-w-0">
                    {firstPlace.nominees.map((nominee) => (
                      <h2
                        key={nominee.name}
                        className={`font-display font-bold text-[#0F1E3D] leading-tight break-words ${
                          firstPlace.nominees.length > 1 || nominee.name.length > 18
                            ? 'text-2xl sm:text-3xl'
                            : 'text-3xl sm:text-4xl'
                        }`}
                      >
                        {nominee.name}
                      </h2>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t-3 border-[#0F1E3D]/20 font-display text-xl font-bold text-[#0F1E3D] tabular-nums">
                  {firstPlace.votes} {firstPlace.votes === 1 ? 'vote' : 'votes'} ·{' '}
                  {firstPlace.percentage}%
                </div>
              </motion.div>
            )}
          </div>

          {/* 3rd Place (Right on Desktop) */}
          <div className="order-3">
            {thirdPlace ? (
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.3, ease: 'easeOut' }}
                className="party-card p-6 text-center flex flex-col justify-between md:min-h-[215px]"
              >
                <div>
                  <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#4A5670] mb-3">
                    3rd Place {thirdPlace.nominees.length > 1 ? '· Tied' : ''}
                  </p>
                  <div className="w-11 h-11 rounded-2xl bg-[#182B52] text-[#F5F7FB] font-display font-bold text-sm mx-auto flex items-center justify-center mb-3">
                    {thirdPlace.nominees.length === 1
                      ? getInitials(thirdPlace.nominees[0].name)
                      : `${thirdPlace.nominees.length}×`}
                  </div>
                  <div className="space-y-1 min-w-0">
                    {thirdPlace.nominees.map((nominee) => (
                      <h3
                        key={nominee.name}
                        className={`font-display font-bold text-[#0F1E3D] leading-snug break-words ${
                          nominee.name.length > 18 ? 'text-lg' : 'text-xl'
                        }`}
                      >
                        {nominee.name}
                      </h3>
                    ))}
                  </div>
                </div>
                <div className="mt-5 pt-4 border-t-2 border-[#DCE3F2] font-display text-base font-bold text-[#2F6BFF] tabular-nums">
                  {thirdPlace.votes} {thirdPlace.votes === 1 ? 'vote' : 'votes'} ·{' '}
                  {thirdPlace.percentage}%
                </div>
              </motion.div>
            ) : (
              <div className="hidden md:block" />
            )}
          </div>
        </div>
      )}

      {/* Full Vote Breakdown — Horizontal Bars in Paper White with Navy Labels; Winning Bar in Gold */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.35, ease: 'easeOut' }}
        className="party-panel overflow-hidden"
      >
        <div className="px-6 py-5 border-b-2 border-[#0F1E3D]/50 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setBreakdownOpen((prev) => !prev)}
            className="inline-flex items-center gap-3 text-left cursor-pointer group min-h-[44px]"
          >
            <h3 className="font-display text-2xl font-bold text-[#F5F7FB] group-hover:text-[#FFC24B] transition-colors">
              Full Vote Breakdown
            </h3>
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#B9C6E4] tabular-nums">
              {votedOnly.length} of {game.nominees.length} received votes
            </span>
            {breakdownOpen ? (
              <ChevronUp className="w-5 h-5 text-[#FFC24B]" />
            ) : (
              <ChevronDown className="w-5 h-5 text-[#FFC24B]" />
            )}
          </button>

          {breakdownOpen && (
            <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#0F1E3D]">
              <button
                type="button"
                onClick={() => setBreakdownFilter('voted')}
                className={`px-4 py-2 min-h-[40px] text-xs font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                  breakdownFilter === 'voted'
                    ? 'bg-[#FFC24B] text-[#0F1E3D]'
                    : 'text-[#B9C6E4] hover:text-[#F5F7FB]'
                }`}
              >
                Received Votes ({votedOnly.length})
              </button>
              <button
                type="button"
                onClick={() => setBreakdownFilter('all')}
                className={`px-4 py-2 min-h-[40px] text-xs font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                  breakdownFilter === 'all'
                    ? 'bg-[#FFC24B] text-[#0F1E3D]'
                    : 'text-[#B9C6E4] hover:text-[#F5F7FB]'
                }`}
              >
                All {game.nominees.length} Choices
              </button>
            </div>
          )}
        </div>

        {breakdownOpen && (
          <div className="p-6 space-y-3">
            {visibleBreakdown.length === 0 ? (
              <p className="text-base text-[#B9C6E4] text-center py-6">
                No votes cast in this round yet.
              </p>
            ) : (
              visibleBreakdown.map((item) => {
                const isLeader = item.votes > 0 && item.rank === 1;
                const barWidth = item.votes > 0 ? Math.max(12, (item.votes / maxVotes) * 100) : 0;
                return (
                  <div
                    key={item.name}
                    className="grid grid-cols-12 items-center gap-3 sm:gap-4"
                  >
                    {/* Horizontal Bar with Navy Label */}
                    <div className="col-span-8 sm:col-span-9 bg-[#0F1E3D] rounded-2xl p-1.5 overflow-hidden">
                      <div
                        className={`min-h-[42px] px-4 rounded-xl flex items-center justify-between gap-2 transition-all duration-300 ${
                          isLeader
                            ? 'bg-[#FFC24B] text-[#0F1E3D]'
                            : item.votes > 0
                              ? 'bg-[#F5F7FB] text-[#0F1E3D]'
                              : 'bg-transparent text-[#B9C6E4]'
                        }`}
                        style={{
                          width: item.votes > 0 ? `${barWidth}%` : '100%',
                          minWidth: item.votes > 0 ? '145px' : undefined,
                        }}
                      >
                        <span className="font-display text-sm sm:text-base font-bold truncate">
                          {item.votes > 0 ? `#${item.rank} ` : ''}
                          {item.name}
                        </span>
                        {isLeader && (
                          <span className="text-[11px] font-bold uppercase tracking-[0.06em] shrink-0 hidden sm:inline">
                            Winner
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Explicit Vote Count Next to Each Bar */}
                    <div className="col-span-4 sm:col-span-3 text-right font-display text-sm sm:text-base font-bold tabular-nums text-[#F5F7FB] whitespace-nowrap">
                      <span className={isLeader ? 'text-[#FFC24B]' : 'text-[#F5F7FB]'}>
                        {item.votes} {item.votes === 1 ? 'vote' : 'votes'}
                      </span>
                      <span className="text-[#B9C6E4] font-sans text-xs sm:text-sm font-semibold ml-1.5">
                        ({item.percentage}%)
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </motion.div>

      {/* Round Progress Pill Bars at the Bottom */}
      <div
        aria-label={`Round ${game.currentQuestionIndex + 1} of ${game.questions.length}`}
        className="pt-2 flex items-center justify-center gap-2.5 max-w-md mx-auto"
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
