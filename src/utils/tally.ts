import type { PodiumGroup, RankedNominee, RoundVote } from '../types/party';

const PLAYER_ID_KEY = 'upcodes_party_player_id_v1';
const PLAYER_NAME_KEY = 'upcodes_party_player_name_v1';
const TAB_CHECKED_IN_VERSION_KEY = 'upcodes_party_tab_checked_in_version_v1';

export function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) {
      return existing;
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)
        : Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
    const id = `p_${randomPart}`;
    localStorage.setItem(PLAYER_ID_KEY, id);
    return id;
  } catch {
    return `p_${Math.random().toString(36).slice(2, 14)}`;
  }
}

export function getSavedPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

export function getTabCheckedInVersion(): number | null {
  try {
    const raw = sessionStorage.getItem(TAB_CHECKED_IN_VERSION_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : null;
  } catch {
    return null;
  }
}

export function setTabCheckedInVersion(sessionVersion: number): void {
  try {
    sessionStorage.setItem(TAB_CHECKED_IN_VERSION_KEY, String(sessionVersion));
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export function clearTabCheckedInVersion(): void {
  try {
    sessionStorage.removeItem(TAB_CHECKED_IN_VERSION_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'UC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sanitizeLines(raw: string, maxItems: number, maxLength: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const cleaned = line.trim().slice(0, maxLength);
    if (!cleaned) continue;
    const dedupeKey = cleaned.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push(cleaned);
    if (result.length >= maxItems) break;
  }
  return result;
}

export function tallyRoundVotes(
  votes: RoundVote[],
  nominees: string[]
): {
  totalVotes: number;
  ranked: RankedNominee[];
  votedOnly: RankedNominee[];
  podium: PodiumGroup[];
} {
  const counts = new Map<string, string[]>();
  for (const nominee of nominees) {
    counts.set(nominee, []);
  }

  for (const vote of votes) {
    const existing = counts.get(vote.nomineeName) ?? [];
    existing.push(vote.voterName);
    counts.set(vote.nomineeName, existing);
  }

  const totalVotes = votes.length;
  const entries = Array.from(counts.entries())
    .map(([name, voters]) => ({
      name,
      votes: voters.length,
      percentage: totalVotes > 0 ? Math.round((voters.length / totalVotes) * 100) : 0,
      voters,
    }))
    .sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      return a.name.localeCompare(b.name);
    });

  // Competition ranking (ties share the same rank: 1, 1, 3...)
  let currentRank = 0;
  let lastVotes = -1;
  const ranked: RankedNominee[] = entries.map((entry, idx) => {
    if (entry.votes !== lastVotes) {
      currentRank = idx + 1;
      lastVotes = entry.votes;
    }
    return {
      ...entry,
      rank: entry.votes > 0 ? currentRank : entries.length,
    };
  });

  const votedOnly = ranked.filter((item) => item.votes > 0);

  // Build up to 3 distinct podium tiers based on distinct vote totals among voted nominees
  const uniqueVoteCounts = Array.from(new Set(votedOnly.map((item) => item.votes))).slice(0, 3);
  const podium: PodiumGroup[] = uniqueVoteCounts.map((voteCount, tierIdx) => {
    const groupNominees = votedOnly.filter((item) => item.votes === voteCount);
    return {
      rank: (tierIdx + 1) as 1 | 2 | 3,
      votes: voteCount,
      percentage: totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0,
      nominees: groupNominees,
    };
  });

  return { totalVotes, ranked, votedOnly, podium };
}
