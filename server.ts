import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { TournamentCoordinator, type BetMarket } from './tournament_coordinator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production' ||
  (process.env.NODE_ENV !== 'development' && fs.existsSync(path.resolve(__dirname, 'dist', 'index.html')));

interface LegalActionInput {
  code: string;
  desc: string;
}

interface BotDecisionRequest {
  bot: {
    id: number;
    name: string;
    title?: string;
    style?: string;
    iq?: number;
  };
  board: {
    deckCount: number;
    bombsLeft: number;
    bombProbPct: number;
    turnsToTake: number;
    timebombTurnsLeft?: number;
    antiShuffleBanned?: boolean;
    lastSlapActive?: boolean;
    topIsFaceUpImploding?: boolean;
    knownTopCards?: string[];
    knownSafeTopCards?: number;
    hand: string[];
    recentDiscard: string[];
    players: Array<{
      id: number;
      name: string;
      cards: number;
      markedCard?: string | null;
      hasCrown?: boolean;
      cursed?: boolean;
      timebombTurnsLeft?: number;
      lockedCount?: number;
    }>;
  };
  legalActions: LegalActionInput[];
  heuristicHint?: {
    code: string;
    targetId: number | null;
    demandedKey?: string | null;
    reason: string;
  };
}

interface MissingPlayerInfo {
  token: string;
  name: string;
  avatar: string;
  playerId: number | null;
}

interface PauseState {
  active: boolean;
  reason: 'PLAYER_LEFT' | 'HOST_LEFT' | 'MANUAL';
  byName: string;
  missingPlayers: MissingPlayerInfo[];
  pausedAt: number;
}

interface RoomClient {
  token: string;
  sessionSecret: string;
  name: string;
  avatar: string;
  ws: WebSocket | null;
  connected: boolean;
  joinedAt: number;
  disconnectedAt: number | null;
  lobbyLeaveTimer: ReturnType<typeof setTimeout> | null;
  disconnectGraceTimer: ReturnType<typeof setTimeout> | null;
}

interface PendingHostCommand {
  sender: string;
  payload: any;
  queuedAt: number;
}

interface RoomRecord {
  code: string;
  hostToken: string;
  clients: Map<string, RoomClient>;
  lobbyRoom: any | null;
  gameStarted: boolean;
  gameState: any | null;
  cachedStateJson: string | null;
  lastStateSeq: number;
  hostSecrets: any | null;
  paused: PauseState | null;
  pendingHostCommands: PendingHostCommand[];
  createdAt: number;
  lastActivityAt: number;
  emptySince: number | null;
  syncFlushTimer: ReturnType<typeof setTimeout> | null;
  pendingBroadcastAlert: any | null;
  lobbyFlushTimer: ReturnType<typeof setTimeout> | null;
  nopeWatchdogAnimId: number | null;
  nopeWatchdogDeadlineAt: number;
  nopeWatchdogNudgedAt: number;
}

interface SocketMeta {
  roomCode: string | null;
  token: string | null;
  tournamentCode: string | null;
  tournamentToken: string | null;
  voiceScope: string | null;
  voicePeerId: string | null;
  ip: string;
  isAlive: boolean;
  missedPongs: number;
}

interface VoicePeerRecord {
  peerId: string;
  token: string;
  ws: WebSocket;
  scope: string;
  name: string;
  avatar: string;
  playerId: number | null;
  canSpeak: boolean;
  micOn: boolean;
  speaking: boolean;
}

const rooms = new Map<string, RoomRecord>();
const tournamentCoordinator = new TournamentCoordinator();
const socketMetaMap = new WeakMap<WebSocket, SocketMeta>();
const voiceScopes = new Map<string, Map<string, VoicePeerRecord>>();

function getVoicePeerId(token: string): string {
  return 'vp_' + crypto.createHash('sha256').update('meono_voice_v1:' + token).digest('hex').slice(0, 16);
}

function serializeVoicePeer(p: VoicePeerRecord) {
  return {
    peerId: p.peerId,
    playerId: p.playerId,
    name: p.name,
    avatar: p.avatar,
    canSpeak: p.canSpeak,
    micOn: p.canSpeak ? p.micOn : false,
    speaking: p.canSpeak && p.micOn ? p.speaking : false,
  };
}

function resolveVoiceContext(meta: SocketMeta): {
  scope: string;
  peerId: string;
  token: string;
  name: string;
  avatar: string;
  playerId: number | null;
  canSpeak: boolean;
} | null {
  if (meta.tournamentCode && meta.tournamentToken) {
    const tRoom = tournamentCoordinator.getRoom(meta.tournamentCode);
    if (!tRoom) return null;
    const ctx = tournamentCoordinator.getVoiceContext(tRoom, meta.tournamentToken);
    if (!ctx) return null;
    return {
      scope: `t:${tRoom.code}:${ctx.tableId}`,
      peerId: getVoicePeerId(meta.tournamentToken),
      token: meta.tournamentToken,
      name: ctx.name,
      avatar: ctx.avatar,
      playerId: ctx.playerId,
      canSpeak: ctx.canSpeak,
    };
  }
  if (meta.roomCode && meta.token) {
    const room = rooms.get(meta.roomCode);
    if (!room) return null;
    const client = room.clients.get(meta.token);
    if (!client) return null;
    const matched = room.gameStarted && room.gameState ? findPlayerInState(room.gameState, meta.token) : null;
    const isSpectator = Boolean(room.gameStarted && room.gameState && !matched);
    return {
      scope: `r:${room.code}`,
      peerId: getVoicePeerId(meta.token),
      token: meta.token,
      name: matched?.name || client.name || 'Người chơi',
      avatar: matched?.avatar || client.avatar || '😺',
      playerId: matched && typeof matched.id === 'number' ? matched.id : null,
      canSpeak: !isSpectator,
    };
  }
  return null;
}

function removeSocketFromVoice(ws: WebSocket, meta: SocketMeta) {
  const oldScope = meta.voiceScope;
  const oldPeerId = meta.voicePeerId;
  meta.voiceScope = null;
  meta.voicePeerId = null;
  if (!oldScope || !oldPeerId) return;
  const scopeMap = voiceScopes.get(oldScope);
  if (!scopeMap) return;
  const existing = scopeMap.get(oldPeerId);
  if (!existing || existing.ws !== ws) return;
  scopeMap.delete(oldPeerId);
  for (const peer of scopeMap.values()) {
    safeSend(peer.ws, {
      type: 'VOICE_PEER_LEFT',
      scope: oldScope,
      peerId: oldPeerId,
      playerId: existing.playerId,
    });
  }
  if (scopeMap.size === 0) {
    voiceScopes.delete(oldScope);
  }
}

function syncSocketVoice(ws: WebSocket, meta: SocketMeta, explicitLeave = false) {
  if (explicitLeave) {
    removeSocketFromVoice(ws, meta);
    safeSend(ws, { type: 'VOICE_PEERS', scope: null, myPeerId: null, myPlayerId: null, canSpeak: false, peers: [] });
    return;
  }
  const ctx = resolveVoiceContext(meta);
  if (!ctx) {
    removeSocketFromVoice(ws, meta);
    safeSend(ws, { type: 'VOICE_PEERS', scope: null, myPeerId: null, myPlayerId: null, canSpeak: false, peers: [] });
    return;
  }
  if (meta.voiceScope && meta.voiceScope !== ctx.scope) {
    removeSocketFromVoice(ws, meta);
  }
  let scopeMap = voiceScopes.get(ctx.scope);
  if (!scopeMap) {
    scopeMap = new Map();
    voiceScopes.set(ctx.scope, scopeMap);
  }
  const prev = scopeMap.get(ctx.peerId);
  const isNewJoin = !prev || prev.ws !== ws;
  const changedMeta = !prev || prev.playerId !== ctx.playerId || prev.canSpeak !== ctx.canSpeak;

  const record: VoicePeerRecord = {
    peerId: ctx.peerId,
    token: ctx.token,
    ws,
    scope: ctx.scope,
    name: ctx.name,
    avatar: ctx.avatar,
    playerId: ctx.playerId,
    canSpeak: ctx.canSpeak,
    micOn: !isNewJoin && ctx.canSpeak && prev ? prev.micOn : false,
    speaking: !isNewJoin && ctx.canSpeak && prev ? prev.speaking : false,
  };
  scopeMap.set(ctx.peerId, record);
  meta.voiceScope = ctx.scope;
  meta.voicePeerId = ctx.peerId;

  const otherPeers = Array.from(scopeMap.values())
    .filter((p) => p.peerId !== ctx.peerId && p.ws.readyState === WebSocket.OPEN)
    .map(serializeVoicePeer);

  safeSend(ws, {
    type: 'VOICE_PEERS',
    scope: ctx.scope,
    myPeerId: ctx.peerId,
    myPlayerId: ctx.playerId,
    canSpeak: ctx.canSpeak,
    peers: otherPeers,
  });

  if (isNewJoin || changedMeta) {
    const serialized = serializeVoicePeer(record);
    for (const peer of scopeMap.values()) {
      if (peer.peerId === ctx.peerId) continue;
      safeSend(peer.ws, {
        type: isNewJoin ? 'VOICE_PEER_JOINED' : 'VOICE_PEER_STATE',
        scope: ctx.scope,
        peer: serialized,
        ...serialized,
      });
    }
  }
}

function pruneEndedTournamentVoiceScopes() {
  for (const [scope, scopeMap] of voiceScopes.entries()) {
    if (!scope.startsWith('t:')) continue;
    const parts = scope.split(':');
    const code = parts[1] || '';
    const tRoom = tournamentCoordinator.getRoom(code);
    if (!tRoom || (tRoom.phase !== 'GROUP_PLAY' && tRoom.phase !== 'FINALS_PLAY')) {
      for (const peer of scopeMap.values()) {
        const pMeta = socketMetaMap.get(peer.ws);
        if (pMeta && pMeta.voiceScope === scope) {
          pMeta.voiceScope = null;
          pMeta.voicePeerId = null;
        }
        safeSend(peer.ws, { type: 'VOICE_PEERS', scope: null, myPeerId: null, myPlayerId: null, canSpeak: false, peers: [] });
      }
      voiceScopes.delete(scope);
    }
  }
}

