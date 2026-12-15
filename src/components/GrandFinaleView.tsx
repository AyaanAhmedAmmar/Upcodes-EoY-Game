import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { Check, Copy, Crown } from 'lucide-react';
import type { GameSession, RoundVote } from '../types/party';
import { tallyRoundVotes } from '../utils/tally';
import { playRevealFanfare } from '../utils/sound';

interface GrandFinaleViewProps {
  game: GameSession;
  allSessionVotes: RoundVote[];
  lobbyCount: number;
  muted: boolean;
}

export function GrandFinaleView({
  game,
  allSessionVotes,
  lobbyCount,
  muted,
}: GrandFinaleViewProps) {
  const [copied, setCopied] = useState(false);

  const summaryByQuestion = useMemo(() => {
    return game.questions.map((question, idx) => {
      const roundVotes = allSessionVotes.filter((v) => v.questionIndex === idx);
      const result = tallyRoundVotes(roundVotes, game.nominees);
      const winners = result.podium.find((g) => g.rank === 1)?.nominees ?? [];
      return {
        index: idx,
        question,
        totalVotes: result.totalVotes,
        winners,
        topVotes: winners[0]?.votes ?? 0,
        topPct: winners[0]?.percentage ?? 0,
      };
    });
  }, [game.questions, game.nominees, allSessionVotes]);

  useEffect(() => {
    playRevealFanfare(muted);
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setTimeout(() => {
      void confetti({
        particleCount: 110,
        spread: 88,
        origin: { y: 0.42 },
        colors: ['#FFC24B', '#F5F7FB', '#2F6BFF', '#0F1E3D'],
      });
    }, 250);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.sessionVersion]);

  const handleCopySummary = async () => {
    const lines = [
      `🏆 ${game.title} — Official Superlative Winners`,
      '',
      ...summaryByQuestion.map((item) => {
        const winnerText =
          item.winners.length > 0
            ? `${item.winners.map((w) => w.name).join(' & ')} (${item.topVotes} votes, ${item.topPct}%)`
            : 'No votes cast';
        return `${item.index + 1}. ${item.question}\n   → ${winnerText}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked in restricted iframe contexts.
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-8">
      {/* Gold Trophy Emoji 🏆 Header */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="text-center space-y-4"
      >
        <div className="text-6xl sm:text-7xl leading-none" role="img" aria-label="Gold trophy">
          🏆
        </div>
        <p className="party-eyebrow">
          GRAND FINALE · {game.questions.length} SUPERLATIVES · {allSessionVotes.length} TOTAL VOTES ·{' '}
          {lobbyCount} TEAMMATES
        </p>
        <h1 className="font-display text-[40px] sm:text-[56px] lg:text-[64px] font-bold text-[#F5F7FB] leading-[1.06]">
          {game.title} Winners
        </h1>
        <p className="font-hand text-2xl sm:text-3xl text-[#FFC24B]">
          Official code-compliant hall of fame!
        </p>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="party-btn-primary inline-flex items-center gap-2 px-6 min-h-[52px] text-base whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            <span>{copied ? 'Copied for Slack' : 'Copy Winners for Slack'}</span>
          </button>
        </div>
      </motion.div>

      {/* Ranked Award Cards — First Card in Gold, Rest on Paper-White Cards */}
      <div className="space-y-5">
        {summaryByQuestion.map((item, idx) => {
          const isFirstCard = idx === 0;
          const isMultiWinner = item.winners.length > 1;
          const hasLongWinnerName = item.winners.some((w) => w.name.length > 18);
          return (
            <motion.article
              key={item.index}
              initial={isFirstCard ? { opacity: 0, scale: 0.75, rotate: -2 } : { opacity: 0, y: 24 }}
              animate={isFirstCard ? { opacity: 1, scale: 1, rotate: 0 } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: idx * 0.1, ease: 'easeOut' }}
              className={`relative p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 md:items-center gap-5 md:gap-6 overflow-hidden ${
                isFirstCard
                  ? 'rounded-[24px] bg-[#FFC24B] text-[#0F1E3D] border-4 border-[#0F1E3D] shadow-[0_10px_0_#0F1E3D]'
                  : 'party-card'
              }`}
            >
              <div className="md:col-span-7 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`text-[13px] font-bold uppercase tracking-[0.08em] tabular-nums ${
                      isFirstCard ? 'text-[#0F1E3D]' : 'text-[#2F6BFF]'
                    }`}
                  >
                    Award 0{item.index + 1} · {isMultiWinner ? 'Co-Winners' : 'Winner'}
                  </span>
                  <span className="party-stamp px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em]">
                    APPROVED
                  </span>
                </div>
                <p
                  className={`text-base sm:text-lg font-semibold leading-snug break-words ${
                    isFirstCard ? 'text-[#0F1E3D]/85' : 'text-[#4A5670]'
                  }`}
                >
                  {item.question}
                </p>
              </div>

              <div
                className={`md:col-span-5 min-w-0 flex items-start md:items-center gap-3.5 pt-4 md:pt-0 border-t-2 md:border-t-0 md:border-l-2 md:pl-6 ${
                  isFirstCard ? 'border-[#0F1E3D]/20' : 'border-[#DCE3F2]'
                }`}
              >
                <span className="w-12 h-12 rounded-2xl bg-[#0F1E3D] text-[#FFC24B] flex items-center justify-center shrink-0">
                  <Crown className="w-6 h-6" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  {item.winners.length > 0 ? (
                    <div className="space-y-1">
                      {item.winners.map((w) => (
                        <h2
                          key={w.name}
                          className={`font-display font-bold text-[#0F1E3D] leading-tight break-words ${
                            isMultiWinner
                              ? 'text-lg sm:text-xl'
                              : hasLongWinnerName
                                ? 'text-xl sm:text-2xl'
                                : 'text-2xl sm:text-3xl'
                          }`}
                        >
                          {w.name}
                        </h2>
                      ))}
                    </div>
                  ) : (
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F1E3D] leading-tight">
                      No Votes Recorded
                    </h2>
                  )}
                  <p
                    className={`text-sm font-bold tabular-nums ${
                      isFirstCard ? 'text-[#0F1E3D]' : 'text-[#4A5670]'
                    }`}
                  >
                    {item.topVotes} {item.topVotes === 1 ? 'vote' : 'votes'} · {item.topPct}%
                    {isMultiWinner ? ' · Tied' : ''}
                  </p>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
