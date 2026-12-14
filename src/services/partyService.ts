import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_NOMINEES,
  DEFAULT_PARTY_TITLE,
  DEFAULT_QUESTIONS,
  DEFAULT_ROUND_DURATION_SEC,
} from '../constants/partyDefaults';

export async function initializePartySession(
  gameId: string,
  hostUid: string
): Promise<void> {
  const path = `games/${gameId}`;
  try {
    await setDoc(doc(db, 'games', gameId), {
      title: DEFAULT_PARTY_TITLE,
      status: 'lobby',
      currentQuestionIndex: 0,
      roundDurationSec: DEFAULT_ROUND_DURATION_SEC,
      roundEndsAt: 0,
      questions: DEFAULT_QUESTIONS,
      nominees: DEFAULT_NOMINEES,
      hostUid,
      sessionVersion: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinLobby(
  gameId: string,
  sessionVersion: number,
  playerId: string,
  rawName: string
): Promise<void> {
  const name = rawName.trim().slice(0, 50);
  if (!name) return;
  const path = `games/${gameId}/players/${playerId}`;
  try {
    await setDoc(doc(db, 'games', gameId, 'players', playerId), {
      playerId,
      gameId,
      name,
      sessionVersion,
      joinedAt: serverTimestamp(),
      lastSeenAt: serverTimestamp(),
      isOnline: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendPlayerHeartbeat(
  gameId: string,
  playerId: string
): Promise<void> {
  const path = `games/${gameId}/players/${playerId}`;
  try {
    await updateDoc(doc(db, 'games', gameId, 'players', playerId), {
      lastSeenAt: serverTimestamp(),
      isOnline: true,
    });
  } catch {
    // Silently ignore transient heartbeat errors (e.g. player removed by host or offline blip).
  }
}

export async function leaveLobby(
  gameId: string,
  playerId: string
): Promise<void> {
  const path = `games/${gameId}/players/${playerId}`;
  try {
    await updateDoc(doc(db, 'games', gameId, 'players', playerId), {
      lastSeenAt: serverTimestamp(),
      isOnline: false,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitVote(params: {
  gameId: string;
  sessionVersion: number;
  questionIndex: number;
  voterId: string;
  voterName: string;
  nomineeName: string;
  hasExistingVote: boolean;
}): Promise<void> {
  const {
    gameId,
    sessionVersion,
    questionIndex,
    voterId,
    voterName,
    nomineeName,
    hasExistingVote,
  } = params;
  const voteId = `v${sessionVersion}_q${questionIndex}_${voterId}`;
  const path = `games/${gameId}/votes/${voteId}`;
  const voteRef = doc(db, 'games', gameId, 'votes', voteId);

  try {
    if (hasExistingVote) {
      await updateDoc(voteRef, {
        nomineeName: nomineeName.trim().slice(0, 80),
        votedAt: serverTimestamp(),
      });
    } else {
      await setDoc(voteRef, {
        gameId,
        sessionVersion,
        questionIndex,
        voterId,
        voterName: voterName.trim().slice(0, 50),
        nomineeName: nomineeName.trim().slice(0, 80),
        votedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      hasExistingVote ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function startQuestionRound(
  gameId: string,
  questionIndex: number,
  durationSec: number
): Promise<void> {
  const path = `games/${gameId}`;
  const clampedDuration = Math.max(5, Math.min(120, Math.round(durationSec)));
  try {
    await updateDoc(doc(db, 'games', gameId), {
      status: 'voting',
      currentQuestionIndex: questionIndex,
      roundEndsAt: Date.now() + clampedDuration * 1000,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function revealRoundResults(
  gameId: string,
  questionIndex: number
): Promise<void> {
  const path = `games/${gameId}`;
  try {
    await updateDoc(doc(db, 'games', gameId), {
      status: 'results',
      currentQuestionIndex: questionIndex,
      roundEndsAt: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function finishPartyGame(
  gameId: string,
  lastQuestionIndex: number
): Promise<void> {
  const path = `games/${gameId}`;
  try {
    await updateDoc(doc(db, 'games', gameId), {
      status: 'finished',
      currentQuestionIndex: lastQuestionIndex,
      roundEndsAt: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resetPartySession(
  gameId: string,
  nextSessionVersion: number
): Promise<void> {
  const path = `games/${gameId}`;
  try {
    await updateDoc(doc(db, 'games', gameId), {
      status: 'lobby',
      currentQuestionIndex: 0,
      roundEndsAt: 0,
      sessionVersion: nextSessionVersion,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePartySetup(
  gameId: string,
  payload: {
    title: string;
    questions: string[];
    nominees: string[];
    roundDurationSec: number;
  }
): Promise<void> {
  const path = `games/${gameId}`;
  try {
    await updateDoc(doc(db, 'games', gameId), {
      title: payload.title.trim().slice(0, 120) || DEFAULT_PARTY_TITLE,
      questions: payload.questions.slice(0, 10).map((q) => q.trim().slice(0, 240)),
      nominees: payload.nominees.slice(0, 60).map((n) => n.trim().slice(0, 80)),
      roundDurationSec: Math.max(5, Math.min(120, Math.round(payload.roundDurationSec))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeLobbyPlayer(
  gameId: string,
  playerId: string
): Promise<void> {
  const path = `games/${gameId}/players/${playerId}`;
  try {
    await deleteDoc(doc(db, 'games', gameId, 'players', playerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
