// Headless Authoritative Multi-Table Card Engine for Mèo Nổ Tournament Mode (Node v22 Native TypeScript)
// Strictly uses erasable TypeScript syntax (no enums, no parameter properties).

export interface CardMeta {
  vnName: string;
  isCat: boolean;
  isWildCat?: boolean;
  isNow?: boolean;
}

export const CARD_META: Record<string, CardMeta> = {
  DEFUSE: { vnName: 'GỠ BOM', isCat: false },
  NOPE: { vnName: 'KHÔNG! (NOPE)', isCat: false },
  ATTACK: { vnName: 'TẤN CÔNG 2X', isCat: false },
  SKIP: { vnName: 'BỎ LƯỢT', isCat: false },
  FAVOR: { vnName: 'XIN XỎ', isCat: false },
  SHUFFLE: { vnName: 'XÀO BÀI', isCat: false },
  SEE: { vnName: 'XEM TƯƠNG LAI 3X', isCat: false },
  CAT_BEARD: { vnName: 'MÈO RÂU', isCat: true },
  CAT_TACO: { vnName: 'MÈO TACO', isCat: true },
  CAT_RAINBOW: { vnName: 'MÈO CẦU VỒNG', isCat: true },
  CAT_POTATO: { vnName: 'MÈO KHOAI TÂY', isCat: true },
  CAT_MELON: { vnName: 'MÈO DƯA HẤU', isCat: true },
  BOMB: { vnName: 'MÈO NỔ!', isCat: false },
  DEVILCAT: { vnName: 'QUỶ MÈO NỔ!', isCat: false },
  IMPLODING_BOMB: { vnName: 'MÈO NỔ XÁM', isCat: false },
  IMPLODING_BOMB_FACEUP: { vnName: 'MÈO NỔ XÁM', isCat: false },
  REVERSE: { vnName: 'ĐẢO CHIỀU', isCat: false },
  DRAW_BOTTOM: { vnName: 'RÚT ĐÁY', isCat: false },
  FERAL_CAT: { vnName: 'MÈO HOANG', isCat: true, isWildCat: true },
  ALTER_3X: { vnName: 'SỬA TƯƠNG LAI 3X', isCat: false },
  TARGET_ATTACK: { vnName: 'TẤN CÔNG CHỈ ĐỊNH', isCat: false },
  STREAKING_KITTEN: { vnName: 'MÈO CHẠY RÔNG', isCat: false },
  SUPER_SKIP: { vnName: 'SIÊU BỎ LƯỢT', isCat: false },
  SEE_5X: { vnName: 'XEM TƯƠNG LAI 5X', isCat: false },
  ALTER_5X: { vnName: 'SỬA TƯƠNG LAI 5X', isCat: false },
  SWAP_TOP_BOTTOM: { vnName: 'TRÁO ĐẦU ĐUÔI', isCat: false },
  GARBAGE_COLLECTION: { vnName: 'THU GOM RÁC', isCat: false },
  CATOMIC_BOMB: { vnName: 'BOM NGUYÊN TỬ', isCat: false },
  MARK: { vnName: 'ĐÁNH DẤU', isCat: false },
  CURSE_CAT_BUTT: { vnName: 'MÔNG MÈO (MÙ BÀI)', isCat: false },
  BARKING_KITTEN: { vnName: 'MÈO SỦA (WOOF!)', isCat: false },
  TOWER_OF_POWER: { vnName: 'THÁP QUYỀN LỰC', isCat: false },
  PERSONAL_ATTACK: { vnName: 'TỰ TẤN CÔNG 3X', isCat: false },
  ILL_TAKE_THAT: { vnName: 'CỦA TAO NHÉ!', isCat: false },
  SHARE_FUTURE: { vnName: 'CHIA SẺ TƯƠNG LAI', isCat: false },
  BURY: { vnName: 'CHÔN GIẤU', isCat: false },
  POTLUCK: { vnName: 'GÓP GẠO', isCat: false },
  ZOMBIE_KITTEN: { vnName: 'MÈO ZOMBIE', isCat: false },
  ATTACK_DEAD: { vnName: 'TẤN CÔNG VONG HỒN', isCat: false },
  CLAIRVOYANCE: { vnName: 'THẤU THỊ WIFI', isCat: false },
  FEED_DEAD: { vnName: 'CÚNG CÔ HỒN', isCat: false },
  GRAVE_ROBBER: { vnName: 'KẺ ĐÀO MỘ', isCat: false },
  ARMAGEDDON: { vnName: 'NGÀY TẬN THẾ', isCat: false },
  RAISING_HECK: { vnName: 'TRIỆU HỒI ĐỊA NGỤC', isCat: false },
  REVEAL_FUTURE: { vnName: 'CÔNG KHAI TƯƠNG LAI', isCat: false },
  GODCAT: { vnName: 'THẦN MÈO (GODCAT)', isCat: true, isWildCat: true },
  CLONE: { vnName: 'NHÂN BẢN (CLONE)', isCat: false },
  DIG_DEEPER: { vnName: 'ĐÀO SÂU', isCat: false },
  AMATEUR_ARCHAEOLOGY: { vnName: 'KHẢO CỔ NGHIỆP DƯ', isCat: false },
  CREEPY_PEEKY: { vnName: 'NHÌN TRỘM BÀI', isCat: false },
  SEE_1X: { vnName: 'XEM TƯƠNG LAI 1X', isCat: false },
  TRIPLE_SLAP: { vnName: 'TÁT LIÊN HOÀN 3X', isCat: false },
  COIN_TOSS: { vnName: 'TUNG ĐỒNG XU', isCat: false },
  ANTI_SHUFFLE_NOW: { vnName: 'NGÔ PHA LÊ (CHẶN XÀO ⚡ NOW)', isCat: false, isNow: true },
  ANTI_SHUFFLE_ROLLCALL: { vnName: 'ĐIỂM DANH MÈO NỔ', isCat: false },
  STEAL_A_CARD: { vnName: 'TRỘM BÀI (STEAL)', isCat: false },
  ANNOY: { vnName: 'QUẤY RỐI (KHÓA BÀI)', isCat: false },
  FLIP_FLOP: { vnName: 'LẬT NGƯỢC BỘ BÀI', isCat: false },
  SLAP_1X: { vnName: 'TÁT 1 CÁI (SLAP 1X)', isCat: false },
  DISCARD_FORCE: { vnName: 'ÉP BỎ BÀI (DISCARD)', isCat: false },
  SEARCH: { vnName: 'TÌM KIẾM (SEARCH 5X)', isCat: false },
  TIMEBOMB_KITTEN: { vnName: 'MÈO BOM HẸN GIỜ', isCat: false },
  TIMEBOMB_DEFUSE: { vnName: 'GỠ BOM HẸN GIỜ ⚡ NOW', isCat: false, isNow: true },
  ALTER_2X_NOW: { vnName: 'SỬA TƯƠNG LAI 2X ⚡ NOW', isCat: false, isNow: true },
  CHARITY_CASE: { vnName: 'LÒNG TỐT HAO TÀI', isCat: false },
};

const ALLOWED_GODCAT_MORPH_KEYS = new Set<string>([
  'ATTACK', 'SKIP', 'FAVOR', 'SHUFFLE', 'SEE', 'REVERSE', 'DRAW_BOTTOM',
  'ALTER_3X', 'TARGET_ATTACK', 'SUPER_SKIP', 'SEE_5X', 'ALTER_5X',
  'SWAP_TOP_BOTTOM', 'GARBAGE_COLLECTION', 'CATOMIC_BOMB', 'MARK',
  'CURSE_CAT_BUTT', 'TOWER_OF_POWER', 'PERSONAL_ATTACK', 'ILL_TAKE_THAT',
  'SHARE_FUTURE', 'BURY', 'POTLUCK', 'ATTACK_DEAD', 'CLAIRVOYANCE',
  'FEED_DEAD', 'GRAVE_ROBBER', 'ARMAGEDDON', 'RAISING_HECK',
  'REVEAL_FUTURE', 'DIG_DEEPER', 'AMATEUR_ARCHAEOLOGY', 'CREEPY_PEEKY',
  'SEE_1X', 'TRIPLE_SLAP', 'COIN_TOSS', 'ANTI_SHUFFLE_ROLLCALL',
  'STEAL_A_CARD', 'ANNOY', 'FLIP_FLOP', 'SLAP_1X', 'DISCARD_FORCE',
  'SEARCH', 'CHARITY_CASE', 'TIMEBOMB_DEFUSE',
]);

const DEFUSE_CAPABLE_KEYS = ['DEFUSE', 'TIMEBOMB_DEFUSE', 'ZOMBIE_KITTEN', 'GODCAT'];

export interface TableParticipantSeed {
  token: string;
  name: string;
  avatar: string;
  isBot: boolean;
  startMinusOneCard?: boolean;
}

export interface AnnoyLock {
  cardKey: string;
  turnsLeft: number;
}

export interface TablePlayer {
  id: number;
  clientToken: string;
  name: string;
  avatar: string;
  isBot: boolean;
  disconnected: boolean;
  tempBotTakeover: boolean;
  alive: boolean;
  hand: string[];
  thinking: boolean;
  hasCrown: boolean;
  crownStash: string[];
  cursed: boolean;
  blindCardsCount: number;
  takeThatFrom: number | null;
  markedCard: string | null;
  barkingFaceUp: boolean;
  timebombTurnsLeft: number;
  timebombFresh: boolean;
  annoyedLocks: AnnoyLock[];
  eliminatedAtSeq: number | null;
  consecutiveTimeouts: number;
}

export interface TableEvent {
  type:
    | 'NOPE'
    | 'DEFUSE'
    | 'BOMB_HIT'
    | 'BOMB_PLANTED'
    | 'ELIMINATED'
    | 'ATTACK_STACK_SURVIVED'
    | 'TURN_ADVANCED'
    | 'WINNER';
  tableIndex: number;
  actorToken?: string | null;
  actorName?: string | null;
  targetToken?: string | null;
  targetName?: string | null;
  cardKey?: string | null;
  stackedTurns?: number;
  detail: string;
}

export interface TableBotMemory {
  knownTopByBot: Record<number, { cards: string[]; topIsBomb: boolean; safePrefix: number }>;
  publicTopCards: string[];
  publicTopIsBomb: boolean;
  publicSafePrefix: number;
}

export interface PendingActionData {
  playerId: number;
  actionType: string;
  cardKey: string;
  cardName: string;
  targetId: number | null;
  demandedCardKey: string | null;
}

export interface TableEngine {
  tableId: string;
  tableIndex: number;
  tableLabel: string;
  round: number;
  isFinals: boolean;
  spectatorCount?: number;
  matchEpoch: number;
  stateSeq: number;
  deck: string[];
  towerStashPool: string[];
  players: TablePlayer[];
  discardPile: string[];
  currentTurn: number;
  recentTurnIds: number[];
  direction: number;
  coneHolder: number | null;
  turnsToTake: number;
  isBeenAttacked: boolean;
  lastPlayedCard: string | null;
  lastActionCard: string | null;
  antiShuffleBanForPlayerId: number | null;
  lastSlapActive: boolean;
  implodingFaceUpPos: number;
  topIsFaceUpImploding: boolean;
  centerLog: string;
  pendingNope: any;
  pendingActionData: PendingActionData | null;
  waitingInsert: any;
  waitingAlter: any;
  waitingFavor: any;
  waitingStealPick: any;
  waitingDiscardPick: any;
  waitingSpecialDecision: any;
  waitingMassContribute: any;
  waitingSearch: any;
  waitingCharityDraws: any;
  sharedFutureView: any;
  privatePeekView: any;
  winner: { name: string; avatar: string; token: string; customHeadline?: string } | null;
  eliminatedOrder: string[];
  victimAlerts: any[];
  boomTriggerCount: number;
  fxTrigger: any;
  drawAnimTrigger: any;
  nextEventId: number;
  paused: { active: boolean; reason?: string } | null;
  turnTimerEnabled: boolean;
  turnTimerSec: number;
  suddenDeathEnabled: boolean;
  suddenDeathThresholdTurns: number;
  suddenDeathActive: boolean;
  turnDeadlineAt: number | null;
  totalTurnsPlayed: number;
  totalNopesPlayed: number;
  peakAttackTurns: number;
  attackSurvivorRecorded: boolean;
  nextBotThinkAt: number;
  pendingAdvanceTimeoutAt: number | null;
  pendingAdvanceAction: 'ADVANCE' | 'FINISH_STEP' | null;
  botMemory: TableBotMemory;
  skipNopeVotes: Set<number>;
  dirty: boolean;
  events: TableEvent[];
}

export interface TournamentDeckExpansions {
  imp: boolean;
  str: boolean;
  bar: boolean;
  bonus: boolean;
}

export interface TournamentDeckConfig {
  deckSizeMode: 'compact' | 'full' | 'custom';
  customDeckCount: number;
  expansions: TournamentDeckExpansions;
  customCardCounts: Record<string, number> | null;
}

export const MAX_TOURNAMENT_DECK_CARDS = 2000;

export function sanitizeTournamentDeckConfig(raw: any): TournamentDeckConfig {
  const mode = raw?.deckSizeMode === 'compact' || raw?.deckSizeMode === 'custom' ? raw.deckSizeMode : 'full';
  const rawCount = Math.round(Number(raw?.customDeckCount) || 80);
  const customDeckCount = Math.max(20, Math.min(MAX_TOURNAMENT_DECK_CARDS, rawCount));
  const expRaw = raw?.expansions && typeof raw.expansions === 'object' ? raw.expansions : {};
  const expansions: TournamentDeckExpansions = {
    imp: expRaw.imp !== undefined ? !!expRaw.imp : true,
    str: expRaw.str !== undefined ? !!expRaw.str : true,
    bar: expRaw.bar !== undefined ? !!expRaw.bar : true,
    bonus: expRaw.bonus !== undefined ? !!expRaw.bonus : true,
  };

  let customCardCounts: Record<string, number> | null = null;
  if (raw?.customCardCounts && typeof raw.customCardCounts === 'object') {
    const cleanMap: Record<string, number> = {};
    let runningTotal = 0;
    for (const [k, v] of Object.entries(raw.customCardCounts)) {
      if (!CARD_META[k] || k === 'DEVILCAT' || k === 'IMPLODING_BOMB_FACEUP') continue;
      const qty = Math.max(0, Math.min(MAX_TOURNAMENT_DECK_CARDS, Math.floor(Number(v) || 0)));
      if (qty > 0 && runningTotal < MAX_TOURNAMENT_DECK_CARDS) {
        const allow = Math.min(qty, MAX_TOURNAMENT_DECK_CARDS - runningTotal);
        cleanMap[k] = allow;
        runningTotal += allow;
      } else {
        cleanMap[k] = 0;
      }
    }
    if (runningTotal > 0) {
      customCardCounts = cleanMap;
    }
  }

  return {
    deckSizeMode: mode,
    customDeckCount,
    expansions,
    customCardCounts,
  };
}

export interface CreateTableOptions {
  tableId: string;
  tableIndex: number;
  tableLabel: string;
  round: number;
  isFinals: boolean;
  seats: TableParticipantSeed[];
  turnTimerEnabled: boolean;
  turnTimerSec: number;
  suddenDeathEnabled: boolean;
  suddenDeathThresholdTurns: number;
  deckConfig?: TournamentDeckConfig;
}

export function isBombLikeKey(k: string | undefined | null): boolean {
  if (!k) return false;
  return k === 'BOMB' || k === 'DEVILCAT' || k === 'TIMEBOMB_KITTEN' || k.includes('IMPLODING_BOMB');
}

function shuffleArray<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function computeTableTargetDeckCount(mode: 'compact' | 'full' | 'custom', customCount: number, totalPlayers: number): number {
  const n = Math.max(1, totalPlayers);
  if (mode === 'custom') return Math.max(20, Math.min(MAX_TOURNAMENT_DECK_CARDS, customCount));
  if (mode === 'full') return Math.min(MAX_TOURNAMENT_DECK_CARDS, Math.max(42, 34 + n * 8));
  return Math.min(MAX_TOURNAMENT_DECK_CARDS, Math.max(24, 18 + n * 4));
}

function getBaseActionWeightsForTable(exp: TournamentDeckExpansions, richPool: boolean): Record<string, number> {
  const w: Record<string, number> = {
    NOPE: richPool ? 9 : 5,
    ATTACK: richPool ? 7 : 4,
    SKIP: richPool ? 7 : 4,
    FAVOR: richPool ? 6 : 4,
    SHUFFLE: richPool ? 6 : 4,
    SEE: richPool ? 7 : 5,
    CAT_TACO: richPool ? 6 : 4,
    CAT_RAINBOW: richPool ? 6 : 4,
    CAT_POTATO: richPool ? 6 : 4,
    CAT_BEARD: richPool ? 6 : 4,
    CAT_MELON: richPool ? 6 : 4,
  };
  if (exp.imp) {
    w.REVERSE = richPool ? 6 : 4;
    w.DRAW_BOTTOM = richPool ? 6 : 4;
    w.FERAL_CAT = richPool ? 6 : 4;
    w.ALTER_3X = (w.ALTER_3X || 0) + (richPool ? 6 : 4);
    w.TARGET_ATTACK = richPool ? 5 : 3;
  }
  if (exp.str) {
    w.STREAKING_KITTEN = richPool ? 2 : 1;
    w.SUPER_SKIP = (w.SUPER_SKIP || 0) + (richPool ? 2 : 1);
    w.SEE_5X = richPool ? 2 : 1;
    w.ALTER_5X = richPool ? 2 : 1;
    w.GARBAGE_COLLECTION = richPool ? 2 : 1;
    w.CATOMIC_BOMB = richPool ? 2 : 1;
    w.SWAP_TOP_BOTTOM = richPool ? 4 : 3;
    w.MARK = richPool ? 4 : 3;
    w.CURSE_CAT_BUTT = richPool ? 3 : 2;
  }
  if (exp.bar) {
    w.BARKING_KITTEN = 2;
    w.PERSONAL_ATTACK = richPool ? 6 : 4;
    w.ILL_TAKE_THAT = richPool ? 6 : 4;
    w.SHARE_FUTURE = richPool ? 4 : 2;
    w.ALTER_3X = (w.ALTER_3X || 0) + (richPool ? 3 : 2);
    w.BURY = richPool ? 3 : 2;
    w.POTLUCK = richPool ? 3 : 2;
    w.SUPER_SKIP = (w.SUPER_SKIP || 0) + 1;
  }
  if (exp.bonus) {
    w.ARMAGEDDON = richPool ? 4 : 3;
    w.CLONE = richPool ? 4 : 3;
    w.DIG_DEEPER = richPool ? 5 : 4;
    w.ATTACK_DEAD = richPool ? 4 : 3;
    w.CLAIRVOYANCE = richPool ? 3 : 2;
    w.FEED_DEAD = richPool ? 3 : 2;
    w.GRAVE_ROBBER = richPool ? 2 : 1;
    w.RAISING_HECK = richPool ? 3 : 2;
    w.REVEAL_FUTURE = richPool ? 4 : 3;
    w.AMATEUR_ARCHAEOLOGY = richPool ? 3 : 2;
    w.CREEPY_PEEKY = richPool ? 3 : 2;
    w.SEE_1X = richPool ? 4 : 2;
    w.TRIPLE_SLAP = richPool ? 2 : 1;
    w.ANTI_SHUFFLE_NOW = richPool ? 3 : 2;
    w.ANTI_SHUFFLE_ROLLCALL = richPool ? 2 : 1;
    w.STEAL_A_CARD = richPool ? 3 : 2;
    w.ANNOY = richPool ? 3 : 2;
    w.FLIP_FLOP = richPool ? 3 : 2;
    w.SLAP_1X = richPool ? 4 : 3;
    w.DISCARD_FORCE = richPool ? 3 : 2;
    w.SEARCH = richPool ? 3 : 2;
    w.ALTER_2X_NOW = richPool ? 3 : 2;
    w.CHARITY_CASE = richPool ? 3 : 2;
  }
  return w;
}

