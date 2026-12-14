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
      className="fixed inset-0 z-50 flex justify-end bg-[#0F1E3D]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Host Party Setup"
    >
      <div className="w-full max-w-2xl bg-[#0F1E3D] border-l-4 border-[#182B52] h-full flex flex-col text-[#F5F7FB] shadow-[-8px_0_0_rgba(15,30,61,0.45)]">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b-2 border-[#182B52] flex items-center justify-between gap-4">
          <div>
            <p className="party-eyebrow">HOST SETUP</p>
            <h2 className="font-display text-2xl font-bold text-[#F5F7FB] mt-0.5">
              Roster, Questions & Pacing
            </h2>
            {hostEmail && (
              <p className="text-xs text-[#B9C6E4] mt-1">Signed in as {hostEmail}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] rounded-2xl bg-[#182B52] text-[#F5F7FB] hover:bg-[#FFC24B] hover:text-[#0F1E3D] transition-colors cursor-pointer"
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
              <label htmlFor="setup-title" className="block party-eyebrow mb-2">
                PARTY TITLE
              </label>
              <input
                id="setup-title"
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="party-input w-full min-h-[48px] px-4 py-2.5 text-sm font-semibold"
              />
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="setup-timer" className="block party-eyebrow mb-2">
                TIMER (SECONDS)
              </label>
              <input
                id="setup-timer"
                type="number"
                min={5}
                max={120}
                value={roundDurationSec}
                onChange={(e) => setRoundDurationSec(Number(e.target.value) || 20)}
                className="party-input w-full min-h-[48px] px-4 py-2.5 font-display font-bold tabular-nums text-base"
              />
            </div>
          </div>

          {/* 5 Questions Editor */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="party-eyebrow">
                QUESTIONS ({questions.length} / 10)
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuestions([...DEFAULT_QUESTIONS])}
                  className="text-xs font-bold text-[#FFC24B] hover:underline cursor-pointer"
                >
                  Load Preloaded Questions ({DEFAULT_QUESTIONS.length})
                </button>
                {questions.length < 10 && (
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#182B52] text-xs font-bold text-[#F5F7FB] hover:bg-[#FFC24B] hover:text-[#0F1E3D] transition-colors cursor-pointer"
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
                  <span className="font-display font-bold text-sm text-[#FFC24B] w-7 shrink-0 tabular-nums">
                    0{idx + 1}
                  </span>
                  <input
                    type="text"
                    maxLength={240}
                    value={q}
                    onChange={(e) => handleQuestionChange(idx, e.target.value)}
                    placeholder={`Question ${idx + 1}`}
                    className="party-input flex-1 min-h-[48px] px-4 py-2.5 text-sm font-medium"
                  />
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(idx)}
                      className="inline-flex items-center justify-center min-h-[48px] min-w-[44px] rounded-xl text-[#B9C6E4] hover:text-[#E0473B] hover:bg-[#182B52] transition-colors cursor-pointer"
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
              <label htmlFor="setup-nominees" className="party-eyebrow">
                PRELOADED VOTING CHOICES (ONE NAME PER LINE)
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setNomineesText(DEFAULT_NOMINEES.join('\n'))}
                  className="text-xs font-bold text-[#FFC24B] hover:underline cursor-pointer"
                >
                  Load Preloaded UpCodes List ({DEFAULT_NOMINEES.length})
                </button>
                <span className="font-display font-bold text-xs text-[#B9C6E4] tabular-nums">
                  {parsedNominees.length} / 60 names
                </span>
              </div>
            </div>
            <p className="text-xs text-[#B9C6E4]">
              Edit or paste UpCodes teammate names below (one per line). Duplicates and blank lines are cleaned automatically.
            </p>
            <textarea
              id="setup-nominees"
              rows={12}
              value={nomineesText}
              onChange={(e) => setNomineesText(e.target.value)}
              placeholder="Paste up to 60 names, one per line..."
              className="party-input w-full px-4 py-3 text-sm leading-relaxed font-medium"
            />
          </div>

          {validationError && (
            <div className="px-4 py-3 rounded-2xl bg-[#182B52] border-2 border-[#E0473B] text-sm font-semibold text-[#F5F7FB]">
              {validationError}
            </div>
          )}

          {/* Save Button Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="party-btn-primary inline-flex items-center gap-2 min-h-[52px] px-6 py-3 text-sm cursor-pointer"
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
          <div className="pt-6 border-t-2 border-[#182B52] space-y-4">
            <p className="party-eyebrow">SESSION MANAGEMENT</p>
            {!confirmReset ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2.5 rounded-2xl border-2 border-[#FFC24B] bg-[#182B52] text-[#FFC24B] hover:bg-[#FFC24B] hover:text-[#0F1E3D] text-xs font-bold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Party Back to Lobby</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void onSignOut();
                    onClose();
                  }}
                  className="party-btn-secondary min-h-[48px] px-4 py-2.5 text-xs cursor-pointer"
                >
                  Sign Out of Host Account
                </button>
              </div>
            ) : (
              <div className="party-panel p-5 border-2 border-[#FFC24B] space-y-3">
                <p className="text-sm text-[#F5F7FB] leading-relaxed">
                  Resetting starts a fresh lobby and clears previous rounds&apos; votes while keeping your 40 nominees and 5 questions intact. Ready to reset?
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={() => void handleConfirmReset()}
                    className="party-btn-primary min-h-[48px] px-5 py-2.5 text-xs cursor-pointer"
                  >
                    {resetting ? 'Resetting...' : 'Yes, Reset to Fresh Lobby'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="party-btn-secondary min-h-[48px] px-4 py-2.5 text-xs cursor-pointer"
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