// Sliding-window in-memory IP rate limiters (anti room-code brute force & API abuse)
const rateLimitBuckets = {
  roomStatus: new Map<string, number[]>(),
  joinFail: new Map<string, number[]>(),
  botDecision: new Map<string, number[]>(),
};

function getRequestIp(req: http.IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  return String(req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function checkRateLimit(bucket: Map<string, number[]>, ip: string, maxHits: number, windowMs: number, recordHit = true): boolean {
  const now = Date.now();
  const prev = bucket.get(ip) || [];
  const recent = prev.filter((ts) => now - ts < windowMs);
  if (recent.length >= maxHits) {
    bucket.set(ip, recent);
    return false;
  }
  if (recordHit) {
    recent.push(now);
    bucket.set(ip, recent);
  }
  return true;
}

function recordRateLimitHit(bucket: Map<string, number[]>, ip: string, windowMs: number) {
  const now = Date.now();
  const prev = bucket.get(ip) || [];
  const recent = prev.filter((ts) => now - ts < windowMs);
  recent.push(now);
  bucket.set(ip, recent);
}

function pruneRateLimitBuckets() {
  const now = Date.now();
  const maxWindow = 65_000;
  for (const bucket of Object.values(rateLimitBuckets)) {
    for (const [ip, hits] of bucket.entries()) {
      const recent = hits.filter((ts) => now - ts < maxWindow);
      if (recent.length === 0) bucket.delete(ip);
      else bucket.set(ip, recent);
    }
  }
}

function sanitizePlayerName(raw: unknown, fallback = 'Người chơi'): string {
  const cleaned = String(raw ?? '')
    .replace(/[<>"'&\x00-\x1f\x7f]/g, '')
    .trim()
    .slice(0, 16);
  return cleaned || fallback;
}

function sanitizeAvatar(raw: unknown, fallback = '😺'): string {
  const cleaned = String(raw ?? '')
    .replace(/[<>"'&\x00-\x1f\x7f]/g, '')
    .trim()
    .slice(0, 8);
  return cleaned || fallback;
}

function sanitizeLobbyForViewer(lobbyRoom: any, viewerToken: string): any {
  if (!lobbyRoom || typeof lobbyRoom !== 'object' || !Array.isArray(lobbyRoom.slots)) {
    return lobbyRoom;
  }
  return {
    ...lobbyRoom,
    slots: lobbyRoom.slots.map((s: any) => {
      if (!s || typeof s !== 'object') return s;
      const isSelf = Boolean(viewerToken && s.status === 'human' && s.clientToken === viewerToken);
      return {
        ...s,
        isSelf,
        clientToken: isSelf ? s.clientToken : null,
      };
    }),
  };
}

function sanitizeGameStateForViewer(state: any, viewerToken: string): any {
  if (!state || typeof state !== 'object' || !Array.isArray(state.players)) {
    return state;
  }
  const viewerPlayer = state.players.find((p: any) => p && p.clientToken === viewerToken) || null;
  const viewerId = viewerPlayer ? viewerPlayer.id : null;
  const revealAllHands = Boolean(state.winner);

  const sanitizedPlayers = state.players.map((p: any) => {
    if (!p || typeof p !== 'object') return p;
    const isSelf = Boolean(viewerToken && p.clientToken === viewerToken);
    const maskedHand = (isSelf || revealAllHands)
      ? (Array.isArray(p.hand) ? p.hand : [])
      : (Array.isArray(p.hand) ? p.hand.map(() => '__HIDDEN__') : []);
    const maskedCrown = (isSelf || revealAllHands)
      ? (Array.isArray(p.crownStash) ? p.crownStash : [])
      : (Array.isArray(p.crownStash) ? p.crownStash.map(() => '__HIDDEN__') : []);

    return {
      ...p,
      // Never expose other players' authentication tokens on the wire
      clientToken: isSelf ? p.clientToken : undefined,
      hand: maskedHand,
      crownStash: maskedCrown,
    };
  });

  const out: any = {
    ...state,
    sandboxXRay: false,
    implodingFaceUpPos: -1,
    players: sanitizedPlayers,
    victimAlerts: Array.isArray(state.victimAlerts) && viewerId !== null
      ? state.victimAlerts.filter((a: any) => a && Number(a.victimId) === Number(viewerId))
      : [],
  };

  // Strip viewer-private information from non-recipients
  if (out.privatePeekView) {
    const pv = out.privatePeekView;
    const canSeePrivate =
      viewerId !== null &&
      (pv.viewerId === viewerId || (Array.isArray(pv.viewerIds) && pv.viewerIds.includes(viewerId)));
    if (!canSeePrivate) {
      out.privatePeekView = null;
    }
  }
  if (out.sharedFutureView) {
    const sf = out.sharedFutureView;
    const canSeeShared =
      sf.broadcastAll === true ||
      (viewerId !== null && (sf.actorId === viewerId || sf.fromId === viewerId || sf.targetId === viewerId));
    if (!canSeeShared) {
      out.sharedFutureView = null;
    }
  }
  if (out.waitingAlter && (viewerId === null || out.waitingAlter.playerId !== viewerId)) {
    out.waitingAlter = { ...out.waitingAlter, cards: [] };
  }
  if (out.waitingSearch && (viewerId === null || out.waitingSearch.playerId !== viewerId)) {
    out.waitingSearch = { ...out.waitingSearch, cards: [], deckCards: [] };
  }
  if (out.waitingSpecialDecision && (viewerId === null || out.waitingSpecialDecision.playerId !== viewerId)) {
    out.waitingSpecialDecision = {
      playerId: out.waitingSpecialDecision.playerId,
      playerName: out.waitingSpecialDecision.playerName,
      title: out.waitingSpecialDecision.title,
      mode: out.waitingSpecialDecision.mode,
    };
  }
  return out;
}

const WS_BACKPRESSURE_LIMIT_BYTES = 512 * 1024; // 512KB per slow socket before dropping non-critical frames

function sendSanitizedStateToClient(ws: WebSocket | null | undefined, state: any, viewerToken: string, alertObj: any = null) {
  if (!ws || ws.readyState !== WebSocket.OPEN || !state) return;
  const sanitized = sanitizeGameStateForViewer(state, viewerToken);
  const viewerPlayer = Array.isArray(state.players)
    ? state.players.find((p: any) => p && p.clientToken === viewerToken)
    : null;
  const scopedAlert = (alertObj && viewerPlayer && Number(alertObj.playerId) === Number(viewerPlayer.id))
    ? alertObj
    : null;
  safeSend(ws, { type: 'STATE', state: sanitized, alert: scopedAlert });
}

/**
 * High-throughput O(N) state broadcast for up to 200 concurrent players.
 * Pre-computes ONE shared masked publicPlayers array and swaps only the single viewer entry per client.
 */
function broadcastSanitizedStateToClients(
  room: RoomRecord,
  state: any,
  alertObj: any = null,
  excludeToken?: string,
  isCritical = true
) {
  if (!state || typeof state !== 'object' || !Array.isArray(state.players)) return;

  const revealAllHands = Boolean(state.winner);
  const tokenToIdx = new Map<string, number>();
  const publicPlayers = new Array(state.players.length);

  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    if (!p || typeof p !== 'object') {
      publicPlayers[i] = p;
      continue;
    }
    if (p.clientToken) {
      tokenToIdx.set(p.clientToken, i);
    }
    const maskedHand = revealAllHands
      ? (Array.isArray(p.hand) ? p.hand : [])
      : (Array.isArray(p.hand) ? p.hand.map(() => '__HIDDEN__') : []);
    const maskedCrown = revealAllHands
      ? (Array.isArray(p.crownStash) ? p.crownStash : [])
      : (Array.isArray(p.crownStash) ? p.crownStash.map(() => '__HIDDEN__') : []);

    publicPlayers[i] = {
      ...p,
      clientToken: undefined,
      hand: maskedHand,
      crownStash: maskedCrown,
    };
  }

  const baseWaitingAlter = state.waitingAlter ? { ...state.waitingAlter, cards: [] } : null;
  const baseWaitingSearch = state.waitingSearch ? { ...state.waitingSearch, cards: [], deckCards: [] } : null;
  const baseWaitingSpecial = state.waitingSpecialDecision
    ? {
        playerId: state.waitingSpecialDecision.playerId,
        playerName: state.waitingSpecialDecision.playerName,
        title: state.waitingSpecialDecision.title,
        mode: state.waitingSpecialDecision.mode,
      }
    : null;

  const baseOut: any = {
    ...state,
    sandboxXRay: false,
    implodingFaceUpPos: -1,
    victimAlerts: [],
    players: publicPlayers,
    privatePeekView: null,
    sharedFutureView: state.sharedFutureView && state.sharedFutureView.broadcastAll === true
      ? state.sharedFutureView
      : null,
    waitingAlter: baseWaitingAlter,
    waitingSearch: baseWaitingSearch,
    waitingSpecialDecision: baseWaitingSpecial,
  };

  for (const c of room.clients.values()) {
    if (excludeToken && c.token === excludeToken) continue;
    const ws = c.ws;
    if (!ws || ws.readyState !== WebSocket.OPEN) continue;

    // Protect server RAM & event loop from lagging mobile sockets
    if (!isCritical && ws.bufferedAmount > WS_BACKPRESSURE_LIMIT_BYTES) {
      continue;
    }

    const viewerIdx = tokenToIdx.get(c.token);
    const viewerRaw = viewerIdx !== undefined ? state.players[viewerIdx] : null;
    const viewerId = viewerRaw ? viewerRaw.id : null;

    let playersForViewer = publicPlayers;
    if (viewerIdx !== undefined && viewerRaw) {
      playersForViewer = publicPlayers.slice();
      playersForViewer[viewerIdx] = {
        ...viewerRaw,
        hand: Array.isArray(viewerRaw.hand) ? viewerRaw.hand : [],
        crownStash: Array.isArray(viewerRaw.crownStash) ? viewerRaw.crownStash : [],
      };
    }

    const viewerState: any = {
      ...baseOut,
      players: playersForViewer,
    };

    if (viewerId !== null) {
      if (Array.isArray(state.victimAlerts) && state.victimAlerts.length > 0) {
        viewerState.victimAlerts = state.victimAlerts.filter((a: any) => a && Number(a.victimId) === Number(viewerId));
      }
      if (state.privatePeekView) {
        const pv = state.privatePeekView;
        if (pv.viewerId === viewerId || (Array.isArray(pv.viewerIds) && pv.viewerIds.includes(viewerId))) {
          viewerState.privatePeekView = pv;
        }
      }
      if (state.sharedFutureView && state.sharedFutureView.broadcastAll !== true) {
        const sf = state.sharedFutureView;
        if (sf.actorId === viewerId || sf.fromId === viewerId || sf.targetId === viewerId) {
          viewerState.sharedFutureView = sf;
        }
      }
      if (state.waitingAlter && state.waitingAlter.playerId === viewerId) {
        viewerState.waitingAlter = state.waitingAlter;
      }
      if (state.waitingSearch && state.waitingSearch.playerId === viewerId) {
        viewerState.waitingSearch = state.waitingSearch;
      }
      if (state.waitingSpecialDecision && state.waitingSpecialDecision.playerId === viewerId) {
        viewerState.waitingSpecialDecision = state.waitingSpecialDecision;
      }
    }

    const scopedAlert = (alertObj && viewerId !== null && Number(alertObj.playerId) === Number(viewerId))
      ? alertObj
      : null;

    try {
      ws.send(JSON.stringify({ type: 'STATE', state: viewerState, alert: scopedAlert }));
    } catch {
      // ignore closed socket race
    }
  }
}

function broadcastSanitizedLobby(room: RoomRecord, excludeToken?: string, droppable = false) {
  if (!room.lobbyRoom) return;
  for (const c of room.clients.values()) {
    if (excludeToken && c.token === excludeToken) continue;
    const ws = c.ws;
    if (!ws || ws.readyState !== WebSocket.OPEN) continue;
    if (droppable && ws.bufferedAmount > WS_BACKPRESSURE_LIMIT_BYTES) continue;
    safeSend(ws, { type: 'LOBBY_UPDATE', room: sanitizeLobbyForViewer(room.lobbyRoom, c.token) });
  }
}

function clearRoomTimers(room: RoomRecord) {
  if (room.syncFlushTimer) {
    clearTimeout(room.syncFlushTimer);
    room.syncFlushTimer = null;
  }
  if (room.lobbyFlushTimer) {
    clearTimeout(room.lobbyFlushTimer);
    room.lobbyFlushTimer = null;
  }
}

function safeSend(ws: WebSocket | null | undefined, obj: unknown) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(obj));
  } catch {
    // ignore closed socket race
  }
}

function safeSendRaw(ws: WebSocket | null | undefined, rawPayload: string) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(rawPayload);
  } catch {
    // ignore closed socket race
  }
}

