import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Edit3, LogOut, Users, X } from 'lucide-react';
import type { GameSession, LobbyPlayer } from '../types/party';
import { getInitials } from '../utils/tally';

interface WelcomeLobbyViewProps {
  game: GameSession | null;
  players: LobbyPlayer[];
  currentPlayerId: string;
  currentPlayerName: string;
  isJoinedInCurrentSession: boolean;
  isAdmin: boolean;
  isHostSignedIn: boolean;
  hostEmail: string | null;
  presentationMode: boolean;
  onJoinLobby: (name: string) => Promise<void>;
  onLeaveLobby: () => Promise<void>;
  onLaunchRoom: () => Promise<void>;
  onHostSignIn: () => Promise<void>;
  onRemovePlayer?: (playerId: string) => Promise<void>;
}

export function WelcomeLobbyView({
  game,
  players,
  currentPlayerId,
  currentPlayerName,
  isJoinedInCurrentSession,
  isAdmin,
  isHostSignedIn,
  hostEmail,
  presentationMode,
  onJoinLobby,
  onLeaveLobby,
  onLaunchRoom,
  onHostSignIn,
  onRemovePlayer,
}: WelcomeLobbyViewProps) {
  const [nameInput, setNameInput] = useState(currentPlayerName);
  const [isEditingName, setIsEditingName] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setFormError('Please enter your name so your teammates can see you in the lobby.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await onJoinLobby(trimmed);
      setIsEditingName(false);
    } catch {
      setFormError('Could not join the lobby right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLaunch = async () => {
    setLaunching(true);
    try {
      await onLaunchRoom();
    } finally {
      setLaunching(false);
    }
  };

  // Zero-state when no party session exists yet in Firestore
  if (!game) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="space-y-4 mb-10"
        >
          <p className="party-eyebrow">UPCODES END OF YEAR PARTY 2026</p>
          <h1 className="font-display text-[42px] sm:text-[64px] lg:text-[72px] font-bold text-[#F5F7FB] leading-[1.04] tracking-tight">
            Who&apos;s More Likely To…?
          </h1>
          <p className="font-hand text-2xl sm:text-3xl text-[#FFC24B]">
            (this is where friendships end)
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
          className="party-card p-7 sm:p-10 text-left max-w-xl mx-auto"
        >
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#4A5670] mb-2">
            Room Not Opened Yet
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1E3D] mb-3">
            Waiting for the Host to Open the Drafting Room
          </h2>
          <p className="text-base text-[#4A5670] leading-relaxed mb-7">
            Once the host initializes tonight&apos;s party room, everyone can enter their names, hang out in the live lobby, and vote across 5 rapid-fire 20-second rounds.
          </p>

          <div className="space-y-3 pt-5 border-t-2 border-[#DCE3F2]">
            {isAdmin ? (
              <button
                type="button"
                disabled={launching}
                onClick={handleLaunch}
                className="party-btn-primary w-full inline-flex items-center justify-center gap-2 px-6 min-h-[54px] text-base cursor-pointer"
              >
                <span>{launching ? 'Opening Party Room...' : 'Open Party Room & Lobby'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onHostSignIn}
                  className="party-btn-primary w-full inline-flex items-center justify-center gap-2 px-6 min-h-[54px] text-base cursor-pointer"
                >
                  <span>Host Sign In with Google</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
                {isHostSignedIn && hostEmail && (
                  <p className="text-sm font-semibold text-[#E0473B] leading-relaxed">
                    Signed in as {hostEmail}, which is not listed as the party host. Sign in with the host account to launch the room.
                  </p>
                )}
              </>
            )}
          </div>
        </motion.div>
      </section>
    );
  }

  // JOIN / NAME ENTRY SCREEN (Bright Blue #2F6BFF with centered Paper-White card)
  if (!isJoinedInCurrentSession && !presentationMode) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="text-center space-y-3"
        >
          <p className="party-eyebrow">
            {game.title} · {game.questions.length} ROUNDS · {game.roundDurationSec}S EACH
          </p>
          <h1 className="font-display text-[42px] sm:text-[64px] lg:text-[72px] font-bold text-[#F5F7FB] leading-[1.04] tracking-tight">
            Who&apos;s More Likely To…?
          </h1>
          <p className="font-hand text-2xl sm:text-3xl text-[#FFC24B]">
            (this is where friendships end)
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
          className="party-card p-6 sm:p-9 max-w-lg mx-auto"
        >
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#4A5670] mb-1.5">
            Player Check-In
          </p>
          <h2 className="font-display text-3xl font-bold text-[#0F1E3D] mb-2">
            Enter Your Name
          </h2>
          <p className="text-base text-[#4A5670] leading-relaxed mb-6">
            Join the UpCodes lobby now. You&apos;ll automatically move to Question 1 the moment the host starts the clock.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="player-name-input"
                className="block text-sm font-bold text-[#0F1E3D] mb-2"
              >
                Your Name
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={50}
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="e.g. Jordan Ellis"
                autoFocus
                className="party-input w-full px-4 min-h-[54px] text-lg font-semibold placeholder:text-[#4A5670]/60"
              />
              {formError && (
                <p className="mt-2 text-sm font-semibold text-[#E0473B]">{formError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="party-btn-primary w-full inline-flex items-center justify-center gap-2 px-6 min-h-[56px] text-base sm:text-lg cursor-pointer"
            >
              <span>{submitting ? 'Checking In...' : 'Join Party Lobby'}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        </motion.div>

        {players.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.2, ease: 'easeOut' }}
            className="party-panel p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <p className="party-eyebrow">ALREADY IN THE LOBBY</p>
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#F5F7FB] tabular-nums">
                <Users className="w-4 h-4 text-[#FFC24B]" />
                {players.length} {players.length === 1 ? 'Participant' : 'Participants'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {players.map((player) => (
                <span
                  key={player.playerId}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F5F7FB] text-[#0F1E3D] font-display text-sm sm:text-base font-bold shadow-[0_4px_0_rgba(15,30,61,0.45)]"
                >
                  <span className="w-6 h-6 rounded-full bg-[#2F6BFF] text-[#F5F7FB] font-sans text-[11px] font-bold flex items-center justify-center shrink-0">
                    {getInitials(player.name)}
                  </span>
                  <span>{player.name}</span>
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </section>
    );
  }

  // WAITING / LOBBY SCREEN (Deep Navy #0F1E3D Blueprint Grid + Popping Paper-White Pills)
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4"
      >
        <div className="space-y-2">
          <p className="party-eyebrow">
            LOBBY · {game.questions.length} QUESTIONS · {game.nominees.length} CHOICES · {game.roundDurationSec}S PER ROUND
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#F5F7FB] leading-tight">
            {game.title}
          </h1>
          <p className="font-hand text-2xl text-[#FFC24B]">
            Waiting for the host to kick off Round 1!
          </p>
        </div>

        <div className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-[#182B52] border-2 border-[#FFC24B]/50 text-[#F5F7FB] font-display text-lg font-bold tabular-nums self-start md:self-auto shadow-[0_6px_0_rgba(15,30,61,0.5)]">
          <Users className="w-5 h-5 text-[#FFC24B]" />
          <span>
            {players.length} {players.length === 1 ? 'Participant' : 'Participants'} Checked In
          </span>
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Joined Players as Popping Paper-White Pills */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: 'easeOut' }}
          className={
            presentationMode
              ? 'lg:col-span-12 party-panel p-7 sm:p-10'
              : 'lg:col-span-7 xl:col-span-8 party-panel p-6 sm:p-8'
          }
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3 pb-5 mb-6 border-b-2 border-[#2F6BFF]/25">
            <div>
              <h2 className="font-display text-2xl sm:text-[32px] font-bold text-[#F5F7FB]">
                Drafting Room Lobby
              </h2>
              <p className="text-base text-[#B9C6E4] mt-1">
                Teammates appear here live as they check in.
              </p>
            </div>
          </div>

          {players.length === 0 ? (
            <div className="py-12 text-center border-2 border-dashed border-[#B9C6E4]/30 rounded-2xl">
              <p className="font-display text-xl font-bold text-[#F5F7FB] mb-1">
                The drafting table is ready
              </p>
              <p className="text-base text-[#B9C6E4]">
                Be the first to enter your name and claim a seat in the lobby.
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {players.map((player, index) => {
                const isSelf = player.playerId === currentPlayerId;
                return (
                  <motion.div
                    key={player.playerId}
                    initial={{ opacity: 0, scale: 0.65, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{
                      duration: 0.35,
                      delay: Math.min(index * 0.05, 0.4),
                      ease: 'easeOut',
                    }}
                    className={`group inline-flex items-center gap-2.5 pl-3 pr-4 min-h-[48px] rounded-full font-display text-base font-bold transition-transform hover:-translate-y-0.5 ${
                      isSelf
                        ? 'bg-[#FFC24B] text-[#0F1E3D] border-4 border-[#0F1E3D] shadow-[0_5px_0_#0F1E3D]'
                        : 'bg-[#F5F7FB] text-[#0F1E3D] shadow-[0_5px_0_rgba(15,30,61,0.5)]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full font-sans text-xs font-bold flex items-center justify-center shrink-0 ${
                        isSelf
                          ? 'bg-[#0F1E3D] text-[#FFC24B]'
                          : 'bg-[#2F6BFF] text-[#F5F7FB]'
                      }`}
                    >
                      {isSelf ? <Check className="w-4 h-4 stroke-[3]" /> : getInitials(player.name)}
                    </span>
                    <span className="truncate max-w-[200px]">
                      {player.name}
                      {isSelf ? ' (You)' : ''}
                    </span>
                    {isAdmin && onRemovePlayer && !presentationMode && (
                      <button
                        type="button"
                        onClick={() => void onRemovePlayer(player.playerId)}
                        title={`Remove ${player.name} from lobby`}
                        className="ml-0.5 p-1 rounded-full text-[#4A5670] hover:text-[#E0473B] hover:bg-[#0F1E3D]/10 transition-colors cursor-pointer"
                        aria-label={`Remove ${player.name}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Right Column: Checked-In Guest Pass / Edit Name Card */}
        {!presentationMode && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16, ease: 'easeOut' }}
            className="lg:col-span-5 xl:col-span-4"
          >
            <div className="party-card p-6 sm:p-8 flex flex-col justify-between">
              {isEditingName ? (
                <div>
                  <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#4A5670] mb-1">
                    Player Check-In
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#0F1E3D] mb-4">
                    Update Your Name
                  </h2>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label
                        htmlFor="player-name-input"
                        className="block text-sm font-bold text-[#0F1E3D] mb-1.5"
                      >
                        Your Name
                      </label>
                      <input
                        id="player-name-input"
                        type="text"
                        maxLength={50}
                        value={nameInput}
                        onChange={(e) => {
                          setNameInput(e.target.value);
                          if (formError) setFormError('');
                        }}
                        placeholder="e.g. Jordan Ellis"
                        autoFocus
                        className="party-input w-full px-4 min-h-[50px] text-base font-semibold"
                      />
                      {formError && (
                        <p className="mt-2 text-xs font-semibold text-[#E0473B]">
                          {formError}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="party-btn-primary flex-1 inline-flex items-center justify-center gap-2 px-5 min-h-[48px] text-sm cursor-pointer"
                      >
                        <span>{submitting ? 'Saving...' : 'Save Name'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNameInput(currentPlayerName);
                          setIsEditingName(false);
                        }}
                        className="px-4 min-h-[48px] rounded-2xl border-3 border-[#DCE3F2] text-[#0F1E3D] hover:border-[#0F1E3D] text-sm font-bold transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div>
                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div>
                      <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#4A5670] mb-1">
                        Lobby Pass
                      </p>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1E3D]">
                        You&apos;re Checked In
                      </h2>
                    </div>
                    <span className="party-stamp px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] shrink-0">
                      Approved
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#0F1E3D]/6 border-2 border-[#DCE3F2] flex items-center justify-between gap-3 mb-5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-11 h-11 rounded-xl bg-[#0F1E3D] text-[#FFC24B] font-display font-bold text-sm flex items-center justify-center shrink-0">
                        {getInitials(currentPlayerName)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-lg font-bold text-[#0F1E3D] truncate">
                          {currentPlayerName}
                        </p>
                        <p className="text-xs font-semibold text-[#4A5670] flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-[#2F6BFF]" />
                          <span>Ready in lobby</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setNameInput(currentPlayerName);
                          setIsEditingName(true);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#2F6BFF] hover:text-[#0F1E3D] min-h-[36px] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void onLeaveLobby()}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#E0473B] hover:text-[#0F1E3D] min-h-[36px] cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Leave</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-base text-[#4A5670] leading-relaxed">
                    Sit tight while the rest of the UpCodes team joins. Your screen will switch automatically as soon as the host starts Question 1.
                  </p>
                </div>
              )}

              {/* Compact How It Works Legend */}
              <div className="mt-7 pt-6 border-t-2 border-[#DCE3F2] space-y-3">
                <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#4A5670]">
                  How It Works
                </p>
                <ol className="space-y-2.5 text-sm sm:text-base text-[#0F1E3D]">
                  <li className="flex gap-2.5">
                    <span className="font-display font-bold text-[#2F6BFF]">01.</span>
                    <span>Host starts each of the {game.questions.length} superlative questions.</span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="font-display font-bold text-[#2F6BFF]">02.</span>
                    <span>
                      Pick 1 of {game.nominees.length} teammates within {game.roundDurationSec} seconds (filter by name anytime).
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="font-display font-bold text-[#2F6BFF]">03.</span>
                    <span>Celebrate the Top 3 podium reveal and discuss before the next round.</span>
                  </li>
                </ol>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
