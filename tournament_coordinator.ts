// Authoritative Multi-Table Tournament Coordinator & Betting Ledger
// Node v22 Native TypeScript compatible (erasable TS syntax only, .ts imports).

import crypto from 'crypto';
import type { WebSocket } from 'ws';
import {
  createTableEngine,
  handleTableCommand,
  refreshTurnDeadline,
  sanitizeTableStateForViewer,
  sanitizeTournamentDeckConfig,
  tickTableEngine,
  type TableEngine,
  type TableParticipantSeed,
  type TournamentDeckConfig,
} from './tournament_engine.ts';

export type TournamentPhase =
  | 'LOBBY'
  | 'COUNTDOWN'
  | 'GROUP_PLAY'
  | 'ROUND_SUMMARY'
  | 'FINALS_BETTING'
  | 'FINALS_PLAY'
  | 'PODIUM';

export type WildcardMode = 'off' | 'random' | 'vote';

export type BetMarket =
  | 'CHAMPION'
  | 'FIRST_BOMB'
  | 'FIRST_ELIM'
  | 'FIRST_NOPED'
  | 'OVER_UNDER_TURNS'
  | 'OVER_UNDER_NOPES'
  | 'OVER_UNDER_DEFUSES'
  | 'OVER_UNDER_ATTACKS'
  | 'OVER_UNDER_FAVORS'
  | 'OVER_UNDER_TIME'
  | 'OVER_UNDER_CHAMP_CARDS';

export const OVER_UNDER_THRESHOLDS: Record<string, { label: string; threshold: number; unit: string }> = {
  OVER_UNDER_TURNS: { label: 'Số Lượt Trận Đấu', threshold: 25, unit: 'lượt' },
  OVER_UNDER_NOPES: { label: 'Tổng Lá Nope Tung Ra', threshold: 6, unit: 'lá' },
  OVER_UNDER_DEFUSES: { label: 'Tổng Lần Gỡ Bom Defuse', threshold: 5, unit: 'lần' },
  OVER_UNDER_ATTACKS: { label: 'Tổng Lá Attack / Slap', threshold: 8, unit: 'lá' },
  OVER_UNDER_FAVORS: { label: 'Tổng Lần Cướp Bài Favor/Combo', threshold: 6, unit: 'lần' },
  OVER_UNDER_TIME: { label: 'Thời Gian Trận Đấu', threshold: 300, unit: 'giây (5 phút)' },
  OVER_UNDER_CHAMP_CARDS: { label: 'Bài Trên Tay Người Vô Địch', threshold: 5, unit: 'lá' },
};

export interface TournamentSettings {
  playersPerTable: number;
  totalGroupRounds: number;
  finalistsCount: number;
  turnTimerEnabled: boolean;
  turnTimerSec: number;
  suddenDeathEnabled: boolean;
  suddenDeathThresholdTurns: number;
  secondChanceEnabled: boolean;
  wildcardMode: WildcardMode;
  spectatorsSeeHands: boolean;
  autoRecordTournament: boolean;
  deckConfig: TournamentDeckConfig;
}

export interface ParticipantStats {
  defusesUsed: number;
  bombsHit: number;
  nopesPlayed: number;
  timesNoped: number;
  survivedTurns: number;
  bestTableRank: number;
}

export interface TournamentParticipant {
  token: string;
  sessionSecret: string;
  name: string;
  avatar: string;
  role: 'player' | 'spectator';
  isBot: boolean;
  connected: boolean;
  disconnectedAt: number | null;
  points: number;
  scoresByRound: Record<number, number>;
  chips: number;
  netBetProfit: number;
  eliminated: boolean;
  secondChancePending: boolean;
  secondChanceUsed: boolean;
  isWildcard: boolean;
  warmupClicks: number;
  tableId: string | null;
  watchingTableId: string | null;
  lastEmojiAt: number;
  stats: ParticipantStats;
}

export interface TournamentBet {
  id: string;
  bettorToken: string;
  bettorName: string;
  market: BetMarket;
  amount: number;
  odds: number;
  targetToken?: string;
  secondaryToken?: string;
  choice?: string;
  label: string;
  status: 'PENDING' | 'WON' | 'LOST';
  payout: number;
  createdAt: number;
}

export interface FinalsTracker {
  firstBombToken: string | null;
  firstElimToken: string | null;
  firstNopedToken: string | null;
  totalTurns: number;
  totalNopes: number;
}

export interface LiveFeedItem {
  id: number;
  ts: number;
  kind: string;
  text: string;
}

export interface RoundSummaryTable {
  tableId: string;
  tableLabel: string;
  winnerName: string;
  placements: Array<{ token: string; name: string; avatar: string; rank: number; pointsAwarded: number; secondChanceTriggered?: boolean }>;
}

export interface WildcardVoteState {
  candidates: Array<{ token: string; name: string; avatar: string; points: number; votes: number }>;
  votesByVoterToken: Record<string, string>;
  endsAt: number;
}

export interface PodiumAndAwards {
  podium: Array<{ place: number; token: string; name: string; avatar: string; points: number; isWildcard: boolean }>;
  awards: {
    unluckiest: { token: string; name: string; avatar: string; metric: string } | null;
    troublemaker: { token: string; name: string; avatar: string; metric: string } | null;
    oracleBettor: { token: string; name: string; avatar: string; metric: string } | null;
  };
  finalsTurns: number;
  finalsNopes: number;
  participantCount: number;
}

export interface TournamentRoom {
  code: string;
  organizerToken: string;
  createdAt: number;
  lastActivityAt: number;
  phase: TournamentPhase;
  currentRound: number;
  paused: boolean;
  settings: TournamentSettings;
  participants: Map<string, TournamentParticipant>;
  sockets: Map<string, WebSocket>;
  tables: Map<string, TableEngine>;
  tableOrder: string[];
  finalistTokens: string[];
  tieBreakerSlotsAdded: number;
  wildcardVote: WildcardVoteState | null;
  wildcardWinner: { token: string; name: string; avatar: string; points: number; votes: number } | null;
  countdownTargetPhase: 'GROUP_PLAY' | 'FINALS_PLAY' | null;
  countdownEndsAt: number | null;
  bettingEndsAt: number | null;
  bets: TournamentBet[];
  finalsTracker: FinalsTracker | null;
  liveFeed: LiveFeedItem[];
  nextFeedId: number;
  broadcastBanner: { id: number; text: string; expiresAt: number } | null;
  lastRoundSummary: RoundSummaryTable[];
  historyByRound: Array<{ round: number; isFinals: boolean; tables: RoundSummaryTable[] }>;
  podiumResult: PodiumAndAwards | null;
  botCounter: number;
  lobbyAssignmentMode: 'random' | 'manual';
  lobbyTableAssignments: Record<string, number>;
}

const BOT_POOL = [
  { name: 'Mèo Ngáo', avatar: '😼' }, { name: 'Thỏ Nhát', avatar: '🐰' },
  { name: 'Chó Quậy', avatar: '🐶' }, { name: 'Cáo Già', avatar: '🦊' },
  { name: 'Gấu Trúc', avatar: '🐼' }, { name: 'Hổ Vằn', avatar: '🐯' },
  { name: 'Cú Đêm', avatar: '🦉' }, { name: 'Sói Bạc', avatar: '🐺' },
  { name: 'Ếch Xanh', avatar: '🐸' }, { name: 'Bạch Tuộc', avatar: '🐙' },
  { name: 'Khỉ Đột', avatar: '🦍' }, { name: 'Chim Cánh Cụt', avatar: '🐧' },
  { name: 'Kỳ Lân', avatar: '🦄' }, { name: 'Rồng Lửa', avatar: '🐲' },
  { name: 'Chuột Túi', avatar: '🦘' }, { name: 'Báo Đen', avatar: '🐆' },
  { name: 'Ong Bắp Cày', avatar: '🐝' }, { name: 'Gấu Bắc Cực', avatar: '🐻‍❄️' },
  { name: 'Bạch Mã', avatar: '🐴' }, { name: 'Ma Cà Rồng', avatar: '🧛' },
  { name: 'Đại Bàng', avatar: '🦅' }, { name: 'Cá Mập', avatar: '🦈' },
  { name: 'Tê Giác', avatar: '🦏' }, { name: 'Hà Mã', avatar: '🦛' },
  { name: 'Mực Ống', avatar: '🦑' }, { name: 'Rùa Biển', avatar: '🐢' },
  { name: 'Cá Heo', avatar: '🐬' }, { name: 'Voi Rừng', avatar: '🐘' },
  { name: 'Hươu Cao Cổ', avatar: '🦒' }, { name: 'Lạc Đà', avatar: '🐪' },
  { name: 'Dơi Đêm', avatar: '🦇' }, { name: 'Cua Đỏ', avatar: '🦀' },
  { name: 'Tôm Hùm', avatar: '🦞' }, { name: 'Vẹt Xanh', avatar: '🦜' },
  { name: 'Thiên Nga', avatar: '🦢' }, { name: 'Hồng Hạc', avatar: '🦩' },
  { name: 'Nhím Gai', avatar: '🦔' }, { name: 'Koala', avatar: '🐨' },
  { name: 'Bò Tót', avatar: '🐂' }, { name: 'Rái Cá', avatar: '🦦' },
];

export const BET_MARKET_ODDS: Record<BetMarket, number> = {
  CHAMPION: 3.0,
  FIRST_BOMB: 3.5,
  FIRST_ELIM: 3.0,
  FIRST_NOPED: 3.0,
  OVER_UNDER_TURNS: 1.95,
  OVER_UNDER_NOPES: 1.95,
  OVER_UNDER_DEFUSES: 1.95,
  OVER_UNDER_ATTACKS: 1.95,
  OVER_UNDER_FAVORS: 1.95,
  OVER_UNDER_TIME: 1.95,
  OVER_UNDER_CHAMP_CARDS: 1.95,
};

function safeSendWs(ws: WebSocket | undefined, payload: unknown) {
  if (!ws || ws.readyState !== 1) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {}
}

function sanitizeText(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function sanitizeTournamentCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim();
}

