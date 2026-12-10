import React, { useEffect, useState } from 'react';
import { Check, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { DEFAULT_NOMINEES, DEFAULT_QUESTIONS } from '../constants/partyDefaults';
import type { GameSession } from '../types/party';
import { sanitizeLines } from '../utils/tally';

interface HostSetupDrawerProps {
  open: boolean;
  game: GameSession | null;
  hostEmail: string | null;
  onClose: () => void;
  onSaveSetup: (payload: {
    title: string;
    questions: string[];
    nominees: string[];
    roundDurationSec: number;
  }) => Promise<void>;
  onResetParty: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function HostSetupDrawer({
  open,
  game,
  hostEmail,
  onClose,
  onSaveSetup,
  onResetParty,
  onSignOut,
}: HostSetupDrawerProps) {
  const [title, setTitle] = useState('');
  const [roundDurationSec, setRoundDurationSec] = useState(20);
  const [questions, setQuestions] = useState<string[]>([]);
  const [nomineesText, setNomineesText] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (!open || !game) return;
    setTitle(game.title);
    setRoundDurationSec(game.roundDurationSec);
    setQuestions([...game.questions]);
    setNomineesText(game.nominees.join('\n'));
    setValidationError('');
    setSavedToast(false);
    setConfirmReset(false);
  }, [open, game]);

  if (!open || !game) return null;

  const parsedNominees = sanitizeLines(nomineesText, 60, 80);

  const handleQuestionChange = (idx: number, val: string) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? val : q)));
  };

  const handleAddQuestion = () => {
    if (questions.length >= 10) return;
    setQuestions((prev) => [...prev, "Who's most likely to..."]);
  };

  const handleRemoveQuestion = (idx: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedQuestions = questions
      .map((q) => q.trim().slice(0, 240))
      .filter(Boolean);

    if (cleanedQuestions.length < 1) {
      setValidationError('Please include at least 1 question.');
      return;
    }
    if (parsedNominees.length < 2) {
      setValidationError('Please enter at least 2 nominee names (one per line).');
      return;
    }

    setValidationError('');
    setSaving(true);
    try {
      await onSaveSetup({
        title: title.trim() || 'UpCodes 2026 Year-End Party',
        questions: cleanedQuestions,
        nominees: parsedNominees,
        roundDurationSec,
      });
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2500);
    } catch {
      setValidationError('Could not save setup changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      await onResetParty();
      setConfirmReset(false);
      onClose();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#071529]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Host Party Setup"
    >
      <div className="w-full max-w-2xl bg-[#0B1F3A] border-l border-sky-300/20 h-full flex flex-col text-slate-100 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-sky-300/15 flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-amber-300">HOST SETUP</p>
            <h2 className="font-display text-xl font-bold text-white">
              Roster, Questions & Pacing
            </h2>
            {hostEmail && (
              <p className="text-xs text-sky-200/70 mt-0.5">Signed in as {hostEmail}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-sky-200 hover:bg-[#122B4D] hover:text-white transition-colors cursor-pointer"
            aria-label="Close setup drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* Party Title & Timer */}
          <div className="grid sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8">
              <label htmlFor="setup-title" className="block text-xs font-mono text-sky-200 mb-1.5">
                PARTY TITLE
              </label>
              <input
                id="setup-title"
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#122B4D] border border-sky-300/25 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="setup-timer" className="block text-xs font-mono text-sky-200 mb-1.5">
                TIMER (SECONDS)
              </label>
              <input
                id="setup-timer"
                type="number"
                min={5}
                max={120}
                value={roundDurationSec}
                onChange={(e) => setRoundDurationSec(Number(e.target.value) || 20)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#122B4D] border border-sky-300/25 text-white font-mono tabular-nums text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          {/* 5 Questions Editor */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-mono text-sky-200">
                QUESTIONS ({questions.length} / 10)
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuestions([...DEFAULT_QUESTIONS])}
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                >
                  Load Preloaded Questions ({DEFAULT_QUESTIONS.length})
                </button>
                {questions.length < 10 && (
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-200 hover:text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                )}
              </div>
            </div>
            <div className="space-y-2.5">
              {questions.map((q, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <span className="font-mono text-xs text-sky-300/80 w-6 shrink-0 tabular-nums">
                    0{idx + 1}
                  </span>
                  <input
                    type="text"
                    maxLength={240}
                    value={q}
                    onChange={(e) => handleQuestionChange(idx, e.target.value)}
                    placeholder={`Question ${idx + 1}`}
                    className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#122B4D] border border-sky-300/20 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(idx)}
                      className="p-2 text-sky-300/60 hover:text-red-400 transition-colors cursor-pointer"
                      aria-label={`Remove question ${idx + 1}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Preloaded Nominees Bulk-Paste Area */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label htmlFor="setup-nominees" className="text-xs font-mono text-sky-200">
                PRELOADED VOTING CHOICES (ONE NAME PER LINE)
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setNomineesText(DEFAULT_NOMINEES.join('\n'))}
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                >
                  Load Preloaded UpCodes List ({DEFAULT_NOMINEES.length})
                </button>
                <span className="font-mono text-xs text-sky-200/80 tabular-nums">
                  {parsedNominees.length} / 60 names
                </span>
              </div>
            </div>
            <p className="text-xs text-sky-200/70">
              Edit or paste UpCodes teammate names below (one per line). Duplicates and blank lines are cleaned automatically.
            </p>
            <textarea
              id="setup-nominees"
              rows={12}
              value={nomineesText}
              onChange={(e) => setNomineesText(e.target.value)}
              placeholder="Paste up to 60 names, one per line..."
              className="w-full px-4 py-3 rounded-lg bg-[#122B4D] border border-sky-300/25 text-white font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          {validationError && (
            <div className="px-4 py-3 rounded-lg bg-red-500/15 border border-red-400/40 text-xs font-medium text-red-200">
              {validationError}
            </div>
          )}

          {/* Save Button Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              {savedToast ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>
                {saving
                  ? 'Saving Changes...'
                  : savedToast
                    ? 'Saved Live to All Screens'
                    : 'Save Roster & Questions'}
              </span>
            </button>
          </div>

          {/* Danger Zone: Reset Session / Sign Out */}
          <div className="pt-6 border-t border-sky-300/15 space-y-4">
            <p className="text-xs font-mono text-sky-300/75">SESSION MANAGEMENT</p>
            {!confirmReset ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-amber-400/40 text-amber-300 hover:bg-amber-400/10 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Party Back to Lobby</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void onSignOut();
                    onClose();
                  }}
                  className="px-4 py-2 rounded-lg border border-sky-300/20 text-sky-200 hover:bg-[#122B4D] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Sign Out of Host Account
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/40 space-y-3">
                <p className="text-xs text-amber-100 leading-relaxed">
                  Resetting starts a fresh lobby and clears previous rounds&apos; votes while keeping your 40 nominees and 5 questions intact. Ready to reset?
                </p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={() => void handleConfirmReset()}
                    className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#0B1F3A] text-xs font-bold cursor-pointer"
                  >
                    {resetting ? 'Resetting...' : 'Yes, Reset to Fresh Lobby'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-2 rounded-lg border border-sky-300/25 text-sky-200 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