export function createTableEngine(opts: CreateTableOptions): TableEngine {
  const totalPlayers = opts.seats.length;
  const deckCfg = sanitizeTournamentDeckConfig(opts.deckConfig || {});
  const exp = deckCfg.expansions;
  const targetDeckCount = computeTableTargetDeckCount(deckCfg.deckSizeMode, deckCfg.customDeckCount, totalPlayers);
  const isRichPool = deckCfg.deckSizeMode === 'full' || (deckCfg.deckSizeMode === 'custom' && targetDeckCount >= 75);

  const playerHands: string[][] = opts.seats.map(() => ['DEFUSE']);
  let towerStashPool: string[] = [];
  let deck: string[] = [];

  if (deckCfg.customCardCounts) {
    const customMap = deckCfg.customCardCounts;
    const drawPoolWithoutStartDefuse: string[] = [];
    const defuseReserve: string[] = [];
    const mandatoryBombs: string[] = [];
    let extraTower = false;
    let coinTossBudget = 0;

    for (const [k, rawQty] of Object.entries(customMap)) {
      if (!CARD_META[k] || k === 'DEVILCAT' || k === 'IMPLODING_BOMB_FACEUP') continue;
      const qty = Math.max(0, Math.min(MAX_TOURNAMENT_DECK_CARDS, Math.floor(Number(rawQty) || 0)));
      if (qty <= 0) continue;
      if (k === 'BOMB' || k === 'IMPLODING_BOMB' || k === 'TIMEBOMB_KITTEN') {
        for (let i = 0; i < qty; i++) mandatoryBombs.push(k);
      } else if (k === 'TOWER_OF_POWER') {
        extraTower = true;
        for (let i = 0; i < qty; i++) drawPoolWithoutStartDefuse.push(k);
      } else if (k === 'COIN_TOSS') {
        coinTossBudget += qty;
      } else if (k === 'DEFUSE') {
        for (let i = 0; i < qty; i++) defuseReserve.push(k);
      } else {
        for (let i = 0; i < qty; i++) drawPoolWithoutStartDefuse.push(k);
      }
    }

    shuffleArray(drawPoolWithoutStartDefuse);
    const reserveForDeck = Math.min(12, Math.floor(drawPoolWithoutStartDefuse.length * 0.25));
    const dealableCount = Math.max(0, drawPoolWithoutStartDefuse.length - reserveForDeck);
    const cardsPerPlayer = Math.max(0, Math.min(7, Math.floor(dealableCount / Math.max(1, totalPlayers))));

    opts.seats.forEach((s, idx) => {
      const targetHand = s.startMinusOneCard ? Math.max(0, cardsPerPlayer - 1) : cardsPerPlayer;
      for (let i = 0; i < targetHand && drawPoolWithoutStartDefuse.length > 0; i++) {
        playerHands[idx].push(drawPoolWithoutStartDefuse.pop()!);
      }
      if (!s.startMinusOneCard && coinTossBudget > 0) {
        playerHands[idx].push('COIN_TOSS');
        coinTossBudget--;
      }
    });

    if (extraTower) {
      for (let i = 0; i < 6 && drawPoolWithoutStartDefuse.length > 0; i++) {
        towerStashPool.push(drawPoolWithoutStartDefuse.pop()!);
      }
    }

    deck = [...drawPoolWithoutStartDefuse, ...defuseReserve, ...mandatoryBombs];
    if (deck.length === 0) deck.push('BOMB');
    shuffleArray(deck);
  } else {
    const actionPool: string[] = [];
    const appendRound = (rich: boolean) => {
      const w = getBaseActionWeightsForTable(exp, rich);
      for (const [k, cnt] of Object.entries(w)) {
        for (let i = 0; i < cnt; i++) actionPool.push(k);
      }
    };
    appendRound(isRichPool);

    const mandatoryDeckCards: string[] = [];
    if (exp.bar) mandatoryDeckCards.push('TOWER_OF_POWER');

    const extraDefuses = Math.min(40, Math.max(1, Math.round(targetDeckCount / 45)));
    for (let i = 0; i < extraDefuses; i++) mandatoryDeckCards.push('DEFUSE');
    if (exp.bonus) {
      const zCnt = Math.min(25, Math.max(1, Math.round(targetDeckCount / 85)));
      for (let i = 0; i < zCnt; i++) mandatoryDeckCards.push('ZOMBIE_KITTEN');
      const tbDefCnt = Math.min(30, Math.max(1, Math.round(targetDeckCount / 75)));
      for (let i = 0; i < tbDefCnt; i++) mandatoryDeckCards.push('TIMEBOMB_DEFUSE');
      const tbBombCnt = Math.min(25, Math.max(1, Math.round(targetDeckCount / 90)));
      for (let i = 0; i < tbBombCnt; i++) mandatoryDeckCards.push('TIMEBOMB_KITTEN');
    }

    let bombsNeeded = Math.max(1, (totalPlayers - 1) + (exp.str ? 1 : 0));
    if (exp.imp && bombsNeeded >= 1) {
      mandatoryDeckCards.push('IMPLODING_BOMB');
      bombsNeeded--;
    }
    for (let i = 0; i < bombsNeeded; i++) mandatoryDeckCards.push('BOMB');

    const baseHandDeal = 7;
    const actionSlotsNeeded = Math.max(0, Math.min(MAX_TOURNAMENT_DECK_CARDS, targetDeckCount) - mandatoryDeckCards.length);
    const towerReserveCount = exp.bar ? 6 : 0;
    const minPoolNeeded = (totalPlayers * baseHandDeal) + towerReserveCount + actionSlotsNeeded + 8;
    while (actionPool.length < minPoolNeeded) {
      appendRound(false);
    }
    shuffleArray(actionPool);

    opts.seats.forEach((s, idx) => {
      const startCount = s.startMinusOneCard ? 6 : 7;
      for (let i = 0; i < startCount && actionPool.length > 0; i++) {
        playerHands[idx].push(actionPool.pop()!);
      }
      if (!s.startMinusOneCard && exp.bonus) {
        playerHands[idx].push('COIN_TOSS');
      }
    });

    if (exp.bar) {
      for (let i = 0; i < 6 && actionPool.length > 0; i++) {
        towerStashPool.push(actionPool.pop()!);
      }
    }

    deck = actionPool.slice(0, actionSlotsNeeded);
    if (exp.str && deck.length > 0) {
      const hasStr = playerHands.some((h) => h.includes('STREAKING_KITTEN')) || deck.includes('STREAKING_KITTEN') || towerStashPool.includes('STREAKING_KITTEN');
      if (!hasStr) deck[0] = 'STREAKING_KITTEN';
    }
    deck.push(...mandatoryDeckCards);
    shuffleArray(deck);
  }

  const players: TablePlayer[] = opts.seats.map((s, idx) => ({
    id: idx,
    clientToken: s.token,
    name: s.name,
    avatar: s.avatar,
    isBot: !!s.isBot,
    disconnected: false,
    tempBotTakeover: false,
    alive: true,
    hand: playerHands[idx] || ['DEFUSE'],
    thinking: false,
    hasCrown: false,
    crownStash: [],
    cursed: false,
    blindCardsCount: 0,
    takeThatFrom: null,
    markedCard: null,
    barkingFaceUp: false,
    timebombTurnsLeft: 0,
    timebombFresh: false,
    annoyedLocks: [],
    eliminatedAtSeq: null,
    consecutiveTimeouts: 0,
  }));

  const now = Date.now();
  const effectiveTimerSec = Math.max(10, Math.min(35, opts.turnTimerSec || 20));

  const table: TableEngine = {
    tableId: opts.tableId,
    tableIndex: opts.tableIndex,
    tableLabel: opts.tableLabel,
    round: opts.round,
    isFinals: opts.isFinals,
    matchEpoch: now + opts.tableIndex,
    stateSeq: 1,
    deck,
    towerStashPool,
    players,
    discardPile: [],
    currentTurn: players[0]?.id ?? 0,
    recentTurnIds: [],
    direction: 1,
    coneHolder: null,
    turnsToTake: 1,
    isBeenAttacked: false,
    lastPlayedCard: null,
    lastActionCard: null,
    antiShuffleBanForPlayerId: null,
    lastSlapActive: false,
    implodingFaceUpPos: deck.indexOf('IMPLODING_BOMB_FACEUP'),
    topIsFaceUpImploding: deck[deck.length - 1] === 'IMPLODING_BOMB_FACEUP',
    centerLog: `🏆 <b>${opts.tableLabel}</b> (${totalPlayers} người chơi) bắt đầu!`,
    pendingNope: null,
    pendingActionData: null,
    waitingInsert: null,
    waitingAlter: null,
    waitingFavor: null,
    waitingStealPick: null,
    waitingDiscardPick: null,
    waitingSpecialDecision: null,
    waitingMassContribute: null,
    waitingSearch: null,
    waitingCharityDraws: null,
    sharedFutureView: null,
    privatePeekView: null,
    winner: null,
    eliminatedOrder: [],
    victimAlerts: [],
    boomTriggerCount: 0,
    fxTrigger: null,
    drawAnimTrigger: null,
    nextEventId: 100,
    paused: null,
    turnTimerEnabled: opts.turnTimerEnabled,
    turnTimerSec: effectiveTimerSec,
    suddenDeathEnabled: opts.suddenDeathEnabled,
    suddenDeathThresholdTurns: opts.suddenDeathThresholdTurns || 24,
    suddenDeathActive: false,
    turnDeadlineAt: opts.turnTimerEnabled ? now + effectiveTimerSec * 1000 : null,
    totalTurnsPlayed: 0,
    totalNopesPlayed: 0,
    peakAttackTurns: 1,
    attackSurvivorRecorded: false,
    nextBotThinkAt: now + 1150 + Math.floor(Math.random() * 600),
    pendingAdvanceTimeoutAt: null,
    pendingAdvanceAction: null,
    botMemory: {
      knownTopByBot: {},
      publicTopCards: [],
      publicTopIsBomb: false,
      publicSafePrefix: 0,
    },
    skipNopeVotes: new Set<number>(),
    dirty: true,
    events: [],
  };

  return table;
}

function nextId(t: TableEngine): number {
  t.nextEventId += 1;
  return t.nextEventId;
}

function getPlayerById(t: TableEngine, id: number | null | undefined): TablePlayer | null {
  if (id === null || id === undefined) return null;
  const num = Number(id);
  return t.players.find((p) => p.id === num) || null;
}

function getPlayerByToken(t: TableEngine, token: string): TablePlayer | null {
  return t.players.find((p) => p.clientToken === token) || null;
}

function hasAnyActiveHuman(t: TableEngine): boolean {
  return t.players.some((p) => p.alive && !p.isBot && !p.disconnected && !p.tempBotTakeover);
}

function getBotDelayMs(t: TableEngine, baseMs: number, spectatorsWatching = false): number {
  if (hasAnyActiveHuman(t)) return Math.max(950, Math.min(1650, baseMs));
  if (spectatorsWatching) return 820;
  return 60;
}

export function refreshTurnDeadline(t: TableEngine) {
  if (!t.turnTimerEnabled || t.winner || (t.paused && t.paused.active) || t.pendingNope || t.pendingAdvanceTimeoutAt) {
    t.turnDeadlineAt = null;
    return;
  }
  const sec = t.suddenDeathActive ? 10 : t.turnTimerSec;
  t.turnDeadlineAt = Date.now() + sec * 1000;
}

function emitEvent(t: TableEngine, ev: Omit<TableEvent, 'tableIndex'>) {
  t.events.push({ ...ev, tableIndex: t.tableIndex });
}

function bumpState(t: TableEngine) {
  t.stateSeq += 1;
  t.topIsFaceUpImploding = t.deck.length > 0 && t.deck[t.deck.length - 1] === 'IMPLODING_BOMB_FACEUP';
  t.implodingFaceUpPos = t.deck.indexOf('IMPLODING_BOMB_FACEUP');
  t.dirty = true;
}

function invalidateTopMemory(t: TableEngine) {
  t.botMemory.knownTopByBot = {};
  t.botMemory.publicTopCards = [];
  t.botMemory.publicTopIsBomb = false;
  t.botMemory.publicSafePrefix = 0;
}

function setBotTopMemory(t: TableEngine, botId: number, topToBottom: string[]) {
  let safePrefix = 0;
  for (const k of topToBottom) {
    if (isBombLikeKey(k)) break;
    safePrefix++;
  }
  const topIsBomb = !!(topToBottom[0] && isBombLikeKey(topToBottom[0]));
  t.botMemory.knownTopByBot[botId] = {
    cards: topToBottom.slice(),
    topIsBomb,
    safePrefix: topIsBomb ? 0 : safePrefix,
  };
}

function advanceMemoryOnTopDraw(t: TableEngine) {
  if (t.botMemory.publicTopCards.length > 0) t.botMemory.publicTopCards.shift();
  if (t.botMemory.publicSafePrefix > 0) t.botMemory.publicSafePrefix--;
  t.botMemory.publicTopIsBomb = !!(t.botMemory.publicTopCards[0] && isBombLikeKey(t.botMemory.publicTopCards[0]));
  for (const botId of Object.keys(t.botMemory.knownTopByBot)) {
    const rec = t.botMemory.knownTopByBot[Number(botId)];
    if (!rec) continue;
    if (rec.cards.length > 0) rec.cards.shift();
    if (rec.safePrefix > 0) rec.safePrefix--;
    rec.topIsBomb = !!(rec.cards[0] && isBombLikeKey(rec.cards[0]));
  }
}

function shuffleDeck(t: TableEngine) {
  shuffleArray(t.deck);
  t.sharedFutureView = null;
  invalidateTopMemory(t);
  t.implodingFaceUpPos = t.deck.indexOf('IMPLODING_BOMB_FACEUP');
}

function isHandIndexLocked(p: TablePlayer, idx: number): boolean {
  if (!p || !Array.isArray(p.annoyedLocks) || p.annoyedLocks.length === 0) return false;
  const key = p.hand[idx];
  if (!key) return false;
  let lockAllowance = 0;
  for (const l of p.annoyedLocks) {
    if (l && l.cardKey === key && l.turnsLeft > 0) lockAllowance++;
  }
  if (lockAllowance <= 0) return false;
  let seenMatches = 0;
  for (let i = 0; i <= idx; i++) {
    if (p.hand[i] === key) seenMatches++;
  }
  return seenMatches <= lockAllowance;
}

function pruneAnnoyLocksForPlayer(p: TablePlayer) {
  if (!Array.isArray(p.annoyedLocks)) {
    p.annoyedLocks = [];
    return;
  }
  const counts: Record<string, number> = {};
  for (const k of p.hand) counts[k] = (counts[k] || 0) + 1;
  const next: AnnoyLock[] = [];
  for (const lock of p.annoyedLocks) {
    if (!lock || lock.turnsLeft <= 0) continue;
    if ((counts[lock.cardKey] || 0) > 0) {
      counts[lock.cardKey] -= 1;
      next.push(lock);
    }
  }
  p.annoyedLocks = next;
}

function countUnlockedCard(p: TablePlayer, cardKey: string): number {
  let c = 0;
  for (let i = 0; i < p.hand.length; i++) {
    if (p.hand[i] === cardKey && !isHandIndexLocked(p, i)) c++;
  }
  return c;
}

function getUnlockedHand(p: TablePlayer): string[] {
  const out: string[] = [];
  for (let i = 0; i < p.hand.length; i++) {
    if (!isHandIndexLocked(p, i)) out.push(p.hand[i]);
  }
  return out;
}

function consumeSingleUnlockedCard(p: TablePlayer, cardKey: string): boolean {
  for (let i = p.hand.length - 1; i >= 0; i--) {
    if (p.hand[i] === cardKey && !isHandIndexLocked(p, i)) {
      p.hand.splice(i, 1);
      if (p.markedCard === cardKey) p.markedCard = null;
      pruneAnnoyLocksForPlayer(p);
      return true;
    }
  }
  return false;
}

function getCatComboMaxCount(hand: string[], cardKey: string): number {
  const meta = CARD_META[cardKey];
  if (!meta || !meta.isCat) return 0;
  const wilds = hand.filter((k) => CARD_META[k]?.isWildCat).length;
  if (meta.isWildCat) {
    const counts: Record<string, number> = {};
    for (const k of hand) {
      if (CARD_META[k]?.isCat && !CARD_META[k]?.isWildCat) counts[k] = (counts[k] || 0) + 1;
    }
    const maxNonWild = Object.values(counts).reduce((m, v) => Math.max(m, v), 0);
    return Math.max(wilds, maxNonWild + wilds);
  }
  const same = hand.filter((k) => k === cardKey).length;
  return same + wilds;
}

function canPlayFiveDifferentCats(hand: string[]): boolean {
  const cats = hand.filter((k) => CARD_META[k]?.isCat);
  const nonWild = new Set(cats.filter((k) => !CARD_META[k]?.isWildCat));
  const wilds = cats.filter((k) => CARD_META[k]?.isWildCat).length;
  return nonWild.size + wilds >= 5;
}

function removeExplicitUnlockedCatCards(p: TablePlayer, keys: string[], needed: number): string[] | null {
  if (!Array.isArray(keys) || keys.length !== needed) return null;
  const simHand = p.hand.slice();
  const simLocks = p.annoyedLocks.map((l) => ({ ...l }));
  const removed: string[] = [];
  for (const k of keys) {
    if (!CARD_META[k]?.isCat) return null;
    let foundIdx = -1;
    for (let i = simHand.length - 1; i >= 0; i--) {
      if (simHand[i] !== k) continue;
      // check unlocked
      let lockedCount = 0;
      for (const l of simLocks) {
        if (l.cardKey === k && l.turnsLeft > 0) lockedCount++;
      }
      let seen = 0;
      for (let j = 0; j <= i; j++) {
        if (simHand[j] === k) seen++;
      }
      if (seen > lockedCount) {
        foundIdx = i;
        break;
      }
    }
    if (foundIdx === -1) return null;
    removed.push(simHand.splice(foundIdx, 1)[0]);
  }
  if (needed === 5) {
    const nonWild = removed.filter((k) => !CARD_META[k]?.isWildCat);
    if (new Set(nonWild).size !== nonWild.length) return null;
  } else {
    const nonWild = removed.filter((k) => !CARD_META[k]?.isWildCat);
    if (new Set(nonWild).size > 1) return null;
  }
  p.hand = simHand;
  for (const r of removed) {
    if (p.markedCard === r) p.markedCard = null;
  }
  pruneAnnoyLocksForPlayer(p);
  return removed;
}

