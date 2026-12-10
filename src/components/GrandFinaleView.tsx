import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { Award, Check, Copy, Crown } from 'lucide-react';
import { EMBLEM_IMAGE_PATH } from '../constants/partyDefaults';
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
  const [emblemFailed, setEmblemFailed] = useState(false);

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
        spread: 85,
        origin: { y: 0.45 },
        colors: ['#F59E0B', '#FCD34D', '#2563EB', '#93C5FD', '#FFFFFF'],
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
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-8">
      {/* Official Blueprint Title Block Header */}
      <div className="rounded-2xl border-2 border-amber-400/50 bg-[#122B4D]/95 p-7 sm:p-10 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
          <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-amber-400/60 bg-[#0B1F3A] shrink-0 shadow-lg">
            {!emblemFailed ? (
              <img
                src={EMBLEM_IMAGE_PATH}
                alt="UpCodes Year-End Gold Compass Emblem"
                referrerPolicy="no-referrer"
                onError={() => setEmblemFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-amber-400">
                <Award className="w-12 h-12" />
              </div>
            )}
          </div>
          <div className="space-y-2">
            <p className="font-mono text-xs font-semibold text-amber-300 uppercase tracking-wider">
              Grand Finale · Official Approved Sheet
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
              {game.title} Winners
            </h1>
            <p className="text-sm text-sky-200/80 tabular-nums">
              {game.questions.length} Superlatives · {allSessionVotes.length} Total Ballots Cast ·{' '}
              {lobbyCount} Teammates Joined
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleCopySummary()}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0B1F3A] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied for Slack' : 'Copy Winners for Slack'}</span>
        </button>
      </div>

      {/* 5-Question Stamped Awards Blueprint Grid */}
      <div className="grid md:grid-cols-2 gap-5">
        {summaryByQuestion.map((item, idx) => (
          <motion.article
            key={item.index}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, delay: idx * 0.08 }}
            className={`vellum-sheet rounded-2xl border border-slate-200 p-6 sm:p-7 text-slate-900 shadow-lg flex flex-col justify-between ${
              idx === summaryByQuestion.length - 1 && summaryByQuestion.length % 2 === 1
                ? 'md:col-span-2'
                : ''
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-4 mb-3">
                <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                  AWARD 0{item.index + 1}
                </span>
                <span className="gold-stamp px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase tracking-wide shrink-0">
                  Approved
                </span>
              </div>
              <p className="text-sm sm:text-base font-medium text-slate-600 leading-relaxed mb-5">
                {item.question}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[#0B1F3A] text-amber-400 flex items-center justify-center shrink-0">
                  <Crown className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-950 truncate">
                    {item.winners.length > 0
                      ? item.winners.map((w) => w.name).join(' & ')
                      : 'No Votes Recorded'}
                  </h2>
                  {item.winners.length > 1 && (
                    <p className="text-xs font-mono text-amber-700">Tied for 1st Place</p>
                  )}
                </div>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-600 shrink-0 tabular-nums">
                {item.topVotes} {item.topVotes === 1 ? 'vote' : 'votes'} · {item.topPct}%
              </span>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