function broadcastRoomRaw(room: RoomRecord, payload: string, excludeToken?: string, droppable = false) {
  for (const c of room.clients.values()) {
    if (excludeToken && c.token === excludeToken) continue;
    if (c.ws && c.ws.readyState === WebSocket.OPEN) {
      if (droppable && c.ws.bufferedAmount > WS_BACKPRESSURE_LIMIT_BYTES) continue;
      try {
        c.ws.send(payload);
      } catch {
        // ignore closed socket race
      }
    }
  }
}

function broadcastRoom(room: RoomRecord, obj: unknown, excludeToken?: string, droppable = false) {
  broadcastRoomRaw(room, JSON.stringify(obj), excludeToken, droppable);
}

function flushPendingHostCommands(room: RoomRecord, hostWs: WebSocket | null | undefined) {
  if (!hostWs || hostWs.readyState !== WebSocket.OPEN || room.pendingHostCommands.length === 0) return;
  const now = Date.now();
  const queue = room.pendingHostCommands.splice(0, room.pendingHostCommands.length);
  for (const item of queue) {
    if (now - item.queuedAt <= 12000) {
      safeSend(hostWs, { type: 'RELAY', sender: item.sender, payload: item.payload });
    }
  }
}

function getConnectedClients(room: RoomRecord): RoomClient[] {
  const list: RoomClient[] = [];
  for (const c of room.clients.values()) {
    if (c.connected && c.ws && c.ws.readyState === WebSocket.OPEN) {
      list.push(c);
    }
  }
  return list;
}

function findPlayerInState(gameState: any, token: string): any | null {
  if (!gameState || !Array.isArray(gameState.players) || !token) return null;
  return gameState.players.find((p: any) => p && p.clientToken === token) || null;
}

function pickNextHostClient(room: RoomRecord, excludeToken?: string): RoomClient | null {
  const candidates = getConnectedClients(room).filter((c) => c.token !== excludeToken);
  if (candidates.length === 0) return null;

  if (room.gameStarted && room.gameState && Array.isArray(room.gameState.players)) {
    candidates.sort((a, b) => {
      const pa = room.gameState.players.find((p: any) => p && p.clientToken === a.token);
      const pb = room.gameState.players.find((p: any) => p && p.clientToken === b.token);
      const aliveA = pa && pa.alive ? 0 : 1;
      const aliveB = pb && pb.alive ? 0 : 1;
      if (aliveA !== aliveB) return aliveA - aliveB;
      const idA = pa ? Number(pa.id) : 9999;
      const idB = pb ? Number(pb.id) : 9999;
      if (idA !== idB) return idA - idB;
      return a.joinedAt - b.joinedAt;
    });
  } else {
    candidates.sort((a, b) => a.joinedAt - b.joinedAt);
  }
  return candidates[0];
}

function updateLobbyHostBadge(room: RoomRecord, newHostToken: string) {
  if (!room.lobbyRoom || !Array.isArray(room.lobbyRoom.slots)) return;
  for (const s of room.lobbyRoom.slots) {
    if (!s) continue;
    s.isHost = s.status === 'human' && s.clientToken === newHostToken;
  }
}

function buildMissingPlayers(room: RoomRecord): MissingPlayerInfo[] {
  if (!room.gameStarted || !room.gameState || !Array.isArray(room.gameState.players)) return [];
  const missing: MissingPlayerInfo[] = [];
  for (const p of room.gameState.players) {
    if (!p || p.isOriginalBot || !p.clientToken) continue;
    if (p.tempBotTakeover) continue; // Host chose Bot takeover for this seat
    const client = room.clients.get(p.clientToken);
    const isOnline = !!(client && client.connected && client.ws && client.ws.readyState === WebSocket.OPEN);
    if (!isOnline && p.alive) {
      missing.push({
        token: p.clientToken,
        name: p.name || client?.name || 'Người chơi',
        avatar: p.avatar || client?.avatar || '😺',
        playerId: typeof p.id === 'number' ? p.id : null,
      });
    }
  }
  return missing;
}

const IN_GAME_DISCONNECT_GRACE_MS = 6500;
const LOBBY_DISCONNECT_GRACE_MS = 30000;

function clearClientTimers(client: RoomClient | null | undefined) {
  if (!client) return;
  if (client.lobbyLeaveTimer) {
    clearTimeout(client.lobbyLeaveTimer);
    client.lobbyLeaveTimer = null;
  }
  if (client.disconnectGraceTimer) {
    clearTimeout(client.disconnectGraceTimer);
    client.disconnectGraceTimer = null;
  }
}

function finalizeClientDeparture(room: RoomRecord, token: string, explicitLeave: boolean) {
  const client = room.clients.get(token);
  if (!client) return;
  // If the client already reconnected during the grace window, abort silently!
  if (!explicitLeave && client.connected && client.ws && client.ws.readyState === WebSocket.OPEN) {
    return;
  }

  const wasHost = room.hostToken === token;
  const remaining = getConnectedClients(room);
  if (remaining.length === 0) {
    room.emptySince = Date.now();
  }

  // Case 1: Active match (not finished yet)
  if (room.gameStarted && room.gameState && !room.gameState.winner) {
    const matchedPlayer = findPlayerInState(room.gameState, token);
    const leftName = matchedPlayer?.name || client.name || 'Người chơi';
    const leftAvatar = matchedPlayer?.avatar || client.avatar || '😺';

    if (matchedPlayer) {
      matchedPlayer.disconnected = true;
    }

    const missing = buildMissingPlayers(room);
    if (matchedPlayer && matchedPlayer.alive && !matchedPlayer.tempBotTakeover) {
      room.paused = {
        active: true,
        reason: wasHost ? 'HOST_LEFT' : 'PLAYER_LEFT',
        byName: leftName,
        missingPlayers: missing.length > 0
          ? missing
          : [{ token, name: leftName, avatar: leftAvatar, playerId: matchedPlayer.id ?? null }],
        pausedAt: Date.now(),
      };
      if (room.gameState) {
        room.gameState.paused = room.paused;
      }
    }

    if (wasHost) {
      const nextHost = pickNextHostClient(room, token);
      if (nextHost) {
        room.hostToken = nextHost.token;
        updateLobbyHostBadge(room, nextHost.token);
        safeSend(nextHost.ws, {
          type: 'PROMOTE_HOST',
          roomCode: room.code,
          gameStarted: true,
          state: room.gameState,
          hostSecrets: room.hostSecrets,
          lobbyRoom: room.lobbyRoom,
          paused: room.paused,
          oldHostName: leftName,
          newHostToken: nextHost.token,
          newHostName: nextHost.name,
        });
        flushPendingHostCommands(room, nextHost.ws);
        broadcastRoom(
          room,
          {
            type: 'HOST_MIGRATED',
            roomCode: room.code,
            newHostToken: nextHost.token,
            newHostName: nextHost.name,
            oldHostName: leftName,
            paused: room.paused,
          },
          nextHost.token
        );
      }
      return;
    }

    // Non-host left during active match -> notify Host & all clients
    const hostClient = room.clients.get(room.hostToken);
    if (hostClient && hostClient.connected) {
      safeSend(hostClient.ws, {
        type: 'PLAYER_DISCONNECTED',
        token,
        name: leftName,
        avatar: leftAvatar,
        playerId: matchedPlayer?.id ?? null,
        paused: room.paused,
      });
    }
    broadcastRoom(room, {
      type: 'PAUSE_UPDATE',
      paused: room.paused,
      notice: `⏸️ ${leftName} vừa rời khỏi phòng! Trận đấu đã tự động tạm dừng chờ vào lại.`,
    });
    return;
  }

  // Case 2: Lobby (match not started or already finished)
  if (wasHost) {
    const nextHost = pickNextHostClient(room, token);
    if (nextHost) {
      room.hostToken = nextHost.token;
      if (room.lobbyRoom && Array.isArray(room.lobbyRoom.slots)) {
        const oldSlot = room.lobbyRoom.slots.find((s: any) => s && s.clientToken === token);
        if (oldSlot) {
          oldSlot.status = 'empty';
          oldSlot.clientToken = null;
          oldSlot.name = '';
          oldSlot.avatar = '';
          oldSlot.isBot = false;
          oldSlot.isHost = false;
        }
        updateLobbyHostBadge(room, nextHost.token);
      }
      safeSend(nextHost.ws, {
        type: 'PROMOTE_HOST',
        roomCode: room.code,
        gameStarted: false,
        state: room.gameState,
        hostSecrets: room.hostSecrets,
        lobbyRoom: room.lobbyRoom,
        paused: null,
        oldHostName: client.name,
        newHostToken: nextHost.token,
        newHostName: nextHost.name,
      });
      broadcastRoom(
        room,
        {
          type: 'HOST_MIGRATED',
          roomCode: room.code,
          newHostToken: nextHost.token,
          newHostName: nextHost.name,
          oldHostName: client.name,
          paused: null,
        },
        nextHost.token
      );
    } else if (explicitLeave && !room.gameStarted) {
      clearRoomTimers(room);
      rooms.delete(room.code);
    }
    return;
  }

  // Non-host left in lobby
  const hostClient = room.clients.get(room.hostToken);
  if (hostClient && hostClient.connected) {
    safeSend(hostClient.ws, {
      type: 'RELAY',
      sender: token,
      payload: { cmd: 'LEAVE_LOBBY', clientToken: token },
    });
  }
}

