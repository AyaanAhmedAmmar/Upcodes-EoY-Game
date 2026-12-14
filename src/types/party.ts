import type { Timestamp } from 'firebase/firestore';

export type GameStatus = 'lobby' | 'voting' | 'results' | 'finished';

export interface GameSession {
  id: string;
  title: string;
  status: GameStatus;
  currentQuestionIndex: number;
  roundDurationSec: number;
  roundEndsAt: number;
  questions: string[];
  nominees: string[];
  hostUid: string;
  sessionVersion: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LobbyPlayer {
  playerId: string;
  gameId: string;
  name: string;
  sessionVersion: number;
  joinedAt?: Timestamp | null;
  lastSeenAt?: Timestamp | null;
  isOnline?: boolean;
}

export interface RoundVote {
  id: string;
  gameId: string;
  sessionVersion: number;
  questionIndex: number;
  voterId: string;
  voterName: string;
  nomineeName: string;
  votedAt?: Timestamp | null;
}

export interface RankedNominee {
  name: string;
  votes: number;
  percentage: number;
  rank: number;
  voters: string[];
}

export interface PodiumGroup {
  rank: 1 | 2 | 3;
  votes: number;
  percentage: number;
  nominees: RankedNominee[];
}
