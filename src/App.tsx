import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  DEFAULT_GAME_ID,
  DEFAULT_NOMINEES,
  DEFAULT_QUESTIONS,
  PRIMARY_ADMIN_EMAIL,
} from './constants/partyDefaults';
import type { GameSession, LobbyPlayer, RoundVote } from './types/party';
import {
  finishPartyGame,
  initializePartySession,
  joinLobby,
  leaveLobby,
  removeLobbyPlayer,
  resetPartySession,
  revealRoundResults,
  sendPlayerHeartbeat,
  startQuestionRound,
  submitVote,
  updatePartySetup,
} from './services/partyService';
import {
  clearTabCheckedInVersion,
  getOrCreatePlayerId,
  getSavedPlayerName,
  getTabCheckedInVersion,
  savePlayerName,
  setTabCheckedInVersion,
} from './utils/tally';
import { playJoinChime } from './utils/sound';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { WelcomeLobbyView } from './components/WelcomeLobbyView';
import { VotingStageView } from './components/VotingStageView';
import { PodiumResultsView } from './components/PodiumResultsView';
import { GrandFinaleView } from './components/GrandFinaleView';
import { HostCommandBar } from './components/HostCommandBar';
import { HostSetupDrawer } from './components/HostSetupDrawer';
import { PartyBackdropShapes } from './components/PartyBackdropShapes';

const HEARTBEAT_INTERVAL_MS = 45_000;
const PRESENCE_TIMEOUT_MS = 105_000;
const PRESENCE_SWEEP_MS = 5_000;