function removeUnlockedCatCombo(p: TablePlayer, cardKey: string, needed: number): string[] {
  const removed: string[] = [];
  const meta = CARD_META[cardKey];
  let targetKey = cardKey;
  if (meta?.isWildCat) {
    const counts: Record<string, number> = {};
    for (let i = 0; i < p.hand.length; i++) {
      if (!isHandIndexLocked(p, i) && CARD_META[p.hand[i]]?.isCat && !CARD_META[p.hand[i]]?.isWildCat) {
        counts[p.hand[i]] = (counts[p.hand[i]] || 0) + 1;
      }
    }
    let best = '';
    let bestCnt = 0;
    for (const [k, cnt] of Object.entries(counts)) {
      if (cnt > bestCnt) {
        best = k;
        bestCnt = cnt;
      }
    }
    if (best) targetKey = best;
  }
  while (removed.length < needed && consumeSingleUnlockedCard(p, targetKey)) {
    removed.push(targetKey);
  }
  for (const wildKey of ['FERAL_CAT', 'GODCAT']) {
    while (removed.length < needed && consumeSingleUnlockedCard(p, wildKey)) {
      removed.push(wildKey);
    }
  }
  return removed;
}

function removeUnlockedFiveCats(p: TablePlayer): string[] {
  const removed: string[] = [];
  const seen = new Set<string>();
  for (const k of ['CAT_BEARD', 'CAT_TACO', 'CAT_RAINBOW', 'CAT_POTATO', 'CAT_MELON']) {
    if (removed.length >= 5) break;
    if (!seen.has(k) && consumeSingleUnlockedCard(p, k)) {
      seen.add(k);
      removed.push(k);
    }
  }
  for (const wildKey of ['FERAL_CAT', 'GODCAT']) {
    while (removed.length < 5 && consumeSingleUnlockedCard(p, wildKey)) {
      removed.push(wildKey);
    }
  }
  return removed;
}

function recordDiscard(t: TableEngine, key: string) {
  t.discardPile.push(key);
  t.lastPlayedCard = key;
}

function getDefuseIndices(p: TablePlayer): number[] {
  const out: number[] = [];
  for (const k of DEFUSE_CAPABLE_KEYS) {
    for (let i = 0; i < p.hand.length; i++) {
      if (p.hand[i] === k && !isHandIndexLocked(p, i)) out.push(i);
    }
  }
  return out;
}

function consumeOneDefuse(p: TablePlayer): string | null {
  for (const k of DEFUSE_CAPABLE_KEYS) {
    if (consumeSingleUnlockedCard(p, k)) return k;
  }
  return null;
}

function handlePlayerDeathCleanup(t: TableEngine, deadP: TablePlayer) {
  if (!deadP.alive) return;
  deadP.alive = false;
  deadP.cursed = false;
  deadP.takeThatFrom = null;
  deadP.barkingFaceUp = false;
  deadP.timebombTurnsLeft = 0;
  deadP.timebombFresh = false;
  deadP.annoyedLocks = [];
  deadP.eliminatedAtSeq = t.stateSeq;
  if (!t.eliminatedOrder.includes(deadP.clientToken)) {
    t.eliminatedOrder.push(deadP.clientToken);
  }
  if (t.waitingCharityDraws && t.waitingCharityDraws.playerId === deadP.id) {
    t.waitingCharityDraws = null;
  }

  let returned = 0;
  if (deadP.hasCrown && deadP.crownStash.length > 0) {
    while (deadP.crownStash.length > 0) {
      t.deck.push(deadP.crownStash.pop()!);
      returned++;
    }
    deadP.hasCrown = false;
  }
  for (let i = deadP.hand.length - 1; i >= 0; i--) {
    const k = deadP.hand[i];
    if (k === 'BOMB' || k === 'DEVILCAT' || k === 'IMPLODING_BOMB' || k === 'IMPLODING_BOMB_FACEUP') {
      t.deck.push(deadP.hand.splice(i, 1)[0]);
      returned++;
    }
  }
  if (returned > 0) shuffleDeck(t);
}

function ensureDeckHasBombs(t: TableEngine) {
  const alive = t.players.filter((p) => p.alive);
  if (alive.length <= 1) return;
  const bombsInDeck = t.deck.filter((k) => k === 'BOMB' || k === 'DEVILCAT' || k.includes('IMPLODING_BOMB')).length;
  const bombsInHands = alive.reduce((s, p) => s + p.hand.filter((k) => k === 'BOMB' || k === 'DEVILCAT').length, 0);
  if (t.deck.length === 0 || bombsInDeck + bombsInHands === 0) {
    t.deck.splice(Math.floor(Math.random() * (t.deck.length + 1)), 0, 'BOMB');
    invalidateTopMemory(t);
  }
}

function recordVictimAlert(t: TableEngine, victim: TablePlayer, thief: TablePlayer, cardKey: string, methodLabel: string) {
  if (victim.isBot) return;
  t.victimAlerts.push({
    id: nextId(t),
    victimId: victim.id,
    thiefId: thief.id,
    thiefName: thief.name,
    cardKey,
    methodLabel,
  });
  if (t.victimAlerts.length > 16) t.victimAlerts.shift();
}

function getNextAlivePlayerId(t: TableEngine, fromTurn: number): number {
  const startIdx = Math.max(0, t.players.findIndex((x) => x.id === fromTurn));
  let idx = startIdx;
  let safety = 0;
  do {
    idx = (idx + t.direction + t.players.length) % t.players.length;
    safety++;
  } while (!t.players[idx].alive && safety <= t.players.length);
  return t.players[idx].id;
}

function recordTurnTransition(t: TableEngine, prevId: number, nextId: number) {
  if (prevId === nextId) return;
  const filtered = t.recentTurnIds.filter((id) => id !== prevId);
  filtered.push(prevId);
  t.recentTurnIds = filtered.length > 4 ? filtered.slice(-4) : filtered;
}

function checkWinCondition(t: TableEngine): boolean {
  const alive = t.players.filter((p) => p.alive);
  if (alive.length === 1 && !t.winner) {
    t.winner = {
      name: alive[0].name,
      avatar: alive[0].avatar,
      token: alive[0].clientToken,
    };
    t.centerLog = `🎉 CHÚC MỪNG <b>${alive[0].name}</b> ĐÃ CHIẾN THẮNG ${t.tableLabel}! 🎉`;
    t.turnDeadlineAt = null;
    emitEvent(t, {
      type: 'WINNER',
      actorToken: alive[0].clientToken,
      actorName: alive[0].name,
      detail: `${alive[0].avatar} ${alive[0].name} giành hạng Nhất tại ${t.tableLabel}!`,
    });
    bumpState(t);
    return true;
  }
  return !!t.winner;
}

function checkSuddenDeathTrigger(t: TableEngine) {
  if (!t.suddenDeathEnabled || t.suddenDeathActive || t.winner) return;
  if (t.totalTurnsPlayed >= t.suddenDeathThresholdTurns) {
    t.suddenDeathActive = true;
    t.centerLog = `🔥⚡ <b>SUDDEN DEATH KÍCH HOẠT!</b> Thời gian mỗi lượt giảm xuống <b>10s</b>!`;
  }
}

function onPlayerTurnCompleted(t: TableEngine, prevP: TablePlayer | null): boolean {
  if (!prevP) return false;
  if (t.antiShuffleBanForPlayerId === prevP.id) {
    t.antiShuffleBanForPlayerId = null;
  }
  if (prevP.annoyedLocks.length > 0) {
    for (const l of prevP.annoyedLocks) l.turnsLeft -= 1;
    pruneAnnoyLocksForPlayer(prevP);
  }
  if (prevP.alive && prevP.timebombTurnsLeft > 0) {
    if (prevP.timebombFresh) {
      prevP.timebombFresh = false;
    } else {
      prevP.timebombTurnsLeft -= 1;
      if (prevP.timebombTurnsLeft <= 0) {
        prevP.timebombTurnsLeft = 0;
        let autoKey: string | null = null;
        if (consumeSingleUnlockedCard(prevP, 'TIMEBOMB_DEFUSE')) autoKey = 'TIMEBOMB_DEFUSE';
        else if (consumeSingleUnlockedCard(prevP, 'GODCAT')) autoKey = 'GODCAT';
        if (autoKey) {
          recordDiscard(t, autoKey);
          t.fxTrigger = { id: nextId(t), actionType: 'DEFUSE', cardKey: autoKey, actorId: prevP.id, targetId: null };
          t.centerLog = `✂️⚡ <b>PHÚT CHÓT!</b> <b>${prevP.name}</b> tự động gỡ Bom Hẹn Giờ thoát chết!`;
          emitEvent(t, {
            type: 'DEFUSE',
            actorToken: prevP.clientToken,
            actorName: prevP.name,
            cardKey: autoKey,
            detail: `${prevP.name} gỡ Bom Hẹn Giờ phút chót`,
          });
        } else {
          t.lastPlayedCard = 'TIMEBOMB_KITTEN';
          t.boomTriggerCount += 1;
          t.fxTrigger = { id: nextId(t), actionType: 'NUKE', cardKey: 'TIMEBOMB_KITTEN', actorId: prevP.id, targetId: prevP.id };
          handlePlayerDeathCleanup(t, prevP);
          t.centerLog = `⏱️💥 <b>BÙM! HẾT GIỜ!</b> Bom Hẹn Giờ của <b>${prevP.name}</b> phát nổ!`;
          emitEvent(t, {
            type: 'ELIMINATED',
            actorToken: prevP.clientToken,
            actorName: prevP.name,
            cardKey: 'TIMEBOMB_KITTEN',
            detail: `💀 ${prevP.name} nổ vì Bom Hẹn Giờ tại ${t.tableLabel}!`,
          });
          if (checkWinCondition(t)) return true;
        }
      }
    }
  }
  return false;
}

function advanceNextPlayer(t: TableEngine) {
  if (checkWinCondition(t)) return;
  const prevTurn = t.currentTurn;
  const prevP = getPlayerById(t, prevTurn);
  if (t.sharedFutureView && prevTurn === t.sharedFutureView.targetId) {
    t.sharedFutureView = null;
  }
  if (onPlayerTurnCompleted(t, prevP)) return;
  const nextIdVal = getNextAlivePlayerId(t, prevTurn);
  t.currentTurn = nextIdVal;
  t.totalTurnsPlayed += 1;
  t.peakAttackTurns = Math.max(1, t.turnsToTake);
  recordTurnTransition(t, prevTurn, nextIdVal);
  emitEvent(t, {
    type: 'TURN_ADVANCED',
    actorToken: prevP?.clientToken,
    actorName: prevP?.name,
    detail: `Turn ${t.totalTurnsPlayed}`,
  });
  checkSuddenDeathTrigger(t);
  refreshTurnDeadline(t);
  t.nextBotThinkAt = Date.now() + getBotDelayMs(t, 950);
  bumpState(t);
}

function finishTurnStep(t: TableEngine) {
  if (checkWinCondition(t)) return;
  const curP = getPlayerById(t, t.currentTurn);
  if (!curP || !curP.alive) {
    t.turnsToTake = 1;
    t.peakAttackTurns = 1;
    t.isBeenAttacked = false;
    t.lastSlapActive = false;
    advanceNextPlayer(t);
    return;
  }
  t.turnsToTake -= 1;
  if (t.turnsToTake <= 0) {
    if (t.isBeenAttacked && t.peakAttackTurns >= 4 && curP.alive) {
      emitEvent(t, {
        type: 'ATTACK_STACK_SURVIVED',
        actorToken: curP.clientToken,
        actorName: curP.name,
        stackedTurns: t.peakAttackTurns,
        detail: `⚡ ${curP.name} sống sót qua đòn Attack ×${t.peakAttackTurns}!`,
      });
    }
    t.turnsToTake = 1;
    t.peakAttackTurns = 1;
    t.isBeenAttacked = false;
    t.lastSlapActive = false;
    advanceNextPlayer(t);
  } else {
    refreshTurnDeadline(t);
    t.nextBotThinkAt = Date.now() + getBotDelayMs(t, 850);
    bumpState(t);
  }
}

function chooseBotInsertPos(t: TableEngine, bot: TablePlayer): number | 'bottom' | 'random' {
  const aliveCount = t.players.filter((p) => p.alive).length;
  if (aliveCount <= 2) {
    return t.turnsToTake > 1 ? 'bottom' : 0;
  }
  const r = Math.random();
  if (r < 0.45) return 0;
  if (r < 0.72) return 1;
  if (r < 0.88) return Math.min(2, t.deck.length);
  return 'random';
}

function insertCardIntoDeck(t: TableEngine, pos: number | 'bottom' | 'random', cKey: string) {
  if (pos === 0) t.deck.push(cKey);
  else if (typeof pos === 'number' && pos >= 1 && pos <= 4) {
    t.deck.splice(Math.max(0, t.deck.length - pos), 0, cKey);
  } else if (pos === 'bottom') {
    t.deck.unshift(cKey);
  } else {
    t.deck.splice(Math.floor(Math.random() * (t.deck.length + 1)), 0, cKey);
  }
  invalidateTopMemory(t);
  t.implodingFaceUpPos = t.deck.indexOf('IMPLODING_BOMB_FACEUP');
}

function checkStreakingBombExplosion(t: TableEngine, p: TablePlayer): boolean {
  if (!p.alive) return false;
  const heldBomb = p.hand.find((k) => k === 'BOMB' || k === 'DEVILCAT');
  if (heldBomb && !p.hand.includes('STREAKING_KITTEN')) {
    p.hand.splice(p.hand.indexOf(heldBomb), 1);
    pruneAnnoyLocksForPlayer(p);
    t.centerLog = `💥 <b>${p.name}</b> mất Mèo Chạy Rông nên quả Mèo Nổ giấu trên tay phát nổ!`;
    triggerBombOnPlayer(t, p, heldBomb, false);
    return true;
  }
  return false;
}

function handleStolenBombIntoHand(t: TableEngine, receiver: TablePlayer, cardKey: string, endTurnAfter = false): boolean {
  if (!receiver.alive) return false;
  if (cardKey === 'IMPLODING_BOMB') {
    const idx = receiver.hand.lastIndexOf('IMPLODING_BOMB');
    if (idx !== -1) receiver.hand.splice(idx, 1);
    pruneAnnoyLocksForPlayer(receiver);
    t.lastPlayedCard = 'IMPLODING_BOMB';
    t.boomTriggerCount += 1;
    if (!receiver.isBot && !receiver.tempBotTakeover) {
      t.waitingInsert = {
        playerId: receiver.id,
        cardKey: 'IMPLODING_BOMB_FACEUP',
        endTurnAfter,
        title: '🕳️ CHẠM TRÚNG MÈO NỔ XÁM (LẦN 1)!',
        desc: 'Chọn vị trí nhét lại ở trạng thái LẬT NGỬA:',
      };
      refreshTurnDeadline(t);
      bumpState(t);
      return true;
    } else {
      insertCardIntoDeck(t, chooseBotInsertPos(t, receiver), 'IMPLODING_BOMB_FACEUP');
      t.centerLog = `🕳️ <b>${receiver.name}</b> chạm trúng <b>Mèo Nổ Xám</b> lần 1 và đã cài lại!`;
      if (endTurnAfter) finishTurnStep(t);
      else {
        refreshTurnDeadline(t);
        bumpState(t);
      }
      return true;
    }
  }
  if (cardKey === 'IMPLODING_BOMB_FACEUP') {
    const idx = receiver.hand.lastIndexOf('IMPLODING_BOMB_FACEUP');
    if (idx !== -1) receiver.hand.splice(idx, 1);
    t.lastPlayedCard = 'IMPLODING_BOMB';
    t.boomTriggerCount += 1;
    handlePlayerDeathCleanup(t, receiver);
    t.centerLog = `🕳️💥 BÙM! <b>${receiver.name}</b> chạm Mèo Nổ Xám Lật Ngửa và bay màu!`;
    emitEvent(t, {
      type: 'ELIMINATED',
      actorToken: receiver.clientToken,
      actorName: receiver.name,
      cardKey: 'IMPLODING_BOMB_FACEUP',
      detail: `💀 ${receiver.name} nổ vì Mèo Nổ Xám tại ${t.tableLabel}!`,
    });
    if (checkWinCondition(t)) return true;
    if (receiver.id === t.currentTurn) {
      t.turnsToTake = 1;
      t.isBeenAttacked = false;
      t.turnDeadlineAt = null;
      t.pendingAdvanceAction = 'ADVANCE';
      t.pendingAdvanceTimeoutAt = Date.now() + getBotDelayMs(t, 1200);
      bumpState(t);
    } else if (endTurnAfter) {
      finishTurnStep(t);
    } else {
      refreshTurnDeadline(t);
      bumpState(t);
    }
    return true;
  }
  if (cardKey === 'TIMEBOMB_KITTEN') {
    const idx = receiver.hand.lastIndexOf('TIMEBOMB_KITTEN');
    if (idx !== -1) receiver.hand.splice(idx, 1);
    t.lastPlayedCard = 'TIMEBOMB_KITTEN';
    t.boomTriggerCount += 1;
    if (receiver.timebombTurnsLeft <= 0) {
      receiver.timebombTurnsLeft = 3;
      receiver.timebombFresh = receiver.id === t.currentTurn;
    }
    t.centerLog = `⏱️💣 <b>${receiver.name}</b> dính <b>TIMEBOMB KITTEN</b> (Đếm ngược 3 lượt)!`;
    if (endTurnAfter) finishTurnStep(t);
    else {
      refreshTurnDeadline(t);
      bumpState(t);
    }
    return true;
  }
  if (cardKey !== 'BOMB' && cardKey !== 'DEVILCAT') return false;
  const bombCount = receiver.hand.filter((k) => k === 'BOMB' || k === 'DEVILCAT').length;
  const canHold = receiver.hand.includes('STREAKING_KITTEN') && bombCount <= 1;
  if (!canHold) {
    const idx = receiver.hand.lastIndexOf(cardKey);
    if (idx !== -1) receiver.hand.splice(idx, 1);
    triggerBombOnPlayer(t, receiver, cardKey, endTurnAfter);
    return true;
  }
  return false;
}