function defaultSettings(): TournamentSettings {
  return {
    playersPerTable: 8,
    totalGroupRounds: 2,
    finalistsCount: 8,
    turnTimerEnabled: true,
    turnTimerSec: 20,
    suddenDeathEnabled: false,
    suddenDeathThresholdTurns: 25,
    secondChanceEnabled: true,
    wildcardMode: 'off',
    spectatorsSeeHands: false,
    autoRecordTournament: false,
    deckConfig: sanitizeTournamentDeckConfig({ deckSizeMode: 'full', customDeckCount: 80 }),
  };
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export class TournamentCoordinator {
  private rooms = new Map<string, TournamentRoom>();

  getRoom(code: string): TournamentRoom | undefined {
    return this.rooms.get(sanitizeTournamentCode(code).toUpperCase());
  }

  private generateCode(): string {
    for (let i = 0; i < 40; i++) {
      const code = `T${1000 + Math.floor(Math.random() * 9000)}`;
      if (!this.rooms.has(code)) return code;
    }
    return `T${Date.now().toString().slice(-5)}`;
  }

  private pushFeed(room: TournamentRoom, kind: string, text: string) {
    room.nextFeedId += 1;
    room.liveFeed.unshift({
      id: room.nextFeedId,
      ts: Date.now(),
      kind,
      text: sanitizeText(text, 160),
    });
    if (room.liveFeed.length > 25) room.liveFeed.length = 25;
  }

  createTournament(params: {
    token: string;
    sessionSecret?: string;
    name: string;
    avatar: string;
    role?: 'player' | 'spectator';
    customCode?: string;
    ws?: WebSocket;
  }): { ok: boolean; room?: TournamentRoom; reason?: string } {
    const requestedCode = sanitizeTournamentCode(params.customCode);
    const code = requestedCode || this.generateCode();
    const roomKey = code.toUpperCase();
    if (this.rooms.has(roomKey)) {
      return { ok: false, reason: 'Mã giải đấu này đã tồn tại!' };
    }
    const secret = params.sessionSecret && params.sessionSecret.length >= 16
      ? params.sessionSecret
      : crypto.randomBytes(24).toString('hex');

    const room: TournamentRoom = {
      code,
      organizerToken: params.token,
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
      phase: 'LOBBY',
      currentRound: 0,
      paused: false,
      settings: defaultSettings(),
      participants: new Map(),
      sockets: new Map(),
      tables: new Map(),
      tableOrder: [],
      finalistTokens: [],
      tieBreakerSlotsAdded: 0,
      wildcardVote: null,
      wildcardWinner: null,
      countdownTargetPhase: null,
      countdownEndsAt: null,
      bettingEndsAt: null,
      bets: [],
      finalsTracker: null,
      liveFeed: [],
      nextFeedId: 1,
      broadcastBanner: null,
      lastRoundSummary: [],
      historyByRound: [],
      podiumResult: null,
      botCounter: 0,
      lobbyAssignmentMode: 'random',
      lobbyTableAssignments: {},
    };

    const p: TournamentParticipant = {
      token: params.token,
      sessionSecret: secret,
      name: sanitizeText(params.name, 20, 'Quản Trò'),
      avatar: sanitizeText(params.avatar, 8, '👑'),
      role: params.role === 'spectator' ? 'spectator' : 'player',
      isBot: false,
      connected: true,
      disconnectedAt: null,
      points: 0,
      scoresByRound: {},
      chips: 1000,
      netBetProfit: 0,
      eliminated: false,
      secondChancePending: false,
      secondChanceUsed: false,
      isWildcard: false,
      warmupClicks: 0,
      tableId: null,
      watchingTableId: null,
      lastEmojiAt: 0,
      stats: { defusesUsed: 0, bombsHit: 0, nopesPlayed: 0, timesNoped: 0, survivedTurns: 0, bestTableRank: 0 },
    };

    room.participants.set(p.token, p);
    if (params.ws) room.sockets.set(p.token, params.ws);
    this.rooms.set(roomKey, room);
    this.pushFeed(room, 'SYSTEM', `🏆 Giải đấu ${code} đã mở sảnh bởi ${p.avatar} ${p.name}!`);
    return { ok: true, room };
  }

  joinTournament(params: {
    code: string;
    token: string;
    sessionSecret?: string;
    name: string;
    avatar: string;
    role?: 'player' | 'spectator';
    ws?: WebSocket;
  }): { ok: boolean; room?: TournamentRoom; reason?: string; participant?: TournamentParticipant } {
    const room = this.getRoom(params.code);
    if (!room) return { ok: false, reason: 'Không tìm thấy mã Giải Đấu này!' };
    room.lastActivityAt = Date.now();

    const existing = room.participants.get(params.token);
    if (existing) {
      if (existing.sessionSecret && params.sessionSecret && existing.sessionSecret !== params.sessionSecret) {
        return { ok: false, reason: 'Phiên đăng nhập không khớp cho người chơi này!' };
      }
      existing.connected = true;
      existing.disconnectedAt = null;
      if (params.ws) room.sockets.set(existing.token, params.ws);
      if (room.phase === 'LOBBY') {
        existing.name = sanitizeText(params.name, 20, existing.name);
        existing.avatar = sanitizeText(params.avatar, 8, existing.avatar);
        if (params.role === 'player' || params.role === 'spectator') existing.role = params.role;
      }
      // Restore table human control if bot took over temporarily
      if (existing.tableId) {
        const t = room.tables.get(existing.tableId);
        const tp = t?.players.find((x) => x.clientToken === existing.token);
        if (tp) {
          tp.disconnected = false;
          tp.tempBotTakeover = false;
        }
      }
      return { ok: true, room, participant: existing };
    }

    const contestantCount = Array.from(room.participants.values()).filter((x) => x.role === 'player').length;
    const requestedRole: 'player' | 'spectator' =
      room.phase !== 'LOBBY' || contestantCount >= 200 || params.role === 'spectator' ? 'spectator' : 'player';

    const secret = params.sessionSecret && params.sessionSecret.length >= 16
      ? params.sessionSecret
      : crypto.randomBytes(24).toString('hex');

    const p: TournamentParticipant = {
      token: params.token,
      sessionSecret: secret,
      name: sanitizeText(params.name, 20, 'Thí sinh'),
      avatar: sanitizeText(params.avatar, 8, '😺'),
      role: requestedRole,
      isBot: false,
      connected: true,
      disconnectedAt: null,
      points: 0,
      scoresByRound: {},
      chips: 1000,
      netBetProfit: 0,
      eliminated: room.phase !== 'LOBBY',
      secondChancePending: false,
      secondChanceUsed: false,
      isWildcard: false,
      warmupClicks: 0,
      tableId: null,
      watchingTableId: room.tableOrder[0] || null,
      lastEmojiAt: 0,
      stats: { defusesUsed: 0, bombsHit: 0, nopesPlayed: 0, timesNoped: 0, survivedTurns: 0, bestTableRank: 0 },
    };

    room.participants.set(p.token, p);
    if (params.ws) room.sockets.set(p.token, params.ws);
    if (room.phase === 'LOBBY') {
      this.syncLobbyTableAssignments(room);
      this.pushFeed(room, 'JOIN', `${p.avatar} ${p.name} gia nhập (${requestedRole === 'player' ? 'Thí sinh' : 'Khán giả'})`);
    }
    this.broadcastLobbySnapshot(room);
    return { ok: true, room, participant: p };
  }

  handleDisconnect(code: string, token: string, explicitLeave = false) {
    const room = this.getRoom(code);
    if (!room) return;
    room.sockets.delete(token);
    const p = room.participants.get(token);
    if (!p) return;

    if (explicitLeave && room.phase === 'LOBBY' && token !== room.organizerToken) {
      room.participants.delete(token);
      this.syncLobbyTableAssignments(room);
      this.broadcastLobbySnapshot(room);
      return;
    }
    p.connected = false;
    p.disconnectedAt = Date.now();
    if (p.tableId) {
      const t = room.tables.get(p.tableId);
      const tp = t?.players.find((x) => x.clientToken === token);
      if (tp) {
        tp.disconnected = true;
        t!.dirty = true;
      }
    }
    this.broadcastLobbySnapshot(room);
  }

  updateConfig(room: TournamentRoom, actorToken: string, patch: Partial<TournamentSettings>): boolean {
    if (actorToken !== room.organizerToken || room.phase !== 'LOBBY') return false;
    const s = room.settings;
    if (patch.playersPerTable !== undefined) {
      s.playersPerTable = Math.max(5, Math.min(10, Math.round(Number(patch.playersPerTable) || 8)));
    }
    if (patch.totalGroupRounds !== undefined) {
      s.totalGroupRounds = Math.max(1, Math.min(5, Math.round(Number(patch.totalGroupRounds) || 2)));
    }
    if (patch.finalistsCount !== undefined) {
      s.finalistsCount = Math.max(2, Math.min(8, Math.round(Number(patch.finalistsCount) || 8)));
    }
    if (patch.turnTimerEnabled !== undefined) s.turnTimerEnabled = !!patch.turnTimerEnabled;
    if (patch.turnTimerSec !== undefined) {
      s.turnTimerSec = Math.max(15, Math.min(30, Math.round(Number(patch.turnTimerSec) || 20)));
    }
    if (patch.suddenDeathEnabled !== undefined) s.suddenDeathEnabled = !!patch.suddenDeathEnabled;
    if (patch.suddenDeathThresholdTurns !== undefined) {
      s.suddenDeathThresholdTurns = Math.max(12, Math.min(80, Math.round(Number(patch.suddenDeathThresholdTurns) || 25)));
    }
    if (patch.secondChanceEnabled !== undefined) s.secondChanceEnabled = !!patch.secondChanceEnabled;
    s.wildcardMode = 'off';
    if (patch.spectatorsSeeHands !== undefined) s.spectatorsSeeHands = !!patch.spectatorsSeeHands;
    if (patch.autoRecordTournament !== undefined) s.autoRecordTournament = !!patch.autoRecordTournament;
    if (patch.deckConfig !== undefined) {
      s.deckConfig = sanitizeTournamentDeckConfig(patch.deckConfig);
    }
    this.syncLobbyTableAssignments(room);
    this.broadcastLobbySnapshot(room);
    return true;
  }

  private syncLobbyTableAssignments(room: TournamentRoom) {
    const contestants = Array.from(room.participants.values()).filter((p) => p.role === 'player');
    const maxPerTable = Math.max(5, Math.min(10, room.settings.playersPerTable));
    const tableCount = Math.max(1, Math.ceil(contestants.length / maxPerTable));

    if (room.lobbyAssignmentMode !== 'manual') {
      room.lobbyTableAssignments = {};
      return { contestants, maxPerTable, tableCount };
    }

    const validTokens = new Set(contestants.map((p) => p.token));
    for (const tok of Object.keys(room.lobbyTableAssignments)) {
      if (!validTokens.has(tok)) {
        delete room.lobbyTableAssignments[tok];
      }
    }

    const counts = Array.from({ length: tableCount }, () => 0);
    const overflowTokens: string[] = [];

    for (const p of contestants) {
      const assigned = room.lobbyTableAssignments[p.token];
      if (typeof assigned === 'number' && Number.isInteger(assigned) && assigned >= 0 && assigned < tableCount && counts[assigned] < 10) {
        counts[assigned] += 1;
      } else {
        delete room.lobbyTableAssignments[p.token];
        overflowTokens.push(p.token);
      }
    }

    for (const tok of overflowTokens) {
      let bestIdx = 0;
      let bestScore = Infinity;
      for (let i = 0; i < tableCount; i++) {
        const capPenalty = counts[i] >= maxPerTable ? 1000 : 0;
        const score = capPenalty + counts[i];
        if (score < bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      room.lobbyTableAssignments[tok] = bestIdx;
      counts[bestIdx] += 1;
    }

    return { contestants, maxPerTable, tableCount };
  }

  arrangeLobbyTables(
    room: TournamentRoom,
    actorToken: string,
    cmd: { action?: string; token?: string; targetTableIndex?: number; tokenA?: string; tokenB?: string },
  ): { ok: boolean; reason?: string } {
    if (actorToken !== room.organizerToken || room.phase !== 'LOBBY') {
      return { ok: false, reason: 'Chỉ Quản trò mới được sắp xếp bảng đấu trong sảnh chờ!' };
    }
    const { contestants, maxPerTable, tableCount } = this.syncLobbyTableAssignments(room);
    const action = String(cmd?.action || '');

    if (action === 'reset_random') {
      room.lobbyAssignmentMode = 'random';
      room.lobbyTableAssignments = {};
      this.broadcastLobbySnapshot(room);
      return { ok: true };
    }

    if (action === 'randomize') {
      const pool = shuffle(contestants.slice());
      room.lobbyAssignmentMode = 'manual';
      room.lobbyTableAssignments = {};
      pool.forEach((p, idx) => {
        room.lobbyTableAssignments[p.token] = idx % tableCount;
      });
      this.broadcastLobbySnapshot(room);
      return { ok: true };
    }

    const ensureManual = () => {
      if (room.lobbyAssignmentMode !== 'manual') {
        room.lobbyAssignmentMode = 'manual';
        room.lobbyTableAssignments = {};
        contestants.forEach((p, idx) => {
          room.lobbyTableAssignments[p.token] = idx % tableCount;
        });
      } else {
        this.syncLobbyTableAssignments(room);
      }
    };

    if (action === 'move') {
      const tok = String(cmd?.token || '');
      const targetIdx = Math.floor(Number(cmd?.targetTableIndex));
      const player = room.participants.get(tok);
      if (!player || player.role !== 'player') {
        return { ok: false, reason: 'Không tìm thấy thí sinh cần chuyển bàn!' };
      }
      if (!Number.isInteger(targetIdx) || targetIdx < 0 || targetIdx >= tableCount) {
        return { ok: false, reason: 'Bàn đích không hợp lệ!' };
      }
      ensureManual();
      const curIdx = room.lobbyTableAssignments[tok];
      if (curIdx === targetIdx) return { ok: true };
      const targetCount = contestants.filter((p) => room.lobbyTableAssignments[p.token] === targetIdx).length;
      const hardCap = Math.max(maxPerTable, 10);
      if (targetCount >= hardCap) {
        return { ok: false, reason: `Bàn ${targetIdx + 1} đã đủ tối đa ${hardCap} người!` };
      }
      room.lobbyTableAssignments[tok] = targetIdx;
      this.broadcastLobbySnapshot(room);
      return { ok: true };
    }

    if (action === 'swap') {
      const tokA = String(cmd?.tokenA || '');
      const tokB = String(cmd?.tokenB || '');
      const pA = room.participants.get(tokA);
      const pB = room.participants.get(tokB);
      if (!pA || pA.role !== 'player' || !pB || pB.role !== 'player' || tokA === tokB) {
        return { ok: false, reason: 'Không thể hoán đổi vị trí thí sinh này!' };
      }
      ensureManual();
      const tA = room.lobbyTableAssignments[tokA] ?? 0;
      const tB = room.lobbyTableAssignments[tokB] ?? 0;
      room.lobbyTableAssignments[tokA] = tB;
      room.lobbyTableAssignments[tokB] = tA;
      this.broadcastLobbySnapshot(room);
      return { ok: true };
    }

    return { ok: false, reason: 'Thao tác chia bảng không hợp lệ!' };
  }

  private canFreeSpectate(room: TournamentRoom, p: TournamentParticipant | null | undefined): boolean {
    if (!p) return false;
    if (p.role === 'spectator') return true;
    if (room.phase === 'GROUP_PLAY' && p.tableId) {
      const myTable = room.tables.get(p.tableId);
      const hasUnfinishedTable = room.tableOrder.some((tid) => {
        const tb = room.tables.get(tid);
        return Boolean(tb && !tb.winner);
      });
      if (myTable && myTable.winner && hasUnfinishedTable) {
        return true;
      }
    }
    if (
      (room.phase === 'FINALS_BETTING' || room.phase === 'FINALS_PLAY' || room.phase === 'PODIUM') &&
      !room.finalistTokens.includes(p.token)
    ) {
      return true;
    }
    return false;
  }

  private getTableSpectatorCount(room: TournamentRoom, tableId: string): number {
    if (room.phase !== 'GROUP_PLAY' && room.phase !== 'FINALS_PLAY') return 0;
    let count = 0;
    for (const u of room.participants.values()) {
      if (u.isBot || !u.connected) continue;
      if (!this.canFreeSpectate(room, u)) continue;
      const watchedId = u.watchingTableId || u.tableId || room.tableOrder[0] || null;
      if (watchedId !== tableId) continue;
      // If u is a Group Stage player whose own table finished, only count them as a spectator when watching another table
      if (room.phase === 'GROUP_PLAY' && u.role === 'player' && u.tableId === tableId) continue;
      count += 1;
    }
    return count;
  }

  switchMyRole(room: TournamentRoom, token: string, role: 'player' | 'spectator'): boolean {
    if (room.phase !== 'LOBBY') return false;
    const p = room.participants.get(token);
    if (!p) return false;
    if (role === 'player') {
      const currentPlayers = Array.from(room.participants.values()).filter((x) => x.role === 'player').length;
      if (currentPlayers >= 200 && p.role !== 'player') return false;
    }
    p.role = role;
    this.syncLobbyTableAssignments(room);
    this.broadcastLobbySnapshot(room);
    return true;
  }

  fillBots(room: TournamentRoom, actorToken: string, targetTotalOrDelta: number, mode: 'target' | 'add' = 'target'): boolean {
    if (actorToken !== room.organizerToken || room.phase !== 'LOBBY') return false;
    const players = Array.from(room.participants.values()).filter((x) => x.role === 'player');
    const currentCount = players.length;
    const desired = mode === 'target'
      ? Math.max(5, Math.min(200, targetTotalOrDelta))
      : Math.max(5, Math.min(200, currentCount + targetTotalOrDelta));
    const toAdd = Math.max(0, desired - currentCount);

    for (let i = 0; i < toAdd; i++) {
      room.botCounter += 1;
      const tpl = BOT_POOL[(room.botCounter - 1) % BOT_POOL.length];
      const token = `bot_${room.code}_${room.botCounter}`;
      room.participants.set(token, {
        token,
        sessionSecret: 'bot',
        name: `${tpl.name} #${room.botCounter}`,
        avatar: tpl.avatar,
        role: 'player',
        isBot: true,
        connected: true,
        disconnectedAt: null,
        points: 0,
        scoresByRound: {},
        chips: 1000,
        netBetProfit: 0,
        eliminated: false,
        secondChancePending: false,
        secondChanceUsed: false,
        isWildcard: false,
        warmupClicks: Math.floor(Math.random() * 40),
        tableId: null,
        watchingTableId: null,
        lastEmojiAt: 0,
        stats: { defusesUsed: 0, bombsHit: 0, nopesPlayed: 0, timesNoped: 0, survivedTurns: 0, bestTableRank: 0 },
      });
    }
    this.syncLobbyTableAssignments(room);
    this.pushFeed(room, 'SYSTEM', `🤖 Quản trò đã điền thêm ${toAdd} Bot kiểm thử (Tổng thí sinh: ${currentCount + toAdd}).`);
    this.broadcastLobbySnapshot(room);
    return true;
  }

  clearBots(room: TournamentRoom, actorToken: string): boolean {
    if (actorToken !== room.organizerToken || room.phase !== 'LOBBY') return false;
    for (const [k, p] of room.participants.entries()) {
      if (p.isBot) room.participants.delete(k);
    }
    room.botCounter = 0;
    this.syncLobbyTableAssignments(room);
    this.broadcastLobbySnapshot(room);
    return true;
  }

  recordWarmupClicks(room: TournamentRoom, token: string, delta: number) {
    if (room.phase !== 'LOBBY') return;
    const p = room.participants.get(token);
    if (!p || p.isBot) return;
    const safeDelta = Math.max(0, Math.min(50, Math.round(Number(delta) || 0)));
    if (safeDelta <= 0) return;
    p.warmupClicks += safeDelta;
    this.broadcastLobbySnapshot(room);
  }

  broadcastEmoji(room: TournamentRoom, token: string, emojiRaw: string, scope: 'lobby' | 'table') {
    const p = room.participants.get(token);
    if (!p) return;
    const now = Date.now();
    if (now - p.lastEmojiAt < 900) return; // 1s server-side cooldown
    p.lastEmojiAt = now;
    const emoji = sanitizeText(emojiRaw, 10, '😸');
    if (scope === 'lobby') {
      for (const ws of room.sockets.values()) {
        safeSendWs(ws, { type: 'TOURNAMENT_LOBBY_EMOJI', senderName: p.name, senderAvatar: p.avatar, emoji });
      }
      return;
    }
    // Table reaction -> Group-Stage original players stay scoped to their own table; true spectators scope to watched table
    const isFreeSpec = this.canFreeSpectate(room, p);
    const targetTableId = isFreeSpec ? (p.watchingTableId || room.tableOrder[0]) : p.tableId;
    if (!targetTableId) return;
    for (const [uTok, u] of room.participants.entries()) {
      const ws = room.sockets.get(uTok);
      if (!ws) continue;
      const uFreeSpec = this.canFreeSpectate(room, u);
      const uTable = uFreeSpec ? u.watchingTableId : u.tableId;
      if (uTable === targetTableId) {
        safeSendWs(ws, {
          type: 'RELAY',
          sender: token,
          payload: {
            type: 'EMOJI',
            senderId: p.token,
            senderName: p.name,
            senderAvatar: p.avatar,
            emoji,
            isSpectatorReaction: isFreeSpec,
          },
        });
      }
    }
  }

  sendSpectatorChat(room: TournamentRoom, token: string, rawText: string) {
    const p = room.participants.get(token);
    if (!p) return;
    // Strict channel isolation: ONLY true spectators (or non-finalists after Group Stage ends) may use Spectator Chat
    if (!this.canFreeSpectate(room, p)) return;
    const text = sanitizeText(rawText, 180);
    if (!text) return;
    for (const [uTok, u] of room.participants.entries()) {
      if (!this.canFreeSpectate(room, u)) continue;
      const ws = room.sockets.get(uTok);
      if (ws) {
        safeSendWs(ws, {
          type: 'TOURNAMENT_SPEC_CHAT',
          senderName: p.name,
          senderAvatar: p.avatar,
          text,
          ts: Date.now(),
        });
      }
    }
  }

  sendTableChat(room: TournamentRoom, token: string, rawText: string) {
    const p = room.participants.get(token);
    if (!p || !p.tableId || p.eliminated || p.role !== 'player') return;
    const text = sanitizeText(rawText, 140);
    if (!text) return;
    const t = room.tables.get(p.tableId);
    if (!t) return;
    const tp = t.players.find((x) => x.clientToken === token);
    for (const [uTok, u] of room.participants.entries()) {
      const ws = room.sockets.get(uTok);
      if (!ws) continue;
      const uTable = u.role === 'player' && !u.eliminated ? u.tableId : u.watchingTableId;
      if (uTable === p.tableId) {
        safeSendWs(ws, {
          type: 'RELAY',
          sender: token,
          payload: {
            type: 'CHAT',
            senderId: tp?.id ?? -1,
            senderToken: token,
            senderName: p.name,
            senderAvatar: p.avatar,
            text,
            isBot: false,
          },
        });
      }
    }
  }

  startTournamentOrNextPhase(room: TournamentRoom, actorToken: string): { ok: boolean; reason?: string } {
    if (actorToken !== room.organizerToken) return { ok: false, reason: 'Chỉ Quản trò mới có quyền điều phối!' };

    if (room.phase === 'LOBBY') {
      const { contestants, tableCount } = this.syncLobbyTableAssignments(room);
      if (contestants.length < 5) {
        return { ok: false, reason: `Cần tối thiểu 5 thí sinh để chia bàn (hiện có ${contestants.length}). Bạn có thể bấm Điền Bot!` };
      }
      if (room.lobbyAssignmentMode === 'manual') {
        const buckets: TournamentParticipant[][] = Array.from({ length: tableCount }, () => []);
        for (const p of contestants) {
          const idx = room.lobbyTableAssignments[p.token] ?? 0;
          buckets[Math.max(0, Math.min(tableCount - 1, idx))].push(p);
        }
        const nonEmpty = buckets.filter((b) => b.length > 0);
        if (nonEmpty.length === 0 || nonEmpty.some((b) => b.length < 2 || b.length > 10)) {
          return { ok: false, reason: 'Mỗi bàn có người chơi phải có từ 2 đến 10 thí sinh (hoặc bấm Random lại)!' };
        }
      }
      room.currentRound = 1;
      room.wildcardVote = null;
      room.wildcardWinner = null;
      for (const p of room.participants.values()) {
        p.scoresByRound = {};
        p.points = 0;
        p.chips = 1000;
        p.netBetProfit = 0;
        p.eliminated = p.role === 'spectator';
        p.secondChancePending = false;
        p.secondChanceUsed = false;
        p.isWildcard = false;
      }
      this.beginCountdown(room, 'GROUP_PLAY');
      return { ok: true };
    }

    if (room.phase === 'ROUND_SUMMARY') {
      if (room.currentRound < room.settings.totalGroupRounds) {
        room.currentRound += 1;
        this.beginCountdown(room, 'GROUP_PLAY');
        return { ok: true };
      }
      // Final group round finished -> if wildcard vote is still active, finalize & announce winner first!
      if (room.wildcardVote) {
        this.finalizeWildcardVote(room);
        this.broadcastLobbySnapshot(room);
      }
      this.enterFinalsBetting(room);
      return { ok: true };
    }

    if (room.phase === 'FINALS_BETTING') {
      this.beginCountdown(room, 'FINALS_PLAY');
      return { ok: true };
    }

    return { ok: false, reason: 'Trạng thái giải đấu hiện tại không hợp lệ.' };
  }

  private beginCountdown(room: TournamentRoom, target: 'GROUP_PLAY' | 'FINALS_PLAY') {
    room.phase = 'COUNTDOWN';
    room.countdownTargetPhase = target;
    room.countdownEndsAt = Date.now() + 3300;
    for (const ws of room.sockets.values()) {
      safeSendWs(ws, {
        type: 'TOURNAMENT_COUNTDOWN',
        endsAt: room.countdownEndsAt,
        targetPhase: target,
        round: room.currentRound,
      });
    }
    this.broadcastLobbySnapshot(room);
  }

  private launchGroupTables(room: TournamentRoom) {
    room.phase = 'GROUP_PLAY';
    room.tables.clear();
    room.tableOrder = [];
    room.paused = false;

    const maxPerTable = Math.max(5, Math.min(10, room.settings.playersPerTable));
    let buckets: TournamentParticipant[][];

    if (room.currentRound === 1 && room.lobbyAssignmentMode === 'manual') {
      const { contestants, tableCount } = this.syncLobbyTableAssignments(room);
      const rawBuckets: TournamentParticipant[][] = Array.from({ length: tableCount }, () => []);
      contestants.forEach((p) => {
        const bIdx = Math.max(0, Math.min(tableCount - 1, room.lobbyTableAssignments[p.token] ?? 0));
        rawBuckets[bIdx].push(p);
      });
      buckets = rawBuckets.filter((b) => b.length > 0).map((b) => shuffle(b));
    } else {
      const contestants = Array.from(room.participants.values()).filter((p) => p.role === 'player');
      shuffle(contestants);
      const tableCount = Math.max(1, Math.ceil(contestants.length / maxPerTable));
      buckets = Array.from({ length: tableCount }, () => []);
      contestants.forEach((p, idx) => {
        buckets[idx % tableCount].push(p);
      });
    }

    const tableCount = buckets.length;

    buckets.forEach((bucket, idx) => {
      const tableId = `R${room.currentRound}_T${idx + 1}`;
      const label = `Vòng ${room.currentRound} · Bàn ${idx + 1}`;
      const seeds: TableParticipantSeed[] = bucket.map((p) => {
        const useMinusOne = !!p.secondChancePending;
        if (useMinusOne) {
          p.secondChancePending = false;
          p.secondChanceUsed = true;
        }
        p.eliminated = false;
        p.tableId = tableId;
        p.watchingTableId = tableId;
        return {
          token: p.token,
          name: p.name,
          avatar: p.avatar,
          isBot: p.isBot,
          startMinusOneCard: useMinusOne,
        };
      });

      const eng = createTableEngine({
        tableId,
        tableIndex: idx + 1,
        tableLabel: label,
        round: room.currentRound,
        isFinals: false,
        seats: seeds,
        turnTimerEnabled: room.settings.turnTimerEnabled,
        turnTimerSec: room.settings.turnTimerSec,
        suddenDeathEnabled: false,
        suddenDeathThresholdTurns: 999,
        deckConfig: room.settings.deckConfig,
      });
      room.tables.set(tableId, eng);
      room.tableOrder.push(tableId);
    });

    // Spectators default to watching Table 1
    for (const p of room.participants.values()) {
      if (p.role === 'spectator') {
        p.watchingTableId = room.tableOrder[0] || null;
      }
    }

    this.pushFeed(room, 'ROUND', `🔥 Vòng bảng ${room.currentRound}/${room.settings.totalGroupRounds} đã khai cuộc (${tableCount} bàn)!`);
    this.broadcastLobbySnapshot(room);
    this.pushAllTableStates(room, true);
  }

  private launchFinalsTable(room: TournamentRoom) {
    room.phase = 'FINALS_PLAY';
    room.tables.clear();
    room.tableOrder = [];
    room.paused = false;

    // Strictly enforce max 8 finalists in Finals (no wildcard, no extra slots)
    room.finalistTokens = room.finalistTokens.slice(0, 8);
    const finalists = room.finalistTokens
      .map((tok) => room.participants.get(tok))
      .filter((p): p is TournamentParticipant => Boolean(p))
      .slice(0, 8);

    const tableId = 'FINALS_T1';
    const seeds: TableParticipantSeed[] = finalists.map((p) => {
      p.eliminated = false;
      p.tableId = tableId;
      p.watchingTableId = tableId;
      return {
        token: p.token,
        name: p.name,
        avatar: p.avatar,
        isBot: p.isBot,
        startMinusOneCard: false,
      };
    });

    // Non-finalists become spectators watching Finals
    for (const p of room.participants.values()) {
      if (!room.finalistTokens.includes(p.token)) {
        p.eliminated = true;
        p.tableId = null;
        p.watchingTableId = tableId;
      }
    }

    const eng = createTableEngine({
      tableId,
      tableIndex: 1,
      tableLabel: 'CHUNG KẾT ĐỈNH CAO',
      round: room.settings.totalGroupRounds + 1,
      isFinals: true,
      seats: seeds,
      turnTimerEnabled: room.settings.turnTimerEnabled,
      turnTimerSec: room.settings.turnTimerSec,
      suddenDeathEnabled: room.settings.suddenDeathEnabled,
      suddenDeathThresholdTurns: room.settings.suddenDeathThresholdTurns,
      deckConfig: room.settings.deckConfig,
    });

    room.tables.set(tableId, eng);
    room.tableOrder.push(tableId);

    this.pushFeed(room, 'FINALS', `👑 TRẬN CHUNG KẾT (${finalists.length} cao thủ) CHÍNH THỨC BẮT ĐẦU! Pick'Ems đã khóa.`);
    this.broadcastLobbySnapshot(room);
    this.pushAllTableStates(room, true);
  }

  private resolveFinishedTable(room: TournamentRoom, t: TableEngine): RoundSummaryTable | null {
    if (!t.winner) return null;
    const totalSeats = t.players.length;
    const aliveWinner = t.players.find((p) => p.alive);
    const orderedElimTokens = t.eliminatedOrder.slice();
    // Ensure any unaccounted dead seats are included
    for (const tp of t.players) {
      if (!tp.alive && !orderedElimTokens.includes(tp.clientToken)) orderedElimTokens.push(tp.clientToken);
    }

    const computePlacementPoints = (n: number, rank: number): number => {
      if (n <= 1) return 100;
      const positionScore = ((n - rank) / (n - 1)) * 100;
      const bonus = rank === 1 ? (n - 5) * 2 : (rank === 2 ? (n - 5) * 1 : 0);
      return Math.round((positionScore + bonus) * 10) / 10;
    };

    const roundIdx = t.isFinals ? (room.settings.totalGroupRounds + 1) : room.currentRound;
    const placements: RoundSummaryTable['placements'] = [];
    // 1st eliminated = rank N ... winner = rank 1
    orderedElimTokens.forEach((tok, idx) => {
      const rank = Math.max(2, totalSeats - idx);
      const pts = computePlacementPoints(totalSeats, rank);
      const part = room.participants.get(tok);
      let scTriggered = false;
      if (part) {
        if (!part.scoresByRound) part.scoresByRound = {};
        part.scoresByRound[roundIdx] = pts;
        part.points = Math.round(Object.values(part.scoresByRound).reduce((a, b) => a + b, 0) * 10) / 10;
        part.eliminated = true;
        if (part.stats.bestTableRank === 0 || rank < part.stats.bestTableRank) {
          part.stats.bestTableRank = rank;
        }
        if (idx === 0 && !t.isFinals && room.settings.secondChanceEnabled && room.currentRound < room.settings.totalGroupRounds && !part.secondChanceUsed) {
          part.secondChancePending = true;
          scTriggered = true;
          this.pushFeed(room, 'SECOND_CHANCE', `💫 Second Chance! ${part.avatar} ${part.name} được hồi sinh vào vòng sau với -1 lá!`);
        }
      }
      const tp = t.players.find((x) => x.clientToken === tok);
      placements.push({
        token: tok,
        name: tp?.name || part?.name || 'Thí sinh',
        avatar: tp?.avatar || part?.avatar || '😺',
        rank,
        pointsAwarded: pts,
        secondChanceTriggered: scTriggered,
      });
    });

    if (aliveWinner) {
      const winnerPts = computePlacementPoints(totalSeats, 1);
      const part = room.participants.get(aliveWinner.clientToken);
      if (part) {
        if (!part.scoresByRound) part.scoresByRound = {};
        part.scoresByRound[roundIdx] = winnerPts;
        part.points = Math.round(Object.values(part.scoresByRound).reduce((a, b) => a + b, 0) * 10) / 10;
        if (part.stats.bestTableRank === 0 || 1 < part.stats.bestTableRank) part.stats.bestTableRank = 1;
      }
      placements.push({
        token: aliveWinner.clientToken,
        name: aliveWinner.name,
        avatar: aliveWinner.avatar,
        rank: 1,
        pointsAwarded: winnerPts,
      });
    }

    placements.sort((a, b) => a.rank - b.rank);
    return {
      tableId: t.tableId,
      tableLabel: t.tableLabel,
      winnerName: `${t.winner.avatar} ${t.winner.name}`,
      placements,
    };
  }

  private computeGroupCutoffAndWildcard(room: TournamentRoom) {
    const allContestants = Array.from(room.participants.values()).filter((p) => p.role === 'player');
    allContestants.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      const aRank = a.stats.bestTableRank || 99;
      const bRank = b.stats.bestTableRank || 99;
      if (aRank !== bRank) return aRank - bRank;
      if (a.stats.bombsHit !== b.stats.bombsHit) return a.stats.bombsHit - b.stats.bombsHit;
      return b.stats.survivedTurns - a.stats.survivedTurns;
    });

    // Strict max 8 players in Finals (no wildcard, no tie-breaker overflow slots)
    const maxFinalists = Math.min(8, Math.max(2, room.settings.finalistsCount || 8));
    const cutoff = Math.min(allContestants.length, maxFinalists);
    const qualifiers = allContestants.slice(0, cutoff);

    room.finalistTokens = qualifiers.map((p) => p.token);
    room.tieBreakerSlotsAdded = 0;
    room.wildcardVote = null;
    room.wildcardWinner = null;
  }

  castWildcardVote(room: TournamentRoom, voterToken: string, candidateToken: string): boolean {
    if (room.phase !== 'ROUND_SUMMARY' || !room.wildcardVote) return false;
    // Only participants NOT selected into the Finals may vote for the Wildcard
    if (room.finalistTokens.includes(voterToken)) return false;
    const cand = room.wildcardVote.candidates.find((c) => c.token === candidateToken);
    if (!cand) return false;
    const prevVote = room.wildcardVote.votesByVoterToken[voterToken];
    if (prevVote) {
      const oldCand = room.wildcardVote.candidates.find((c) => c.token === prevVote);
      if (oldCand && oldCand.votes > 0) oldCand.votes -= 1;
    }
    room.wildcardVote.votesByVoterToken[voterToken] = candidateToken;
    cand.votes += 1;
    this.broadcastLobbySnapshot(room);
    return true;
  }

  finalizeWildcardNow(room: TournamentRoom, actorToken: string): boolean {
    if (actorToken !== room.organizerToken) return false;
    if (room.phase !== 'ROUND_SUMMARY' || !room.wildcardVote) return false;
    this.finalizeWildcardVote(room);
    this.broadcastLobbySnapshot(room);
    return true;
  }

  private finalizeWildcardVote(room: TournamentRoom) {
    if (!room.wildcardVote || room.wildcardVote.candidates.length === 0) {
      room.wildcardVote = null;
      return;
    }
    const sorted = room.wildcardVote.candidates.slice().sort((a, b) => b.votes - a.votes || b.points - a.points);
    const winner = sorted[0];
    room.wildcardVote = null;
    if (winner && !room.finalistTokens.includes(winner.token)) {
      const part = room.participants.get(winner.token);
      if (part) part.isWildcard = true;
      room.finalistTokens.push(winner.token);
      room.wildcardWinner = {
        token: winner.token,
        name: winner.name,
        avatar: winner.avatar,
        points: winner.points,
        votes: winner.votes,
      };
      const bannerText = `🎉 KẾT QUẢ VÉ VỚT: ${winner.avatar} ${winner.name} (${winner.votes} phiếu bầu) đã được vớt vào Vòng Chung Kết!`;
      room.nextFeedId += 1;
      room.broadcastBanner = { id: room.nextFeedId, text: bannerText, expiresAt: Date.now() + 14000 };
      this.pushFeed(room, 'WILDCARD', bannerText);
      for (const ws of room.sockets.values()) {
        safeSendWs(ws, { type: 'TOURNAMENT_BROADCAST', text: bannerText, expiresAt: room.broadcastBanner.expiresAt });
      }
    }
  }

  private enterFinalsBetting(room: TournamentRoom) {
    room.phase = 'FINALS_BETTING';
    room.bettingEndsAt = null;
    const fCount = room.finalistTokens.length;
    room.finalsTracker = {
      firstBombToken: null,
      firstElimToken: null,
      firstNopedToken: null,
      totalTurns: 0,
      totalNopes: 0,
    };

    // Have spectator bots place fun predictions across all 4 Pick'Ems markets so top-pick leaderboard is lively
    const nonFinalists = Array.from(room.participants.values()).filter((p) => p.isBot && !room.finalistTokens.includes(p.token));
    const allMarkets: BetMarket[] = ['CHAMPION', 'FIRST_BOMB', 'FIRST_ELIM', 'FIRST_NOPED'];
    for (let bIdx = 0; bIdx < Math.min(nonFinalists.length, 24); bIdx++) {
      const bot = nonFinalists[bIdx];
      for (let mIdx = 0; mIdx < allMarkets.length; mIdx++) {
        if (bot.chips < 50) break;
        const market = allMarkets[mIdx];
        // Weight picks towards top seeds for CHAMPION and varied finalists for other markets
        const pickIdx = (bIdx + mIdx * 2) % Math.max(1, fCount);
        const fTok = room.finalistTokens[pickIdx];
        if (!fTok || !room.participants.has(fTok)) continue;
        const amt = Math.min(bot.chips, 100);
        this.placeBet(room, bot.token, {
          market,
          amount: amt,
          targetToken: fTok,
        }, true);
      }
    }

    this.pushFeed(room, 'BETTING', `🎯 Sàn Pick'Ems Chung Kết ĐÃ MỞ!`);
    this.broadcastLobbySnapshot(room);
  }

  placeBet(
    room: TournamentRoom,
    token: string,
    payload: { market: BetMarket; amount: number; targetToken?: string; secondaryToken?: string; choice?: string },
    silent = false,
  ): { ok: boolean; reason?: string; bet?: TournamentBet } {
    if (room.phase !== 'FINALS_BETTING') return { ok: false, reason: 'Chỉ được chọn Pick\'Ems trước khi trận Chung kết bắt đầu!' };
    const p = room.participants.get(token);
    if (!p) return { ok: false, reason: 'Không tìm thấy người chơi.' };
    if (room.finalistTokens.includes(token)) return { ok: false, reason: 'Thí sinh Chung kết không thể tham gia Pick\'Ems!' };

    const amount = Math.round(Number(payload.amount) || 0);
    if (amount < 10 || amount > p.chips) {
      return { ok: false, reason: `Số chip Pick'Ems không hợp lệ (10 – ${p.chips} chip).` };
    }

    const market = payload.market;
    const odds = BET_MARKET_ODDS[market];
    if (!odds) return { ok: false, reason: 'Lựa chọn Pick\'Ems không hợp lệ.' };

    const isOverUnder = market.startsWith('OVER_UNDER_');
    let label = '';
    if (isOverUnder) {
      if (payload.choice !== 'OVER' && payload.choice !== 'UNDER') {
        return { ok: false, reason: 'Vui lòng chọn cửa TRÊN hoặc DƯỚI!' };
      }
      const cfg = OVER_UNDER_THRESHOLDS[market];
      label = `${cfg.label} (Mốc ${cfg.threshold} ${cfg.unit}): ${payload.choice === 'OVER' ? '⬆️ TRÊN' : '⬇️ DƯỚI'}`;
    } else {
      const fSet = new Set(room.finalistTokens);
      if (!payload.targetToken || !fSet.has(payload.targetToken)) {
        return { ok: false, reason: 'Vui lòng chọn 1 thí sinh Chung kết hợp lệ!' };
      }
      const tgt = room.participants.get(payload.targetToken)!;
      const titles: Record<string, string> = {
        CHAMPION: 'Vô Địch',
        FIRST_BOMB: 'Nổ Đầu Tiên',
        FIRST_ELIM: 'Chết Đầu Tiên',
        FIRST_NOPED: 'Bị Nope Đầu',
      };
      label = `${titles[market] || market}: ${tgt.avatar} ${tgt.name}`;
    }

    p.chips -= amount;
    const bet: TournamentBet = {
      id: `bet_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      bettorToken: token,
      bettorName: p.name,
      market,
      amount,
      odds,
      targetToken: payload.targetToken,
      secondaryToken: payload.secondaryToken,
      choice: payload.choice,
      label,
      status: 'PENDING',
      payout: 0,
      createdAt: Date.now(),
    };
    room.bets.push(bet);
    if (!silent) this.broadcastLobbySnapshot(room);
    return { ok: true, bet };
  }

  cancelBet(room: TournamentRoom, token: string, betId: string): boolean {
    if (room.phase !== 'FINALS_BETTING') return false;
    const idx = room.bets.findIndex((b) => b.id === betId && b.bettorToken === token && b.status === 'PENDING');
    if (idx === -1) return false;
    const [bet] = room.bets.splice(idx, 1);
    const p = room.participants.get(token);
    if (p) p.chips += bet.amount;
    this.broadcastLobbySnapshot(room);
    return true;
  }

  private settleFinalsAndBuildPodium(room: TournamentRoom, finalsTable: TableEngine) {
    const tracker = room.finalsTracker || {
      firstBombToken: null,
      firstElimToken: null,
      firstNopedToken: null,
      totalTurns: finalsTable.totalTurnsPlayed,
      totalNopes: finalsTable.totalNopesPlayed,
    };
    tracker.totalTurns = finalsTable.totalTurnsPlayed;
    tracker.totalNopes = finalsTable.totalNopesPlayed;
    if (!tracker.firstElimToken && finalsTable.eliminatedOrder.length > 0) {
      tracker.firstElimToken = finalsTable.eliminatedOrder[0] || null;
    }

    const summary = this.resolveFinishedTable(room, finalsTable);
    if (summary) {
      room.lastRoundSummary = [summary];
      room.historyByRound.push({ round: room.currentRound + 1, isFinals: true, tables: [summary] });
    }

    const champToken = finalsTable.winner?.token || summary?.placements[0]?.token || '';
    const firstElimToken = tracker.firstElimToken || finalsTable.eliminatedOrder[0] || null;

    // Settle all bets
    for (const bet of room.bets) {
      let won = false;
      if (bet.market === 'CHAMPION') won = bet.targetToken === champToken;
      else if (bet.market === 'FIRST_BOMB') won = Boolean(tracker.firstBombToken && bet.targetToken === tracker.firstBombToken);
      else if (bet.market === 'FIRST_ELIM') won = Boolean(firstElimToken && bet.targetToken === firstElimToken);
      else if (bet.market === 'FIRST_NOPED') won = Boolean(tracker.firstNopedToken && bet.targetToken === tracker.firstNopedToken);

      const bettor = room.participants.get(bet.bettorToken);
      if (won) {
        const payout = Math.round(bet.amount * bet.odds);
        bet.status = 'WON';
        bet.payout = payout;
        if (bettor) {
          bettor.chips += payout;
          bettor.netBetProfit += payout - bet.amount;
        }
      } else {
        bet.status = 'LOST';
        bet.payout = 0;
        if (bettor) {
          bettor.netBetProfit -= bet.amount;
        }
      }
    }

    const podium = (summary?.placements || []).slice(0, 3).map((pl) => {
      const part = room.participants.get(pl.token);
      return {
        place: pl.rank,
        token: pl.token,
        name: pl.name,
        avatar: pl.avatar,
        points: part?.points || pl.pointsAwarded,
        isWildcard: !!part?.isWildcard,
      };
    });

    const allParts = Array.from(room.participants.values());
    const topBomb = allParts.filter((p) => p.stats.bombsHit > 0).sort((a, b) => b.stats.bombsHit - a.stats.bombsHit)[0];
    const topNope = allParts.filter((p) => p.stats.nopesPlayed > 0).sort((a, b) => b.stats.nopesPlayed - a.stats.nopesPlayed)[0];
    const topBettor = allParts.filter((p) => p.netBetProfit > 0).sort((a, b) => b.netBetProfit - a.netBetProfit)[0];

    room.podiumResult = {
      podium,
      awards: {
        unluckiest: topBomb ? { token: topBomb.token, name: topBomb.name, avatar: topBomb.avatar, metric: `${topBomb.stats.bombsHit} lần dẫm bom` } : null,
        troublemaker: topNope ? { token: topNope.token, name: topNope.name, avatar: topNope.avatar, metric: `${topNope.stats.nopesPlayed} lần tung Nope` } : null,
        oracleBettor: topBettor ? { token: topBettor.token, name: topBettor.name, avatar: topBettor.avatar, metric: `+${topBettor.netBetProfit} chip lời` } : null,
      },
      finalsTurns: tracker.totalTurns,
      finalsNopes: tracker.totalNopes,
      participantCount: allParts.filter((p) => p.role === 'player').length,
    };

    room.phase = 'PODIUM';
    this.pushFeed(room, 'WINNER', `🏆 ${podium[0]?.avatar || '👑'} ${podium[0]?.name || 'Nhà Vô Địch'} ĐĂNG QUANG NGÔI VƯƠNG!`);
    this.broadcastLobbySnapshot(room);
  }

  // Organizer in-game controls
  setPaused(room: TournamentRoom, actorToken: string, active: boolean): boolean {
    if (actorToken !== room.organizerToken) return false;
    room.paused = active;
    for (const t of room.tables.values()) {
      t.paused = active ? { active: true, reason: 'ORGANIZER' } : null;
      refreshTurnDeadline(t);
      t.dirty = true;
    }
    this.pushFeed(room, 'SYSTEM', active ? '⏸️ Quản trò đã tạm dừng toàn bộ các bàn.' : '▶️ Quản trò đã tiếp tục giải đấu!');
    this.broadcastLobbySnapshot(room);
    this.pushAllTableStates(room, true);
    return true;
  }

  kickOrMoveToSpectator(room: TournamentRoom, actorToken: string, targetToken: string): boolean {
    if (actorToken !== room.organizerToken || targetToken === room.organizerToken) return false;
    const p = room.participants.get(targetToken);
    if (!p) return false;
    p.role = 'spectator';
    p.eliminated = true;
    if (p.tableId) {
      const t = room.tables.get(p.tableId);
      const tp = t?.players.find((x) => x.clientToken === targetToken);
      if (tp && tp.alive) {
        tp.alive = false;
        if (!t!.eliminatedOrder.includes(tp.clientToken)) t!.eliminatedOrder.push(tp.clientToken);
        t!.centerLog = `🛑 Quản trò đã chuyển <b>${tp.name}</b> sang chế độ Khán giả.`;
        t!.dirty = true;
      }
      p.tableId = null;
      p.watchingTableId = room.tableOrder[0] || null;
    }
    this.pushFeed(room, 'SYSTEM', `👁️ ${p.name} đã chuyển sang Khán giả.`);
    this.broadcastLobbySnapshot(room);
    this.pushAllTableStates(room, true);
    return true;
  }

  sendBroadcastBanner(room: TournamentRoom, actorToken: string, rawText: string): boolean {
    if (actorToken !== room.organizerToken) return false;
    const text = sanitizeText(rawText, 160);
    if (!text) return false;
    room.nextFeedId += 1;
    room.broadcastBanner = { id: room.nextFeedId, text, expiresAt: Date.now() + 9000 };
    this.pushFeed(room, 'BROADCAST', `📢 ${text}`);
    for (const ws of room.sockets.values()) {
      safeSendWs(ws, { type: 'TOURNAMENT_BROADCAST', text, expiresAt: room.broadcastBanner.expiresAt });
    }
    this.broadcastLobbySnapshot(room);
    return true;
  }

  watchTable(room: TournamentRoom, viewerToken: string, tableId: string): boolean {
    const p = room.participants.get(viewerToken);
    if (!p || !room.tables.has(tableId)) return false;
    if (!this.canFreeSpectate(room, p)) return false;
    const prevTableId = p.watchingTableId;
    p.watchingTableId = tableId;
    const t = room.tables.get(tableId)!;
    t.spectatorCount = this.getTableSpectatorCount(room, tableId);
    const ws = room.sockets.get(viewerToken);
    if (ws) {
      safeSendWs(ws, {
        type: 'STATE',
        state: sanitizeTableStateForViewer(t, viewerToken, true, room.settings.spectatorsSeeHands),
        alert: null,
      });
    }
    if (prevTableId && prevTableId !== tableId && room.tables.has(prevTableId)) {
      this.pushTableStateToViewers(room, room.tables.get(prevTableId)!);
    }
    this.pushTableStateToViewers(room, t);
    this.pushTablesSummaryToRoom(room);
    this.broadcastLobbySnapshot(room);
    return true;
  }

  getVoiceContext(room: TournamentRoom, token: string): {
    tableId: string;
    playerId: number | null;
    name: string;
    avatar: string;
    canSpeak: boolean;
  } | null {
    const p = room.participants.get(token);
    if (!p || p.isBot) return null;
    if (room.phase !== 'GROUP_PLAY' && room.phase !== 'FINALS_PLAY') return null;
    const isFreeSpec = this.canFreeSpectate(room, p);
    const tableId = isFreeSpec ? (p.watchingTableId || room.tableOrder[0] || null) : p.tableId;
    if (!tableId || !room.tables.has(tableId)) return null;
    const t = room.tables.get(tableId)!;
    const tp = !isFreeSpec ? (t.players.find((x) => x.clientToken === token) || null) : null;
    return {
      tableId,
      playerId: tp ? tp.id : null,
      name: p.name,
      avatar: p.avatar,
      canSpeak: !isFreeSpec && p.role === 'player',
    };
  }

  rematchTournament(room: TournamentRoom, actorToken: string): boolean {
    if (actorToken !== room.organizerToken) return false;
    room.phase = 'LOBBY';
    room.currentRound = 0;
    room.paused = false;
    room.tables.clear();
    room.tableOrder = [];
    room.finalistTokens = [];
    room.tieBreakerSlotsAdded = 0;
    room.wildcardVote = null;
    room.wildcardWinner = null;
    room.countdownTargetPhase = null;
    room.countdownEndsAt = null;
    room.bettingEndsAt = null;
    room.bets = [];
    room.finalsTracker = null;
    room.lastRoundSummary = [];
    room.podiumResult = null;
    for (const p of room.participants.values()) {
      p.points = 0;
      p.chips = 1000;
      p.netBetProfit = 0;
      p.eliminated = false;
      p.secondChancePending = false;
      p.secondChanceUsed = false;
      p.isWildcard = false;
      p.tableId = null;
      p.watchingTableId = null;
      p.stats = { defusesUsed: 0, bombsHit: 0, nopesPlayed: 0, timesNoped: 0, survivedTurns: 0, bestTableRank: 0 };
    }
    this.syncLobbyTableAssignments(room);
    this.pushFeed(room, 'SYSTEM', `🔄 Giải đấu đã mở Tái Đấu! Toàn bộ thí sinh & chip (1.000) đã sẵn sàng.`);
    this.broadcastLobbySnapshot(room);
    return true;
  }

  handleClientTableCommand(room: TournamentRoom, viewerToken: string, cmdObj: any) {
    if (room.phase !== 'GROUP_PLAY' && room.phase !== 'FINALS_PLAY') return;
    const p = room.participants.get(viewerToken);
    if (!p || !p.tableId || p.eliminated || p.role !== 'player') return;
    const t = room.tables.get(p.tableId);
    if (!t) return;
    const hadWinnerBefore = !!t.winner;
    if (handleTableCommand(t, viewerToken, cmdObj)) {
      this.drainTableEvents(room, t);
      this.pushTableStateToViewers(room, t);
      this.checkPhaseCompletion(room);
      if (!hadWinnerBefore && t.winner && room.phase === 'GROUP_PLAY') {
        this.pushTablesSummaryToRoom(room);
        this.broadcastLobbySnapshot(room);
      }
    }
  }

  private drainTableEvents(room: TournamentRoom, t: TableEngine) {
    if (t.events.length === 0) return;
    const events = t.events.splice(0);
    for (const ev of events) {
      if (ev.actorToken) {
        const actor = room.participants.get(ev.actorToken);
        if (actor) {
          if (ev.type === 'NOPE') actor.stats.nopesPlayed += 1;
          if (ev.type === 'DEFUSE') actor.stats.defusesUsed += 1;
          if (ev.type === 'BOMB_HIT') actor.stats.bombsHit += 1;
          if (ev.type === 'TURN_ADVANCED') actor.stats.survivedTurns += 1;
        }
      }
      if (ev.targetToken && ev.type === 'NOPE') {
        const target = room.participants.get(ev.targetToken);
        if (target) target.stats.timesNoped += 1;
      }

      if (ev.type === 'ELIMINATED' && ev.actorToken) {
        const p = room.participants.get(ev.actorToken);
        if (p) {
          p.eliminated = true;
          this.pushFeed(room, 'ELIM', ev.detail);
        }
      } else if (ev.type === 'NOPE' || ev.type === 'BOMB_PLANTED' || ev.type === 'ATTACK_STACK_SURVIVED' || ev.type === 'WINNER') {
        this.pushFeed(room, ev.type, ev.detail);
      }

      if (t.isFinals && room.finalsTracker) {
        const tr = room.finalsTracker;
        if (ev.type === 'BOMB_HIT' && !tr.firstBombToken && ev.actorToken) tr.firstBombToken = ev.actorToken;
        if (ev.type === 'ELIMINATED' && !tr.firstElimToken && ev.actorToken) tr.firstElimToken = ev.actorToken;
        if (ev.type === 'NOPE' && !tr.firstNopedToken && ev.targetToken) tr.firstNopedToken = ev.targetToken;
        tr.totalTurns = t.totalTurnsPlayed;
        tr.totalNopes = t.totalNopesPlayed;
      }
    }
  }

  private checkPhaseCompletion(room: TournamentRoom) {
    if (room.phase === 'GROUP_PLAY') {
      const allDone = room.tableOrder.every((id) => Boolean(room.tables.get(id)?.winner));
      if (!allDone) return;
      const summaries: RoundSummaryTable[] = [];
      for (const id of room.tableOrder) {
        const t = room.tables.get(id)!;
        const s = this.resolveFinishedTable(room, t);
        if (s) summaries.push(s);
      }
      room.lastRoundSummary = summaries;
      room.historyByRound.push({ round: room.currentRound, isFinals: false, tables: summaries });
      if (room.currentRound >= room.settings.totalGroupRounds) {
        this.computeGroupCutoffAndWildcard(room);
      }
      room.phase = 'ROUND_SUMMARY';
      this.broadcastLobbySnapshot(room);
      return;
    }

    if (room.phase === 'FINALS_PLAY') {
      const finalsTable = room.tables.get(room.tableOrder[0]);
      if (finalsTable && finalsTable.winner) {
        this.settleFinalsAndBuildPodium(room, finalsTable);
      }
    }
  }

  tickAll(now: number) {
    for (const [code, room] of this.rooms.entries()) {
      // Cleanup old finished rooms (> 2 hours)
      if (now - room.lastActivityAt > 2 * 60 * 60 * 1000 && room.sockets.size === 0) {
        this.rooms.delete(code);
        continue;
      }

      if (room.phase === 'COUNTDOWN' && room.countdownEndsAt && now >= room.countdownEndsAt) {
        const target = room.countdownTargetPhase;
        room.countdownEndsAt = null;
        room.countdownTargetPhase = null;
        if (target === 'GROUP_PLAY') this.launchGroupTables(room);
        else if (target === 'FINALS_PLAY') this.launchFinalsTable(room);
        continue;
      }

      if (room.phase === 'ROUND_SUMMARY' && room.wildcardVote && now >= room.wildcardVote.endsAt) {
        this.finalizeWildcardVote(room);
        this.broadcastLobbySnapshot(room);
      }

      if (room.phase === 'FINALS_BETTING' && room.bettingEndsAt && now >= room.bettingEndsAt) {
        this.beginCountdown(room, 'FINALS_PLAY');
        continue;
      }

      if (room.phase === 'GROUP_PLAY' || room.phase === 'FINALS_PLAY') {
        if (room.paused) continue;

        // Reconnect grace period check -> auto-takeover by Bot after 20s offline
        for (const p of room.participants.values()) {
          if (!p.isBot && !p.connected && p.disconnectedAt && now - p.disconnectedAt >= 20000 && p.tableId) {
            const t = room.tables.get(p.tableId);
            const tp = t?.players.find((x) => x.clientToken === p.token);
            if (tp && tp.alive && !tp.tempBotTakeover) {
              tp.tempBotTakeover = true;
              t!.dirty = true;
              this.pushFeed(room, 'SYSTEM', `🤖 Bot AI tạm đánh thay ${tp.name} (đứt kết nối) để giữ nhịp bàn đấu.`);
            }
          }
        }

        let anyStateChanged = false;
        let rosterCountsChanged = false;
        let anyTableJustFinished = false;
        for (const id of room.tableOrder) {
          const t = room.tables.get(id);
          if (!t || t.winner) continue;
          const prevAlive = t.players.filter((x) => x.alive).length;
          const specCount = this.getTableSpectatorCount(room, id);
          t.spectatorCount = specCount;
          const spectatorsWatching = specCount > 0;
          tickTableEngine(t, now, spectatorsWatching);
          this.drainTableEvents(room, t);
          if (t.dirty) {
            const nextAlive = t.players.filter((x) => x.alive).length;
            if (nextAlive !== prevAlive || t.winner) rosterCountsChanged = true;
            if (t.winner) anyTableJustFinished = true;
            this.pushTableStateToViewers(room, t);
            t.dirty = false;
            anyStateChanged = true;
          }
        }
        if (anyStateChanged) {
          this.checkPhaseCompletion(room);
          if ((rosterCountsChanged || room.settings.autoRecordTournament || room.sockets.has(room.organizerToken)) && (room.phase === 'GROUP_PLAY' || room.phase === 'FINALS_PLAY')) {
            this.pushTablesSummaryToRoom(room);
          }
          if (anyTableJustFinished && room.phase === 'GROUP_PLAY') {
            this.broadcastLobbySnapshot(room);
          }
        }
      }
    }
  }

  private buildTablesSummary(room: TournamentRoom) {
    return room.tableOrder.map((id) => {
      const t = room.tables.get(id)!;
      const spectatorCount = this.getTableSpectatorCount(room, id);
      t.spectatorCount = spectatorCount;
      return {
        tableId: t.tableId,
        tableIndex: t.tableIndex,
        tableLabel: t.tableLabel,
        round: t.round,
        isFinals: t.isFinals,
        aliveCount: t.players.filter((x) => x.alive).length,
        totalSeats: t.players.length,
        finished: !!t.winner,
        winnerName: t.winner ? `${t.winner.avatar} ${t.winner.name}` : null,
        totalTurns: t.totalTurnsPlayed,
        spectatorCount,
        deckCount: t.deck.length,
        currentTurn: t.currentTurn,
        turnsToTake: t.turnsToTake,
        direction: t.direction,
        topDiscard: t.discardPile.length > 0 ? t.discardPile[t.discardPile.length - 1] : null,
        centerLog: t.centerLog,
        players: t.players.map((p) => ({
          id: p.id,
          name: p.name,
          avatar: p.avatar,
          alive: p.alive,
          handCount: p.hand.length,
          hasCrown: p.hasCrown,
          cursed: p.cursed,
          timebombTurnsLeft: p.timebombTurnsLeft || 0,
        })),
      };
    });
  }

  private pushTablesSummaryToRoom(room: TournamentRoom) {
    const tablesSummary = this.buildTablesSummary(room);
    for (const ws of room.sockets.values()) {
      safeSendWs(ws, { type: 'TOURNAMENT_TABLES_UPDATE', tablesSummary });
    }
  }

  private pushTableStateToViewers(room: TournamentRoom, t: TableEngine) {
    t.spectatorCount = this.getTableSpectatorCount(room, t.tableId);
    for (const [uTok, u] of room.participants.entries()) {
      if (u.isBot) continue;
      const ws = room.sockets.get(uTok);
      if (!ws) continue;

      const isFreeSpec = this.canFreeSpectate(room, u);
      const effectiveWatchedId = u.watchingTableId || u.tableId || room.tableOrder[0] || null;
      if (!isFreeSpec) {
        if (u.tableId !== t.tableId) continue;
        const isLockedWaiting = u.eliminated || !!t.winner;
        safeSendWs(ws, {
          type: 'STATE',
          state: sanitizeTableStateForViewer(t, uTok, isLockedWaiting, false),
          alert: null,
        });
      } else {
        if (effectiveWatchedId !== t.tableId) continue;
        safeSendWs(ws, {
          type: 'STATE',
          state: sanitizeTableStateForViewer(t, uTok, true, room.settings.spectatorsSeeHands),
          alert: null,
        });
      }
    }
  }

  private pushAllTableStates(room: TournamentRoom, force = false) {
    for (const t of room.tables.values()) {
      if (force || t.dirty) {
        this.pushTableStateToViewers(room, t);
        t.dirty = false;
      }
    }
  }

  syncViewerTableState(room: TournamentRoom, viewerToken: string) {
    if (room.phase !== 'GROUP_PLAY' && room.phase !== 'FINALS_PLAY') return;
    const u = room.participants.get(viewerToken);
    if (!u || u.isBot) return;
    const ws = room.sockets.get(viewerToken);
    if (!ws) return;

    const isFreeSpec = this.canFreeSpectate(room, u);
    const targetTableId = isFreeSpec ? (u.watchingTableId || u.tableId || room.tableOrder[0] || null) : u.tableId;
    if (!targetTableId) return;
    const t = room.tables.get(targetTableId);
    if (!t) return;

    t.spectatorCount = this.getTableSpectatorCount(room, t.tableId);
    const isSpecFlag = isFreeSpec ? true : (u.eliminated || !!t.winner);
    const allowSeeHands = isFreeSpec ? room.settings.spectatorsSeeHands : false;
    safeSendWs(ws, {
      type: 'STATE',
      state: sanitizeTableStateForViewer(t, viewerToken, isSpecFlag, allowSeeHands),
      alert: null,
    });
  }

  buildSnapshotForViewer(room: TournamentRoom, viewerToken: string) {
    const me = room.participants.get(viewerToken) || null;
    const allParts = Array.from(room.participants.values());
    const contestants = allParts
      .filter((p) => p.role === 'player')
      .sort((a, b) => b.points - a.points || (a.stats.bestTableRank || 99) - (b.stats.bestTableRank || 99));

    const leaderboard = contestants.map((p, idx) => ({
      rank: idx + 1,
      token: p.token,
      name: p.name,
      avatar: p.avatar,
      points: p.points,
      chips: p.chips,
      isBot: p.isBot,
      connected: p.connected,
      eliminated: p.eliminated,
      secondChancePending: p.secondChancePending,
      isWildcard: p.isWildcard,
      tableId: p.tableId,
      isFinalist: room.finalistTokens.includes(p.token),
    }));

    let lobbyTablePlan: {
      mode: 'random' | 'manual';
      tableCount: number;
      maxPerTable: number;
      tables: Array<{ tableIndex: number; label: string; players: Array<{ token: string; name: string; avatar: string; isBot: boolean }> }>;
    } | null = null;
    if (room.phase === 'LOBBY') {
      const { contestants: lobbyPlayers, maxPerTable, tableCount } = this.syncLobbyTableAssignments(room);
      const buckets: Array<Array<{ token: string; name: string; avatar: string; isBot: boolean }>> = Array.from({ length: tableCount }, () => []);
      if (room.lobbyAssignmentMode === 'manual') {
        for (const cp of lobbyPlayers) {
          const bIdx = Math.max(0, Math.min(tableCount - 1, room.lobbyTableAssignments[cp.token] ?? 0));
          buckets[bIdx].push({
            token: cp.token,
            name: cp.name,
            avatar: cp.avatar,
            isBot: cp.isBot,
          });
        }
        for (const b of buckets) {
          b.sort((a, b2) => Number(a.isBot) - Number(b2.isBot) || a.name.localeCompare(b2.name));
        }
      }
      lobbyTablePlan = {
        mode: room.lobbyAssignmentMode,
        tableCount,
        maxPerTable,
        tables: room.lobbyAssignmentMode === 'manual'
          ? buckets.map((players, idx) => ({ tableIndex: idx, label: `Bàn ${idx + 1}`, players }))
          : [],
      };
    }

    const myRank = me && me.role === 'player'
      ? contestants.findIndex((c) => c.token === me.token) + 1
      : null;

    const warmupLeaderboard = allParts
      .filter((p) => p.warmupClicks > 0)
      .sort((a, b) => b.warmupClicks - a.warmupClicks)
      .slice(0, 8)
      .map((p) => ({ name: p.name, avatar: p.avatar, clicks: p.warmupClicks }));

    const tablesSummary = this.buildTablesSummary(room);

    const finalistsList = room.finalistTokens
      .map((tok) => room.participants.get(tok))
      .filter((p): p is TournamentParticipant => Boolean(p))
      .map((p) => ({
        token: p.token,
        name: p.name,
        avatar: p.avatar,
        points: p.points,
        isWildcard: p.isWildcard,
        isBot: p.isBot,
      }));

    // Build Finals Pick'Ems Voter Progress (e.g. 10/50, 20/50) & Top-3 Summary per market
    const eligiblePickEmsVoters = allParts.filter((p) => !room.finalistTokens.includes(p.token));
    const pickEmsEligibleVotersCount = Math.max(1, eligiblePickEmsVoters.length || allParts.length);
    const pickEmsTotalParticipantsCount = Math.max(1, allParts.length);
    const distinctPickEmsVoters = new Set<string>(room.bets.map((b) => b.bettorToken));
    const pickEmsVotersCount = distinctPickEmsVoters.size;

    const marketDefs: Array<{ market: BetMarket; title: string; shortLabel: string }> = [
      { market: 'CHAMPION', title: '🏆 Vô Địch', shortLabel: 'pick vô địch' },
      { market: 'FIRST_BOMB', title: '💣 Nổ Đầu Tiên', shortLabel: 'pick nổ đầu' },
      { market: 'FIRST_ELIM', title: '💀 Chết Đầu Tiên', shortLabel: 'pick chết đầu' },
      { market: 'FIRST_NOPED', title: '✋ Bị Nope Đầu', shortLabel: 'pick bị Nope đầu' },
    ];
    const pickEmsByMarket = marketDefs.map((def) => {
      const tally = new Map<string, { token: string; name: string; avatar: string; pickCount: number; totalChips: number }>();
      const marketVoters = new Set<string>();
      for (const bet of room.bets) {
        if (bet.market !== def.market || !bet.targetToken) continue;
        marketVoters.add(bet.bettorToken);
        const tgt = room.participants.get(bet.targetToken);
        const existing = tally.get(bet.targetToken);
        if (existing) {
          existing.pickCount += 1;
          existing.totalChips += bet.amount;
        } else {
          tally.set(bet.targetToken, {
            token: bet.targetToken,
            name: tgt?.name || 'Thí sinh',
            avatar: tgt?.avatar || '😺',
            pickCount: 1,
            totalChips: bet.amount,
          });
        }
      }
      const sortedEntries = Array.from(tally.values())
        .sort((a, b) => b.pickCount - a.pickCount || b.totalChips - a.totalChips || a.name.localeCompare(b.name));
      const top3 = sortedEntries
        .slice(0, 3)
        .map((entry, idx) => ({
          rank: idx + 1,
          token: entry.token,
          name: entry.name,
          avatar: entry.avatar,
          pickCount: entry.pickCount,
          totalChips: entry.totalChips,
          shortLabel: def.shortLabel,
          voteRatioText: `${entry.pickCount}/${pickEmsEligibleVotersCount}`,
          lineText: `${entry.avatar} ${entry.name}: ${entry.pickCount} ${def.shortLabel}`,
        }));
      return {
        market: def.market,
        title: def.title,
        shortLabel: def.shortLabel,
        marketVotersCount: marketVoters.size,
        eligibleVotersCount: pickEmsEligibleVotersCount,
        top3,
      };
    });

    return {
      code: room.code,
      isOrganizer: viewerToken === room.organizerToken,
      phase: room.phase,
      currentRound: room.currentRound,
      paused: room.paused,
      settings: room.settings,
      totalContestants: contestants.length,
      totalSpectators: allParts.filter((p) => p.role === 'spectator').length,
      me: me
        ? {
            token: me.token,
            name: me.name,
            avatar: me.avatar,
            role: me.role,
            points: me.points,
            chips: me.chips,
            netBetProfit: me.netBetProfit,
            eliminated: me.eliminated,
            secondChancePending: me.secondChancePending,
            secondChanceUsed: me.secondChanceUsed,
            isWildcard: me.isWildcard,
            warmupClicks: me.warmupClicks,
            tableId: me.tableId,
            watchingTableId: me.watchingTableId,
            myRank,
            isFinalist: room.finalistTokens.includes(me.token),
            canFreeSpectate: this.canFreeSpectate(room, me),
          }
        : null,
      leaderboard,
      lobbyTablePlan,
      warmupLeaderboard,
      tablesSummary,
      finalistsList,
      tieBreakerSlotsAdded: room.tieBreakerSlotsAdded,
      wildcardVote: room.wildcardVote
        ? {
            candidates: room.wildcardVote.candidates,
            myVote: room.wildcardVote.votesByVoterToken[viewerToken] || null,
            endsAt: room.wildcardVote.endsAt,
            totalVotes: Object.keys(room.wildcardVote.votesByVoterToken).length,
          }
        : null,
      wildcardWinner: room.wildcardWinner,
      countdownEndsAt: room.countdownEndsAt,
      countdownTargetPhase: room.countdownTargetPhase,
      bettingEndsAt: room.bettingEndsAt,
      finalsTracker: room.finalsTracker,
      myBets: room.bets.filter((b) => b.bettorToken === viewerToken),
      totalBetsCount: room.bets.length,
      pickEmsVotersCount,
      pickEmsEligibleVotersCount,
      pickEmsTotalParticipantsCount,
      pickEmsByMarket,
      liveFeed: room.liveFeed.slice(0, 15),
      broadcastBanner: room.broadcastBanner && room.broadcastBanner.expiresAt > Date.now() ? room.broadcastBanner : null,
      lastRoundSummary: room.lastRoundSummary,
      podiumResult: room.podiumResult,
      spectatorsList: allParts.filter((p) => p.role === 'spectator').map((p) => ({
          token: p.token,
          name: p.name,
          avatar: p.avatar,
          isBot: p.isBot,
          connected: p.connected,
      })),
    };
  }

  broadcastLobbySnapshot(room: TournamentRoom) {
    for (const [tok, ws] of room.sockets.entries()) {
      safeSendWs(ws, {
        type: 'TOURNAMENT_STATE',
        tournament: this.buildSnapshotForViewer(room, tok),
      });
    }
  }

  exportTournamentData(room: TournamentRoom, format: 'json' | 'csv'): { contentType: string; filename: string; body: string } {
    const safeFileCode = room.code.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64) || 'custom';
    const contestants = Array.from(room.participants.values())
      .filter((p) => p.role === 'player')
      .sort((a, b) => b.points - a.points);

    if (format === 'csv') {
      const escCsv = (val: unknown) => {
        let s = String(val ?? '').replace(/\r?\n/g, ' ');
        if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
        return `"${s.replace(/"/g, '""')}"`;
      };
      const headers = ['Rank', 'Name', 'Points', 'Chips', 'NetBetProfit', 'DefusesUsed', 'BombsHit', 'NopesPlayed', 'Wildcard'];
      const rows = contestants.map((p, idx) => [
        idx + 1,
        `${p.avatar} ${p.name}`,
        p.points,
        p.chips,
        p.netBetProfit,
        p.stats.defusesUsed,
        p.stats.bombsHit,
        p.stats.nopesPlayed,
        p.isWildcard ? 'YES' : 'NO',
      ].map(escCsv).join(','));
      return {
        contentType: 'text/csv; charset=utf-8',
        filename: `tournament-${safeFileCode}.csv`,
        body: `\uFEFF${headers.join(',')}\n${rows.join('\n')}`,
      };
    }

    const payload = {
      code: room.code,
      exportedAt: new Date().toISOString(),
      settings: room.settings,
      podiumResult: room.podiumResult,
      standings: contestants.map((p, idx) => ({
        rank: idx + 1,
        name: p.name,
        avatar: p.avatar,
        points: p.points,
        chips: p.chips,
        netBetProfit: p.netBetProfit,
        isWildcard: p.isWildcard,
        stats: p.stats,
      })),
      historyByRound: room.historyByRound,
    };
    return {
      contentType: 'application/json; charset=utf-8',
      filename: `tournament-${safeFileCode}.json`,
      body: JSON.stringify(payload, null, 2),
    };
  }
}