function handleClientDeparture(room: RoomRecord, token: string, explicitLeave: boolean) {
  const client = room.clients.get(token);
  if (!client) return;

  clearClientTimers(client);
  client.connected = false;
  client.ws = null;
  client.disconnectedAt = Date.now();
  room.lastActivityAt = Date.now();

  if (explicitLeave) {
    finalizeClientDeparture(room, token, true);
    return;
  }

  // Unintentional network blip / Wi-Fi↔4G switch / mobile app switch:
  // Hold a silent reconnect grace window before pausing, kicking, or migrating Host!
  const isInActiveMatch = !!(room.gameStarted && room.gameState && !room.gameState.winner);
  const graceMs = isInActiveMatch ? IN_GAME_DISCONNECT_GRACE_MS : LOBBY_DISCONNECT_GRACE_MS;

  client.disconnectGraceTimer = setTimeout(() => {
    client.disconnectGraceTimer = null;
    if (!rooms.has(room.code)) return;
    finalizeClientDeparture(room, token, false);
  }, graceMs);
}

let cachedAI: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAI) {
    cachedAI = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
  }
  return cachedAI;
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Baseline HTTP Security Headers (iframe-compatible with AI Studio preview via CSP frame-ancestors)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://accounts.google.com https://apis.google.com https://www.gstatic.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' ws: wss: https:",
        "media-src 'self' data: blob:",
        "frame-src 'self' https://accounts.google.com https://*.google.com https://*.firebaseapp.com",
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'self' https://*.google.com https://*.googleusercontent.com https://aistudio.google.com https://*.aistudio.google.com",
      ].join('; ')
    );
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/room/:code/status', (req, res) => {
    const ip = getRequestIp(req);
    if (!checkRateLimit(rateLimitBuckets.roomStatus, ip, 150, 60_000, true)) {
      res.status(429).json({ exists: false, error: 'Too many requests' });
      return;
    }

    const code = String(req.params.code || '').trim().toUpperCase();
    const token = String(req.query.token || '').trim();
    const room = rooms.get(code);
    if (!room) {
      res.json({ exists: false });
      return;
    }

    const connectedCount = getConnectedClients(room).length;
    const validToken = token.length >= 12 ? token : '';
    const matchedPlayer = validToken ? findPlayerInState(room.gameState, validToken) : null;
    const wasInLobby = !!(
      !room.gameStarted &&
      room.lobbyRoom &&
      Array.isArray(room.lobbyRoom.slots) &&
      validToken &&
      room.lobbyRoom.slots.some((s: any) => s && s.clientToken === validToken)
    );
    const canRejoin = !!(matchedPlayer || wasInLobby || (!room.gameStarted && connectedCount > 0));

    res.json({
      exists: true,
      code: room.code,
      gameStarted: room.gameStarted,
      finished: !!(room.gameState && room.gameState.winner),
      paused: !!(room.paused && room.paused.active),
      connectedCount,
      canRejoin,
      playerName: matchedPlayer?.name || null,
    });
  });

  app.get('/api/tournament/:code/status', (req, res) => {
    const ip = getRequestIp(req);
    if (!checkRateLimit(rateLimitBuckets.roomStatus, ip, 150, 60_000, true)) {
      res.status(429).json({ exists: false, error: 'Too many requests' });
      return;
    }
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = tournamentCoordinator.getRoom(code);
    if (!room) {
      res.json({ exists: false });
      return;
    }
    const token = String(req.query.token || '').trim();
    const matched = token.length >= 12 ? room.participants.get(token) : null;
    res.json({
      exists: true,
      code: room.code,
      phase: room.phase,
      currentRound: room.currentRound,
      participantCount: Array.from(room.participants.values()).filter((p) => p.role === 'player').length,
      canRejoin: !!matched,
    });
  });

  app.get('/api/tournament/:code/export', (req, res) => {
    const ip = getRequestIp(req);
    if (!checkRateLimit(rateLimitBuckets.roomStatus, ip, 60, 60_000, true)) {
      res.status(429).json({ error: 'Too many requests' });
      return;
    }
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = tournamentCoordinator.getRoom(code);
    if (!room) {
      res.status(404).json({ error: 'Không tìm thấy giải đấu' });
      return;
    }
    const token = String(req.headers['x-tournament-token'] || '').trim();
    const secret = String(req.headers['x-tournament-secret'] || '').trim();
    const participant = token ? room.participants.get(token) : null;
    if (!participant || !participant.sessionSecret || participant.sessionSecret !== secret) {
      res.status(403).json({ error: 'Không có quyền xuất dữ liệu giải đấu này' });
      return;
    }
    const fmt = String(req.query.format || 'json').toLowerCase() === 'csv' ? 'csv' : 'json';
    const exported = tournamentCoordinator.exportTournamentData(room, fmt);
    res.setHeader('Content-Type', exported.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
    res.send(exported.body);
  });

  app.post('/api/bot-decision', async (req, res) => {
    const ip = getRequestIp(req);
    if (!checkRateLimit(rateLimitBuckets.botDecision, ip, 40, 60_000, true)) {
      res.status(429).json({ fallback: true, error: 'Rate limit exceeded' });
      return;
    }

    const body = req.body as BotDecisionRequest | undefined;
    if (!body || !body.bot || !body.board || !Array.isArray(body.legalActions) || body.legalActions.length === 0 || body.legalActions.length > 40) {
      res.status(400).json({ error: 'Invalid bot decision payload' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.json({ fallback: true });
      return;
    }

    const validCodes = body.legalActions.map((a) => a.code);
    const systemPrompt = [
      `Bạn là cao thủ Mèo Nổ (Exploding Kittens) có tư duy cực kỳ giống CON NGƯỜI (${body.bot.iq || 400} IQ), tên "${body.bot.name}", phong cách "${body.bot.title || 'Cao Thủ'}" (${body.bot.style || 'tactical'}).`,
      'NGUYÊN TẮC TƯ DUY NGƯỜI CHƠI GIỎI (CHỐNG ĐÁNH MÁY MÓC):',
      '1. TIẾT KIỆM TÀI NGUYÊN & GIỮ NHỊP (TEMPO): KHÔNG xả sạch Steal/Favor/Annoy/Pair/Skip vô tội vạ ngay khi xác suất bom thấp (<15%) hoặc khi đã biết lá đỉnh an toàn, trừ khi bạn muốn ép chết một đối thủ đang hết Defuse hoặc cần bảo vệ bản thân.',
      '2. TÍNH XÁC SUẤT ĐA LƯỢT: Nếu turnsToTake > 1 hoặc knownTop là bom, ưu tiên né/xào/đảo chiều/đẩy lượt sang kẻ yếu nhất; nếu knownTop[0] an toàn mà knownTop[1] là bom (turnsToTake=1), có thể bình tĩnh DRAW lá an toàn để gài bom #2 cho người sau!',
      '3. ĐOÁN DEFUSE & DỒN SÁT THƯƠNG: Đếm các lá Defuse/Nope đã ra trong recentDiscard và defusesUsed của đối thủ. Nhắm TARGET_ATTACK / TRIPLE_SLAP / ANNOY vào người ít bài hoặc khả năng cao đã hết Defuse.',
      '4. KHÓA BÀI & PHÁ CHIÊU ĐÚNG LÚC: Giữ GODCAT/SUPER_SKIP cho tình huống nguy cấp hoặc lật kèo cuối ván. Nếu timebombTurnsLeft > 0 mà chưa có TIMEBOMB_DEFUSE, ưu tiên SEARCH/CHARITY_CASE/TRIPLE/FIVE tìm Timebomb Defuse.',
      '5. CHỈ chọn chosenActionCode nằm ĐÚNG trong danh sách legalActions. Nếu cần target (FAVOR, TARGET_ATTACK, MARK, CURSE_CAT_BUTT, ILL_TAKE_THAT, FEED_DEAD, ARMAGEDDON, CREEPY_PEEKY, TRIPLE_SLAP, STEAL_A_CARD, ANNOY, DISCARD_FORCE, PAIR, TRIPLE, hoặc SLAP_1X khi lastSlapActive=true), chọn targetId là id hợp lệ của đối thủ còn sống; ngoài ra đặt targetId = -1.',
      '6. Nếu đánh TRIPLE hoặc FIVE, chọn demandedCardKey tối ưu (DEFUSE, TIMEBOMB_DEFUSE, GODCAT, ZOMBIE_KITTEN, SUPER_SKIP, NOPE); nếu ARMAGEDDON chọn SELF hoặc TARGET; ngoài ra để DEFUSE.'
    ].join('\n');

    const compactState = {
      deckCount: body.board.deckCount,
      bombsLeft: body.board.bombsLeft,
      bombProbPct: body.board.bombProbPct,
      turnsToTake: body.board.turnsToTake,
      timebombTurnsLeft: body.board.timebombTurnsLeft || 0,
      antiShuffleBanned: !!body.board.antiShuffleBanned,
      lastSlapActive: !!body.board.lastSlapActive,
      topFaceUpImploding: !!body.board.topIsFaceUpImploding,
      knownTop: body.board.knownTopCards || [],
      knownSafeTop: body.board.knownSafeTopCards || 0,
      hand: body.board.hand,
      recentDiscard: body.board.recentDiscard,
      players: body.board.players,
      legalActions: body.legalActions.map((a) => `${a.code} (${a.desc})`),
      baseline: body.heuristicHint || null,
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify(compactState),
        config: {
          systemInstruction: systemPrompt,
          abortSignal: controller.signal,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              chosenActionCode: { type: Type.STRING },
              targetId: { type: Type.INTEGER },
              demandedCardKey: { type: Type.STRING },
            },
            required: ['chosenActionCode', 'targetId', 'demandedCardKey'],
          },
        },
      });
      clearTimeout(timer);

      const rawText = response.text;
      if (!rawText) {
        res.json({ fallback: true });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        chosenActionCode?: string;
        targetId?: number;
        demandedCardKey?: string;
      };

      const chosen = typeof parsed.chosenActionCode === 'string' && validCodes.includes(parsed.chosenActionCode)
        ? parsed.chosenActionCode
        : (body.heuristicHint?.code || validCodes[0]);

      res.json({
        fallback: false,
        chosenActionCode: chosen,
        targetId: typeof parsed.targetId === 'number' ? parsed.targetId : -1,
        demandedCardKey: typeof parsed.demandedCardKey === 'string' ? parsed.demandedCardKey : 'DEFUSE',
      });
    } catch {
      clearTimeout(timer);
      res.json({ fallback: true });
    }
  });

  const vanillaRootFiles = new Set([
    '/style.css',
    '/sound.js',
    '/voice.js',
    '/cards.js',
    '/vfx.js',
    '/ai.js',
    '/game.js',
    '/tournament.js',
    '/firebase-applet-config.json',
  ]);

  if (!isProd) {
    app.get(Array.from(vanillaRootFiles), (req, res, next) => {
      const filePath = path.join(__dirname, path.basename(req.path));
      if (!fs.existsSync(filePath)) return next();
      res.setHeader('Cache-Control', 'no-store');
      res.type(
        req.path.endsWith('.css')
          ? 'text/css; charset=utf-8'
          : (req.path.endsWith('.json') ? 'application/json; charset=utf-8' : 'application/javascript; charset=utf-8')
      );
      res.sendFile(filePath);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, watch: null },
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, {
      setHeaders: (res, servedPath) => {
        const rel = path.relative(distDir, servedPath).replace(/\\/g, '/');
        if (rel === 'index.html' || vanillaRootFiles.has('/' + rel)) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    }));
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;
  // Disable perMessageDeflate to eliminate zlib buffer/CPU jitter on small low-latency game frames
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 8 * 1024 * 1024,
    perMessageDeflate: false,
  });

  httpServer.on('upgrade', (request, socket, head) => {
    const urlPath = (request.url || '').split('?')[0];
    if (urlPath === '/ws') {
      // Disable TCP Nagle's algorithm so every small command/state packet flushes immediately (0ms delay!)
      if ('setNoDelay' in socket && typeof (socket as any).setNoDelay === 'function') {
        (socket as any).setNoDelay(true);
      }
      if ('setKeepAlive' in socket && typeof (socket as any).setKeepAlive === 'function') {
        (socket as any).setKeepAlive(true, 10000);
      }
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (ws, req) => {
    socketMetaMap.set(ws, { roomCode: null, token: null, tournamentCode: null, tournamentToken: null, voiceScope: null, voicePeerId: null, ip: getRequestIp(req), isAlive: true, missedPongs: 0 });

    ws.on('pong', () => {
      const meta = socketMetaMap.get(ws);
      if (meta) {
        meta.isAlive = true;
        meta.missedPongs = 0;
      }
    });

    ws.on('message', (rawBuf) => {
      let msg: any;
      try {
        msg = JSON.parse(rawBuf.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      const meta = socketMetaMap.get(ws);
      if (!meta) return;
      meta.isAlive = true;
      meta.missedPongs = 0;

      if (msg.type === 'PING') {
        safeSend(ws, { type: 'PONG', t: msg.t || Date.now() });
        return;
      }

      // ==================== SAME-TABLE VOICE CHAT SIGNALING ====================
      if (msg.type === 'VOICE_JOIN') {
        syncSocketVoice(ws, meta, false);
        return;
      }
      if (msg.type === 'VOICE_LEAVE') {
        syncSocketVoice(ws, meta, true);
        return;
      }
      if (msg.type === 'VOICE_STATE') {
        if (!meta.voiceScope || !meta.voicePeerId) return;
        const scopeMap = voiceScopes.get(meta.voiceScope);
        const peer = scopeMap?.get(meta.voicePeerId);
        if (!peer || peer.ws !== ws) return;
        const ctx = resolveVoiceContext(meta);
        if (!ctx || ctx.scope !== meta.voiceScope) {
          syncSocketVoice(ws, meta, false);
          return;
        }
        peer.canSpeak = ctx.canSpeak;
        peer.playerId = ctx.playerId;
        peer.micOn = peer.canSpeak ? Boolean(msg.micOn) : false;
        peer.speaking = peer.canSpeak && peer.micOn ? Boolean(msg.speaking) : false;
        const payload = serializeVoicePeer(peer);
        for (const other of scopeMap!.values()) {
          if (other.peerId === peer.peerId) continue;
          safeSend(other.ws, {
            type: 'VOICE_PEER_STATE',
            scope: meta.voiceScope,
            peer: payload,
            ...payload,
          });
        }
        return;
      }
      if (msg.type === 'VOICE_SIGNAL') {
        if (!meta.voiceScope || !meta.voicePeerId) return;
        const toPeerId = typeof msg.toPeerId === 'string' ? msg.toPeerId.trim() : '';
        if (!toPeerId || toPeerId === meta.voicePeerId || !msg.signal || typeof msg.signal !== 'object') return;
        const scopeMap = voiceScopes.get(meta.voiceScope);
        if (!scopeMap) return;
        const senderPeer = scopeMap.get(meta.voicePeerId);
        const targetPeer = scopeMap.get(toPeerId);
        if (!senderPeer || senderPeer.ws !== ws || !targetPeer || targetPeer.ws.readyState !== WebSocket.OPEN) return;
        safeSend(targetPeer.ws, {
          type: 'VOICE_SIGNAL',
          scope: meta.voiceScope,
          fromPeerId: meta.voicePeerId,
          signal: msg.signal,
        });
        return;
      }

      // ==================== TOURNAMENT WS HANDLERS ====================
      if (typeof msg.type === 'string' && msg.type.startsWith('TOURNAMENT_')) {
        if (msg.type === 'TOURNAMENT_CREATE') {
          const token = String(msg.token || '').trim().slice(0, 80);
          if (!token || token.length < 12) {
            safeSend(ws, { type: 'TOURNAMENT_ERROR', message: 'Mã định danh không hợp lệ!' });
            return;
          }
          const name = sanitizePlayerName(msg.name, 'Quản Trò');
          const avatar = sanitizeAvatar(msg.avatar, '👑');
          const role = msg.role === 'spectator' ? 'spectator' : 'player';
          const customCode = typeof msg.customCode === 'string' ? msg.customCode : undefined;
          const resCreate = tournamentCoordinator.createTournament({
            token,
            sessionSecret: typeof msg.sessionSecret === 'string' ? msg.sessionSecret.trim() : undefined,
            name,
            avatar,
            role,
            customCode,
            ws,
          });
          if (!resCreate.ok || !resCreate.room) {
            safeSend(ws, { type: 'TOURNAMENT_ERROR', message: resCreate.reason || 'Không thể tạo giải đấu!' });
            return;
          }
          const room = resCreate.room;
          meta.tournamentCode = room.code;
          meta.tournamentToken = token;
          const me = room.participants.get(token)!;
          safeSend(ws, {
            type: 'TOURNAMENT_WELCOME',
            code: room.code,
            sessionSecret: me.sessionSecret,
            tournament: tournamentCoordinator.buildSnapshotForViewer(room, token),
          });
          return;
        }

        if (msg.type === 'TOURNAMENT_JOIN') {
          const code = String(msg.code || '').replace(/[\u0000-\u001F\u007F<>]/g, '').trim();
          const token = String(msg.token || '').trim().slice(0, 80);
          if (!code || !token || token.length < 12) {
            safeSend(ws, { type: 'TOURNAMENT_ERROR', message: 'Vui lòng nhập mã Giải Đấu hợp lệ!' });
            return;
          }
          if (!checkRateLimit(rateLimitBuckets.joinFail, meta.ip, 15, 60_000, false)) {
            safeSend(ws, { type: 'TOURNAMENT_ERROR', message: 'Thao tác quá nhanh. Vui lòng chờ 1 phút!' });
            return;
          }
          const resJoin = tournamentCoordinator.joinTournament({
            code,
            token,
            sessionSecret: typeof msg.sessionSecret === 'string' ? msg.sessionSecret.trim() : undefined,
            name: sanitizePlayerName(msg.name, 'Thí sinh'),
            avatar: sanitizeAvatar(msg.avatar, '😺'),
            role: msg.role === 'spectator' ? 'spectator' : 'player',
            ws,
          });
          if (!resJoin.ok || !resJoin.room || !resJoin.participant) {
            recordRateLimitHit(rateLimitBuckets.joinFail, meta.ip, 60_000);
            safeSend(ws, { type: 'TOURNAMENT_ERROR', message: resJoin.reason || 'Không thể tham gia giải đấu!' });
            return;
          }
          meta.tournamentCode = resJoin.room.code;
          meta.tournamentToken = token;
          safeSend(ws, {
            type: 'TOURNAMENT_WELCOME',
            code: resJoin.room.code,
            sessionSecret: resJoin.participant.sessionSecret,
            tournament: tournamentCoordinator.buildSnapshotForViewer(resJoin.room, token),
          });
          tournamentCoordinator.syncViewerTableState(resJoin.room, token);
          return;
        }

        if (!meta.tournamentCode || !meta.tournamentToken) return;
        const tRoom = tournamentCoordinator.getRoom(meta.tournamentCode);
        if (!tRoom) return;
        const p = tRoom.participants.get(meta.tournamentToken);
        if (!p) return;
        tRoom.lastActivityAt = Date.now();

        if (msg.type === 'TOURNAMENT_LEAVE') {
          removeSocketFromVoice(ws, meta);
          tournamentCoordinator.handleDisconnect(tRoom.code, meta.tournamentToken, true);
          meta.tournamentCode = null;
          meta.tournamentToken = null;
          return;
        }
        if (msg.type === 'TOURNAMENT_CONFIG' && msg.settings && typeof msg.settings === 'object') {
          tournamentCoordinator.updateConfig(tRoom, meta.tournamentToken, msg.settings);
          return;
        }
        if (msg.type === 'TOURNAMENT_SWITCH_ROLE') {
          tournamentCoordinator.switchMyRole(tRoom, meta.tournamentToken, msg.role === 'spectator' ? 'spectator' : 'player');
          return;
        }
        if (msg.type === 'TOURNAMENT_FILL_BOTS') {
          const val = Number(msg.value) || 50;
          const mode = msg.mode === 'add' ? 'add' : 'target';
          if (!tournamentCoordinator.fillBots(tRoom, meta.tournamentToken, val, mode)) {
            safeSend(ws, { type: 'TOURNAMENT_ERROR', message: 'Không thể thêm Bot ở trạng thái hiện tại!' });
          }
          return;
        }
        if (msg.type === 'TOURNAMENT_CLEAR_BOTS') {
          tournamentCoordinator.clearBots(tRoom, meta.tournamentToken);
          return;
        }
        if (msg.type === 'TOURNAMENT_CLICKER_BATCH') {
          tournamentCoordinator.recordWarmupClicks(tRoom, meta.tournamentToken, Number(msg.delta) || 0);
          return;
        }
        if (msg.type === 'TOURNAMENT_START') {
          const r = tournamentCoordinator.startTournamentOrNextPhase(tRoom, meta.tournamentToken);
          if (!r.ok && r.reason) {
            safeSend(ws, { type: 'TOURNAMENT_ERROR', message: r.reason });
          }
          return;
        }
        if (msg.type === 'TOURNAMENT_ARRANGE_TABLES') {
          const r = tournamentCoordinator.arrangeLobbyTables(tRoom, meta.tournamentToken, msg);
          if (!r.ok && r.reason) {
            safeSend(ws, { type: 'TOURNAMENT_ERROR', message: r.reason });
          }
          return;
        }
        if (msg.type === 'TOURNAMENT_PAUSE') {
          tournamentCoordinator.setPaused(tRoom, meta.tournamentToken, !!msg.paused);
          return;
        }
        if (msg.type === 'TOURNAMENT_KICK') {
          const targetToken = String(msg.targetToken || '');
          if (tournamentCoordinator.kickOrMoveToSpectator(tRoom, meta.tournamentToken, targetToken)) {
            const targetWs = tRoom.sockets.get(targetToken);
            const targetMeta = targetWs ? socketMetaMap.get(targetWs) : null;
            if (targetWs && targetMeta) {
              syncSocketVoice(targetWs, targetMeta, false);
            }
          }
          return;
        }
        if (msg.type === 'TOURNAMENT_BROADCAST') {
          tournamentCoordinator.sendBroadcastBanner(tRoom, meta.tournamentToken, String(msg.text || ''));
          return;
        }
        if (msg.type === 'TOURNAMENT_WATCH_TABLE') {
          if (tournamentCoordinator.watchTable(tRoom, meta.tournamentToken, String(msg.tableId || ''))) {
            syncSocketVoice(ws, meta, false);
          }
          return;
        }
        if (msg.type === 'TOURNAMENT_WILDCARD_VOTE') {
          tournamentCoordinator.castWildcardVote(tRoom, meta.tournamentToken, String(msg.candidateToken || ''));
          return;
        }
        if (msg.type === 'TOURNAMENT_WILDCARD_FINALIZE') {
          tournamentCoordinator.finalizeWildcardNow(tRoom, meta.tournamentToken);
          return;
        }
        if (msg.type === 'TOURNAMENT_BET_PLACE') {
          const resBet = tournamentCoordinator.placeBet(tRoom, meta.tournamentToken, {
            market: String(msg.market || '') as BetMarket,
            amount: Number(msg.amount) || 0,
            targetToken: typeof msg.targetToken === 'string' ? msg.targetToken : undefined,
            secondaryToken: typeof msg.secondaryToken === 'string' ? msg.secondaryToken : undefined,
            choice: typeof msg.choice === 'string' ? msg.choice : undefined,
          });
          if (!resBet.ok && resBet.reason) {
            safeSend(ws, { type: 'TOURNAMENT_ERROR', message: resBet.reason });
          }
          return;
        }
        if (msg.type === 'TOURNAMENT_BET_CANCEL') {
          tournamentCoordinator.cancelBet(tRoom, meta.tournamentToken, String(msg.betId || ''));
          return;
        }
        if (msg.type === 'TOURNAMENT_SPEC_CHAT') {
          tournamentCoordinator.sendSpectatorChat(tRoom, meta.tournamentToken, String(msg.text || ''));
          return;
        }
        if (msg.type === 'TOURNAMENT_REMATCH') {
          tournamentCoordinator.rematchTournament(tRoom, meta.tournamentToken);
          return;
        }
        if (msg.type === 'TOURNAMENT_TABLE_CMD' && msg.cmdObj && typeof msg.cmdObj === 'object') {
          tournamentCoordinator.handleClientTableCommand(tRoom, meta.tournamentToken, msg.cmdObj);
          return;
        }
        if (msg.type === 'TOURNAMENT_TABLE_CHAT') {
          tournamentCoordinator.sendTableChat(tRoom, meta.tournamentToken, String(msg.text || ''));
          return;
        }
        if (msg.type === 'TOURNAMENT_EMOJI') {
          const scope = msg.scope === 'lobby' ? 'lobby' : 'table';
          tournamentCoordinator.broadcastEmoji(tRoom, meta.tournamentToken, String(msg.emoji || '😸'), scope);
          return;
        }
        return;
      }

      if (msg.type === 'JOIN_WS') {
        const code = String(msg.code || '').trim().toUpperCase();
        const token = String(msg.token || '').trim().slice(0, 80);
        const presentedSecret = typeof msg.sessionSecret === 'string' ? msg.sessionSecret.trim() : '';
        const name = sanitizePlayerName(msg.name, 'Người chơi');
        const avatar = sanitizeAvatar(msg.avatar, '😺');
        const wantHost = !!msg.wantHost;
        if (!code || !token || token.length < 12 || !/^\d{4}$/.test(code)) {
          safeSend(ws, {
            type: 'JOIN_REJECTED',
            targetToken: token,
            reason: 'Mã phòng hoặc mã định danh không hợp lệ!',
          });
          return;
        }

        if (!wantHost && !checkRateLimit(rateLimitBuckets.joinFail, meta.ip, 12, 60_000, false)) {
          safeSend(ws, {
            type: 'JOIN_REJECTED',
            targetToken: token,
            reason: 'Bạn thử vào phòng sai quá nhiều lần. Vui lòng chờ 1 phút rồi thử lại!',
          });
          return;
        }

        let room = rooms.get(code);
        if (!room) {
          if (!wantHost) {
            recordRateLimitHit(rateLimitBuckets.joinFail, meta.ip, 60_000);
            safeSend(ws, {
              type: 'JOIN_REJECTED',
              targetToken: token,
              reason: `Không tìm thấy phòng #${code} (hoặc phòng đã hết hạn)!`,
            });
            return;
          }
          room = {
            code,
            hostToken: token,
            clients: new Map(),
            lobbyRoom: null,
            gameStarted: false,
            gameState: null,
            cachedStateJson: null,
            lastStateSeq: 0,
            hostSecrets: null,
            paused: null,
            pendingHostCommands: [],
            createdAt: Date.now(),
            lastActivityAt: Date.now(),
            emptySince: null,
            syncFlushTimer: null,
            pendingBroadcastAlert: null,
            lobbyFlushTimer: null,
            nopeWatchdogAnimId: null,
            nopeWatchdogDeadlineAt: 0,
            nopeWatchdogNudgedAt: 0,
          };
          rooms.set(code, room);
        }

        room.emptySince = null;
        room.lastActivityAt = Date.now();

        const prevClient = room.clients.get(token);
        // Prevent session hijacking whether the target client is currently connected or temporarily offline
        if (
          prevClient &&
          prevClient.sessionSecret &&
          prevClient.ws !== ws &&
          presentedSecret !== prevClient.sessionSecret
        ) {
          recordRateLimitHit(rateLimitBuckets.joinFail, meta.ip, 60_000);
          safeSend(ws, {
            type: 'JOIN_REJECTED',
            targetToken: token,
            reason: 'Không thể xác thực phiên người chơi cho tài khoản này!',
          });
          return;
        }

        const wasSilentGraceRejoin = !!(prevClient && prevClient.disconnectGraceTimer);
        if (prevClient) {
          clearClientTimers(prevClient);
          if (prevClient.ws && prevClient.ws !== ws) {
            try { prevClient.ws.close(1000, 'Replaced by new connection'); } catch {}
          }
        }

        const sessionSecret = (prevClient && prevClient.sessionSecret)
          ? prevClient.sessionSecret
          : crypto.randomBytes(24).toString('hex');

        const clientRecord: RoomClient = {
          token,
          sessionSecret,
          name,
          avatar,
          ws,
          connected: true,
          joinedAt: prevClient ? prevClient.joinedAt : Date.now(),
          disconnectedAt: null,
          lobbyLeaveTimer: null,
          disconnectGraceTimer: null,
        };
        room.clients.set(token, clientRecord);
        meta.roomCode = code;
        meta.token = token;

        // Check if current host is truly offline (respecting an active host grace timer!)
        const currentHostClient = room.clients.get(room.hostToken);
        const hostIsOnlineOrInGrace = !!(
          currentHostClient &&
          (
            (currentHostClient.connected && currentHostClient.ws && currentHostClient.ws.readyState === WebSocket.OPEN) ||
            currentHostClient.disconnectGraceTimer
          )
        );

        let becameHost = false;
        if (!hostIsOnlineOrInGrace) {
          room.hostToken = token;
          updateLobbyHostBadge(room, token);
          becameHost = true;
        }
        const isClientHost = room.hostToken === token;

        // If game is already running, check if this user is rejoining an existing seat strictly by token
        if (room.gameStarted && room.gameState) {
          const matchedPlayer = findPlayerInState(room.gameState, token);
          if (!matchedPlayer && !isClientHost) {
            room.clients.delete(token);
            meta.roomCode = null;
            meta.token = null;
            safeSend(ws, {
              type: 'JOIN_REJECTED',
              targetToken: token,
              reason: 'Trận đấu đang diễn ra và bạn không có trong danh sách người chơi của phòng này!',
            });
            return;
          }

          if (matchedPlayer) {
            const oldToken = matchedPlayer.clientToken;
            matchedPlayer.clientToken = token;
            matchedPlayer.disconnected = false;
            if (oldToken && oldToken !== token && room.clients.has(oldToken)) {
              const oldC = room.clients.get(oldToken);
              if (oldC && !oldC.connected) room.clients.delete(oldToken);
            }
          }

          // Recompute missing players after rejoin
          if (room.paused && room.paused.active) {
            const stillMissing = buildMissingPlayers(room);
            if (room.paused.reason !== 'MANUAL' && stillMissing.length === 0) {
              room.paused = null;
              if (room.gameState) room.gameState.paused = null;
            } else {
              room.paused.missingPlayers = stillMissing;
              if (room.gameState) room.gameState.paused = room.paused;
            }
          }

          if (becameHost || (isClientHost && room.hostSecrets && !wasSilentGraceRejoin)) {
            safeSend(ws, {
              type: 'PROMOTE_HOST',
              roomCode: room.code,
              sessionSecret,
              gameStarted: true,
              state: room.gameState,
              hostSecrets: room.hostSecrets,
              lobbyRoom: room.lobbyRoom,
              paused: room.paused,
              rejoined: true,
              oldHostName: null,
              newHostToken: token,
              newHostName: name,
            });
            flushPendingHostCommands(room, ws);
            broadcastRoom(
              room,
              {
                type: 'PLAYER_REJOINED',
                token,
                name: matchedPlayer?.name || name,
                avatar: matchedPlayer?.avatar || avatar,
                playerId: matchedPlayer?.id ?? null,
                paused: room.paused,
              },
              token
            );
            return;
          }

          if (isClientHost && wasSilentGraceRejoin) {
            // Host reconnected silently within grace window — zero disruption!
            safeSend(ws, {
              type: 'WS_WELCOME',
              roomCode: room.code,
              sessionSecret,
              role: 'host',
              hostToken: room.hostToken,
              gameStarted: true,
              state: room.gameState,
              lobbyRoom: room.lobbyRoom,
              paused: room.paused,
              rejoined: false,
            });
            flushPendingHostCommands(room, ws);
            return;
          }

          // Non-host rejoining active match -> send viewer-sanitized state (never expose opponent hands or tokens!)
          safeSend(ws, {
            type: 'WS_WELCOME',
            roomCode: room.code,
            sessionSecret,
            role: 'client',
            hostToken: room.hostToken,
            gameStarted: true,
            state: sanitizeGameStateForViewer(room.gameState, token),
            lobbyRoom: sanitizeLobbyForViewer(room.lobbyRoom, token),
            paused: room.paused,
            rejoined: !wasSilentGraceRejoin,
          });

          if (!wasSilentGraceRejoin) {
            const hostClient = room.clients.get(room.hostToken);
            if (hostClient && hostClient.connected) {
              safeSend(hostClient.ws, {
                type: 'PLAYER_REJOINED',
                token,
                name: matchedPlayer?.name || name,
                avatar: matchedPlayer?.avatar || avatar,
                playerId: matchedPlayer?.id ?? null,
                paused: room.paused,
              });
            }
            broadcastRoom(
              room,
              {
                type: 'PAUSE_UPDATE',
                paused: room.paused,
                notice: `🎉 ${matchedPlayer?.name || name} đã quay lại bàn đấu!`,
              },
              token
            );
          }
          return;
        }

        // Lobby join
        safeSend(ws, {
          type: 'WS_WELCOME',
          roomCode: room.code,
          sessionSecret,
          role: isClientHost ? 'host' : 'client',
          hostToken: room.hostToken,
          gameStarted: false,
          lobbyRoom: isClientHost ? room.lobbyRoom : sanitizeLobbyForViewer(room.lobbyRoom, token),
          paused: null,
          rejoined: false,
        });

        if (isClientHost) {
          flushPendingHostCommands(room, ws);
        } else if (!wasSilentGraceRejoin) {
          const hostClient = room.clients.get(room.hostToken);
          if (hostClient && hostClient.connected) {
            safeSend(hostClient.ws, {
              type: 'RELAY',
              sender: token,
              payload: { cmd: 'JOIN_LOBBY', clientToken: token, _verifiedToken: token, name, avatar },
            });
          }
        }
        return;
      }

      // Remaining messages require joined room
      if (!meta.roomCode || !meta.token) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      room.lastActivityAt = Date.now();

      if (msg.type === 'SYNC_REQ') {
        if (room.gameStarted && room.gameState) {
          const reqSeq = typeof msg.lastSeq === 'number' ? msg.lastSeq : -1;
          if (room.lastStateSeq > reqSeq) {
            if (meta.token === room.hostToken) {
              safeSend(ws, { type: 'STATE', state: room.gameState, alert: null });
            } else {
              sendSanitizedStateToClient(ws, room.gameState, meta.token, null);
            }
          }
        } else if (!room.gameStarted && room.lobbyRoom && meta.token !== room.hostToken) {
          safeSend(ws, { type: 'LOBBY_UPDATE', room: sanitizeLobbyForViewer(room.lobbyRoom, meta.token) });
        }
        return;
      }

      if (msg.type === 'CMD_ACK') {
        if (meta.token !== room.hostToken || !msg.targetToken) return;
        const targetClient = room.clients.get(msg.targetToken);
        if (targetClient && targetClient.ws) {
          safeSend(targetClient.ws, { type: 'CMD_ACK', cmdId: msg.cmdId || null });
        }
        return;
      }

      if (msg.type === 'HOST_SYNC') {
        if (meta.token !== room.hostToken) return;
        const incomingSeq = (msg.state && typeof msg.state.stateSeq === 'number') ? msg.state.stateSeq : null;
        const sameEpoch = !!(msg.state && room.gameState && msg.state.matchEpoch === room.gameState.matchEpoch);
        if (sameEpoch && incomingSeq !== null && incomingSeq <= room.lastStateSeq && !msg.alert) {
          if (msg.hostSecrets) room.hostSecrets = msg.hostSecrets;
          return;
        }

        const prevNopeAnimId = room.gameState?.pendingNope?.animId ?? null;
        const nextNopeAnimId = msg.state?.pendingNope?.animId ?? null;
        const isCriticalTransition = Boolean(
          msg.alert ||
          !sameEpoch ||
          room.clients.size <= 12 ||
          prevNopeAnimId !== nextNopeAnimId ||
          Boolean(msg.state?.winner) ||
          Boolean(msg.state?.waitingInsert) !== Boolean(room.gameState?.waitingInsert) ||
          Boolean(msg.state?.paused?.active) !== Boolean(room.gameState?.paused?.active)
        );

        room.gameStarted = true;
        room.gameState = msg.state;
        room.lastStateSeq = incomingSeq !== null ? incomingSeq : (room.lastStateSeq + 1);
        room.cachedStateJson = null;

        if (msg.hostSecrets) {
          room.hostSecrets = msg.hostSecrets;
        }
        if (msg.state && typeof msg.state.paused !== 'undefined') {
          room.paused = msg.state.paused || null;
        }
        if (msg.state && msg.state.winner) {
          room.paused = null;
        }

        // Update server-side pendingNope watchdog deadline so lagging hosts never wedge the room
        if (msg.state?.pendingNope && !(room.paused && room.paused.active)) {
          const animId = Number(msg.state.pendingNope.animId || 0);
          if (animId !== room.nopeWatchdogAnimId) {
            const remMs = Math.max(1500, Math.min(10000, Number(msg.state.pendingNope.remainingMs) || 5000));
            room.nopeWatchdogAnimId = animId;
            room.nopeWatchdogDeadlineAt = Date.now() + remMs + 2500;
            room.nopeWatchdogNudgedAt = 0;
          }
        } else {
          room.nopeWatchdogAnimId = null;
          room.nopeWatchdogDeadlineAt = 0;
          room.nopeWatchdogNudgedAt = 0;
        }

        if (msg.alert) {
          room.pendingBroadcastAlert = msg.alert;
        }

        if (isCriticalTransition) {
          if (room.syncFlushTimer) {
            clearTimeout(room.syncFlushTimer);
            room.syncFlushTimer = null;
          }
          const alertToSend = room.pendingBroadcastAlert || msg.alert || null;
          room.pendingBroadcastAlert = null;
          broadcastSanitizedStateToClients(room, room.gameState, alertToSend, meta.token, true);
        } else if (!room.syncFlushTimer) {
          // Micro-coalesce burst non-critical frames in 13–200 player rooms to eliminate CPU spikes
          room.syncFlushTimer = setTimeout(() => {
            room.syncFlushTimer = null;
            if (!room.gameState) return;
            const alertToSend = room.pendingBroadcastAlert;
            room.pendingBroadcastAlert = null;
            broadcastSanitizedStateToClients(room, room.gameState, alertToSend, room.hostToken, false);
          }, 35);
        }
        return;
      }

      if (msg.type === 'HOST_LOBBY') {
        if (meta.token !== room.hostToken) return;
        room.lobbyRoom = msg.room;
        if (!msg.keepGameStarted) {
          room.gameStarted = false;
        }
        if (room.clients.size <= 12) {
          if (room.lobbyFlushTimer) {
            clearTimeout(room.lobbyFlushTimer);
            room.lobbyFlushTimer = null;
          }
          broadcastSanitizedLobby(room, meta.token, false);
        } else if (!room.lobbyFlushTimer) {
          room.lobbyFlushTimer = setTimeout(() => {
            room.lobbyFlushTimer = null;
            if (!room.lobbyRoom) return;
            broadcastSanitizedLobby(room, room.hostToken, true);
          }, 60);
        }
        return;
      }

      if (msg.type === 'SET_PAUSE') {
        if (meta.token !== room.hostToken) return;
        room.paused = msg.paused || null;
        if (room.gameState) {
          room.gameState.paused = room.paused;
        }
        broadcastRoom(room, {
          type: 'PAUSE_UPDATE',
          paused: room.paused,
          notice: msg.notice || null,
        });
        return;
      }

      if (msg.type === 'EXPLICIT_LEAVE') {
        removeSocketFromVoice(ws, meta);
        const leaveCode = meta.roomCode;
        const leaveToken = meta.token;
        meta.roomCode = null;
        meta.token = null;
        const targetRoom = rooms.get(leaveCode);
        if (targetRoom) {
          handleClientDeparture(targetRoom, leaveToken, true);
        }
        return;
      }

      if (msg.type === 'RELAY') {
        const payload = msg.payload;
        if (!payload || typeof payload !== 'object') return;
        const isSenderHost = meta.token === room.hostToken;
        const senderClient = room.clients.get(meta.token);

        // Targeted rejection — STRICTLY host-only!
        if (payload.type === 'JOIN_REJECTED' && payload.targetToken) {
          if (!isSenderHost) return;
          const target = room.clients.get(payload.targetToken);
          if (target && target.ws) {
            safeSend(target.ws, { type: 'RELAY', sender: meta.token, payload });
          }
          return;
        }

        // Host-only game broadcast events (prevent clients from spoofing ticks or closing room)
        if (
          payload.type === 'BOT_THINK' ||
          payload.type === 'NOPE_TICK' ||
          payload.type === 'EMERGENCY_TICK' ||
          payload.type === 'CLOSE_ROOM'
        ) {
          if (!isSenderHost) return;
          const droppable = payload.type !== 'CLOSE_ROOM';
          broadcastRoom(room, { type: 'RELAY', sender: meta.token, payload }, meta.token, droppable);
          return;
        }

        // Social events (CHAT, EMOJI) — stamp server-verified sender identity & clamp text length
        if (payload.type === 'CHAT' || payload.type === 'EMOJI') {
          const verifiedPlayer = (room.gameStarted && room.gameState && Array.isArray(room.gameState.players))
            ? room.gameState.players.find((p: any) => p && p.clientToken === meta.token)
            : null;
          const safeName = sanitizePlayerName(verifiedPlayer?.name || senderClient?.name, 'Người chơi');
          const safeAvatar = sanitizeAvatar(verifiedPlayer?.avatar || senderClient?.avatar, '😺');
          const sanitizedSocial = {
            ...payload,
            senderName: safeName,
            senderAvatar: safeAvatar,
            avatar: safeAvatar,
            senderId: verifiedPlayer ? verifiedPlayer.id : payload.senderId,
            text: typeof payload.text === 'string' ? payload.text.slice(0, 220) : undefined,
            emoji: typeof payload.emoji === 'string' ? payload.emoji.slice(0, 12) : undefined,
          };
          broadcastRoom(room, { type: 'RELAY', sender: meta.token, payload: sanitizedSocial }, meta.token);
          return;
        }

        // Commands from clients -> verify identity & route to current Host only
        if (payload.cmd) {
          if (payload.cmd === 'RESTART' && !isSenderHost) return;

          const verifiedPayload: any = { ...payload, _verifiedToken: meta.token };
          if (
            payload.cmd === 'JOIN_LOBBY' ||
            payload.cmd === 'UPDATE_PROFILE' ||
            payload.cmd === 'LEAVE_LOBBY'
          ) {
            verifiedPayload.clientToken = meta.token;
            if (payload.name !== undefined) verifiedPayload.name = sanitizePlayerName(payload.name, 'Người chơi');
            if (payload.avatar !== undefined) verifiedPayload.avatar = sanitizeAvatar(payload.avatar, '😺');
          } else if (!isSenderHost && room.gameStarted && room.gameState && Array.isArray(room.gameState.players)) {
            const ownerPlayer = room.gameState.players.find((p: any) => p && p.clientToken === meta.token);
            if (!ownerPlayer) return;
            const ownerId = Number(ownerPlayer.id);
            const actorFields = ['playerId', 'senderId', 'stealerId', 'saverId'];
            for (const field of actorFields) {
              if (verifiedPayload[field] !== undefined && verifiedPayload[field] !== null && Number(verifiedPayload[field]) !== ownerId) {
                // Reject spoofed commands attempting to act on behalf of another player
                return;
              }
            }
            if (verifiedPayload.cmd === 'FAVOR_GIVE') {
              if (verifiedPayload.victimId !== undefined && verifiedPayload.victimId !== null && Number(verifiedPayload.victimId) !== ownerId) {
                return;
              }
              verifiedPayload.victimId = ownerId;
            } else if (verifiedPayload.cmd === 'STEAL_PICK') {
              verifiedPayload.stealerId = ownerId;
            } else if (verifiedPayload.cmd === 'COOP_RESCUE_DEFUSE') {
              verifiedPayload.saverId = ownerId;
            } else if (verifiedPayload.cmd === 'TEAM_PING' || verifiedPayload.cmd === 'SUPPORT_TRANSFER') {
              verifiedPayload.senderId = ownerId;
            } else {
              verifiedPayload.playerId = ownerId;
            }
          }

          const hostClient = room.clients.get(room.hostToken);
          if (hostClient && hostClient.connected && hostClient.ws && hostClient.ws.readyState === WebSocket.OPEN) {
            safeSend(hostClient.ws, { type: 'RELAY', sender: meta.token, payload: verifiedPayload });
          } else {
            if (room.pendingHostCommands.length >= 64) {
              room.pendingHostCommands.shift();
            }
            room.pendingHostCommands.push({
              sender: meta.token,
              payload: verifiedPayload,
              queuedAt: Date.now(),
            });
          }
          return;
        }
      }
    });

    ws.on('close', () => {
      const meta = socketMetaMap.get(ws);
      if (!meta) return;
      removeSocketFromVoice(ws, meta);
      if (meta.tournamentCode && meta.tournamentToken) {
        const tRoom = tournamentCoordinator.getRoom(meta.tournamentCode);
        if (tRoom && tRoom.sockets.get(meta.tournamentToken) === ws) {
          tournamentCoordinator.handleDisconnect(meta.tournamentCode, meta.tournamentToken, false);
        }
      }
      if (!meta.roomCode || !meta.token) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const client = room.clients.get(meta.token);
      if (client && client.ws === ws) {
        handleClientDeparture(room, meta.token, false);
      }
    });
  });

  // Anti-stuck server watchdog: auto-nudge Host if pendingNope stays wedged past its timer (e.g. mobile background throttle / lag)
  const nopeWatchdogInterval = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      if (
        !room.gameStarted ||
        !room.gameState ||
        !room.gameState.pendingNope ||
        (room.paused && room.paused.active) ||
        room.nopeWatchdogDeadlineAt <= 0
      ) {
        continue;
      }
      if (now >= room.nopeWatchdogDeadlineAt && now - room.nopeWatchdogNudgedAt >= 2500) {
        room.nopeWatchdogNudgedAt = now;
        const hostClient = room.clients.get(room.hostToken);
        if (hostClient && hostClient.connected && hostClient.ws && hostClient.ws.readyState === WebSocket.OPEN) {
          safeSend(hostClient.ws, {
            type: 'RELAY',
            sender: room.hostToken,
            payload: {
              cmd: 'FORCE_RESOLVE_NOPE',
              animId: room.nopeWatchdogAnimId,
              fromWatchdog: true,
              _verifiedToken: room.hostToken,
            },
          });
        }
      }
    }
  }, 2000);

  // Resilient mobile-friendly heartbeat: 15s interval with 2-strike tolerance (~30-45s)
  const heartbeatInterval = setInterval(() => {
    const now = Date.now();
    pruneRateLimitBuckets();
    wss.clients.forEach((ws) => {
      const meta = socketMetaMap.get(ws);
      if (!meta) return;
      if (!meta.isAlive) {
        meta.missedPongs = (meta.missedPongs || 0) + 1;
        if (meta.missedPongs >= 2) {
          try { ws.terminate(); } catch {}
          return;
        }
      }
      meta.isAlive = false;
      try { ws.ping(); } catch {}
    });

    // Clean up empty rooms older than 30 minutes
    for (const [code, room] of rooms.entries()) {
      if (room.emptySince && now - room.emptySince > 30 * 60 * 1000) {
        clearRoomTimers(room);
        for (const c of room.clients.values()) clearClientTimers(c);
        rooms.delete(code);
      } else if (now - room.lastActivityAt > 3 * 60 * 60 * 1000) {
        clearRoomTimers(room);
        for (const c of room.clients.values()) clearClientTimers(c);
        rooms.delete(code);
      }
    }
  }, 15000);

  const tournamentTickInterval = setInterval(() => {
    tournamentCoordinator.tickAll(Date.now());
    pruneEndedTournamentVoiceScopes();
  }, 200);

  httpServer.on('close', () => {
    clearInterval(nopeWatchdogInterval);
    clearInterval(heartbeatInterval);
    clearInterval(tournamentTickInterval);
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`MÈO NỔ server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