function triggerBombOnPlayer(
  t: TableEngine,
  p: TablePlayer,
  bombKey: string,
  endTurnAfterDefuse: boolean,
  logPrefix = '',
) {
  t.lastPlayedCard = bombKey;
  t.boomTriggerCount += 1;
  emitEvent(t, {
    type: 'BOMB_HIT',
    actorToken: p.clientToken,
    actorName: p.name,
    cardKey: bombKey,
    detail: `💣 ${p.name} vừa rút trúng ${CARD_META[bombKey]?.vnName || bombKey}!`,
  });

  const defIndices = getDefuseIndices(p);
  if (defIndices.length > 0) {
    const usedKey = consumeOneDefuse(p) || 'DEFUSE';
    recordDiscard(t, usedKey);
    p.cursed = false;
    let revivedTxt = '';
    if (usedKey === 'ZOMBIE_KITTEN') {
      const deadList = t.players.filter((x) => !x.alive);
      if (deadList.length > 0) {
        const revived = deadList[0];
        revived.alive = true;
        revived.cursed = false;
        revived.takeThatFrom = null;
        revivedTxt = ` và hồi sinh ${revived.name}`;
        t.deck.splice(Math.floor(Math.random() * (t.deck.length + 1)), 0, 'BOMB');
        invalidateTopMemory(t);
      }
    }
    emitEvent(t, {
      type: 'DEFUSE',
      actorToken: p.clientToken,
      actorName: p.name,
      cardKey: usedKey,
      detail: `🛡️ ${p.name} dùng ${CARD_META[usedKey]?.vnName || usedKey} gỡ Mèo Nổ!`,
    });

    if (!p.isBot && !p.tempBotTakeover) {
      t.waitingInsert = {
        playerId: p.id,
        cardKey: bombKey,
        endTurnAfter: endTurnAfterDefuse,
        title: `🛡️ ĐÃ DÙNG ${CARD_META[usedKey]?.vnName || usedKey} GỠ BOM!`,
        desc: `Bạn muốn lén giấu lại quả Mèo Nổ này vào đâu trong chồng bài?`,
      };
      t.centerLog = `${logPrefix}💣 <b>${p.name}</b> trúng MÈO NỔ nhưng đã gỡ bằng <b>${CARD_META[usedKey]?.vnName || usedKey}</b>${revivedTxt}!`;
      refreshTurnDeadline(t);
      bumpState(t);
      return;
    } else {
      insertCardIntoDeck(t, chooseBotInsertPos(t, p), bombKey);
      t.centerLog = `${logPrefix}💣 <b>${p.name}</b> trúng MÈO NỔ nhưng đã gỡ bằng <b>${CARD_META[usedKey]?.vnName || usedKey}</b>${revivedTxt}!`;
      emitEvent(t, {
        type: 'BOMB_PLANTED',
        actorToken: p.clientToken,
        actorName: p.name,
        detail: `💣 ${p.name} vừa gài lại Mèo Nổ vào bộ bài!`,
      });
      if (checkWinCondition(t)) return;
      if (endTurnAfterDefuse) finishTurnStep(t);
      else {
        refreshTurnDeadline(t);
        bumpState(t);
      }
    }
    return;
  }

  handlePlayerDeathCleanup(t, p);
  t.centerLog = `${logPrefix}💥 BÙM! <b>${p.name}</b> trúng MÈO NỔ và đã bay màu!`;
  emitEvent(t, {
    type: 'ELIMINATED',
    actorToken: p.clientToken,
    actorName: p.name,
    cardKey: bombKey,
    detail: `💀 ${p.name} đã nổ tại ${t.tableLabel}!`,
  });

  if (checkWinCondition(t)) return;
  if (p.id === t.currentTurn) {
    t.turnsToTake = 1;
    t.isBeenAttacked = false;
    t.turnDeadlineAt = null;
    t.pendingAdvanceAction = 'ADVANCE';
    t.pendingAdvanceTimeoutAt = Date.now() + getBotDelayMs(t, 1200);
    bumpState(t);
  } else if (endTurnAfterDefuse) {
    t.turnDeadlineAt = null;
    t.pendingAdvanceAction = 'FINISH_STEP';
    t.pendingAdvanceTimeoutAt = Date.now() + getBotDelayMs(t, 900);
    bumpState(t);
  } else {
    refreshTurnDeadline(t);
    bumpState(t);
  }
}

function deliverDrawnCard(
  t: TableEngine,
  drawer: TablePlayer,
  drawn: string | undefined,
  fromBottom = false,
  nonEndingDraw = false,
) {
  if (!drawn) {
    if (!nonEndingDraw) finishTurnStep(t);
    else {
      refreshTurnDeadline(t);
      bumpState(t);
    }
    return;
  }

  let receiver = drawer;
  let wasTrap = false;
  const trapOwner = drawer.takeThatFrom !== null ? getPlayerById(t, drawer.takeThatFrom) : null;
  if (trapOwner && trapOwner.alive) {
    receiver = trapOwner;
    drawer.takeThatFrom = null;
    wasTrap = true;
  } else {
    drawer.takeThatFrom = null;
  }

  const trapPrefix = wasTrap
    ? `🧲 <b>BẪY CỦA TAO NHÉ!</b> Lá bài của <b>${drawer.name}</b> bay sang <b>${receiver.name}</b> ➡️ `
    : '';
  const cleanKey = drawn === 'IMPLODING_BOMB_FACEUP' ? 'IMPLODING_BOMB' : drawn;
  t.drawAnimTrigger = { id: nextId(t), playerId: receiver.id, cardKey: cleanKey, fromBottom };

  if (drawn === 'TIMEBOMB_KITTEN') {
    t.lastPlayedCard = 'TIMEBOMB_KITTEN';
    t.boomTriggerCount += 1;
    drawer.cursed = false;
    receiver.blindCardsCount = 0;
    if (receiver.timebombTurnsLeft <= 0) {
      receiver.timebombTurnsLeft = 3;
      receiver.timebombFresh = receiver.id === t.currentTurn;
    }
    t.centerLog = `${trapPrefix}⏱️💣 <b>${receiver.name}</b> dính <b>TIMEBOMB KITTEN</b> (3 lượt đếm ngược)!`;
    if (!nonEndingDraw) finishTurnStep(t);
    else {
      refreshTurnDeadline(t);
      bumpState(t);
    }
    return;
  }

  if (drawn === 'IMPLODING_BOMB') {
    t.lastPlayedCard = 'IMPLODING_BOMB';
    t.boomTriggerCount += 1;
    drawer.cursed = false;
    receiver.blindCardsCount = 0;
    if (!receiver.isBot && !receiver.tempBotTakeover) {
      t.waitingInsert = {
        playerId: receiver.id,
        cardKey: 'IMPLODING_BOMB_FACEUP',
        endTurnAfter: !nonEndingDraw,
        title: '🕳️ RÚT TRÚNG MÈO NỔ XÁM (LẦN 1)!',
        desc: 'Chọn vị trí nhét lại ở trạng thái LẬT NGỬA (Lần sau rút trúng là chết ngay!):',
      };
      t.centerLog = `${trapPrefix}🕳️ <b>${receiver.name}</b> nhận trúng <b>Mèo Nổ Xám</b> lần 1!`;
      refreshTurnDeadline(t);
      bumpState(t);
    } else {
      insertCardIntoDeck(t, chooseBotInsertPos(t, receiver), 'IMPLODING_BOMB_FACEUP');
      t.centerLog = `${trapPrefix}🕳️ <b>${receiver.name}</b> nhận trúng <b>Mèo Nổ Xám</b> lần 1 và đã cài lại!`;
      if (!nonEndingDraw) finishTurnStep(t);
      else {
        refreshTurnDeadline(t);
        bumpState(t);
      }
    }
    return;
  }

  if (drawn === 'IMPLODING_BOMB_FACEUP') {
    t.lastPlayedCard = 'IMPLODING_BOMB';
    t.boomTriggerCount += 1;
    drawer.cursed = false;
    handlePlayerDeathCleanup(t, receiver);
    t.centerLog = `${trapPrefix}🕳️💥 BÙM! <b>${receiver.name}</b> dính <b>MÈO NỔ XÁM LẬT NGỬA</b> và bay màu!`;
    emitEvent(t, {
      type: 'ELIMINATED',
      actorToken: receiver.clientToken,
      actorName: receiver.name,
      cardKey: 'IMPLODING_BOMB_FACEUP',
      detail: `💀 ${receiver.name} nổ vì Mèo Nổ Xám tại ${t.tableLabel}!`,
    });
    if (checkWinCondition(t)) return;
    if (receiver.id === t.currentTurn) {
      t.turnsToTake = 1;
      t.isBeenAttacked = false;
      t.turnDeadlineAt = null;
      t.pendingAdvanceAction = 'ADVANCE';
      t.pendingAdvanceTimeoutAt = Date.now() + getBotDelayMs(t, 1200);
      bumpState(t);
    } else if (!nonEndingDraw) {
      t.turnDeadlineAt = null;
      t.pendingAdvanceAction = 'FINISH_STEP';
      t.pendingAdvanceTimeoutAt = Date.now() + getBotDelayMs(t, 900);
      bumpState(t);
    } else {
      refreshTurnDeadline(t);
      bumpState(t);
    }
    return;
  }

  if (drawn === 'BOMB' || drawn === 'DEVILCAT') {
    if (receiver.hand.includes('STREAKING_KITTEN') && !receiver.hand.includes('BOMB') && !receiver.hand.includes('DEVILCAT')) {
      receiver.hand.push(drawn);
      receiver.cursed = false;
      drawer.cursed = false;
      t.centerLog = `${trapPrefix}🎴 <b>${receiver.name}</b> đã rút 1 lá bài an toàn (Mèo Chạy Rông giấu kín).`;
      if (!nonEndingDraw) finishTurnStep(t);
      else {
        refreshTurnDeadline(t);
        bumpState(t);
      }
      return;
    }
    drawer.cursed = false;
    triggerBombOnPlayer(t, receiver, drawn, !nonEndingDraw, trapPrefix);
    return;
  }

  receiver.hand.push(drawn);
  drawer.cursed = false;
  receiver.blindCardsCount = 0;
  if (!nonEndingDraw) {
    t.centerLog = wasTrap
      ? `🧲 Lá bài của <b>${drawer.name}</b> bay sang tay <b>${receiver.name}</b>!`
      : `🎴 <b>${drawer.name}</b> đã rút 1 lá bài an toàn.`;
    finishTurnStep(t);
  } else {
    refreshTurnDeadline(t);
    bumpState(t);
  }
}

function executeDraw(t: TableEngine, p: TablePlayer, fromBottom = false, nonEndingDraw = false) {
  ensureDeckHasBombs(t);
  if (!fromBottom) {
    t.sharedFutureView = null;
    advanceMemoryOnTopDraw(t);
  }
  const drawn = fromBottom ? t.deck.shift() : t.deck.pop();
  deliverDrawnCard(t, p, drawn, fromBottom, nonEndingDraw);
}

function pickBotTarget(t: TableEngine, actor: TablePlayer, excludeEmpty = false): TablePlayer | null {
  const candidates = t.players.filter((x) => x.alive && x.id !== actor.id && (!excludeEmpty || x.hand.length > 0));
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.hand.length - a.hand.length);
  return candidates[0];
}

function chooseBotAlterOrder(pulled: string[]): string[] {
  const bombs: string[] = [];
  const safes: string[] = [];
  for (const k of pulled) {
    if (isBombLikeKey(k)) bombs.push(k);
    else safes.push(k);
  }
  // stack pops from end -> put bombs near bottom of pulled or top depending on whether bot has skip; simple: put safes on top (last in array)
  return [...bombs, ...safes];
}

function chooseBotContributeIdx(p: TablePlayer): number {
  if (p.hand.length <= 1) return 0;
  for (let i = 0; i < p.hand.length; i++) {
    if (CARD_META[p.hand[i]]?.isCat && !CARD_META[p.hand[i]]?.isWildCat) return i;
  }
  for (let i = 0; i < p.hand.length; i++) {
    if (!DEFUSE_CAPABLE_KEYS.includes(p.hand[i]) && p.hand[i] !== 'NOPE' && p.hand[i] !== 'STREAKING_KITTEN') return i;
  }
  return 0;
}

function finalizeMassContributeIfComplete(t: TableEngine) {
  const mc = t.waitingMassContribute;
  if (!mc || mc.pendingPlayerIds.length > 0) {
    bumpState(t);
    return;
  }
  t.waitingMassContribute = null;
  const actor = getPlayerById(t, mc.actorId);
  if (mc.mode === 'GARBAGE_COLLECTION' || mc.mode === 'GRAVE_ROBBER') {
    for (const item of mc.collectedCards) t.deck.push(item.card);
    shuffleDeck(t);
    t.centerLog = `🗑️ <b>${actor?.name || 'Người chơi'}</b> đã thu gom bài vào chồng bài và xào tung lên!`;
  } else if (mc.mode === 'POTLUCK') {
    for (const pid of mc.orderPlayerIds || []) {
      const found = mc.collectedCards.find((x: any) => x.playerId === pid);
      if (found) t.deck.push(found.card);
    }
    invalidateTopMemory(t);
    t.centerLog = `🍲 <b>${actor?.name || 'Người chơi'}</b> dùng <b>Góp Gạo</b>: Mọi người đặt 1 lá lên ĐỈNH!`;
  } else if (mc.mode === 'FEED_DEAD') {
    const dead = getPlayerById(t, mc.targetId);
    if (dead) {
      for (const item of mc.collectedCards) dead.hand.push(item.card);
      t.centerLog = `✋ <b>${actor?.name || 'Người chơi'}</b> dùng <b>Cúng Cô Hồn</b> cho <b>${dead.name}</b>!`;
    }
  }
  refreshTurnDeadline(t);
  t.nextBotThinkAt = Date.now() + getBotDelayMs(t, 850);
  bumpState(t);
}

function stepCharityCaseDraws(t: TableEngine, actor: TablePlayer) {
  while (t.waitingCharityDraws && t.waitingCharityDraws.remaining > 0) {
    if (!actor.alive || t.winner || t.waitingInsert || t.waitingSpecialDecision) return;
    t.waitingCharityDraws.remaining -= 1;
    executeDraw(t, actor, false, true);
    if (t.winner || !actor.alive) {
      t.waitingCharityDraws = null;
      return;
    }
    if (t.waitingInsert) {
      t.waitingInsert.endTurnAfter = false;
      bumpState(t);
      return;
    }
  }
  t.waitingCharityDraws = null;
  t.centerLog = `🎁 <b>${actor.name}</b> rút xong bài Từ Thiện và kết thúc lượt!`;
  finishTurnStep(t);
}

function triggerDevilcatExplosion(t: TableEngine, victim: TablePlayer) {
  t.boomTriggerCount += 1;
  const used = consumeOneDefuse(victim);
  if (used) {
    recordDiscard(t, used);
    t.centerLog += `<br/>🛡️ <b>${victim.name}</b> hy sinh <b>${CARD_META[used]?.vnName || used}</b> để hóa giải Quỷ Mèo Nổ!`;
    emitEvent(t, {
      type: 'DEFUSE',
      actorToken: victim.clientToken,
      actorName: victim.name,
      cardKey: used,
      detail: `🛡️ ${victim.name} hóa giải Quỷ Mèo Nổ!`,
    });
  } else {
    handlePlayerDeathCleanup(t, victim);
    t.centerLog += `<br/>💀 <b>${victim.name}</b> dính Quỷ Mèo Nổ và bay màu!`;
    emitEvent(t, {
      type: 'ELIMINATED',
      actorToken: victim.clientToken,
      actorName: victim.name,
      cardKey: 'DEVILCAT',
      detail: `💀 ${victim.name} nổ vì Quỷ Mèo Nổ tại ${t.tableLabel}!`,
    });
    if (checkWinCondition(t)) return;
  }
  finishTurnStep(t);
}

function startNopeCountdown(
  t: TableEngine,
  player: TablePlayer,
  actionType: string,
  cardKey: string,
  cardName: string,
  targetId: number | null,
  demandedCardKey: string | null = null,
) {
  let effTargetId = targetId;
  if (actionType === 'ATTACK' || actionType === 'ATTACK_DEAD') {
    effTargetId = getNextAlivePlayerId(t, t.currentTurn);
  }
  const targetObj = getPlayerById(t, effTargetId);
  t.skipNopeVotes.clear();

  const aliveHumans = t.players.filter((x) => !x.isBot && !x.tempBotTakeover && x.alive && !x.disconnected);
  const eligibleIds = aliveHumans.filter((x) => x.id !== player.id).map((x) => x.id);
  const hasHumanResponseWindow = aliveHumans.length > 0 && eligibleIds.length > 0;
  // On bot-only tables or when no other alive human exists, keep Nope window tiny so bots still can react fast
  const windowMs = hasHumanResponseWindow ? 4200 : 120;
  const nowMs = Date.now();

  t.pendingActionData = {
    playerId: player.id,
    actionType,
    cardKey,
    cardName,
    targetId: targetObj ? targetObj.id : null,
    demandedCardKey,
  };
  t.pendingNope = {
    animId: nextId(t),
    actorId: player.id,
    playerName: player.name,
    actionType,
    cardKey,
    cardName,
    targetName: targetObj ? targetObj.name : null,
    demandedCardKey: actionType === 'THREE_OF_A_KIND' ? demandedCardKey : null,
    nopeCount: 0,
    timer: Math.ceil(windowMs / 1000),
    remainingMs: windowMs,
    totalMs: windowMs,
    startedAt: nowMs,
    expiresAt: nowMs + windowMs,
    botCheckedNope: false,
    skipVoters: [],
    eligibleSkipIds: eligibleIds,
  };
  t.turnDeadlineAt = null;
  bumpState(t);
}

function runBotNopeCheck(t: TableEngine): boolean {
  if (!t.pendingNope || !t.pendingActionData) return false;
  t.pendingNope.botCheckedNope = true;
  const action = t.pendingActionData;
  const actor = getPlayerById(t, action.playerId);
  const targetObj = getPlayerById(t, action.targetId);
  const bots = t.players.filter((b) => b.alive && (b.isBot || b.tempBotTakeover) && !b.cursed && b.id !== action.playerId);
  shuffleArray(bots);

  for (const bot of bots) {
    if (countUnlockedCard(bot, 'NOPE') <= 0) continue;
    const isTargetedAtMe = targetObj && targetObj.id === bot.id;
    const isHighImpact = ['ATTACK', 'TRIPLE_SLAP', 'TARGET_ATTACK', 'ATTACK_DEAD', 'CATOMIC_BOMB', 'THREE_OF_A_KIND', 'FIVE_OF_A_KIND'].includes(action.actionType);
    const shouldNope =
      (t.pendingNope.nopeCount % 2 === 0 && isTargetedAtMe && Math.random() < 0.55) ||
      (t.pendingNope.nopeCount % 2 === 0 && isHighImpact && Math.random() < 0.14);
    if (!shouldNope) continue;

    if (!consumeSingleUnlockedCard(bot, 'NOPE')) continue;
    recordDiscard(t, 'NOPE');
    t.pendingNope.nopeCount += 1;
    t.totalNopesPlayed += 1;
    t.pendingNope.cardKey = 'NOPE';
    t.pendingNope.actorId = bot.id;
    t.pendingNope.animId = nextId(t);
    const hasHuman = hasAnyActiveHuman(t);
    const windowMs = hasHuman ? 4200 : 120;
    const nowMs = Date.now();
    t.pendingNope.timer = Math.ceil(windowMs / 1000);
    t.pendingNope.remainingMs = windowMs;
    t.pendingNope.totalMs = windowMs;
    t.pendingNope.startedAt = nowMs;
    t.pendingNope.expiresAt = nowMs + windowMs;
    t.pendingNope.botCheckedNope = false;
    t.skipNopeVotes.clear();
    t.pendingNope.skipVoters = [];
    t.fxTrigger = {
      id: nextId(t),
      actionType: t.pendingNope.nopeCount % 2 === 1 ? 'NOPE' : 'YUP',
      cardKey: 'NOPE',
      actorId: bot.id,
      targetId: actor ? actor.id : null,
    };
    emitEvent(t, {
      type: 'NOPE',
      actorToken: bot.clientToken,
      actorName: bot.name,
      targetToken: actor?.clientToken,
      targetName: actor?.name,
      detail: `⚡ ${bot.name} vừa ${t.pendingNope.nopeCount % 2 === 1 ? 'NOPE' : 'YUP'} ${actor?.name || 'đối thủ'}!`,
    });
    bumpState(t);
    return true;
  }
  return false;
}

