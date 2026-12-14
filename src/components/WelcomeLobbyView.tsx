import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Compass, Edit3, LogOut, Users, X } from 'lucide-react';
import { HERO_IMAGE_PATH } from '../constants/partyDefaults';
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
  const [heroImgFailed, setHeroImgFailed] = useState(false);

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
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-sky-300/20 bg-[#122B4D] min-h-[300px]">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="Architectural drafting desk styled for the UpCodes year-end celebration"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center bg-gradient-to-br from-[#0E294D] to-[#071529]">
                <Compass className="w-14 h-14 text-amber-400 mb-4" />
                <p className="font-display text-2xl font-bold text-white">UpCodes Blueprint Party</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#071529]/90 via-[#071529]/30 to-transparent flex flex-col justify-end p-6 sm:p-8">
              <p className="text-xs font-mono text-amber-300 mb-2">
                YEAR-END EDITION · LIVE MULTIPLAYER
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
                UpCodes Who&apos;s Most Likely To
              </h1>
            </div>
          </div>

          <div className="lg:col-span-5 vellum-sheet rounded-2xl border border-slate-200 p-7 sm:p-8 flex flex-col justify-between text-slate-900">
            <div>
              <p className="text-xs font-mono text-slate-500 mb-2">
                ROOM NOT OPENED YET
              </p>
              <h2 className="font-display text-2xl font-bold text-slate-900 mb-3">
                Waiting for the Host to Open the Drafting Room
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Once the host initializes tonight&apos;s party room, everyone can enter their names, hang out in the live lobby, and vote across 5 rapid-fire 20-second rounds.
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-200">
              {isAdmin ? (
                <button
                  type="button"
                  disabled={launching}
                  onClick={handleLaunch}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  <span>{launching ? 'Opening Party Room...' : 'Open Party Room & Lobby'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onHostSignIn}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm transition-colors cursor-pointer"
                  >
                    <span>Host Sign In with Google</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {isHostSignedIn && hostEmail && (
                    <p className="text-xs text-amber-700 leading-relaxed">
                      Signed in as {hostEmail}, which is not listed as the party host. Sign in with the host account to launch the room.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="grid lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Hero Header + Live Lobby Board */}
        <div className={presentationMode ? 'lg:col-span-12 space-y-6' : 'lg:col-span-7 xl:col-span-8 space-y-6'}>
          {/* Blueprint Hero Banner */}
          <div className="relative rounded-2xl overflow-hidden border border-sky-300/20 bg-[#122B4D]">
            <div className="grid sm:grid-cols-12 items-stretch">
              <div className="sm:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-amber-300/95 mb-2">
                    {game.questions.length} Questions · {game.nominees.length} Choices · {game.roundDurationSec}s Per Round
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight mb-3">
                    {game.title}
                  </h1>
                  <p className="text-sm sm:text-base text-sky-100/80 leading-relaxed max-w-xl">
                    Who&apos;s Most Likely To — live team edition. Enter your name to check into the lobby, then get ready to vote fast when the 20-second drafting clock starts.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-sky-300/15 flex flex-wrap items-center gap-4 text-xs font-mono text-sky-200/80">
                  <span className="tabular-nums">{players.length} Checked In</span>
                  <span aria-hidden="true">·</span>
                  <span>Waiting for Host to Start Question 1</span>
                </div>
              </div>
              <div className="sm:col-span-5 relative min-h-[190px] bg-[#071529]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="UpCodes Blueprint Party drafting table artwork"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 bg-gradient-to-br from-[#122B4D] to-[#071529]">
                    <Compass className="w-12 h-12 text-amber-400" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-[#122B4D] via-transparent to-transparent hidden sm:block pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Live Lobby Roster Grid */}
          <div className="rounded-2xl border border-sky-300/20 bg-[#122B4D]/85 p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 mb-6 border-b border-sky-300/15">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Drafting Room Lobby
                </h2>
                <p className="text-sm text-sky-200/75 mt-1">
                  Teammates appear here live as they check in.
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm font-mono text-amber-300 tabular-nums">
                <Users className="w-4 h-4" />
                <span>{players.length} {players.length === 1 ? 'Participant' : 'Participants'}</span>
              </div>
            </div>

            {players.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-sky-300/20 rounded-xl">
                <p className="text-base font-medium text-white mb-1">
                  The drafting table is ready
                </p>
                <p className="text-sm text-sky-200/70">
                  Be the first to enter your name and claim a seat in the lobby.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {players.map((player) => {
                  const isSelf = player.playerId === currentPlayerId;
                  return (
                    <motion.div
                      key={player.playerId}
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.18 }}
                      className={`group flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg border transition-colors ${
                        isSelf
                          ? 'bg-[#2563EB]/20 border-[#60A5FA]/60 text-white'
                          : 'bg-[#0B1F3A]/85 border-sky-300/15 text-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-mono font-semibold shrink-0 ${
                            isSelf
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[#1B3B66] text-sky-200'
                          }`}
                        >
                          {getInitials(player.name)}
                        </span>
                        <span className="text-sm font-medium truncate">
                          {player.name}
                          {isSelf ? ' (You)' : ''}
                        </span>
                      </div>
                      {isAdmin && onRemovePlayer && !presentationMode && (
                        <button
                          type="button"
                          onClick={() => void onRemovePlayer(player.playerId)}
                          title={`Remove ${player.name} from lobby`}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-sky-300/70 hover:text-amber-300 transition-opacity cursor-pointer"
                          aria-label={`Remove ${player.name}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Guest Check-In Vellum Sheet */}
        {!presentationMode && (
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
            <div className="vellum-sheet rounded-2xl border border-slate-200 p-6 sm:p-8 text-slate-900 flex-1 flex flex-col justify-between shadow-xl">
              {!isJoinedInCurrentSession || isEditingName ? (
                <div>
                  <p className="text-xs font-mono text-slate-500 mb-2">
                    PLAYER CHECK-IN
                  </p>
                  <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">
                    {isEditingName ? 'Update Your Name' : 'Enter Your Name'}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    Join the UpCodes lobby now. You&apos;ll automatically move to Question 1 the moment the host starts the clock.
                  </p>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label
                        htmlFor="player-name-input"
                        className="block text-sm font-semibold text-slate-800 mb-1.5"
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
                        className="w-full px-4 py-3 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-base focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                      />
                      {formError && (
                        <p className="mt-2 text-xs font-medium text-red-600">
                          {formError}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
                      >
                        <span>
                          {submitting
                            ? 'Checking In...'
                            : isEditingName
                              ? 'Save Name'
                              : 'Join Party Lobby'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      {isEditingName && (
                        <button
                          type="button"
                          onClick={() => {
                            setNameInput(currentPlayerName);
                            setIsEditingName(false);
                          }}
                          className="px-4 py-3 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-sm font-semibold transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              ) : (
                <div>
                  <div className="flex items-start justify-between gap-4 mb-6">
                    <div>
                      <p className="text-xs font-mono text-slate-500 mb-1">
                        LOBBY PASS
                      </p>
                      <h2 className="font-display text-2xl font-bold text-slate-900">
                        You&apos;re Checked In
                      </h2>
                    </div>
                    <span className="gold-stamp px-2.5 py-1 rounded text-[11px] font-mono font-semibold uppercase tracking-wide shrink-0">
                      Approved
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 mb-6">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-lg bg-[#0B1F3A] text-amber-300 font-mono font-semibold text-sm flex items-center justify-center shrink-0">
                        {getInitials(currentPlayerName)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {currentPlayerName}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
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
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void onLeaveLobby()}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-600 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Leave</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    Sit tight while the rest of the UpCodes team joins. Your screen will switch automatically as soon as the host starts Question 1.
                  </p>
                </div>
              )}

              {/* Compact How to Play Blueprint Legend */}
              <div className="mt-8 pt-6 border-t border-slate-200 space-y-3">
                <p className="text-xs font-mono font-semibold text-slate-500">
                  HOW IT WORKS
                </p>
                <ol className="space-y-2 text-sm text-slate-700">
                  <li className="flex gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#2563EB] pt-0.5">01.</span>
                    <span>Host starts each of the {game.questions.length} superlative questions.</span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#2563EB] pt-0.5">02.</span>
                    <span>Pick 1 of {game.nominees.length} teammates within {game.roundDurationSec} seconds (filter by name anytime).</span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#2563EB] pt-0.5">03.</span>
                    <span>Celebrate the Top 3 podium reveal and discuss before the next round.</span>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