function PartyPortal() {
  const gameId = DEFAULT_GAME_ID;

  // Auth & Host Role State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authBannerError, setAuthBannerError] = useState('');

  // Local Guest Identity & UI Preferences
  const [playerId] = useState<string>(() => getOrCreatePlayerId());
  const [savedName, setSavedName] = useState<string>(() => getSavedPlayerName());
  const [tabCheckedInVersion, setTabCheckedInVersionState] = useState<number | null>(() =>
    getTabCheckedInVersion()
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [muted, setMuted] = useState<boolean>(false);
  const [presentationMode, setPresentationMode] = useState<boolean>(false);
  const [setupOpen, setSetupOpen] = useState<boolean>(false);
  const [hostBusy, setHostBusy] = useState<boolean>(false);

  // Live Firestore Data
  const [gameLoading, setGameLoading] = useState<boolean>(true);
  const [game, setGame] = useState<GameSession | null>(null);
  const [committedSessionVersion, setCommittedSessionVersion] = useState<number | null>(null);
  const [players, setPlayers] = useState<LobbyPlayer[]>([]);
  const [sessionVotes, setSessionVotes] = useState<RoundVote[]>([]);
  const [optimisticJoined, setOptimisticJoined] = useState<{
    sessionVersion: number;
    name: string;
  } | null>(null);

  const prevActivePlayersCountRef = useRef<number>(0);
  const lastSeenStampMapRef = useRef<Map<string, number>>(new Map());
  const localHeartbeatObservedRef = useRef<Map<string, number>>(new Map());
  const mutedRef = useRef<boolean>(muted);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  // Lightweight local clock tick to expire closed/disconnected lobby tabs without extra Firestore reads
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, PRESENCE_SWEEP_MS);
    return () => window.clearInterval(interval);
  }, []);

  // 1. Firebase Auth Readiness Gate + Admin Verification
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      if (
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()
      ) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // 2. Live Game Session Document Subscription
  useEffect(() => {
    if (!authReady) return;
    const gamePath = `games/${gameId}`;
    const unsubscribe = onSnapshot(
      doc(db, 'games', gameId),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          const version = Number(data.sessionVersion ?? 1);
          setGame({
            id: snapshot.id,
            title: String(data.title ?? 'UpCodes 2026 Year-End Party'),
            status: (data.status as GameSession['status']) ?? 'lobby',
            currentQuestionIndex: Number(data.currentQuestionIndex ?? 0),
            roundDurationSec: Number(data.roundDurationSec ?? 20),
            roundEndsAt: Number(data.roundEndsAt ?? 0),
            questions: Array.isArray(data.questions) ? (data.questions as string[]) : [],
            nominees: Array.isArray(data.nominees) ? (data.nominees as string[]) : [],
            hostUid: String(data.hostUid ?? ''),
            sessionVersion: version,
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          });
          if (!snapshot.metadata.hasPendingWrites) {
            setCommittedSessionVersion(version);
          }
        } else {
          setGame(null);
          setCommittedSessionVersion(null);
        }
        setGameLoading(false);
      },
      (error) => {
        setGameLoading(false);
        handleFirestoreError(error, OperationType.GET, gamePath);
      }
    );

    return unsubscribe;
  }, [authReady, gameId]);

  const activeSessionVersion = committedSessionVersion;
  const activeStatus = game?.status ?? null;
  const activeQuestionIndex = game?.currentQuestionIndex ?? 0;

  // 3. Live Lobby Players Subscription (strictly scoped to gameId + committed sessionVersion, bounded by limit)
  useEffect(() => {
    if (!authReady || activeSessionVersion === null) {
      setPlayers([]);
      return;
    }
    const playersPath = `games/${gameId}/players`;
    const playersQuery = query(
      collection(db, 'games', gameId, 'players'),
      where('gameId', '==', gameId),
      where('sessionVersion', '==', activeSessionVersion),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      playersQuery,
      (snapshot) => {
        const receivedAt = Date.now();
        const list: LobbyPlayer[] = snapshot.docs.map((d) => {
          const data = d.data();
          const pid = String(data.playerId ?? d.id);
          const lastSeen = data.lastSeenAt ?? null;
          const joined = data.joinedAt ?? null;
          const serverMs = lastSeen?.toMillis?.() ?? joined?.toMillis?.() ?? null;
          const prevServerMs = lastSeenStampMapRef.current.get(pid);

          // Record local arrival time whenever a player's heartbeat advances while this tab is open
          if (serverMs !== null && prevServerMs !== undefined && serverMs > prevServerMs) {
            localHeartbeatObservedRef.current.set(pid, receivedAt);
          }
          if (serverMs !== null) {
            lastSeenStampMapRef.current.set(pid, serverMs);
          }

          return {
            playerId: pid,
            gameId: String(data.gameId ?? gameId),
            name: String(data.name ?? 'Teammate'),
            sessionVersion: Number(data.sessionVersion ?? activeSessionVersion),
            joinedAt: joined,
            lastSeenAt: lastSeen,
            isOnline: typeof data.isOnline === 'boolean' ? data.isOnline : undefined,
          };
        });
        list.sort((a, b) => a.name.localeCompare(b.name));
        setNowMs(receivedAt);
        setPlayers(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, playersPath);
      }
    );

    return unsubscribe;
  }, [authReady, gameId, activeSessionVersion]);

  // 4. Live Votes Subscription (only active during voting, results, or finished)
  useEffect(() => {
    if (!authReady || activeSessionVersion === null || !activeStatus || activeStatus === 'lobby') {
      setSessionVotes([]);
      return;
    }

    const votesPath = `games/${gameId}/votes`;
    const votesQuery =
      activeStatus === 'finished'
        ? query(
            collection(db, 'games', gameId, 'votes'),
            where('gameId', '==', gameId),
            where('sessionVersion', '==', activeSessionVersion),
            limit(400)
          )
        : query(
            collection(db, 'games', gameId, 'votes'),
            where('gameId', '==', gameId),
            where('sessionVersion', '==', activeSessionVersion),
            where('questionIndex', '==', activeQuestionIndex),
            limit(100)
          );

    const unsubscribe = onSnapshot(
      votesQuery,
      (snapshot) => {
        const list: RoundVote[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            gameId: String(data.gameId ?? gameId),
            sessionVersion: Number(data.sessionVersion ?? activeSessionVersion),
            questionIndex: Number(data.questionIndex ?? 0),
            voterId: String(data.voterId ?? ''),
            voterName: String(data.voterName ?? ''),
            nomineeName: String(data.nomineeName ?? ''),
            votedAt: data.votedAt ?? null,
          };
        });
        setSessionVotes(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, votesPath);
      }
    );

    return unsubscribe;
  }, [authReady, gameId, activeSessionVersion, activeStatus, activeQuestionIndex]);

  const displayedPlayers = useMemo(() => {
    const isLobbyPhase = activeStatus === 'lobby';
    const active = players.filter((p) => {
      if (p.isOnline === false) return false;
      // Only expire stale heartbeats while waiting in the lobby (heartbeats pause during active rounds to save Firestore reads)
      if (!isLobbyPhase) return true;
      const serverActiveMs = p.lastSeenAt?.toMillis?.() ?? p.joinedAt?.toMillis?.() ?? null;
      // Local pending serverTimestamp write is fresh
      if (serverActiveMs === null) return true;
      const localObservedMs = localHeartbeatObservedRef.current.get(p.playerId);
      const isFreshByServer = nowMs - serverActiveMs <= PRESENCE_TIMEOUT_MS;
      const isFreshByLocalHeartbeat =
        localObservedMs !== undefined && nowMs - localObservedMs <= PRESENCE_TIMEOUT_MS;
      return isFreshByServer || isFreshByLocalHeartbeat;
    });

    if (
      !optimisticJoined ||
      !game ||
      optimisticJoined.sessionVersion !== game.sessionVersion ||
      active.some((p) => p.playerId === playerId)
    ) {
      return active;
    }
    return [
      ...active,
      {
        playerId,
        gameId,
        name: optimisticJoined.name,
        sessionVersion: game.sessionVersion,
        joinedAt: null,
        lastSeenAt: null,
        isOnline: true,
      },
    ].sort((a, b) => a.name.localeCompare(b.name));
  }, [players, activeStatus, nowMs, optimisticJoined, game, playerId, gameId]);

  // Play soft chime when another active teammate arrives
  useEffect(() => {
    if (
      displayedPlayers.length > prevActivePlayersCountRef.current &&
      prevActivePlayersCountRef.current > 0
    ) {
      playJoinChime(mutedRef.current);
    }
    prevActivePlayersCountRef.current = displayedPlayers.length;
  }, [displayedPlayers.length]);

  const currentPlayerRecord = useMemo(
    () => displayedPlayers.find((p) => p.playerId === playerId) ?? null,
    [displayedPlayers, playerId]
  );

  // Only consider this browser tab checked in if this tab actively joined/refreshed into the current session
  const isJoinedInCurrentSession = Boolean(
    game &&
      tabCheckedInVersion === game.sessionVersion &&
      (currentPlayerRecord ||
        (optimisticJoined && optimisticJoined.sessionVersion === game.sessionVersion))
  );
  const effectivePlayerName = currentPlayerRecord?.name || savedName;

  // Keep player's live presence fresh while this tab is open, and mark offline cleanly on tab close
  const isTabCheckedInForCommittedSession = Boolean(
    activeSessionVersion !== null && tabCheckedInVersion === activeSessionVersion
  );

  useEffect(() => {
    if (!isTabCheckedInForCommittedSession || activeSessionVersion === null) return;

    const handlePageHide = () => {
      // Best-effort instant offline signal when user closes tab/browser
      void leaveLobby(gameId, playerId).catch(() => {});
    };

    window.addEventListener('pagehide', handlePageHide);

    // Pause periodic presence heartbeats once voting starts so 40+ players stay well within Firestore read quotas
    if (activeStatus !== 'lobby') {
      return () => {
        window.removeEventListener('pagehide', handlePageHide);
      };
    }

    const beat = () => {
      void sendPlayerHeartbeat(gameId, playerId);
    };

    // Immediately renew presence on lobby mount / tab refresh
    beat();

    const interval = window.setInterval(beat, HEARTBEAT_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        beat();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [isTabCheckedInForCommittedSession, activeSessionVersion, activeStatus, gameId, playerId]);

  const myCurrentVote = useMemo(
    () =>
      sessionVotes.find(
        (v) => v.voterId === playerId && v.questionIndex === activeQuestionIndex
      ) ?? null,
    [sessionVotes, playerId, activeQuestionIndex]
  );

  // Handlers
  const handleHostSignIn = async () => {
    setAuthBannerError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (
        result.user.email &&
        result.user.email.toLowerCase() !== PRIMARY_ADMIN_EMAIL.toLowerCase()
      ) {
        const adminSnap = await getDoc(doc(db, 'admins', result.user.uid));
        if (!adminSnap.exists()) {
          setAuthBannerError(
            `Signed in as ${result.user.email}. Host controls are restricted to ${PRIMARY_ADMIN_EMAIL}.`
          );
        }
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthBannerError('Could not complete Google Sign-In. Please allow popups and try again.');
      }
    }
  };

  const handleHostSignOut = async () => {
    setPresentationMode(false);
    setSetupOpen(false);
    await signOut(auth);
  };

  const handleLaunchRoom = async () => {
    if (!user || !isAdmin) return;
    setHostBusy(true);
    try {
      await initializePartySession(gameId, user.uid);
    } finally {
      setHostBusy(false);
    }
  };

  const handleJoinLobby = async (name: string) => {
    if (!game) return;
    const trimmed = name.trim().slice(0, 50);
    if (!trimmed) return;
    savePlayerName(trimmed);
    setSavedName(trimmed);
    await joinLobby(gameId, game.sessionVersion, playerId, trimmed);
    setTabCheckedInVersion(game.sessionVersion);
    setTabCheckedInVersionState(game.sessionVersion);
    setOptimisticJoined({ sessionVersion: game.sessionVersion, name: trimmed });
  };

  const handleLeaveLobby = async () => {
    clearTabCheckedInVersion();
    setTabCheckedInVersionState(null);
    setOptimisticJoined(null);
    try {
      await leaveLobby(gameId, playerId);
    } catch {
      // Even if doc was already removed by host, local leave state is cleared cleanly.
    }
  };

  const handleCastVote = async (nomineeName: string) => {
    if (!game || !effectivePlayerName) return;
    await submitVote({
      gameId,
      sessionVersion: game.sessionVersion,
      questionIndex: game.currentQuestionIndex,
      voterId: playerId,
      voterName: effectivePlayerName,
      nomineeName,
      hasExistingVote: Boolean(myCurrentVote),
    });
  };

  const handleStartRound = async (questionIndex: number) => {
    if (!game || !isAdmin) return;
    setHostBusy(true);
    try {
      await startQuestionRound(gameId, questionIndex, game.roundDurationSec);
    } finally {
      setHostBusy(false);
    }
  };

  const handleRevealResults = useCallback(async () => {
    if (!game || !isAdmin || game.status !== 'voting') return;
    setHostBusy(true);
    try {
      await revealRoundResults(gameId, game.currentQuestionIndex);
    } finally {
      setHostBusy(false);
    }
  }, [game, isAdmin, gameId]);

  // Automatic reveal when the 20-second clock expires on the Host's screen
  const handleHostTimerExpired = useCallback(() => {
    if (!isAdmin || !game || game.status !== 'voting') return;
    window.setTimeout(() => {
      void handleRevealResults();
    }, 650);
  }, [isAdmin, game, handleRevealResults]);

  const handleFinishGame = async () => {
    if (!game || !isAdmin) return;
    setHostBusy(true);
    try {
      await finishPartyGame(gameId, game.currentQuestionIndex);
    } finally {
      setHostBusy(false);
    }
  };

  const handleResetParty = async () => {
    if (!game || !isAdmin) return;
    setHostBusy(true);
    try {
      clearTabCheckedInVersion();
      setTabCheckedInVersionState(null);
      setOptimisticJoined(null);
      await resetPartySession(gameId, game.sessionVersion + 1);
    } finally {
      setHostBusy(false);
    }
  };

  const handleSaveSetup = async (payload: {
    title: string;
    questions: string[];
    nominees: string[];
    roundDurationSec: number;
  }) => {
    if (!isAdmin) return;
    await updatePartySetup(gameId, payload);
  };

  const handleRemovePlayer = async (targetPlayerId: string) => {
    if (!isAdmin) return;
    if (targetPlayerId === playerId) {
      clearTabCheckedInVersion();
      setTabCheckedInVersionState(null);
      setOptimisticJoined(null);
    }
    await removeLobbyPlayer(gameId, targetPlayerId);
  };

  const hasPlaceholderRoster = Boolean(
    isAdmin && game && game.nominees.includes('Aarav Patel')
  );
  const hasPlaceholderQuestions = Boolean(
    isAdmin &&
      game &&
      game.questions.some((q) => q.includes('building code section'))
  );
  const needsPreloadedSync = hasPlaceholderRoster || hasPlaceholderQuestions;

  const handleApplyPreloadedContent = async () => {
    if (!isAdmin || !game) return;
    setHostBusy(true);
    try {
      await updatePartySetup(gameId, {
        title: game.title,
        questions: hasPlaceholderQuestions ? DEFAULT_QUESTIONS : game.questions,
        nominees: hasPlaceholderRoster ? DEFAULT_NOMINEES : game.nominees,
        roundDurationSec: game.roundDurationSec,
      });
    } finally {
      setHostBusy(false);
    }
  };

  const handleTopBarHostAction = () => {
    if (isAdmin) {
      if (game) {
        setSetupOpen(true);
      } else {
        void handleLaunchRoom();
      }
    } else {
      void handleHostSignIn();
    }
  };

  const isWaitingLobbyBg = Boolean(
    game && game.status === 'lobby' && (isJoinedInCurrentSession || presentationMode)
  );

  return (
    <div
      id="top"
      className={`relative min-h-screen overflow-x-hidden flex flex-col ${
        isWaitingLobbyBg ? 'bg-party-navy-grid' : 'bg-party-blue-grid'
      } ${isAdmin && game ? 'pb-32' : 'pb-12'}`}
    >
      <PartyBackdropShapes />

      <div className="relative z-20">
        <TopBar
          game={game}
          playerCount={displayedPlayers.length}
          playerName={isJoinedInCurrentSession ? effectivePlayerName : null}
          isAdmin={isAdmin}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          onPrimaryHostAction={handleTopBarHostAction}
        />
      </div>

      {needsPreloadedSync && (
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          <div className="party-panel px-5 py-4 border-2 border-[#FFC24B] text-[#F5F7FB] text-sm flex flex-wrap items-center justify-between gap-4">
            <span>
              Your updated{' '}
              <strong className="text-[#FFC24B]">
                {hasPlaceholderRoster && hasPlaceholderQuestions
                  ? `${DEFAULT_NOMINEES.length} UpCodes participants & ${DEFAULT_QUESTIONS.length} questions`
                  : hasPlaceholderQuestions
                    ? `${DEFAULT_QUESTIONS.length} party questions`
                    : `${DEFAULT_NOMINEES.length} UpCodes participants`}
              </strong>{' '}
              are preloaded and ready to replace the sample content in this live room.
            </span>
            <button
              type="button"
              disabled={hostBusy}
              onClick={() => void handleApplyPreloadedContent()}
              className="party-btn-primary min-h-[48px] px-5 py-2 text-xs whitespace-nowrap cursor-pointer shrink-0"
            >
              {hostBusy ? 'Updating...' : 'Apply Live Now'}
            </button>
          </div>
        </div>
      )}

      {authBannerError && (
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          <div className="party-panel px-5 py-4 border-2 border-[#E0473B] text-[#F5F7FB] text-sm flex items-center justify-between gap-4">
            <span>{authBannerError}</span>
            <button
              type="button"
              onClick={() => setAuthBannerError('')}
              className="text-xs font-bold text-[#FFC24B] underline cursor-pointer shrink-0 min-h-[44px] px-2"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="relative z-10 flex-1">
        {gameLoading ? (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20">
            <div className="party-card p-10 space-y-5 animate-pulse">
              <div className="h-4 w-44 rounded-full bg-[#DCE3F2]" />
              <div className="h-10 w-2/3 rounded-2xl bg-[#DCE3F2]" />
              <div className="h-5 w-1/2 rounded-full bg-[#DCE3F2]" />
            </div>
          </div>
        ) : !game || game.status === 'lobby' ? (
          <WelcomeLobbyView
            game={game}
            players={displayedPlayers}
            currentPlayerId={playerId}
            currentPlayerName={effectivePlayerName}
            isJoinedInCurrentSession={isJoinedInCurrentSession}
            isAdmin={isAdmin}
            isHostSignedIn={Boolean(user)}
            hostEmail={user?.email ?? null}
            presentationMode={presentationMode}
            onJoinLobby={handleJoinLobby}
            onLeaveLobby={handleLeaveLobby}
            onLaunchRoom={handleLaunchRoom}
            onHostSignIn={handleHostSignIn}
            onRemovePlayer={isAdmin ? handleRemovePlayer : undefined}
          />
        ) : game.status === 'voting' ? (
          <VotingStageView
            game={game}
            playerName={effectivePlayerName}
            isJoinedInCurrentSession={isJoinedInCurrentSession}
            selectedNominee={myCurrentVote?.nomineeName ?? null}
            totalVotesCast={sessionVotes.length}
            lobbyCount={displayedPlayers.length}
            muted={muted}
            presentationMode={presentationMode}
            onJoinMidGame={handleJoinLobby}
            onCastVote={handleCastVote}
            onTimerExpiredAsHost={isAdmin ? handleHostTimerExpired : undefined}
          />
        ) : game.status === 'results' ? (
          <PodiumResultsView
            game={game}
            roundVotes={sessionVotes}
            muted={muted}
            isAdmin={isAdmin}
          />
        ) : (
          <GrandFinaleView
            game={game}
            allSessionVotes={sessionVotes}
            lobbyCount={displayedPlayers.length}
            muted={muted}
          />
        )}
      </main>

      {isAdmin && game && (
        <>
          <HostCommandBar
            game={game}
            playerCount={displayedPlayers.length}
            currentRoundVotesCount={sessionVotes.length}
            presentationMode={presentationMode}
            busy={hostBusy}
            onTogglePresentationMode={() => setPresentationMode((v) => !v)}
            onOpenSetup={() => setSetupOpen(true)}
            onStartRound={handleStartRound}
            onRevealResults={handleRevealResults}
            onFinishGame={handleFinishGame}
            onResetParty={handleResetParty}
            onSignOut={handleHostSignOut}
          />
          <HostSetupDrawer
            open={setupOpen}
            game={game}
            hostEmail={user?.email ?? null}
            onClose={() => setSetupOpen(false)}
            onSaveSetup={handleSaveSetup}
            onResetParty={handleResetParty}
            onSignOut={handleHostSignOut}
          />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PartyPortal />
    </ErrorBoundary>
  );
}