function resolvePendingAction(t: TableEngine) {
  if (!t.pendingNope) {
    t.pendingActionData = null;
    return;
  }
  const nopeSnap = t.pendingNope;
  const action = t.pendingActionData;
  t.pendingNope = null;
  t.pendingActionData = null;
  t.skipNopeVotes.clear();

  if (!action) {
    bumpState(t);
    return;
  }
  const player = getPlayerById(t, action.playerId);
  if (!player) {
    bumpState(t);
    return;
  }

  if ((nopeSnap.nopeCount || 0) % 2 === 1) {
    t.centerLog = `🛑 Chiêu <b>${action.cardName}</b> của <b>${player.name}</b> đã bị <b>NOPE</b> vô hiệu hóa!`;
    refreshTurnDeadline(t);
    t.nextBotThinkAt = Date.now() + getBotDelayMs(t, 850);
    bumpState(t);
    return;
  }

  const finalTarget = getPlayerById(t, action.targetId);
  const actionType = action.actionType;
  const cardKey = action.cardKey;
  const cardName = action.cardName;
  const demandedCardKey = action.demandedCardKey;

  const isHumanSteal = actionType === 'PAIR' && !player.isBot && !player.tempBotTakeover && finalTarget && !(finalTarget.hasCrown && finalTarget.crownStash.length > 0) && finalTarget.hand.length > 0;
  const isHumanFavor = actionType === 'FAVOR' && finalTarget && !finalTarget.isBot && !finalTarget.tempBotTakeover && !(finalTarget.hasCrown && finalTarget.crownStash.length > 0) && finalTarget.hand.length > 0;
  const isHumanFive = actionType === 'FIVE_OF_A_KIND' && !player.isBot && !player.tempBotTakeover && t.discardPile.length > 0;

  if (!isHumanFavor && !isHumanSteal && !isHumanFive) {
    t.fxTrigger = {
      id: nextId(t),
      actionType,
      cardKey,
      actorId: player.id,
      targetId: finalTarget ? finalTarget.id : null,
    };
  }

  if (actionType === 'FIVE_OF_A_KIND') {
    if (!player.isBot && !player.tempBotTakeover && t.discardPile.length > 0) {
      t.waitingDiscardPick = { playerId: player.id, playerName: player.name };
      t.centerLog = `🌟 <b>${player.name}</b> đánh <b>Bộ 5 Lá Khác Nhau</b> đang chọn bài từ Khay Đã Đánh!`;
      refreshTurnDeadline(t);
      bumpState(t);
      return;
    } else if (t.discardPile.length > 0) {
      const taken = t.discardPile.pop()!;
      player.hand.push(taken);
      t.lastPlayedCard = t.discardPile.length > 0 ? t.discardPile[t.discardPile.length - 1] : null;
      t.centerLog = `🌟 <b>${player.name}</b> đánh <b>Bộ 5</b> lấy lại <b>${CARD_META[taken]?.vnName || taken}</b>!`;
      if (handleStolenBombIntoHand(t, player, taken, false)) return;
      refreshTurnDeadline(t);
      bumpState(t);
      return;
    }
  }

  if (actionType === 'SKIP') {
    t.centerLog = `👟 <b>${player.name}</b> đã dùng <b>Bỏ Lượt</b>!`;
    finishTurnStep(t);
    return;
  }
  if (actionType === 'SUPER_SKIP') {
    const stackPeak = Math.max(t.peakAttackTurns || 1, t.turnsToTake || 1);
    if (t.isBeenAttacked && stackPeak >= 4) {
      emitEvent(t, {
        type: 'ATTACK_STACK_SURVIVED',
        actorToken: player.clientToken,
        actorName: player.name,
        stackedTurns: stackPeak,
        detail: `⚡ ${player.name} sống sót qua đòn Attack ×${stackPeak}!`,
      });
    }
    t.turnsToTake = 1;
    t.peakAttackTurns = 1;
    t.isBeenAttacked = false;
    t.lastSlapActive = false;
    t.centerLog = `🚀 <b>${player.name}</b> dùng <b>Siêu Bỏ Lượt</b> xóa sạch mọi lượt!`;
    advanceNextPlayer(t);
    return;
  }
  if (actionType === 'REVERSE') {
    t.direction *= -1;
    t.coneHolder = player.id;
    t.centerLog = `🔄 <b>${player.name}</b> Đảo Chiều vòng đánh!`;
    finishTurnStep(t);
    return;
  }
  if (actionType === 'DRAW_BOTTOM') {
    t.centerLog = `⬇️ <b>${player.name}</b> dùng <b>Rút Đáy</b>!`;
    executeDraw(t, player, true);
    return;
  }
  if (actionType === 'ATTACK') {
    const curRem = t.isBeenAttacked || t.turnsToTake > 1 ? t.turnsToTake : 0;
    t.turnsToTake = curRem + 2;
    t.peakAttackTurns = Math.max(t.peakAttackTurns, t.turnsToTake);
    t.isBeenAttacked = true;
    t.lastSlapActive = false;
    t.centerLog = `⚡ <b>${player.name}</b> dùng <b>Tấn Công</b>! Người kế tiếp gánh <b>${t.turnsToTake} lượt</b>!`;
    advanceNextPlayer(t);
    return;
  }
  if (actionType === 'ATTACK_DEAD') {
    const deadCnt = Math.max(1, t.players.filter((x) => !x.alive).length);
    const curRem = t.isBeenAttacked || t.turnsToTake > 1 ? t.turnsToTake : 0;
    t.turnsToTake = curRem + 3 * deadCnt;
    t.peakAttackTurns = Math.max(t.peakAttackTurns, t.turnsToTake);
    t.isBeenAttacked = true;
    t.lastSlapActive = false;
    t.centerLog = `👻 <b>${player.name}</b> dùng <b>Tấn Công Vong Hồn</b>! Người kế tiếp gánh <b>${t.turnsToTake} lượt</b>!`;
    advanceNextPlayer(t);
    return;
  }
  if (actionType === 'TARGET_ATTACK') {
    const curRem = t.isBeenAttacked || t.turnsToTake > 1 ? t.turnsToTake : 0;
    t.turnsToTake = curRem + 2;
    t.peakAttackTurns = Math.max(t.peakAttackTurns, t.turnsToTake);
    t.isBeenAttacked = true;
    t.lastSlapActive = false;
    if (t.sharedFutureView && player.id === t.sharedFutureView.targetId) t.sharedFutureView = null;
    if (onPlayerTurnCompleted(t, player)) return;
    const prevTurn = t.currentTurn;
    const nextTId = finalTarget && finalTarget.alive ? finalTarget.id : getNextAlivePlayerId(t, t.currentTurn);
    t.currentTurn = nextTId;
    t.totalTurnsPlayed += 1;
    recordTurnTransition(t, prevTurn, nextTId);
    const curTargetP = getPlayerById(t, t.currentTurn);
    t.centerLog = `🎯 <b>${player.name}</b> chỉ định <b>${curTargetP?.name || 'Mục tiêu'}</b> gánh <b>${t.turnsToTake} lượt</b>!`;
    checkSuddenDeathTrigger(t);
    refreshTurnDeadline(t);
    t.nextBotThinkAt = Date.now() + getBotDelayMs(t, 900);
    bumpState(t);
    return;
  }
  if (actionType === 'PERSONAL_ATTACK') {
    const curRem = t.isBeenAttacked || t.turnsToTake > 1 ? t.turnsToTake - 1 : 0;
    t.turnsToTake = curRem + 3;
    t.peakAttackTurns = Math.max(t.peakAttackTurns, t.turnsToTake);
    t.isBeenAttacked = true;
    t.lastSlapActive = false;
    t.centerLog = `🤳 <b>${player.name}</b> dùng <b>Tự Tấn Công 3x</b> (Đi ${t.turnsToTake} lượt)!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'SHUFFLE') {
    shuffleDeck(t);
    t.centerLog = `🔀 <b>${player.name}</b> đã <b>Xào Bài</b> tung tóe!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'SEE' || actionType === 'SEE_5X') {
    const count = actionType === 'SEE_5X' ? 5 : 3;
    const topSlice = t.deck.slice(-count).reverse();
    if (player.isBot || player.tempBotTakeover) {
      setBotTopMemory(t, player.id, topSlice);
    } else {
      t.privatePeekView = {
        id: nextId(t),
        viewerId: player.id,
        title: `🔮 XEM TƯƠNG LAI (${topSlice.length} LÁ ĐẦU)`,
        desc: `Thứ tự ${topSlice.length} lá trên cùng (từ #1 rút đầu tiên):`,
        cards: topSlice,
        orderedNumbers: true,
      };
    }
    t.centerLog = `🔮 <b>${player.name}</b> vừa nhìn lén ${count} lá đầu!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'SEE_1X') {
    if (t.deck.length > 0) {
      const topCard = t.deck[t.deck.length - 1];
      if (player.isBot || player.tempBotTakeover) setBotTopMemory(t, player.id, [topCard]);
      else {
        t.privatePeekView = {
          id: nextId(t),
          viewerId: player.id,
          title: '👁️1x XEM TƯƠNG LAI (1 LÁ)',
          desc: 'Lá trên cùng của chồng bài rút:',
          cards: [topCard],
          orderedNumbers: true,
        };
      }
      t.centerLog = `👁️ <b>${player.name}</b> soi 1 lá trên cùng!`;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'REVEAL_FUTURE') {
    const topSlice = t.deck.slice(-3).reverse();
    t.botMemory.publicTopCards = topSlice.slice();
    t.sharedFutureView = {
      id: nextId(t),
      fromId: player.id,
      fromName: player.name,
      targetId: -1,
      broadcastAll: true,
      title: `👀 CÔNG KHAI TƯƠNG LAI (${topSlice.length} LÁ ĐẦU)`,
      desc: `${player.name} công khai ${topSlice.length} lá trên cùng cho cả bàn:`,
      cards: topSlice,
    };
    t.centerLog = `👀 <b>${player.name}</b> công khai 3 lá đầu bộ bài!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'CLAIRVOYANCE') {
    let dist = -1;
    for (let i = t.deck.length - 1; i >= 0; i--) {
      if (isBombLikeKey(t.deck[i])) {
        dist = t.deck.length - i;
        break;
      }
    }
    if (!player.isBot && !player.tempBotTakeover) {
      t.privatePeekView = {
        id: nextId(t),
        viewerId: player.id,
        title: '📡 THẤU THỊ WIFI — RADAR DÒ BOM',
        desc: 'Kết quả quét tín hiệu bom:',
        cards: [],
        highlightBox: {
          icon: dist === 1 ? '🚨💣' : '📡💣',
          headline: dist !== -1 ? `Quả Mèo Nổ gần nhất ở vị trí #${dist} từ trên xuống!` : 'Không còn bom!',
          sub: `Chồng bài còn ${t.deck.length} lá.`,
          tone: dist === 1 ? 'danger' : 'warn',
        },
      };
    }
    t.centerLog = `📡 <b>${player.name}</b> dùng <b>Thấu Thị Wifi</b> dò bom!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'DIG_DEEPER') {
    if (t.deck.length <= 1) {
      t.centerLog = `⛏️ Chồng bài chỉ còn 1 lá nên <b>Đào Sâu</b> không có tác dụng!`;
      refreshTurnDeadline(t);
      bumpState(t);
      return;
    }
    const firstCard = t.deck.pop()!;
    if (!player.isBot && !player.tempBotTakeover) {
      const cname = CARD_META[firstCard === 'IMPLODING_BOMB_FACEUP' ? 'IMPLODING_BOMB' : firstCard]?.vnName || firstCard;
      t.waitingSpecialDecision = {
        type: 'DIG_DEEPER',
        playerId: player.id,
        playerName: player.name,
        firstCard,
        previewCardKey: firstCard,
        title: '⛏️ ĐÀO SÂU: BẠN VỪA LẬT LÁ ĐẦU TIÊN',
        desc: `Lá trên cùng là [${cname}]. Giữ nó hay rút lá thứ 2?`,
        options: [
          { choice: 'KEEP_FIRST', label: `✅ Giữ [${cname}] & Kết thúc lượt`, btnClass: 'bg-emerald-600' },
          { choice: 'DRAW_SECOND', label: `⛏️ Đặt lại lên đỉnh & Rút lá thứ 2`, btnClass: 'bg-amber-600' },
        ],
      };
      refreshTurnDeadline(t);
      bumpState(t);
      return;
    }
    if (isBombLikeKey(firstCard)) {
      const second = t.deck.pop();
      t.deck.push(firstCard);
      deliverDrawnCard(t, player, second, false, false);
    } else {
      deliverDrawnCard(t, player, firstCard, false, false);
    }
    return;
  }
  if (actionType === 'RAISING_HECK') {
    if (t.deck.length === 0) {
      finishTurnStep(t);
      return;
    }
    const botCard = t.deck.shift()!;
    if (!player.isBot && !player.tempBotTakeover) {
      const cname = CARD_META[botCard === 'IMPLODING_BOMB_FACEUP' ? 'IMPLODING_BOMB' : botCard]?.vnName || botCard;
      t.waitingSpecialDecision = {
        type: 'RAISING_HECK',
        playerId: player.id,
        playerName: player.name,
        bottomCard: botCard,
        previewCardKey: botCard,
        title: '🔥 TRIỆU HỒI ĐỊA NGỤC: LÁ DƯỚI ĐÁY',
        desc: `Lá dưới đáy là [${cname}]. Lấy vào tay hay đặt lên đỉnh bẫy người sau?`,
        options: [
          { choice: 'TAKE_HAND', label: `🤲 Lấy [${cname}] vào tay`, btnClass: 'bg-emerald-600' },
          { choice: 'PUT_TOP', label: `🔥 Đặt [${cname}] lên ĐỈNH`, btnClass: 'bg-amber-600' },
        ],
      };
      refreshTurnDeadline(t);
      bumpState(t);
      return;
    }
    if (isBombLikeKey(botCard)) {
      t.deck.push(botCard);
      t.centerLog = `🔥 <b>${player.name}</b> đặt lá dưới đáy lên ĐỈNH!`;
      finishTurnStep(t);
    } else {
      deliverDrawnCard(t, player, botCard, true, false);
    }
    return;
  }
  if (actionType === 'ARMAGEDDON') {
    const opp = finalTarget && finalTarget.alive ? finalTarget : pickBotTarget(t, player);
    if (!opp) {
      finishTurnStep(t);
      return;
    }
    const godcatPlacement = demandedCardKey === 'TARGET' ? 'TARGET' : 'SELF';
    if (!opp.isBot && !opp.tempBotTakeover) {
      t.waitingSpecialDecision = {
        type: 'ARMAGEDDON_CHOICE',
        actorId: player.id,
        playerId: opp.id,
        playerName: opp.name,
        godcatPlacement,
        previewCardKey: null,
        title: `☄️ NGÀY TẬN THẾ: ${player.name.toUpperCase()} THÁCH ĐẤU BẠN!`,
        desc: `1 lá là Thần Mèo, 1 lá là Quỷ Mèo Nổ. Bạn chọn GIỮ hay ĐỔI?`,
        options: [
          { choice: 'KEEP', label: '🛡️ GIỮ NGUYÊN', btnClass: 'bg-blue-600' },
          { choice: 'SWAP', label: `🔄 ĐỔI CHỖ với ${player.name}`, btnClass: 'bg-amber-600' },
        ],
      };
      refreshTurnDeadline(t);
      bumpState(t);
      return;
    }
    const swaps = Math.random() < 0.5;
    const actorInitial = godcatPlacement === 'SELF';
    const actorGetsGodcat = swaps ? !actorInitial : actorInitial;
    const winP = actorGetsGodcat ? player : opp;
    const loseP = actorGetsGodcat ? opp : player;
    winP.hand.push('GODCAT');
    t.centerLog = `☄️ <b>NGÀY TẬN THẾ!</b> <b>${winP.name}</b> nhận <b>✨ Thần Mèo</b>, <b>${loseP.name}</b> dính <b>👹 Quỷ Mèo Nổ</b>!`;
    triggerDevilcatExplosion(t, loseP);
    return;
  }
  if (actionType === 'ALTER_3X' || actionType === 'ALTER_5X' || actionType === 'SHARE_FUTURE') {
    const maxC = actionType === 'ALTER_5X' ? 5 : 3;
    const count = Math.min(t.deck.length, maxC);
    const pulled: string[] = [];
    for (let i = 0; i < count; i++) pulled.push(t.deck.pop()!);
    if (!player.isBot && !player.tempBotTakeover && count > 0) {
      t.waitingAlter = { playerId: player.id, cards: pulled, shareWithNext: actionType === 'SHARE_FUTURE' };
      refreshTurnDeadline(t);
      bumpState(t);
      return;
    }
    const arranged = chooseBotAlterOrder(pulled);
    for (const c of arranged) t.deck.push(c);
    const topToBot = arranged.slice().reverse();
    setBotTopMemory(t, player.id, topToBot);
    if (actionType === 'SHARE_FUTURE') {
      const nextIdVal = getNextAlivePlayerId(t, t.currentTurn);
      const nextP = getPlayerById(t, nextIdVal);
      t.sharedFutureView = {
        id: nextId(t),
        fromId: player.id,
        fromName: player.name,
        targetId: nextIdVal,
        targetName: nextP?.name || 'Người kế tiếp',
        cards: topToBot.slice(0, 3),
      };
    }
    t.centerLog = `🪄 <b>${player.name}</b> sắp xếp lại đỉnh bộ bài!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'SWAP_TOP_BOTTOM') {
    if (t.deck.length >= 2) {
      const top = t.deck.pop()!;
      const bot = t.deck.shift()!;
      t.deck.push(bot);
      t.deck.unshift(top);
      invalidateTopMemory(t);
    }
    t.centerLog = `🔃 <b>${player.name}</b> tráo Đầu & Đuôi bộ bài!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'CATOMIC_BOMB') {
    const bombs = t.deck.filter((k) => k === 'BOMB' || k === 'DEVILCAT');
    t.deck = t.deck.filter((k) => k !== 'BOMB' && k !== 'DEVILCAT');
    shuffleDeck(t);
    for (const b of bombs) t.deck.push(b);
    t.centerLog = `☢️ <b>${player.name}</b> kích hoạt <b>BOM NGUYÊN TỬ</b> đưa ${bombs.length} quả Mèo Nổ lên ĐỈNH!`;
    finishTurnStep(t);
    return;
  }
  if (['GARBAGE_COLLECTION', 'POTLUCK', 'FEED_DEAD', 'GRAVE_ROBBER'].includes(actionType)) {
    const collected: Array<{ playerId: number; card: string }> = [];
    const pendingHumans: number[] = [];
    const orderIds: number[] = [];
    let participants: TablePlayer[] = [];
    if (actionType === 'GARBAGE_COLLECTION') participants = t.players.filter((x) => x.alive && x.hand.length > 0);
    else if (actionType === 'GRAVE_ROBBER') participants = t.players.filter((x) => !x.alive && x.hand.length > 0);
    else if (actionType === 'FEED_DEAD') participants = t.players.filter((x) => x.alive && x.id !== player.id && x.hand.length > 0);
    else if (actionType === 'POTLUCK') {
      const startArr = Math.max(0, t.players.findIndex((x) => x.id === player.id));
      for (let s = 0; s < t.players.length; s++) {
        const pl = t.players[(startArr + s * t.direction + t.players.length * 4) % t.players.length];
        if (pl && pl.alive && pl.hand.length > 0) {
          participants.push(pl);
          orderIds.push(pl.id);
        }
      }
    }
    for (const pl of participants) {
      if (pl.isBot || pl.tempBotTakeover) {
        const pIdx = chooseBotContributeIdx(pl);
        const chosen = pl.hand.splice(pIdx, 1)[0];
        if (pl.markedCard === chosen) pl.markedCard = null;
        collected.push({ playerId: pl.id, card: chosen });
        checkStreakingBombExplosion(t, pl);
      } else {
        pendingHumans.push(pl.id);
      }
    }
    const deadReceiver = finalTarget && !finalTarget.alive ? finalTarget : t.players.find((x) => !x.alive);
    t.waitingMassContribute = {
      mode: actionType,
      actorId: player.id,
      targetId: deadReceiver ? deadReceiver.id : null,
      title: `Chọn 1 lá bài (${cardName})`,
      desc: 'Bấm chọn 1 lá bài trên tay bạn:',
      pendingPlayerIds: pendingHumans,
      orderPlayerIds: orderIds,
      collectedCards: collected,
    };
    finalizeMassContributeIfComplete(t);
    return;
  }
  if (actionType === 'BURY') {
    if (t.deck.length > 0) {
      const top = t.deck.pop()!;
      const trapOwner = player.takeThatFrom !== null ? getPlayerById(t, player.takeThatFrom) : null;
      if (trapOwner && trapOwner.alive) {
        deliverDrawnCard(t, player, top, false, false);
        return;
      }
      if (!player.isBot && !player.tempBotTakeover) {
        const cname = CARD_META[top === 'IMPLODING_BOMB_FACEUP' ? 'IMPLODING_BOMB' : top]?.vnName || top;
        t.waitingInsert = {
          playerId: player.id,
          cardKey: top,
          endTurnAfter: true,
          title: `🕳️ CHÔN GIẤU: [${cname}]`,
          desc: 'Chọn vị trí để chôn lá bài vào chồng bài:',
        };
        refreshTurnDeadline(t);
        bumpState(t);
        return;
      }
      insertCardIntoDeck(t, isBombLikeKey(top) ? 0 : 'bottom', top);
      t.centerLog = `🕳️ <b>${player.name}</b> dùng <b>Chôn Giấu</b>!`;
    }
    finishTurnStep(t);
    return;
  }
  if (actionType === 'MARK') {
    if (finalTarget && finalTarget.hand.length > 0) {
      finalTarget.markedCard = finalTarget.hand[Math.floor(Math.random() * finalTarget.hand.length)];
      t.centerLog = `🎯 <b>${player.name}</b> đánh dấu làm lộ 1 lá của <b>${finalTarget.name}</b>!`;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'CURSE_CAT_BUTT') {
    if (finalTarget) {
      finalTarget.cursed = true;
      shuffleArray(finalTarget.hand);
      t.centerLog = `🍑 <b>${player.name}</b> nguyền rủa <b>${finalTarget.name}</b> bị Mù Bài!`;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'TOWER_OF_POWER') {
    player.hasCrown = true;
    if (t.towerStashPool.length > 0) player.crownStash.push(...t.towerStashPool.splice(0));
    t.centerLog = `👑 <b>${player.name}</b> đội <b>Vương Miện Tháp Quyền Lực</b>!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'ILL_TAKE_THAT') {
    if (finalTarget) {
      finalTarget.takeThatFrom = player.id;
      t.centerLog = `🧲 <b>${player.name}</b> gắn bẫy <b>Của Tao Nhé</b> lên <b>${finalTarget.name}</b>!`;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'BARKING_KITTEN') {
    let holder = t.players.find((x) => x.alive && x.id !== player.id && (x.hand.includes('BARKING_KITTEN') || x.barkingFaceUp));
    if (!holder && player.hand.includes('BARKING_KITTEN')) {
      player.hand.splice(player.hand.indexOf('BARKING_KITTEN'), 1);
      recordDiscard(t, 'BARKING_KITTEN');
      holder = pickBotTarget(t, player) || undefined;
    }
    if (holder) {
      if (holder.hand.includes('BARKING_KITTEN')) {
        holder.hand.splice(holder.hand.indexOf('BARKING_KITTEN'), 1);
        recordDiscard(t, 'BARKING_KITTEN');
      }
      holder.barkingFaceUp = false;
      player.barkingFaceUp = false;
      t.fxTrigger = { id: nextId(t), actionType: 'BARKING_KITTEN', cardKey: 'BARKING_KITTEN', actorId: player.id, targetId: holder.id };
      t.boomTriggerCount += 1;
      const usedDef = consumeOneDefuse(holder);
      if (usedDef) {
        recordDiscard(t, usedDef);
        t.centerLog = `🐶💥 <b>MÈO SỦA KÍCH NỔ!</b> <b>${holder.name}</b> mất 1 <b>${CARD_META[usedDef]?.vnName || usedDef}</b>!`;
      } else {
        handlePlayerDeathCleanup(t, holder);
        t.centerLog = `🐶💥 <b>MÈO SỦA KÍCH NỔ!</b> <b>${holder.name}</b> đã bay màu!`;
        emitEvent(t, {
          type: 'ELIMINATED',
          actorToken: holder.clientToken,
          actorName: holder.name,
          cardKey: 'BARKING_KITTEN',
          detail: `💀 ${holder.name} nổ vì Mèo Sủa tại ${t.tableLabel}!`,
        });
        if (checkWinCondition(t)) return;
      }
    } else {
      player.barkingFaceUp = true;
      t.centerLog = `🐶 <b>${player.name}</b> đặt ngửa <b>Mèo Sủa</b> trước mặt!`;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'THREE_OF_A_KIND') {
    if (finalTarget && demandedCardKey) {
      if (finalTarget.hasCrown && finalTarget.crownStash.length > 0) {
        const stolen = finalTarget.crownStash.pop()!;
        player.hand.push(stolen);
        recordVictimAlert(t, finalTarget, player, stolen, 'Đánh Bộ Ba (Vương Miện)');
        t.centerLog = `👑 <b>${player.name}</b> lấy 1 lá từ Vương Miện của <b>${finalTarget.name}</b>!`;
      } else {
        const fIdx = finalTarget.hand.indexOf(demandedCardKey);
        if (fIdx !== -1) {
          const stolen = finalTarget.hand.splice(fIdx, 1)[0];
          if (finalTarget.markedCard === stolen) finalTarget.markedCard = null;
          pruneAnnoyLocksForPlayer(finalTarget);
          player.hand.push(stolen);
          recordVictimAlert(t, finalTarget, player, stolen, 'Đánh Bộ Ba');
          t.centerLog = `👑 <b>${player.name}</b> lột lá <b>${CARD_META[demandedCardKey]?.vnName || demandedCardKey}</b> của <b>${finalTarget.name}</b>!`;
          if (checkStreakingBombExplosion(t, finalTarget)) return;
          if (handleStolenBombIntoHand(t, player, stolen, false)) return;
        } else {
          t.centerLog = `💨 <b>${player.name}</b> đòi hụt bài của <b>${finalTarget.name}</b>!`;
        }
      }
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'PAIR') {
    if (finalTarget) {
      if (finalTarget.hasCrown && finalTarget.crownStash.length > 0) {
        const stolen = finalTarget.crownStash.pop()!;
        player.hand.push(stolen);
        recordVictimAlert(t, finalTarget, player, stolen, 'Đánh Đôi (Vương Miện)');
      } else if (finalTarget.hand.length > 0) {
        if (!player.isBot && !player.tempBotTakeover) {
          shuffleArray(finalTarget.hand);
          t.waitingStealPick = { stealerId: player.id, stealerName: player.name, victimId: finalTarget.id, victimName: finalTarget.name };
          t.centerLog = `🐾 <b>${player.name}</b> đang bốc bài của <b>${finalTarget.name}</b>!`;
          refreshTurnDeadline(t);
          bumpState(t);
          return;
        }
        const stolen = finalTarget.hand.splice(Math.floor(Math.random() * finalTarget.hand.length), 1)[0];
        if (finalTarget.markedCard === stolen) finalTarget.markedCard = null;
        pruneAnnoyLocksForPlayer(finalTarget);
        player.hand.push(stolen);
        t.centerLog = `🐾 <b>${player.name}</b> cướp ngẫu nhiên 1 lá của <b>${finalTarget.name}</b>!`;
        if (checkStreakingBombExplosion(t, finalTarget)) return;
        if (handleStolenBombIntoHand(t, player, stolen, false)) return;
      }
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'FAVOR') {
    if (finalTarget) {
      if (finalTarget.hasCrown && finalTarget.crownStash.length > 0) {
        const stolen = finalTarget.crownStash.pop()!;
        player.hand.push(stolen);
        recordVictimAlert(t, finalTarget, player, stolen, 'Xin Xỏ');
      } else if (finalTarget.hand.length > 0) {
        if (!finalTarget.isBot && !finalTarget.tempBotTakeover) {
          t.waitingFavor = { requesterId: player.id, requesterName: player.name, victimId: finalTarget.id, victimName: finalTarget.name };
          t.centerLog = `🥺 Đang chờ <b>${finalTarget.name}</b> chọn 1 lá đưa cho <b>${player.name}</b>...`;
          refreshTurnDeadline(t);
          bumpState(t);
          return;
        }
        const stolen = finalTarget.hand.splice(chooseBotContributeIdx(finalTarget), 1)[0];
        if (finalTarget.markedCard === stolen) finalTarget.markedCard = null;
        pruneAnnoyLocksForPlayer(finalTarget);
        player.hand.push(stolen);
        t.centerLog = `🥺 <b>${finalTarget.name}</b> đưa 1 lá cho <b>${player.name}</b>!`;
        if (checkStreakingBombExplosion(t, finalTarget)) return;
        if (handleStolenBombIntoHand(t, player, stolen, false)) return;
      }
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'AMATEUR_ARCHAEOLOGY') {
    if (t.discardPile.length > 0) {
      if (!player.isBot && !player.tempBotTakeover) {
        t.waitingDiscardPick = { playerId: player.id, playerName: player.name, mode: 'ARCHAEOLOGY', excludeIdx: Math.max(0, t.discardPile.length - 1) };
        refreshTurnDeadline(t);
        bumpState(t);
        return;
      }
      const idx = Math.floor(Math.random() * t.discardPile.length);
      const taken = t.discardPile.splice(idx, 1)[0];
      t.lastPlayedCard = t.discardPile.length > 0 ? t.discardPile[t.discardPile.length - 1] : null;
      insertCardIntoDeck(t, 'random', taken);
      t.centerLog = `🏺 <b>${player.name}</b> dùng <b>Khảo Cổ</b> nhét lại 1 lá vào chồng bài!`;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'CREEPY_PEEKY') {
    const tgt = finalTarget && finalTarget.alive ? finalTarget : pickBotTarget(t, player, true);
    if (tgt && !player.isBot && !player.tempBotTakeover) {
      t.privatePeekView = {
        id: nextId(t),
        viewerId: player.id,
        title: `👀 NHÌN TRỘM BÀI CỦA ${tgt.name.toUpperCase()}`,
        desc: `Bài trên tay ${tgt.name}:`,
        cards: tgt.hand.slice(),
      };
    }
    t.centerLog = `👀 <b>${player.name}</b> nhìn trộm bài của <b>${tgt?.name || 'đối thủ'}</b>!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'TRIPLE_SLAP') {
    const curRem = t.isBeenAttacked || t.turnsToTake > 1 ? t.turnsToTake : 0;
    t.turnsToTake = curRem + 3;
    t.peakAttackTurns = Math.max(t.peakAttackTurns, t.turnsToTake);
    t.isBeenAttacked = true;
    t.lastSlapActive = true;
    if (onPlayerTurnCompleted(t, player)) return;
    const prevTurn = t.currentTurn;
    const nextTId = finalTarget && finalTarget.alive ? finalTarget.id : getNextAlivePlayerId(t, t.currentTurn);
    t.currentTurn = nextTId;
    t.totalTurnsPlayed += 1;
    recordTurnTransition(t, prevTurn, nextTId);
    const curT = getPlayerById(t, nextTId);
    t.centerLog = `👋🔥 <b>${player.name}</b> tung <b>Tam Tát</b> ép <b>${curT?.name || 'Mục tiêu'}</b> gánh <b>${t.turnsToTake} lượt</b>!`;
    checkSuddenDeathTrigger(t);
    refreshTurnDeadline(t);
    t.nextBotThinkAt = Date.now() + getBotDelayMs(t, 900);
    bumpState(t);
    return;
  }
  if (actionType === 'SLAP_1X') {
    const wasSlap = t.lastSlapActive;
    const curRem = t.isBeenAttacked || t.turnsToTake > 1 ? t.turnsToTake : 0;
    t.turnsToTake = curRem + 1;
    t.peakAttackTurns = Math.max(t.peakAttackTurns, t.turnsToTake);
    t.isBeenAttacked = true;
    t.lastSlapActive = true;
    if (wasSlap && finalTarget && finalTarget.alive && finalTarget.id !== player.id) {
      if (onPlayerTurnCompleted(t, player)) return;
      const prevTurn = t.currentTurn;
      t.currentTurn = finalTarget.id;
      t.totalTurnsPlayed += 1;
      recordTurnTransition(t, prevTurn, finalTarget.id);
      t.centerLog = `👋💥 <b>${player.name}</b> phản tát ép <b>${finalTarget.name}</b> gánh <b>${t.turnsToTake} lượt</b>!`;
      checkSuddenDeathTrigger(t);
      refreshTurnDeadline(t);
      t.nextBotThinkAt = Date.now() + getBotDelayMs(t, 900);
      bumpState(t);
      return;
    }
    t.centerLog = `👋 <b>${player.name}</b> dùng <b>Tát 1x</b> đẩy <b>${t.turnsToTake} lượt</b>!`;
    advanceNextPlayer(t);
    return;
  }
  if (actionType === 'COIN_TOSS') {
    const heads = Math.random() < 0.5;
    if (heads) {
      if (!player.isBot && !player.tempBotTakeover) {
        const aliveList = t.players.filter((x) => x.alive);
        t.waitingSpecialDecision = {
          type: 'COIN_TOSS_HEADS',
          playerId: player.id,
          playerName: player.name,
          previewCardKey: 'COIN_TOSS',
          title: '🪙 ĐỒNG XU RA MẶT NGỬA!',
          desc: 'Chọn 1 người phải rút ngay 1 lá bài:',
          options: aliveList.map((x) => ({
            choice: `TARGET_${x.id}`,
            label: `${x.avatar} ${x.name}${x.id === player.id ? ' (Tự rút)' : ''}`,
            btnClass: 'bg-amber-600',
          })),
        };
        refreshTurnDeadline(t);
        bumpState(t);
        return;
      }
      const chosenT = pickBotTarget(t, player) || player;
      t.centerLog = `🪙 <b>${player.name}</b> tung Đồng Xu ra NGỬA, ép <b>${chosenT.name}</b> rút 1 lá!`;
      executeDraw(t, chosenT, false, true);
      return;
    }
    t.centerLog = `🪙 <b>${player.name}</b> tung Đồng Xu ra SẤP và tự rút 1 lá!`;
    executeDraw(t, player, false, true);
    return;
  }
  if (actionType === 'ANTI_SHUFFLE_ROLLCALL') {
    const bombs = t.deck.filter((k) => k === 'BOMB' || k === 'DEVILCAT');
    t.deck = t.deck.filter((k) => k !== 'BOMB' && k !== 'DEVILCAT');
    for (const b of bombs) t.deck.push(b);
    t.antiShuffleBanForPlayerId = getNextAlivePlayerId(t, t.currentTurn);
    invalidateTopMemory(t);
    t.centerLog = `📢 <b>${player.name}</b> Điểm Danh Mèo Nổ đưa ${bombs.length} bom lên ĐỈNH & cấm Xào Bài!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'STEAL_A_CARD') {
    const tgt = finalTarget && finalTarget.alive ? finalTarget : pickBotTarget(t, player, true);
    if (tgt && tgt.hand.length > 0) {
      if (tgt.hasCrown && tgt.crownStash.length > 0) {
        player.hand.push(tgt.crownStash.pop()!);
      } else {
        const stolen = tgt.hand.splice(Math.floor(Math.random() * tgt.hand.length), 1)[0];
        if (tgt.markedCard === stolen) tgt.markedCard = null;
        pruneAnnoyLocksForPlayer(tgt);
        player.hand.push(stolen);
        recordVictimAlert(t, tgt, player, stolen, 'Trộm Bài');
        t.centerLog = `🥷 <b>${player.name}</b> trộm 1 lá bài từ tay <b>${tgt.name}</b>!`;
        if (checkStreakingBombExplosion(t, tgt)) return;
        if (handleStolenBombIntoHand(t, player, stolen, false)) return;
      }
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'ANNOY') {
    const tgt = finalTarget && finalTarget.alive ? finalTarget : pickBotTarget(t, player, true);
    if (tgt && tgt.hand.length > 0) {
      const lockable = tgt.hand.filter((k) => !isBombLikeKey(k));
      const pool = lockable.length > 0 ? lockable : tgt.hand;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      tgt.annoyedLocks.push({ cardKey: chosen, turnsLeft: 2 });
      t.centerLog = `😈🔒 <b>${player.name}</b> khóa 1 lá của <b>${tgt.name}</b> trong 2 lượt!`;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'FLIP_FLOP') {
    t.deck.reverse();
    invalidateTopMemory(t);
    t.centerLog = `🐟🔄 <b>${player.name}</b> Lật Đảo Ngược chồng bài!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'DISCARD_FORCE') {
    const tgt = finalTarget && finalTarget.alive ? finalTarget : pickBotTarget(t, player, true);
    if (tgt && tgt.hand.length > 0) {
      const discarded = tgt.hand.splice(Math.floor(Math.random() * tgt.hand.length), 1)[0];
      if (tgt.markedCard === discarded) tgt.markedCard = null;
      pruneAnnoyLocksForPlayer(tgt);
      recordDiscard(t, discarded);
      recordVictimAlert(t, tgt, player, discarded, 'Ép Bỏ Bài');
      t.centerLog = `🗑️💥 <b>${player.name}</b> ép <b>${tgt.name}</b> vứt bỏ 1 lá!`;
      if (checkStreakingBombExplosion(t, tgt)) return;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'SEARCH') {
    const count = Math.min(5, t.deck.length);
    const pulled: string[] = [];
    for (let i = 0; i < count; i++) pulled.push(t.deck.pop()!);
    if (pulled.length > 0) {
      if (!player.isBot && !player.tempBotTakeover) {
        t.waitingSearch = { playerId: player.id, cards: pulled };
        refreshTurnDeadline(t);
        bumpState(t);
        return;
      }
      let pIdx = pulled.findIndex((k) => !isBombLikeKey(k));
      if (pIdx === -1) pIdx = 0;
      const picked = pulled.splice(pIdx, 1)[0];
      for (const c of pulled) t.deck.push(c);
      shuffleDeck(t);
      deliverDrawnCard(t, player, picked, false, true);
      return;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return;
  }
  if (actionType === 'CHARITY_CASE') {
    const aliveCnt = Math.max(1, t.players.filter((x) => x.alive).length);
    t.waitingCharityDraws = { playerId: player.id, remaining: aliveCnt };
    t.centerLog = `🎁 <b>${player.name}</b> kích hoạt <b>Từ Thiện</b> (${aliveCnt} lá)!`;
    stepCharityCaseDraws(t, player);
    return;
  }

  t.centerLog = `✨ <b>${player.name}</b> vừa đánh lá <b>${cardName}</b>!`;
  refreshTurnDeadline(t);
  bumpState(t);
}

export function handleTableCommand(t: TableEngine, viewerToken: string, data: any): boolean {
  if (!t || !data || typeof data !== 'object' || !data.cmd) return false;
  if (t.paused && t.paused.active) return false;
  if (t.winner) return false;

  const p = getPlayerByToken(t, viewerToken);
  if (!p) return false;

  // Reset AFK timeout counter on genuine user action
  if (!p.isBot) p.consecutiveTimeouts = 0;

  if (data.cmd === 'ACK_SHARE_FUTURE') {
    if (t.sharedFutureView && (t.sharedFutureView.targetId === p.id || t.sharedFutureView.broadcastAll)) {
      t.sharedFutureView = null;
      refreshTurnDeadline(t);
      bumpState(t);
      return true;
    }
    return false;
  }
  if (data.cmd === 'ACK_PRIVATE_PEEK') {
    if (t.privatePeekView && t.privatePeekView.viewerId === p.id) {
      t.privatePeekView = null;
      refreshTurnDeadline(t);
      bumpState(t);
      return true;
    }
    return false;
  }

  if (data.cmd === 'SKIP_NOPE_WAIT') {
    if (!t.pendingNope || !p.alive) return false;
    t.skipNopeVotes.add(p.id);
    t.pendingNope.skipVoters = Array.from(t.skipNopeVotes);
    const eligible = Array.isArray(t.pendingNope.eligibleSkipIds) ? t.pendingNope.eligibleSkipIds : [];
    const allVoted = eligible.length > 0 && eligible.every((id: number) => t.skipNopeVotes.has(id));
    if (allVoted) {
      resolvePendingAction(t);
    } else {
      bumpState(t);
    }
    return true;
  }

  if (data.cmd === 'FORCE_RESOLVE_NOPE') {
    if (t.pendingNope && Date.now() >= (t.pendingNope.expiresAt || 0)) {
      resolvePendingAction(t);
      return true;
    }
    return false;
  }

  if (data.cmd === 'MASS_CONTRIBUTE_PICK') {
    if (!t.waitingMassContribute || !t.waitingMassContribute.pendingPlayerIds.includes(p.id)) return false;
    const mc = t.waitingMassContribute;
    mc.pendingPlayerIds = mc.pendingPlayerIds.filter((id: number) => id !== p.id);
    if (p.hand.length > 0) {
      const idx = Math.max(0, Math.min(parseInt(data.cardIndex, 10) || 0, p.hand.length - 1));
      const chosen = p.hand.splice(idx, 1)[0];
      if (p.markedCard === chosen) p.markedCard = null;
      mc.collectedCards.push({ playerId: p.id, card: chosen });
      checkStreakingBombExplosion(t, p);
    }
    finalizeMassContributeIfComplete(t);
    return true;
  }

  if (data.cmd === 'SPECIAL_DECISION') {
    if (!t.waitingSpecialDecision || t.waitingSpecialDecision.playerId !== p.id) return false;
    const sd = t.waitingSpecialDecision;
    t.waitingSpecialDecision = null;
    if (sd.type === 'DIG_DEEPER') {
      if (data.choice === 'KEEP_FIRST') {
        deliverDrawnCard(t, p, sd.firstCard, false, false);
      } else {
        executeDraw(t, p, false, false);
        t.deck.push(sd.firstCard);
      }
      return true;
    }
    if (sd.type === 'RAISING_HECK') {
      if (data.choice === 'TAKE_HAND') {
        deliverDrawnCard(t, p, sd.bottomCard, true, false);
      } else {
        t.deck.push(sd.bottomCard);
        finishTurnStep(t);
      }
      return true;
    }
    if (sd.type === 'ARMAGEDDON_CHOICE') {
      const actor = getPlayerById(t, sd.actorId);
      if (!actor) return false;
      const didSwap = data.choice === 'SWAP';
      const initialActor = sd.godcatPlacement === 'SELF';
      const actorGets = didSwap ? !initialActor : initialActor;
      const winP = actorGets ? actor : p;
      const loseP = actorGets ? p : actor;
      winP.hand.push('GODCAT');
      t.centerLog = `☄️ <b>NGÀY TẬN THẾ!</b> <b>${winP.name}</b> nhận <b>✨ Thần Mèo</b>, <b>${loseP.name}</b> dính <b>👹 Quỷ Mèo Nổ</b>!`;
      triggerDevilcatExplosion(t, loseP);
      return true;
    }
    if (sd.type === 'COIN_TOSS_HEADS') {
      const targetId = parseInt(String(data.choice || '').replace('TARGET_', ''), 10);
      const chosenP = getPlayerById(t, targetId) || p;
      t.centerLog = `🪙 <b>${p.name}</b> chỉ định <b>${chosenP.name}</b> rút 1 lá!`;
      executeDraw(t, chosenP, false, true);
      return true;
    }
    return false;
  }

  if (data.cmd === 'SEARCH_PICK') {
    if (!t.waitingSearch || t.waitingSearch.playerId !== p.id) return false;
    const ws = t.waitingSearch;
    t.waitingSearch = null;
    if (Array.isArray(ws.cards) && ws.cards.length > 0) {
      const idx = Math.max(0, Math.min(parseInt(data.pickIdx, 10) || 0, ws.cards.length - 1));
      const picked = ws.cards.splice(idx, 1)[0];
      for (const c of ws.cards) t.deck.push(c);
      shuffleDeck(t);
      deliverDrawnCard(t, p, picked, false, true);
      return true;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return true;
  }

  if (data.cmd === 'DISCARD_PICK') {
    if (!t.waitingDiscardPick || t.waitingDiscardPick.playerId !== p.id) return false;
    const dp = t.waitingDiscardPick;
    t.waitingDiscardPick = null;
    if (t.discardPile.length > 0) {
      const idx = Math.max(0, Math.min(parseInt(data.discardIdx, 10) || 0, t.discardPile.length - 1));
      const taken = t.discardPile.splice(idx, 1)[0];
      t.lastPlayedCard = t.discardPile.length > 0 ? t.discardPile[t.discardPile.length - 1] : null;
      if (dp.mode === 'ARCHAEOLOGY') {
        insertCardIntoDeck(t, 'random', taken);
      } else {
        p.hand.push(taken);
        if (handleStolenBombIntoHand(t, p, taken, false)) return true;
      }
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return true;
  }

  if (data.cmd === 'STEAL_PICK') {
    if (!t.waitingStealPick || t.waitingStealPick.stealerId !== p.id) return false;
    const victim = getPlayerById(t, t.waitingStealPick.victimId);
    t.waitingStealPick = null;
    if (victim && victim.hand.length > 0) {
      const idx = Math.max(0, Math.min(parseInt(data.cardIndex, 10) || 0, victim.hand.length - 1));
      const stolen = victim.hand.splice(idx, 1)[0];
      if (victim.markedCard === stolen) victim.markedCard = null;
      pruneAnnoyLocksForPlayer(victim);
      p.hand.push(stolen);
      recordVictimAlert(t, victim, p, stolen, 'Đánh Đôi');
      if (checkStreakingBombExplosion(t, victim)) return true;
      if (handleStolenBombIntoHand(t, p, stolen, false)) return true;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return true;
  }

  if (data.cmd === 'FAVOR_GIVE') {
    if (!t.waitingFavor || t.waitingFavor.victimId !== p.id) return false;
    const requester = getPlayerById(t, t.waitingFavor.requesterId);
    t.waitingFavor = null;
    if (requester && p.hand.length > 0) {
      const idx = Math.max(0, Math.min(parseInt(data.cardIndex, 10) || 0, p.hand.length - 1));
      const given = p.hand.splice(idx, 1)[0];
      if (p.markedCard === given) p.markedCard = null;
      pruneAnnoyLocksForPlayer(p);
      requester.hand.push(given);
      if (checkStreakingBombExplosion(t, p)) return true;
      if (handleStolenBombIntoHand(t, requester, given, false)) return true;
    }
    refreshTurnDeadline(t);
    bumpState(t);
    return true;
  }

  if (!p.alive) return false;

  if (data.cmd === 'ANTI_SHUFFLE_COUNTER') {
    if (!t.pendingNope || !t.pendingActionData) return false;
    if (t.pendingActionData.actionType !== 'SHUFFLE' || t.pendingNope.nopeCount % 2 !== 0) return false;
    if (!consumeSingleUnlockedCard(p, 'ANTI_SHUFFLE_NOW')) return false;
    recordDiscard(t, 'ANTI_SHUFFLE_NOW');
    const blockedActor = getPlayerById(t, t.pendingActionData.playerId);
    t.pendingNope = null;
    t.pendingActionData = null;
    t.skipNopeVotes.clear();
    t.fxTrigger = { id: nextId(t), actionType: 'NOPE', cardKey: 'ANTI_SHUFFLE_NOW', actorId: p.id, targetId: blockedActor?.id ?? null };
    t.centerLog = `🌽⚡ <b>${p.name}</b> chặn đứng lá <b>Xào Bài</b>!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return true;
  }

  if (data.cmd === 'NOW_PLAY') {
    if (data.cardKey === 'TIMEBOMB_DEFUSE' || (data.cardKey === 'GODCAT' && data.morphKey === 'TIMEBOMB_DEFUSE')) {
      if (p.timebombTurnsLeft <= 0) return false;
      const usedKey = data.cardKey === 'TIMEBOMB_DEFUSE' && consumeSingleUnlockedCard(p, 'TIMEBOMB_DEFUSE')
        ? 'TIMEBOMB_DEFUSE'
        : consumeSingleUnlockedCard(p, 'GODCAT')
          ? 'GODCAT'
          : null;
      if (!usedKey) return false;
      recordDiscard(t, usedKey);
      p.timebombTurnsLeft = 0;
      p.timebombFresh = false;
      t.fxTrigger = { id: nextId(t), actionType: 'DEFUSE', cardKey: usedKey, actorId: p.id, targetId: null };
      t.centerLog = `✂️⚡ <b>${p.name}</b> gỡ Bom Hẹn Giờ thành công!`;
      refreshTurnDeadline(t);
      bumpState(t);
      return true;
    }
    if (data.cardKey === 'ALTER_2X_NOW') {
      if (t.pendingNope || t.waitingInsert || t.waitingAlter || t.waitingFavor || t.waitingStealPick || t.waitingDiscardPick || t.waitingSpecialDecision || t.waitingMassContribute || t.waitingSearch || t.waitingCharityDraws) return false;
      if (!consumeSingleUnlockedCard(p, 'ALTER_2X_NOW')) return false;
      recordDiscard(t, 'ALTER_2X_NOW');
      const count = Math.min(2, t.deck.length);
      const pulled: string[] = [];
      for (let i = 0; i < count; i++) pulled.push(t.deck.pop()!);
      if (!p.isBot && !p.tempBotTakeover && count > 0) {
        t.waitingAlter = { playerId: p.id, cards: pulled, shareWithNext: false, preserveTurn: true };
        t.centerLog = `⏳⚡ <b>${p.name}</b> đánh <b>Sửa Tương Lai 2x (NOW)</b>!`;
        refreshTurnDeadline(t);
        bumpState(t);
        return true;
      }
      for (const c of pulled) t.deck.push(c);
      refreshTurnDeadline(t);
      bumpState(t);
      return true;
    }
    return false;
  }

  if (data.cmd === 'PLAY') {
    if (
      t.currentTurn !== p.id || t.pendingNope || t.waitingInsert || t.waitingAlter ||
      t.waitingFavor || t.waitingStealPick || t.waitingDiscardPick || t.waitingSpecialDecision ||
      t.waitingMassContribute || t.waitingSearch || t.waitingCharityDraws
    ) return false;

    const cCount = Number(data.comboCount || (data.isPair ? 2 : 1));
    const cInfo = CARD_META[data.cardKey];
    if (!cInfo) return false;

    let verifiedMorphKey: string | null = null;
    if (data.morphKey) {
      if (cCount !== 1 || data.cardKey !== 'GODCAT' || !ALLOWED_GODCAT_MORPH_KEYS.has(String(data.morphKey))) return false;
      verifiedMorphKey = String(data.morphKey);
    }

    const rawEff = verifiedMorphKey || (data.cardKey === 'CLONE' && t.lastActionCard ? t.lastActionCard : data.cardKey);
    if (rawEff === 'SHUFFLE' && cCount === 1 && t.antiShuffleBanForPlayerId === p.id) return false;

    const unlocked = getUnlockedHand(p);
    if (cCount === 5) {
      if (t.discardPile.length === 0) return false;
      const removed = Array.isArray(data.selectedCardKeys) && data.selectedCardKeys.length === 5
        ? removeExplicitUnlockedCatCards(p, data.selectedCardKeys, 5)
        : (canPlayFiveDifferentCats(unlocked) ? removeUnlockedFiveCats(p) : null);
      if (!removed) return false;
      for (const k of removed) recordDiscard(t, k);
      const lead = removed.find((k) => !CARD_META[k]?.isWildCat) || removed[0];
      startNopeCountdown(t, p, 'FIVE_OF_A_KIND', lead, 'BỘ 5 LÁ MÈO', null, data.demandedCardKey);
    } else if (cCount === 3) {
      const removed = Array.isArray(data.selectedCardKeys) && data.selectedCardKeys.length === 3
        ? removeExplicitUnlockedCatCards(p, data.selectedCardKeys, 3)
        : (getCatComboMaxCount(unlocked, data.cardKey) >= 3 ? removeUnlockedCatCombo(p, data.cardKey, 3) : null);
      if (!removed) return false;
      for (const k of removed) recordDiscard(t, k);
      const lead = removed.find((k) => !CARD_META[k]?.isWildCat) || removed[0];
      startNopeCountdown(t, p, 'THREE_OF_A_KIND', lead, `BỘ BA ${CARD_META[lead]?.vnName || lead}`, data.targetId, data.demandedCardKey);
    } else if (cCount === 2) {
      const removed = Array.isArray(data.selectedCardKeys) && data.selectedCardKeys.length === 2
        ? removeExplicitUnlockedCatCards(p, data.selectedCardKeys, 2)
        : (getCatComboMaxCount(unlocked, data.cardKey) >= 2 ? removeUnlockedCatCombo(p, data.cardKey, 2) : null);
      if (!removed) return false;
      for (const k of removed) recordDiscard(t, k);
      const lead = removed.find((k) => !CARD_META[k]?.isWildCat) || removed[0];
      startNopeCountdown(t, p, 'PAIR', lead, `ĐÔI ${CARD_META[lead]?.vnName || lead}`, data.targetId, null);
    } else {
      if (countUnlockedCard(p, data.cardKey) < 1) return false;
      let eff = verifiedMorphKey || data.cardKey;
      if (data.cardKey === 'CLONE') {
        if (!t.lastActionCard) return false;
        eff = t.lastActionCard;
      } else if (!cInfo.isCat && !['BOMB', 'DEVILCAT', 'IMPLODING_BOMB', 'TIMEBOMB_KITTEN', 'DEFUSE', 'ZOMBIE_KITTEN', 'NOPE', 'ANTI_SHUFFLE_NOW', 'TIMEBOMB_DEFUSE'].includes(eff)) {
        t.lastActionCard = eff;
      }
      consumeSingleUnlockedCard(p, data.cardKey);
      recordDiscard(t, data.cardKey);
      if (eff === 'BARKING_KITTEN') {
        t.pendingActionData = { playerId: p.id, actionType: 'BARKING_KITTEN', cardKey: data.cardKey, cardName: cInfo.vnName, targetId: null, demandedCardKey: null };
        t.pendingNope = { nopeCount: 0 };
        resolvePendingAction(t);
        checkStreakingBombExplosion(t, p);
        return true;
      }
      const disp = verifiedMorphKey ? `THẦN MÈO (${CARD_META[verifiedMorphKey]?.vnName || verifiedMorphKey})` : cInfo.vnName;
      startNopeCountdown(t, p, eff, verifiedMorphKey || data.cardKey, disp, data.targetId ?? null, data.demandedCardKey ?? null);
    }
    checkStreakingBombExplosion(t, p);
    return true;
  }

  if (data.cmd === 'NOPE') {
    if (!t.pendingNope) return false;
    if (!consumeSingleUnlockedCard(p, 'NOPE')) return false;
    recordDiscard(t, 'NOPE');
    t.pendingNope.nopeCount += 1;
    t.totalNopesPlayed += 1;
    t.pendingNope.cardKey = 'NOPE';
    t.pendingNope.actorId = p.id;
    t.pendingNope.animId = nextId(t);
    const nowMs = Date.now();
    const wMs = hasAnyActiveHuman(t) ? 4200 : 120;
    t.pendingNope.timer = Math.ceil(wMs / 1000);
    t.pendingNope.remainingMs = wMs;
    t.pendingNope.totalMs = wMs;
    t.pendingNope.startedAt = nowMs;
    t.pendingNope.expiresAt = nowMs + wMs;
    t.pendingNope.botCheckedNope = false;
    t.skipNopeVotes.clear();
    t.pendingNope.skipVoters = [];
    const origActor = getPlayerById(t, t.pendingActionData?.playerId);
    t.fxTrigger = {
      id: nextId(t),
      actionType: t.pendingNope.nopeCount % 2 === 1 ? 'NOPE' : 'YUP',
      cardKey: 'NOPE',
      actorId: p.id,
      targetId: origActor?.id ?? null,
    };
    emitEvent(t, {
      type: 'NOPE',
      actorToken: p.clientToken,
      actorName: p.name,
      targetToken: origActor?.clientToken,
      targetName: origActor?.name,
      detail: `⚡ ${p.name} vừa ${t.pendingNope.nopeCount % 2 === 1 ? 'NOPE' : 'YUP'} ${origActor?.name || 'đối thủ'}!`,
    });
    bumpState(t);
    return true;
  }

  if (data.cmd === 'DRAW') {
    if (
      t.currentTurn !== p.id || t.pendingNope || t.waitingInsert || t.waitingAlter ||
      t.waitingFavor || t.waitingStealPick || t.waitingDiscardPick || t.waitingSpecialDecision ||
      t.waitingMassContribute || t.waitingSearch || t.waitingCharityDraws
    ) return false;
    executeDraw(t, p, false, false);
    return true;
  }

  if (data.cmd === 'INSERT_CARD') {
    if (!t.waitingInsert || t.waitingInsert.playerId !== p.id) return false;
    const ins = t.waitingInsert;
    t.waitingInsert = null;
    insertCardIntoDeck(t, data.pos, ins.cardKey);
    t.centerLog = `🤫 <b>${p.name}</b> đã giấu lá bài vào chồng bài!`;
    emitEvent(t, {
      type: 'BOMB_PLANTED',
      actorToken: p.clientToken,
      actorName: p.name,
      detail: `💣 ${p.name} vừa gài lại Mèo Nổ vào bộ bài!`,
    });
    if (t.waitingCharityDraws) {
      const ch = getPlayerById(t, t.waitingCharityDraws.playerId);
      if (ch && ch.alive) stepCharityCaseDraws(t, ch);
      else {
        t.waitingCharityDraws = null;
        finishTurnStep(t);
      }
      return true;
    }
    if (ins.endTurnAfter) finishTurnStep(t);
    else {
      refreshTurnDeadline(t);
      bumpState(t);
    }
    return true;
  }

  if (data.cmd === 'ALTER_DONE') {
    if (!t.waitingAlter || t.waitingAlter.playerId !== p.id) return false;
    const alt = t.waitingAlter;
    if (!Array.isArray(data.newCards) || data.newCards.length !== alt.cards.length) return false;
    const exp = alt.cards.slice().sort();
    const rec = data.newCards.map((x: any) => String(x)).sort();
    for (let i = 0; i < exp.length; i++) {
      if (exp[i] !== rec[i]) return false;
    }
    t.waitingAlter = null;
    for (const c of data.newCards) t.deck.push(String(c));
    invalidateTopMemory(t);
    const topToBot = data.newCards.map((x: any) => String(x)).reverse();
    if (alt.shareWithNext) {
      const nId = getNextAlivePlayerId(t, t.currentTurn);
      const nP = getPlayerById(t, nId);
      t.sharedFutureView = {
        id: nextId(t),
        fromId: p.id,
        fromName: p.name,
        targetId: nId,
        targetName: nP?.name || 'Người kế tiếp',
        cards: topToBot.slice(0, 3),
      };
    }
    t.centerLog = `🪄 <b>${p.name}</b> vừa sắp xếp lại đỉnh bộ bài!`;
    refreshTurnDeadline(t);
    bumpState(t);
    return true;
  }

  return false;
}

function runSingleBotTurnAction(t: TableEngine, bot: TablePlayer) {
  if (!bot.alive || t.winner) return;
  const unlocked = getUnlockedHand(bot);
  const mem = t.botMemory.knownTopByBot[bot.id];
  const knowsTopBomb = !!(mem?.topIsBomb || t.topIsFaceUpImploding);

  // If bot knows top is bomb or is being attacked, try escape/attack cards first
  const hasAnyEscape = unlocked.some((k) => ['SUPER_SKIP', 'SKIP', 'ATTACK', 'TARGET_ATTACK', 'TRIPLE_SLAP', 'SLAP_1X', 'REVERSE', 'DRAW_BOTTOM', 'BURY'].includes(k));

  if ((knowsTopBomb || t.turnsToTake > 1 || Math.random() < 0.45) && !bot.cursed) {
    if (t.turnsToTake > 1 && unlocked.includes('SUPER_SKIP')) {
      handleTableCommand(t, bot.clientToken, { cmd: 'PLAY', cardKey: 'SUPER_SKIP' });
      return;
    }
    if ((knowsTopBomb || Math.random() < 0.42) && unlocked.includes('ATTACK')) {
      handleTableCommand(t, bot.clientToken, { cmd: 'PLAY', cardKey: 'ATTACK' });
      return;
    }
    if ((knowsTopBomb || Math.random() < 0.4) && unlocked.includes('TRIPLE_SLAP')) {
      const tgt = pickBotTarget(t, bot);
      handleTableCommand(t, bot.clientToken, { cmd: 'PLAY', cardKey: 'TRIPLE_SLAP', targetId: tgt?.id });
      return;
    }
    if ((knowsTopBomb || Math.random() < 0.4) && unlocked.includes('TARGET_ATTACK')) {
      const tgt = pickBotTarget(t, bot);
      handleTableCommand(t, bot.clientToken, { cmd: 'PLAY', cardKey: 'TARGET_ATTACK', targetId: tgt?.id });
      return;
    }
    if (knowsTopBomb && hasAnyEscape) {
      for (const esc of ['SKIP', 'REVERSE', 'DRAW_BOTTOM', 'BURY', 'SLAP_1X']) {
        if (unlocked.includes(esc)) {
          handleTableCommand(t, bot.clientToken, { cmd: 'PLAY', cardKey: esc });
          return;
        }
      }
    }
    if (knowsTopBomb && unlocked.includes('SHUFFLE') && t.antiShuffleBanForPlayerId !== bot.id) {
      handleTableCommand(t, bot.clientToken, { cmd: 'PLAY', cardKey: 'SHUFFLE' });
      return;
    }
    if (Math.random() < 0.35) {
      for (const k of ['SEE_5X', 'SEE', 'SEE_1X', 'ALTER_3X', 'ALTER_5X', 'FAVOR', 'STEAL_A_CARD', 'MARK', 'TOWER_OF_POWER', 'ILL_TAKE_THAT']) {
        if (unlocked.includes(k)) {
          const tgt = pickBotTarget(t, bot, k === 'FAVOR' || k === 'STEAL_A_CARD' || k === 'MARK');
          handleTableCommand(t, bot.clientToken, { cmd: 'PLAY', cardKey: k, targetId: tgt?.id });
          return;
        }
      }
      // Cat pair steal
      for (const catKey of ['CAT_BEARD', 'CAT_TACO', 'CAT_RAINBOW', 'CAT_POTATO', 'CAT_MELON']) {
        if (getCatComboMaxCount(unlocked, catKey) >= 2) {
          const tgt = pickBotTarget(t, bot, true);
          if (tgt) {
            handleTableCommand(t, bot.clientToken, { cmd: 'PLAY', cardKey: catKey, comboCount: 2, targetId: tgt.id });
            return;
          }
        }
      }
    }
    if (Math.random() < 0.3 && unlocked.includes('SKIP')) {
      handleTableCommand(t, bot.clientToken, { cmd: 'PLAY', cardKey: 'SKIP' });
      return;
    }
  }

  // Default: draw card
  handleTableCommand(t, bot.clientToken, { cmd: 'DRAW' });
}

export function tickTableEngine(t: TableEngine, now: number, spectatorsWatching = false): void {
  if (!t || t.winner || (t.paused && t.paused.active)) return;

  // 1. Delayed death/advance step
  if (t.pendingAdvanceTimeoutAt && now >= t.pendingAdvanceTimeoutAt) {
    const act = t.pendingAdvanceAction;
    t.pendingAdvanceTimeoutAt = null;
    t.pendingAdvanceAction = null;
    if (act === 'ADVANCE') advanceNextPlayer(t);
    else if (act === 'FINISH_STEP') finishTurnStep(t);
    return;
  }
  if (t.pendingAdvanceTimeoutAt) return;

  // 2. Pending Nope window
  if (t.pendingNope) {
    const remainMs = Math.max(0, (t.pendingNope.expiresAt || now) - now);
    t.pendingNope.remainingMs = remainMs;
    t.pendingNope.timer = Math.ceil(remainMs / 1000);
    if (!t.pendingNope.botCheckedNope && remainMs <= Math.min(2800, t.pendingNope.totalMs * 0.7)) {
      if (runBotNopeCheck(t)) return;
    }
    if (remainMs <= 0) {
      resolvePendingAction(t);
    }
    return;
  }

  // 3. Human timeout safeguard (auto-resolve blocking modals or auto-draw if Turn Timer expires)
  if (t.turnDeadlineAt && now >= t.turnDeadlineAt) {
    if (t.waitingInsert) {
      const actor = getPlayerById(t, t.waitingInsert.playerId);
      if (actor) {
        actor.consecutiveTimeouts += 1;
        handleTableCommand(t, actor.clientToken, { cmd: 'INSERT_CARD', pos: 'random' });
      }
      return;
    }
    if (t.waitingAlter) {
      const actor = getPlayerById(t, t.waitingAlter.playerId);
      if (actor) {
        actor.consecutiveTimeouts += 1;
        handleTableCommand(t, actor.clientToken, { cmd: 'ALTER_DONE', newCards: t.waitingAlter.cards.slice() });
      }
      return;
    }
    if (t.waitingFavor) {
      const victim = getPlayerById(t, t.waitingFavor.victimId);
      if (victim) {
        victim.consecutiveTimeouts += 1;
        handleTableCommand(t, victim.clientToken, { cmd: 'FAVOR_GIVE', cardIndex: 0 });
      }
      return;
    }
    if (t.waitingStealPick) {
      const stealer = getPlayerById(t, t.waitingStealPick.stealerId);
      if (stealer) {
        handleTableCommand(t, stealer.clientToken, { cmd: 'STEAL_PICK', cardIndex: 0 });
      }
      return;
    }
    if (t.waitingDiscardPick) {
      const picker = getPlayerById(t, t.waitingDiscardPick.playerId);
      if (picker) {
        handleTableCommand(t, picker.clientToken, { cmd: 'DISCARD_PICK', discardIdx: Math.max(0, t.discardPile.length - 1) });
      }
      return;
    }
    if (t.waitingSearch) {
      const searcher = getPlayerById(t, t.waitingSearch.playerId);
      if (searcher) {
        handleTableCommand(t, searcher.clientToken, { cmd: 'SEARCH_PICK', pickIdx: 0 });
      }
      return;
    }
    if (t.waitingSpecialDecision) {
      const decider = getPlayerById(t, t.waitingSpecialDecision.playerId);
      const firstChoice = t.waitingSpecialDecision.options?.[0]?.choice;
      if (decider && firstChoice) {
        handleTableCommand(t, decider.clientToken, { cmd: 'SPECIAL_DECISION', choice: firstChoice });
      }
      return;
    }
    if (t.waitingMassContribute && Array.isArray(t.waitingMassContribute.pendingPlayerIds) && t.waitingMassContribute.pendingPlayerIds.length > 0) {
      for (const pid of t.waitingMassContribute.pendingPlayerIds.slice()) {
        const pl = getPlayerById(t, pid);
        if (pl) {
          pl.consecutiveTimeouts += 1;
          handleTableCommand(t, pl.clientToken, { cmd: 'MASS_CONTRIBUTE_PICK', cardIndex: 0 });
        }
      }
      return;
    }
    const curP = getPlayerById(t, t.currentTurn);
    if (curP && curP.alive) {
      if (!curP.isBot) curP.consecutiveTimeouts += 1;
      t.centerLog = `⏱️ Hết giờ! Hệ thống tự động rút bài cho <b>${curP.name}</b>.`;
      handleTableCommand(t, curP.clientToken, { cmd: 'DRAW' });
      return;
    }
  }

  // 4. Bot Turn Execution (supports fast-forward when table has no active humans!)
  const hasBlockingModal = !!(
    t.waitingInsert || t.waitingAlter || t.waitingFavor || t.waitingStealPick ||
    t.waitingDiscardPick || t.waitingSpecialDecision || t.waitingMassContribute ||
    t.waitingSearch || t.waitingCharityDraws
  );
  if (hasBlockingModal) return;

  const curP = getPlayerById(t, t.currentTurn);
  if (!curP || !curP.alive) {
    advanceNextPlayer(t);
    return;
  }

  if ((curP.isBot || curP.tempBotTakeover) && now >= t.nextBotThinkAt) {
    // Allow bot-only tables to run up to 6 steps per tick so 200-player rounds progress crisply
    const steps = !hasAnyActiveHuman(t) && !spectatorsWatching ? 6 : 1;
    for (let s = 0; s < steps; s++) {
      if (t.winner || t.pendingNope || t.pendingAdvanceTimeoutAt) break;
      const activeP = getPlayerById(t, t.currentTurn);
      if (!activeP || !activeP.alive || (!activeP.isBot && !activeP.tempBotTakeover)) break;
      if (
        t.waitingInsert || t.waitingAlter || t.waitingFavor || t.waitingStealPick ||
        t.waitingDiscardPick || t.waitingSpecialDecision || t.waitingMassContribute ||
        t.waitingSearch || t.waitingCharityDraws
      ) break;
      runSingleBotTurnAction(t, activeP);
      if (!hasAnyActiveHuman(t) && !spectatorsWatching && t.pendingNope && !t.pendingNope.botCheckedNope) {
        runBotNopeCheck(t);
      }
      if (!hasAnyActiveHuman(t) && !spectatorsWatching && t.pendingNope) {
        resolvePendingAction(t);
      }
    }
    t.nextBotThinkAt = now + getBotDelayMs(t, 1350, spectatorsWatching);
  }
}

export function sanitizeTableStateForViewer(
  t: TableEngine,
  viewerToken: string,
  isSpectator: boolean,
  spectatorsSeeHands: boolean,
): any {
  const viewerOnTable = t.players.find((p) => p.clientToken === viewerToken) || null;
  const canSeeAllHands = isSpectator && spectatorsSeeHands;

  const players = t.players.map((p) => {
    const isOwner = !isSpectator && p.clientToken === viewerToken;
    const exposeHand = isOwner || canSeeAllHands;
    const maskedHand = exposeHand
      ? p.hand.slice()
      : p.hand.map((k) => (p.markedCard && k === p.markedCard ? k : 'BACK'));

    return {
      id: p.id,
      clientToken: isOwner ? p.clientToken : `seat-${p.id}`,
      name: p.name,
      avatar: p.avatar,
      isBot: p.isBot,
      disconnected: p.disconnected,
      tempBotTakeover: p.tempBotTakeover,
      alive: p.alive,
      hand: maskedHand,
      thinking: p.thinking,
      hasCrown: p.hasCrown,
      crownStash: p.crownStash.map(() => 'BACK'),
      cursed: p.cursed,
      blindCardsCount: p.blindCardsCount,
      takeThatFrom: p.takeThatFrom,
      markedCard: p.markedCard,
      barkingFaceUp: p.barkingFaceUp,
      timebombTurnsLeft: p.timebombTurnsLeft,
      timebombFresh: p.timebombFresh,
      annoyedLocks: isOwner ? p.annoyedLocks.slice() : p.annoyedLocks.map((l) => ({ cardKey: 'LOCKED', turnsLeft: l.turnsLeft })),
    };
  });

  const viewerId = viewerOnTable && !isSpectator ? viewerOnTable.id : -1;

  const privatePeekView = t.privatePeekView && (t.privatePeekView.viewerId === viewerId || canSeeAllHands)
    ? t.privatePeekView
    : null;

  const waitingInsert = t.waitingInsert
    ? (t.waitingInsert.playerId === viewerId || canSeeAllHands
        ? t.waitingInsert
        : { playerId: t.waitingInsert.playerId, cardKey: 'BACK', endTurnAfter: t.waitingInsert.endTurnAfter, title: t.waitingInsert.title, desc: '' })
    : null;

  const waitingAlter = t.waitingAlter
    ? (t.waitingAlter.playerId === viewerId || canSeeAllHands
        ? t.waitingAlter
        : { playerId: t.waitingAlter.playerId, cards: t.waitingAlter.cards.map(() => 'BACK'), shareWithNext: t.waitingAlter.shareWithNext })
    : null;

  const waitingSearch = t.waitingSearch
    ? (t.waitingSearch.playerId === viewerId || canSeeAllHands
        ? t.waitingSearch
        : { playerId: t.waitingSearch.playerId, cards: t.waitingSearch.cards.map(() => 'BACK') })
    : null;

  const waitingSpecialDecision = t.waitingSpecialDecision
    ? (t.waitingSpecialDecision.playerId === viewerId
        ? t.waitingSpecialDecision
        : { type: t.waitingSpecialDecision.type, playerId: t.waitingSpecialDecision.playerId, playerName: t.waitingSpecialDecision.playerName, title: t.waitingSpecialDecision.title, desc: '', options: [] })
    : null;

  return {
    gameMode: 'tournament',
    isTournament: true,
    tournamentSpectating: isSpectator || !viewerOnTable || !viewerOnTable.alive,
    tournamentTable: {
      tableId: t.tableId,
      tableIndex: t.tableIndex,
      tableLabel: t.tableLabel,
      round: t.round,
      isFinals: t.isFinals,
      turnTimerEnabled: t.turnTimerEnabled,
      turnTimerSec: t.suddenDeathActive ? 10 : t.turnTimerSec,
      turnDurationMs: (t.suddenDeathActive ? 10 : t.turnTimerSec) * 1000,
      turnDeadlineAt: t.turnDeadlineAt,
      suddenDeathActive: t.suddenDeathActive,
      spectatorsSeeHands: !!spectatorsSeeHands,
      spectatorCount: t.spectatorCount || 0,
    },
    turnTimerEnabled: t.turnTimerEnabled,
    turnDurationMs: (t.suddenDeathActive ? 10 : t.turnTimerSec) * 1000,
    turnDeadlineAt: t.turnDeadlineAt,
    isSandboxMode: false,
    isSoloPractice: false,
    matchEpoch: t.matchEpoch,
    stateSeq: t.stateSeq,
    paused: t.paused,
    players,
    deckCount: t.deck.length,
    discardPile: t.discardPile.slice(-24),
    currentTurn: t.currentTurn,
    recentTurnIds: t.recentTurnIds.slice(),
    direction: t.direction,
    coneHolder: t.coneHolder,
    turnsToTake: t.turnsToTake,
    isBeenAttacked: t.isBeenAttacked,
    lastPlayedCard: t.lastPlayedCard,
    lastActionCard: t.lastActionCard,
    topIsFaceUpImploding: t.topIsFaceUpImploding,
    antiShuffleBanForPlayerId: t.antiShuffleBanForPlayerId,
    lastSlapActive: t.lastSlapActive,
    centerLog: t.centerLog,
    pendingNope: t.pendingNope,
    waitingInsert,
    waitingAlter,
    waitingFavor: t.waitingFavor,
    waitingStealPick: t.waitingStealPick,
    waitingDiscardPick: t.waitingDiscardPick,
    waitingSpecialDecision,
    waitingMassContribute: t.waitingMassContribute
      ? {
          mode: t.waitingMassContribute.mode,
          actorId: t.waitingMassContribute.actorId,
          targetId: t.waitingMassContribute.targetId,
          title: t.waitingMassContribute.title,
          desc: t.waitingMassContribute.desc,
          pendingPlayerIds: t.waitingMassContribute.pendingPlayerIds,
        }
      : null,
    waitingSearch,
    waitingCharityDraws: t.waitingCharityDraws,
    sharedFutureView: t.sharedFutureView,
    privatePeekView,
    winner: t.winner,
    victimAlerts: t.victimAlerts.filter((v) => v.victimId === viewerId).slice(-4),
    boomTriggerCount: t.boomTriggerCount,
    fxTrigger: t.fxTrigger,
    drawAnimTrigger: t.drawAnimTrigger,
  };
}
