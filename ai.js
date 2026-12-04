// ==================== BỘ NÃO AI MÈO NỔ V2 (FAIR BELIEF + MULTI-STEP EV PLANNER + ZERO CHEATING) ====================

let botIQLevel = 400; // Mặc định 400 IQ (100 -> 400 IQ)

const AI_CARD_VALUE = {
    TIMEBOMB_DEFUSE: 112,
    DEFUSE: 108,
    GODCAT: 105,
    ZOMBIE_KITTEN: 98,
    SUPER_SKIP: 92,
    NOPE: 88,
    TRIPLE_SLAP: 86,
    TARGET_ATTACK: 82,
    ATTACK_DEAD: 80,
    ATTACK: 78,
    SKIP: 72,
    REVERSE: 70,
    DRAW_BOTTOM: 68,
    ALTER_5X: 67,
    SEARCH: 65,
    ALTER_3X: 64,
    ALTER_2X_NOW: 63,
    SLAP_1X: 61,
    STEAL_A_CARD: 58,
    ANNOY: 57,
    SEE_5X: 55,
    TOWER_OF_POWER: 54,
    DIG_DEEPER: 53,
    BURY: 52,
    CLAIRVOYANCE: 50,
    SEE: 49,
    SWAP_TOP_BOTTOM: 47,
    FLIP_FLOP: 46,
    SHUFFLE: 45,
    BARKING_KITTEN: 44,
    CLONE: 43,
    ANTI_SHUFFLE_NOW: 42,
    ANTI_SHUFFLE_ROLLCALL: 41,
    RAISING_HECK: 40,
    CATOMIC_BOMB: 38,
    FAVOR: 37,
    SHARE_FUTURE: 36,
    STREAKING_KITTEN: 35,
    FERAL_CAT: 34,
    SEE_1X: 33,
    CREEPY_PEEKY: 32,
    ILL_TAKE_THAT: 31,
    DISCARD_FORCE: 30,
    CURSE_CAT_BUTT: 29,
    ARMAGEDDON: 28,
    CHARITY_CASE: 27,
    GARBAGE_COLLECTION: 26,
    AMATEUR_ARCHAEOLOGY: 24,
    COIN_TOSS: 22,
    REVEAL_FUTURE: 20,
    MARK: 19,
    POTLUCK: 18,
    PERSONAL_ATTACK: 14
};

const PASS_ALL_TURN_CARDS = ["SUPER_SKIP", "TRIPLE_SLAP", "TARGET_ATTACK", "ATTACK_DEAD", "ATTACK", "SLAP_1X"];
const ATTACK_LIKE_CARDS = ["TRIPLE_SLAP", "TARGET_ATTACK", "ATTACK_DEAD", "ATTACK", "SLAP_1X"];
const SINGLE_SKIP_CARDS = ["SKIP", "REVERSE", "DRAW_BOTTOM"];
const DEFUSE_LIKE_CARDS = ["DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "GODCAT"];
const DECK_DISRUPT_CARDS = ["SHUFFLE", "SWAP_TOP_BOTTOM", "FLIP_FLOP", "SEARCH", "GARBAGE_COLLECTION"];
const PEEK_CARDS = ["SEE_5X", "SEE", "SEE_1X", "CLAIRVOYANCE", "REVEAL_FUTURE"];
const ALTER_CARDS = ["ALTER_5X", "ALTER_3X", "SHARE_FUTURE"];

function isBombLikeKey(k) {
    return !!(k && (k === "BOMB" || k === "DEVILCAT" || k.includes("IMPLODING_BOMB") || k === "TIMEBOMB_KITTEN"));
}

function isStreakingPocketableBomb(k) {
    return k === "BOMB" || k === "DEVILCAT";
}

function getCardTacticalValue(cardKey, needTimebombRescue = false) {
    if (!cardKey) return 10;
    if (needTimebombRescue && cardKey === "TIMEBOMB_DEFUSE") return 500;
    if (AI_CARD_VALUE[cardKey] !== undefined) return AI_CARD_VALUE[cardKey];
    if (typeof CARD_INFO !== "undefined" && CARD_INFO[cardKey] && CARD_INFO[cardKey].isCat) return 15;
    return 20;
}

// ==================== BỘ NHỚ CÔNG BẰNG & CÔ LẬP TUYỆT ĐỐI TỪNG BOT ====================
let botMemory = {
    knownTopCardIsBomb: false,
    knownSafeTopCards: 0,
    knownQueue: [],
    lastPeekedByPlayerId: null,
    defusesUsedCount: {},
    publicTopIsBomb: false,
    publicSafeTopCards: 0,
    publicKnownQueue: [],
    suspectTopIsBomb: false,
    suspectTopStrength: 0,
    publicBombsRemaining: null,
    privateByBot: {},
    temperamentByBot: {},
    turnTrace: { key: "", count: 0, actions: [] }
};

function resetBotMemory() {
    botMemory = {
        knownTopCardIsBomb: false,
        knownSafeTopCards: 0,
        knownQueue: [],
        lastPeekedByPlayerId: null,
        defusesUsedCount: {},
        publicTopIsBomb: false,
        publicSafeTopCards: 0,
        publicKnownQueue: [],
        suspectTopIsBomb: false,
        suspectTopStrength: 0,
        publicBombsRemaining: null,
        privateByBot: {},
        temperamentByBot: {},
        turnTrace: { key: "", count: 0, actions: [] }
    };
}

function setPublicBombsRemaining(count) {
    botMemory.publicBombsRemaining = Math.max(0, parseInt(count, 10) || 0);
}

function adjustPublicBombsRemaining(delta) {
    if (typeof botMemory.publicBombsRemaining !== "number") return;
    botMemory.publicBombsRemaining = Math.max(0, botMemory.publicBombsRemaining + (parseInt(delta, 10) || 0));
}

function getPublicDeckLen() {
    if (typeof G !== "undefined" && typeof G.deckCount === "number") return Math.max(0, G.deckCount);
    if (typeof hostDeck !== "undefined" && Array.isArray(hostDeck)) return hostDeck.length;
    return 0;
}

// Đếm số bom còn lại CHỈ dựa trên thông tin công khai (KHÔNG soi hostDeck -> không bao giờ biết ai đang giấu bom bằng Mèo Chạy Rông!)
function getPublicEstimatedBombsInDeck() {
    const deckLen = getPublicDeckLen();
    if (deckLen <= 0) return 0;
    if (typeof botMemory.publicBombsRemaining === "number") {
        return Math.max(0, Math.min(deckLen, botMemory.publicBombsRemaining));
    }
    const aliveCount = (typeof G !== "undefined" && Array.isArray(G.players))
        ? G.players.filter(x => x.alive).length
        : 2;
    return Math.max(1, Math.min(deckLen, aliveCount - 1));
}

function getBotPrivateSlot(botId) {
    if (!botMemory.privateByBot) botMemory.privateByBot = {};
    if (!botMemory.privateByBot[botId]) {
        botMemory.privateByBot[botId] = {
            knownTopCardIsBomb: false,
            knownSafeTopCards: 0,
            knownQueue: [],
            knownHandByTarget: {},
            knownNoDefuseByTarget: {}
        };
    }
    return botMemory.privateByBot[botId];
}

function syncLegacyBotMemoryFromPublic() {
    botMemory.knownQueue = Array.isArray(botMemory.publicKnownQueue) ? botMemory.publicKnownQueue.slice() : [];
    botMemory.knownTopCardIsBomb = !!botMemory.publicTopIsBomb;
    botMemory.knownSafeTopCards = botMemory.publicSafeTopCards || 0;
}

function setPublicTopMemory(queue = [], topIsBomb = false, safeCount = 0) {
    botMemory.publicKnownQueue = Array.isArray(queue) ? queue.slice() : [];
    botMemory.publicTopIsBomb = !!topIsBomb;
    botMemory.publicSafeTopCards = Math.max(0, safeCount || 0);
    if (topIsBomb) {
        botMemory.suspectTopIsBomb = true;
        botMemory.suspectTopStrength = 1.0;
    } else if (safeCount > 0) {
        botMemory.suspectTopIsBomb = false;
        botMemory.suspectTopStrength = 0;
    }
    syncLegacyBotMemoryFromPublic();
}

function setBotPrivateTopMemory(botId, queue = [], topIsBomb = false, safeCount = 0) {
    if (botId === null || botId === undefined) return;
    const priv = getBotPrivateSlot(botId);
    priv.knownQueue = Array.isArray(queue) ? queue.slice() : [];
    priv.knownTopCardIsBomb = !!topIsBomb;
    priv.knownSafeTopCards = Math.max(0, safeCount || 0);
}

// Xóa trí nhớ đỉnh bài của công khai và tất cả bot KHÁC (khi 1 người bí mật sửa hoặc nhét bài)
function invalidateOtherBotsTopMemory(exceptBotIds = []) {
    const keepSet = new Set((exceptBotIds || []).filter(id => id !== null && id !== undefined).map(id => String(id)));
    botMemory.publicKnownQueue = [];
    botMemory.publicTopIsBomb = false;
    botMemory.publicSafeTopCards = 0;
    botMemory.suspectTopIsBomb = false;
    botMemory.suspectTopStrength = 0;
    if (botMemory.privateByBot) {
        Object.keys(botMemory.privateByBot).forEach(bid => {
            if (keepSet.has(String(bid))) return;
            const slot = botMemory.privateByBot[bid];
            if (!slot) return;
            slot.knownQueue = [];
            slot.knownTopCardIsBomb = false;
            slot.knownSafeTopCards = 0;
        });
    }
    syncLegacyBotMemoryFromPublic();
}

function recordBotHandPeek(botId, targetId, cards = []) {
    if (botId === null || botId === undefined || targetId === null || targetId === undefined) return;
    const priv = getBotPrivateSlot(botId);
    priv.knownHandByTarget[targetId] = Array.isArray(cards) ? cards.slice() : [];
    const hasDef = priv.knownHandByTarget[targetId].some(k => DEFUSE_LIKE_CARDS.includes(k));
    priv.knownNoDefuseByTarget[targetId] = !hasDef;
}

function botKnowsTargetHasCard(observerBot, target, cardKey) {
    if (!target || !cardKey) return false;
    if (target.markedCard === cardKey) return true;
    if (!observerBot || !botMemory.privateByBot) return false;
    const priv = botMemory.privateByBot[observerBot.id];
    if (!priv || !priv.knownHandByTarget || !Array.isArray(priv.knownHandByTarget[target.id])) return false;
    return priv.knownHandByTarget[target.id].includes(cardKey);
}

function notifyBotMemoryTargetCardRemoved(targetId, cardKey = null, clearAll = false) {
    if (targetId === null || targetId === undefined || !botMemory.privateByBot) return;
    Object.keys(botMemory.privateByBot).forEach(bid => {
        const slot = botMemory.privateByBot[bid];
        if (!slot || !slot.knownHandByTarget) return;
        const arr = slot.knownHandByTarget[targetId];
        if (!Array.isArray(arr)) return;
        if (clearAll) {
            delete slot.knownHandByTarget[targetId];
            delete slot.knownNoDefuseByTarget[targetId];
            return;
        }
        if (cardKey) {
            const idx = arr.indexOf(cardKey);
            if (idx !== -1) arr.splice(idx, 1);
            const hasDef = arr.some(k => DEFUSE_LIKE_CARDS.includes(k));
            slot.knownNoDefuseByTarget[targetId] = !hasDef;
        }
    });
}

// Nhét bài vào bộ nhớ: TUYỆT ĐỐI KHÔNG RÒ RỈ VỊ TRÍ BOM BÍ MẬT CHO BOT KHÁC!
function insertIntoBotMemory(posFromTop, cardKey, actorBotId = null, isPublicTopPlacement = false) {
    const isBomb = isBombLikeKey(cardKey);
    const applyToSlot = (slot) => {
        if (!slot) return;
        if (posFromTop === "random" || posFromTop === undefined || posFromTop === null) {
            slot.knownQueue = [];
            slot.knownTopCardIsBomb = false;
            slot.knownSafeTopCards = 0;
            return;
        }
        if (posFromTop === "bottom") return;
        const idx = Math.max(0, parseInt(posFromTop, 10) || 0);
        if (idx === 0) {
            slot.knownQueue.unshift(cardKey);
            slot.knownTopCardIsBomb = isBomb;
            slot.knownSafeTopCards = isBomb ? 0 : (slot.knownSafeTopCards + 1);
        } else if (slot.knownQueue.length >= idx) {
            slot.knownQueue.splice(idx, 0, cardKey);
        } else if (isBomb) {
            while (slot.knownQueue.length < idx) slot.knownQueue.push("__UNKNOWN__");
            slot.knownQueue.splice(idx, 0, cardKey);
        }
    };

    if (posFromTop === "random" || posFromTop === undefined || posFromTop === null) {
        invalidateBotTopMemory();
        return;
    }

    if (isPublicTopPlacement && parseInt(posFromTop, 10) === 0) {
        // Công khai thấy 1 lá bí ẩn đặt lên đỉnh (Dig Deeper / Raising Heck)
        botMemory.publicKnownQueue.unshift("__UNKNOWN__");
        botMemory.publicTopIsBomb = false;
        botMemory.publicSafeTopCards = 0;
        botMemory.suspectTopIsBomb = true;
        botMemory.suspectTopStrength = 0.62;
        if (botMemory.privateByBot) {
            Object.keys(botMemory.privateByBot).forEach(bid => {
                if (actorBotId !== null && actorBotId !== undefined && String(bid) === String(actorBotId)) return;
                const slot = botMemory.privateByBot[bid];
                if (!slot) return;
                slot.knownQueue.unshift("__UNKNOWN__");
                slot.knownTopCardIsBomb = false;
                slot.knownSafeTopCards = 0;
            });
        }
        if (actorBotId !== null && actorBotId !== undefined) {
            applyToSlot(getBotPrivateSlot(actorBotId));
        }
        syncLegacyBotMemoryFromPublic();
        return;
    }

    // Nhét bí mật (Gỡ Bom / Chôn Giấu / Mèo Nổ Xám):
    // Xóa trí nhớ đỉnh của mọi người khác (vì không ai biết vị trí chèn). KHÔNG BAO GIỜ rò rỉ posFromTop === 0!
    const keepIds = (actorBotId !== null && actorBotId !== undefined) ? [actorBotId] : [];
    invalidateOtherBotsTopMemory(keepIds);

    if (actorBotId !== null && actorBotId !== undefined) {
        applyToSlot(getBotPrivateSlot(actorBotId));
    }
}

function advanceBotMemoryOnTopDraw() {
    if (botMemory.publicSafeTopCards > 0) botMemory.publicSafeTopCards--;
    if (botMemory.publicKnownQueue.length > 0) botMemory.publicKnownQueue.shift();
    if (botMemory.publicKnownQueue.length > 0 && botMemory.publicKnownQueue[0] !== "__UNKNOWN__") {
        const nextPub = botMemory.publicKnownQueue[0];
        botMemory.publicTopIsBomb = isBombLikeKey(nextPub);
        if (botMemory.publicTopIsBomb) botMemory.publicSafeTopCards = 0;
    } else {
        botMemory.publicTopIsBomb = false;
    }
    botMemory.suspectTopIsBomb = botMemory.publicTopIsBomb;
    botMemory.suspectTopStrength = botMemory.publicTopIsBomb ? 1.0 : 0;

    if (botMemory.privateByBot) {
        Object.keys(botMemory.privateByBot).forEach(bid => {
            const slot = botMemory.privateByBot[bid];
            if (!slot) return;
            if (slot.knownSafeTopCards > 0) slot.knownSafeTopCards--;
            if (slot.knownQueue.length > 0) slot.knownQueue.shift();
            if (slot.knownQueue.length > 0 && slot.knownQueue[0] !== "__UNKNOWN__") {
                const nextK = slot.knownQueue[0];
                slot.knownTopCardIsBomb = isBombLikeKey(nextK);
                if (slot.knownTopCardIsBomb) slot.knownSafeTopCards = 0;
            } else {
                slot.knownTopCardIsBomb = false;
            }
        });
    }
    syncLegacyBotMemoryFromPublic();
}

function invalidateBotTopMemory() {
    botMemory.publicKnownQueue = [];
    botMemory.publicTopIsBomb = false;
    botMemory.publicSafeTopCards = 0;
    botMemory.suspectTopIsBomb = false;
    botMemory.suspectTopStrength = 0;
    botMemory.lastPeekedByPlayerId = null;
    if (botMemory.privateByBot) {
        Object.keys(botMemory.privateByBot).forEach(bid => {
            const slot = botMemory.privateByBot[bid];
            if (!slot) return;
            slot.knownQueue = [];
            slot.knownTopCardIsBomb = false;
            slot.knownSafeTopCards = 0;
        });
    }
    syncLegacyBotMemoryFromPublic();
}

function getBotTopKnowledge(bot) {
    const priv = (bot && bot.id !== undefined && botMemory.privateByBot) ? botMemory.privateByBot[bot.id] : null;
    const privQueue = (priv && Array.isArray(priv.knownQueue)) ? priv.knownQueue : [];
    const pubQueue = Array.isArray(botMemory.publicKnownQueue) ? botMemory.publicKnownQueue : [];
    const maxLen = Math.max(privQueue.length, pubQueue.length);

    // Gộp hợp pháp giữa kiến thức công khai và trí nhớ riêng của chính con bot này
    const mergedQueue = [];
    for (let i = 0; i < maxLen; i++) {
        const pk = privQueue[i];
        const bk = pubQueue[i];
        if (pk && pk !== "__UNKNOWN__") mergedQueue.push(pk);
        else if (bk && bk !== "__UNKNOWN__") mergedQueue.push(bk);
        else mergedQueue.push("__UNKNOWN__");
    }

    const topCard = (mergedQueue.length > 0 && mergedQueue[0] !== "__UNKNOWN__") ? mergedQueue[0] : null;
    const secondCard = (mergedQueue.length > 1 && mergedQueue[1] !== "__UNKNOWN__") ? mergedQueue[1] : null;
    const thirdCard = (mergedQueue.length > 2 && mergedQueue[2] !== "__UNKNOWN__") ? mergedQueue[2] : null;

    const isTopFaceUpImploding = !!(typeof G !== "undefined" && G.topIsFaceUpImploding);
    const isTopDead = !!(
        isTopFaceUpImploding ||
        botMemory.publicTopIsBomb ||
        (priv && priv.knownTopCardIsBomb) ||
        (topCard && isBombLikeKey(topCard))
    );
    const isSecondDead = !!(secondCard && isBombLikeKey(secondCard));
    const isThirdDead = !!(thirdCard && isBombLikeKey(thirdCard));

    let safePrefix = 0;
    if (!isTopDead) {
        for (let i = 0; i < mergedQueue.length; i++) {
            if (!mergedQueue[i] || mergedQueue[i] === "__UNKNOWN__" || isBombLikeKey(mergedQueue[i])) break;
            safePrefix++;
        }
    }
    const knownSafe = isTopDead
        ? 0
        : Math.max(
            botMemory.publicSafeTopCards || 0,
            priv ? (priv.knownSafeTopCards || 0) : 0,
            safePrefix
        );

    const suspectStrength = isTopDead
        ? 1.0
        : (knownSafe > 0 ? 0 : (botMemory.suspectTopIsBomb ? Math.max(0.45, botMemory.suspectTopStrength || 0.55) : 0));

    return {
        queue: mergedQueue,
        topCard: isTopFaceUpImploding ? "IMPLODING_BOMB_FACEUP" : topCard,
        secondCard,
        thirdCard,
        isTopDead,
        isSecondDead,
        isThirdDead,
        isTopFaceUpImploding,
        knownSafe,
        suspectTopDead: suspectStrength > 0,
        suspectStrength
    };
}

function getPrevAlivePlayerId(fromId) {
    if (!G || !Array.isArray(G.players) || G.players.length === 0) return fromId;
    const len = G.players.length;
    const startIdx = G.players.findIndex(x => x.id === fromId);
    if (startIdx < 0) return fromId;
    const revDir = -(G.direction || 1);
    for (let step = 1; step <= len; step++) {
        const idx = ((startIdx + step * revDir) % len + len) % len;
        if (G.players[idx] && G.players[idx].alive) return G.players[idx].id;
    }
    return fromId;
}

// ==================== TÍNH CÁCH & NHỊP ĐỘ BOT ====================
const DYNAMIC_PERSONA_POOL = [
    { title: "Kẻ Gài Bẫy Tâm Lý", style: "trap_master", desc: "Dùng Sửa Tương Lai đặt Mèo Nổ lên đỉnh rồi đánh Skip/Attack ám sát người kế tiếp." },
    { title: "Sát Thủ Đếm Bài", style: "card_counter", desc: "Nhớ từng lá Gỡ Bom và Nope đã đánh ra để tung Bộ Ba đòi đúng lá chí mạng." },
    { title: "Trùm Phản Đòn Nope", style: "nope_sniper", desc: "Kiên nhẫn om Nope chờ lúc đối thủ định trốn bom mới tung ra chặn đứng." },
    { title: "Đạo Chích Lột Đồ", style: "heist_king", desc: "Tích trữ Mèo Hoang, Thần Mèo để đánh Đôi / Bộ Ba / Bộ 5 lột sạch bài phòng thủ." },
    { title: "Kẻ Đâm Sau Lưng", style: "backstabber", desc: "Nhắm Tấn Công Chỉ Định, Mù Bài và Của Tao Nhé vào người ít bài thoát hiểm nhất." },
    { title: "Kiện Tướng Phòng Thủ", style: "fortress", desc: "Tính xác suất nổ từng phần trăm, ưu tiên đội Tháp Quyền Lực và gom Gỡ Bom." },
    { title: "Thao Túng Thời Gian", style: "chrono_lord", desc: "Dùng Đảo Chiều, Tráo Đầu Đuôi, Đào Sâu để đảo lộn tính toán của cả bàn." },
    { title: "Kẻ Hủy Diệt Bàn Đấu", style: "apocalypse", desc: "Đam mê Bom Nguyên Tử, Ngày Tận Thế và Mèo Sủa ép cả bàn vào thế sinh tử." },
    { title: "Thiền Sư Ẩn Dật", style: "zen_monk", desc: "Ít đánh linh tinh, âm thầm giữ Thần Mèo và Siêu Bỏ Lượt để lật kèo phút chót." },
    { title: "Thợ Săn Lạnh Lùng", style: "assassin", desc: "Theo dõi ai vừa mất Defuse để dồn toàn bộ hỏa lực kết liễu người đó." },
    { title: "Chúa Hề Hỗn Loạn", style: "chaos_jester", desc: "Liên tục Xào Bài, Thu Gom Rác và Góp Gạo phá sạch kế hoạch soi bài của mọi người." },
    { title: "Chiến Binh Cuồng Nộ", style: "berserker", desc: "Thấy Tấn Công 2X hoặc Tự Tấn Công là dồn chuỗi lượt cực gắt." },
    { title: "Nhà Toán Học Băng Giá", style: "ice_strategist", desc: "Chỉ rút bài khi tỷ lệ an toàn cao hoặc đã soi đỉnh bài rõ ràng." },
    { title: "Nghệ Sĩ Tẩu Thoát", style: "escape_artist", desc: "Ưu tiên giữ Skip, Rút Đáy, Đào Sâu để né mọi quả bom trên đỉnh." },
    { title: "Chiến Thuật Bầy Đàn", style: "swarm_tactician", desc: "Quấy rối liên hoàn bằng Đánh Dấu và Mù Bài làm đối thủ rối loạn." },
    { title: "Vệ Binh Vương Miện", style: "crown_guardian", desc: "Nhanh chóng đội Tháp Quyền Lực để bảo vệ bài quý khỏi các pha cướp." },
    { title: "Tay Chơi Liều Lĩnh", style: "gambler", desc: "Dám tung Ngày Tận Thế và Triệu Hồi Địa Ngục đấu trí trực diện." },
    { title: "Pháp Sư Chiêu Hồn", style: "necromancer", desc: "Tận dụng Tấn Công Vong Hồn, Cúng Cô Hồn và Mèo Zombie khi có người bị loại." },
    { title: "Bậc Thầy Thấu Thị", style: "oracle", desc: "Luôn ưu tiên Xem Tương Lai 5X, Thấu Thị Wifi để nắm trọn bản đồ bộ bài." },
    { title: "Bóng Ma Phản Bội", style: "phantom", desc: "Giả vờ ít bài rồi bất ngờ dùng Nhân Bản và Bộ 5 đào mộ lật ngược thế trận." }
];

function getBotTemperament(bot) {
    if (!bot) return { aggression: 0.55, patience: 0.65, greed: 0.55, bluff: 0.35, riskTol: 0.16 };
    if (botMemory.temperamentByBot && botMemory.temperamentByBot[bot.id]) {
        return botMemory.temperamentByBot[bot.id];
    }
    const s = bot.personaStyle || bot.style || "tactical";
    const jitter = () => (Math.random() - 0.5) * 0.12;
    const clamp01 = (v) => Math.max(0.15, Math.min(0.92, v));
    let base = { aggression: 0.58, patience: 0.65, greed: 0.58, bluff: 0.35, riskTol: 0.16 };

    if (["assassin", "berserker", "apocalypse", "backstabber"].includes(s)) {
        base = { aggression: 0.84, patience: 0.48, greed: 0.62, bluff: 0.45, riskTol: 0.20 };
    } else if (["zen_monk", "fortress", "ice_strategist", "crown_guardian"].includes(s)) {
        base = { aggression: 0.40, patience: 0.86, greed: 0.52, bluff: 0.28, riskTol: 0.12 };
    } else if (["trap_master", "oracle", "card_counter", "nope_sniper"].includes(s)) {
        base = { aggression: 0.70, patience: 0.76, greed: 0.64, bluff: 0.54, riskTol: 0.15 };
    } else if (["heist_king", "necromancer", "swarm_tactician"].includes(s)) {
        base = { aggression: 0.68, patience: 0.56, greed: 0.86, bluff: 0.38, riskTol: 0.18 };
    } else if (["chaos_jester", "gambler", "chrono_lord", "phantom"].includes(s)) {
        base = { aggression: 0.66, patience: 0.52, greed: 0.62, bluff: 0.65, riskTol: 0.21 };
    }

    const res = {
        aggression: clamp01(base.aggression + jitter()),
        patience: clamp01(base.patience + jitter()),
        greed: clamp01(base.greed + jitter()),
        bluff: clamp01(base.bluff + jitter()),
        riskTol: Math.max(0.09, Math.min(0.26, base.riskTol + (Math.random() - 0.5) * 0.04))
    };
    if (!botMemory.temperamentByBot) botMemory.temperamentByBot = {};
    botMemory.temperamentByBot[bot.id] = res;
    return res;
}

function getBotTurnDelayMs(baseMs = 2400) {
    const aliveCount = (typeof G !== "undefined" && Array.isArray(G.players))
        ? G.players.filter(x => x.alive).length
        : 4;
    if (aliveCount >= 28) return Math.max(260, Math.min(440, Math.round(baseMs * 0.16)));
    if (aliveCount >= 16) return Math.max(480, Math.min(760, Math.round(baseMs * 0.28)));
    if (aliveCount >= 10) return Math.max(780, Math.min(1200, Math.round(baseMs * 0.45)));
    if (aliveCount >= 6) return Math.max(1050, Math.min(1650, Math.round(baseMs * 0.62)));
    return Math.max(1250, Math.min(2000, Math.round(baseMs * 0.76)));
}

function getBotThinkDurationMs(aliveCount) {
    if (aliveCount >= 28) return 200 + Math.floor(Math.random() * 160);
    if (aliveCount >= 16) return 380 + Math.floor(Math.random() * 240);
    if (aliveCount >= 10) return 680 + Math.floor(Math.random() * 400);
    if (aliveCount >= 6) return 950 + Math.floor(Math.random() * 520);
    return 1150 + Math.floor(Math.random() * 650);
}

function updateBotIQSlider(val) {
    botIQLevel = parseInt(val, 10) || 400;
    const badge = document.getElementById("bot-iq-badge") || document.getElementById("bot-iq-readout");
    const desc = document.getElementById("bot-iq-desc");
    if (!badge || !desc) return;

    if (botIQLevel <= 150) {
        badge.innerText = `🌱 ${botIQLevel} IQ · Tập Sự`;
        badge.className = "font-display text-xs font-extrabold text-[#2f6e30]";
        desc.innerText = "Bot đánh giải trí nhẹ nhàng, đôi khi rút liều và ít khi dùng Nope chặn hiểm.";
    } else if (botIQLevel <= 250) {
        badge.innerText = `⚡ ${botIQLevel} IQ · Cao Thủ`;
        badge.className = "font-display text-xs font-extrabold text-[#9a5508]";
        desc.innerText = "Bot biết tính xác suất bom, chủ động cướp bài, soi đỉnh trước khi né và gài bẫy hợp lý.";
    } else if (botIQLevel <= 350) {
        badge.innerText = `👑 ${botIQLevel} IQ · Đại Kiện Tướng`;
        badge.className = "font-display text-xs font-extrabold text-[#c23b22]";
        desc.innerText = "Bot lập kế hoạch nhiều bước (Soi → Khóa/Cướp → Đẩy Bom), đếm Defuse công khai và chọn hướng Đảo Chiều tối ưu.";
    } else {
        badge.innerText = `🔥 ${botIQLevel} IQ · Thần Bài`;
        badge.className = "font-display text-xs font-extrabold text-[#e8462a]";
        desc.innerText = "AI tính kỳ vọng EV chuẩn xác, hoàn toàn công bằng không soi trộm, gài bẫy #2 và bắn Nope chí mạng!";
    }
}

function randomizeBotPersonasForNewMatch(players) {
    const shuffled = DYNAMIC_PERSONA_POOL.slice().sort(() => Math.random() - 0.5);
    let idx = 0;
    players.forEach(p => {
        if (p.isBot) {
            const matched = p.style ? DYNAMIC_PERSONA_POOL.find(d => d.style === p.style) : null;
            const chosen = matched || shuffled[idx % shuffled.length];
            idx++;
            p.personaTitle = chosen.title;
            p.personaStyle = chosen.style;
            p.persona = `${chosen.title} (${chosen.desc})`;
            p.chat = "";
        }
    });
}

// ==================== SUY LUẬN HÀNH VI CÔNG KHAI (BEHAVIORAL DEDUCTION) ====================
function botRecordPlayerAction(actor, actionType) {
    if (!actor) return;
    if (["SEE", "SEE_1X", "SEE_5X", "ALTER_3X", "ALTER_5X", "ALTER_2X_NOW", "SHARE_FUTURE", "CLAIRVOYANCE"].includes(actionType)) {
        botMemory.lastPeekedByPlayerId = actor.id;
    } else if (["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "REVERSE", "DRAW_BOTTOM", "TRIPLE_SLAP", "SLAP_1X"].includes(actionType)) {
        if (botMemory.lastPeekedByPlayerId === actor.id && botIQLevel >= 220) {
            botMemory.suspectTopIsBomb = true;
            botMemory.suspectTopStrength = Math.max(botMemory.suspectTopStrength || 0, 0.64);
        }
        botMemory.lastPeekedByPlayerId = null;
    } else if (actionType === "DRAW") {
        botMemory.lastPeekedByPlayerId = null;
    }
}

// ==================== PHÂN TÍCH ĐỐI THỦ (CHỈ DÙNG THÔNG TIN CÔNG KHAI + CREEPY PEEKY CỦA CHÍNH BOT) ====================
function estimateTargetDefenseScore(observerBot, opp) {
    if (!opp || !opp.alive) return 99;
    const priv = observerBot ? getBotPrivateSlot(observerBot.id) : null;
    if (priv && priv.knownHandByTarget && Array.isArray(priv.knownHandByTarget[opp.id])) {
        const knownHand = priv.knownHandByTarget[opp.id];
        if (Math.abs(knownHand.length - opp.hand.length) <= 1) {
            return knownHand.filter(k => DEFUSE_LIKE_CARDS.includes(k)).length;
        }
    }
    if (opp.markedCard && DEFUSE_LIKE_CARDS.includes(opp.markedCard)) {
        return 1.35;
    }
    const used = (botMemory.defusesUsedCount && botMemory.defusesUsedCount[opp.id]) ? botMemory.defusesUsedCount[opp.id] : 0;
    const baseEst = Math.max(0, 1.0 - used * 0.90);
    const handAdj = opp.hand.length >= 10 ? 0.45 : (opp.hand.length <= 2 ? -0.45 : (opp.hand.length <= 4 ? -0.15 : 0));
    return Math.max(0, baseEst + handAdj);
}

function getValidOpponentsForBot(bot, requireNonEmpty = true) {
    let targets = G.players.filter(x => {
        if (!x.alive || x.id === bot.id) return false;
        if (!requireNonEmpty) return true;
        return x.hand.length > 0 || (x.hasCrown && x.crownStash.length > 0);
    });
    if (G.gameMode === "coop") {
        if (bot.isBoss) {
            let allyTargets = targets.filter(x => !x.isBoss);
            if (G.coop && Array.isArray(G.coop.decoyProtectedIds) && G.coop.decoyProtectedIds.length > 0) {
                const nonProtected = allyTargets.filter(x => !G.coop.decoyProtectedIds.includes(x.id));
                if (nonProtected.length > 0) allyTargets = nonProtected;
                else return [];
            }
            if (allyTargets.length > 0) targets = allyTargets;
        } else if (bot.isWingman) {
            const bossTarget = targets.filter(x => x.isBoss);
            if (bossTarget.length > 0) targets = bossTarget;
            else return [];
        }
    }
    return targets;
}

function pickBestTargetForBot(bot, requireNonEmpty = true, forAttack = false) {
    const targets = getValidOpponentsForBot(bot, requireNonEmpty);
    if (targets.length === 0) return null;

    const nextId = getNextAlivePlayerId(bot.id);
    const scored = targets.map(t => {
        let score = 0;
        const estDef = estimateTargetDefenseScore(bot, t);
        const usedDef = (botMemory.defusesUsedCount && botMemory.defusesUsedCount[t.id]) ? botMemory.defusesUsedCount[t.id] : 0;

        if (forAttack) {
            // Kết liễu: ưu tiên người ít/không còn Defuse, ít bài, đang dính Timebomb, đang bị Mù
            score += (2.2 - estDef) * 44;
            score += usedDef * 26;
            score += Math.max(0, 8 - t.hand.length) * 7;
            if ((t.timebombTurnsLeft || 0) > 0) score += (4 - t.timebombTurnsLeft) * 24;
            if (t.cursed) score += 20;
            if (t.hand.length === 0) score += 35;
            if (t.id === nextId) score += 4;
        } else {
            // Cướp/Đòi/Khóa: ưu tiên người KHÔNG có Vương Miện, có lá quý bị lộ/soi, hoặc còn Defuse với ít bài (tỷ lệ rút trúng Defuse cực cao!)
            const hasCrown = (t.hasCrown && t.crownStash.length > 0);
            if (!hasCrown) score += 34;
            if (t.markedCard && !isBombLikeKey(t.markedCard)) {
                score += Math.round(getCardTacticalValue(t.markedCard) * 0.55);
            }
            const priv = getBotPrivateSlot(bot.id);
            const knownHand = (priv && priv.knownHandByTarget && Array.isArray(priv.knownHandByTarget[t.id])) ? priv.knownHandByTarget[t.id] : null;
            if (knownHand && knownHand.some(k => DEFUSE_LIKE_CARDS.includes(k))) {
                score += 48;
            }
            // Người có ít bài nhưng CHƯA đốt Defuse -> xác suất cướp trúng Defuse bằng Đôi/Steal cực cao!
            if (usedDef === 0 && t.hand.length >= 1 && t.hand.length <= 4) {
                score += (5 - t.hand.length) * 14;
            } else {
                score += Math.min(12, t.hand.length) * 4;
            }
            if (estDef >= 0.8) score += 16;
            if (t.id === nextId) score += 8;
        }
        score += Math.random() * (botIQLevel >= 350 ? 4 : 14);
        return { t, score };
    });

    scored.sort((a, b) => b.score - a.score);
    if (scored.length === 1 || botIQLevel >= 280) return scored[0].t;
    return Math.random() < 0.78 ? scored[0].t : scored[1].t;
}

// Đòi bài cho Bộ Ba (TRIPLE) — 100% CÔNG BẰNG, KHÔNG BAO GIỜ ĐỌC target.hand!
function pickBestCardToDemand(bot, target) {
    const needTb = (bot && (bot.timebombTurnsLeft || 0) > 0);
    if (target && target.markedCard && !isBombLikeKey(target.markedCard)) {
        if (needTb && target.markedCard === "TIMEBOMB_DEFUSE") return "TIMEBOMB_DEFUSE";
        if (getCardTacticalValue(target.markedCard, needTb) >= 52) return target.markedCard;
    }
    const priv = bot ? getBotPrivateSlot(bot.id) : null;
    if (priv && target && priv.knownHandByTarget && Array.isArray(priv.knownHandByTarget[target.id])) {
        const known = priv.knownHandByTarget[target.id];
        if (needTb && known.includes("TIMEBOMB_DEFUSE")) return "TIMEBOMB_DEFUSE";
        const exactOrder = ["GODCAT", "DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "SUPER_SKIP", "NOPE", "TRIPLE_SLAP", "TARGET_ATTACK", "ATTACK", "SKIP", "REVERSE", "SEARCH"];
        for (const k of exactOrder) {
            if (known.includes(k)) return k;
        }
    }
    if (needTb) return "TIMEBOMB_DEFUSE";

    const usedDef = (target && botMemory.defusesUsedCount && botMemory.defusesUsedCount[target.id])
        ? botMemory.defusesUsedCount[target.id]
        : 0;
    if (usedDef === 0) return "DEFUSE";

    const discard = (typeof G !== "undefined" && Array.isArray(G.discardPile)) ? G.discardPile : [];
    const fairPool = ["NOPE", "SKIP", "ATTACK", "SUPER_SKIP", "DEFUSE", "REVERSE", "TARGET_ATTACK"];
    const ranked = fairPool
        .map(k => ({
            key: k,
            score: getCardTacticalValue(k) - discard.filter(x => x === k).length * 9 + Math.random() * 14
        }))
        .sort((a, b) => b.score - a.score);
    return ranked[0] ? ranked[0].key : "DEFUSE";
}

function pickBestCardFromDiscardPile(bot) {
    if (!G.discardPile || G.discardPile.length === 0) return null;
    const needTb = (bot.timebombTurnsLeft || 0) > 0;
    let bestKey = null;
    let bestVal = -1;
    G.discardPile.forEach(k => {
        if (isBombLikeKey(k)) return;
        const v = getCardTacticalValue(k, needTb);
        if (v > bestVal) {
            bestVal = v;
            bestKey = k;
        }
    });
    return bestKey || G.discardPile[G.discardPile.length - 1];
}

// ==================== CHỌN LÁ BÀI NỘP / CHO / CỐNG NẠP (THÔNG MINH & BIẾT DÙNG BẪY STREAKING KITTEN!) ====================
function chooseSmartCardToContribute(bot, mode = "GARBAGE_COLLECTION") {
    if (!bot || bot.hand.length === 0) return 0;

    // Đang bị Mù Bài (Curse of the Cat Butt): toàn bộ tay bài úp xuống -> bắt buộc nộp NGẪU NHIÊN 1 lá giống hệt người chơi!
    if (bot.cursed) {
        return Math.floor(Math.random() * bot.hand.length);
    }

    // 1. Đỉnh cao chiến thuật Streaking Kitten:
    // - Khi bị FAVOR (Xin Xỏ): ĐƯA THẲNG QUẢ BOM ĐANG GIẤU CHO KẺ XIN XỎ -> KÍCH NỔ NGAY TRÊN TAY HỌ!
    // - Khi GARBAGE_COLLECTION / POTLUCK: TỐNG QUẢ BOM ĐANG ÔM RA KHỎI TAY NGAY!
    if (mode === "FAVOR" || mode === "GARBAGE_COLLECTION" || mode === "POTLUCK") {
        const bombIdx = bot.hand.findIndex(k => k === "BOMB" || k === "DEVILCAT");
        if (bombIdx !== -1) return bombIdx;
    }

    const holdingBomb = bot.hand.includes("BOMB") || bot.hand.includes("DEVILCAT");
    const needTb = (bot.timebombTurnsLeft || 0) > 0;
    let bestIdx = 0;
    let lowestCost = Infinity;

    bot.hand.forEach((k, idx) => {
        let cost = getCardTacticalValue(k, needTb);
        const info = (typeof CARD_INFO !== "undefined") ? CARD_INFO[k] : null;
        if (k === "BOMB" || k === "DEVILCAT") {
            cost = 9999; // Không nộp bom cho FEED_DEAD / GRAVE_ROBBER vô ích
        } else if (k === "STREAKING_KITTEN" && holdingBomb) {
            cost = 9998; // Đang ôm bom mà bỏ Streaking Kitten là TỰ SÁT!
        } else if (info && info.isCat && !info.isWildCat) {
            const count = bot.hand.filter(x => x === k).length;
            cost = count === 1 ? 6 : (count === 2 ? 30 : 48); // Mèo lẻ là lá bỏ rẻ nhất!
        } else if (k === "BARKING_KITTEN") {
            const dupCount = bot.hand.filter(x => x === "BARKING_KITTEN").length;
            const anyFaceUp = G.players.some(x => x.alive && x.id !== bot.id && x.barkingFaceUp);
            if (!anyFaceUp && dupCount === 1) cost = 14; // Mèo Sủa lẻ khi chưa ai đặt là lá thí tốt
        }
        if (cost < lowestCost) {
            lowestCost = cost;
            bestIdx = idx;
        }
    });

    return bestIdx;
}

// ==================== PHÂN TÍCH KHẢ NĂNG THOÁT LƯỢT CHUẨN XÁC ====================
function getBotVisibleUnlockedHand(bot) {
    if (!bot || !Array.isArray(bot.hand) || bot.cursed) return [];
    const blindTail = Math.max(0, bot.blindCardsCount || 0);
    const visibleLen = Math.max(0, bot.hand.length - blindTail);
    const res = [];
    for (let i = 0; i < visibleLen; i++) {
        const locked = (typeof isHandIndexLocked === "function") ? isHandIndexLocked(bot, i) : false;
        if (!locked) res.push(bot.hand[i]);
    }
    return res;
}

function getTurnSurvivalProfile(bot) {
    const unlocked = getBotVisibleUnlockedHand(bot);
    const turns = Math.max(1, (typeof G !== "undefined" && G.turnsToTake) ? G.turnsToTake : 1);

    const passAllCards = unlocked.filter(k => PASS_ALL_TURN_CARDS.includes(k));
    const attackCards = unlocked.filter(k => ATTACK_LIKE_CARDS.includes(k));
    const singleSkipCards = unlocked.filter(k => SINGLE_SKIP_CARDS.includes(k));
    const shuffleDisruptCards = unlocked.filter(k => DECK_DISRUPT_CARDS.includes(k) && !(k === "SHUFFLE" && G.antiShuffleBanForPlayerId === bot.id));
    const defuseCount = unlocked.filter(k => DEFUSE_LIKE_CARDS.includes(k)).length;
    const regularDefuseCount = unlocked.filter(k => ["DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN"].includes(k)).length;
    const hasGodcat = unlocked.includes("GODCAT");
    const visibleRawHand = (bot && !bot.cursed && Array.isArray(bot.hand))
        ? bot.hand.slice(0, Math.max(0, bot.hand.length - Math.max(0, bot.blindCardsCount || 0)))
        : [];
    const holdingBomb = visibleRawHand.includes("BOMB") || visibleRawHand.includes("DEVILCAT");
    const canPocketBomb = visibleRawHand.includes("STREAKING_KITTEN") && !holdingBomb && !bot.isBoss;

    const canPassAll = passAllCards.length > 0;
    const canSkipAll = singleSkipCards.length >= turns;
    const canCleanlyEscapeAll = canPassAll || canSkipAll;

    return {
        unlocked,
        turns,
        passAllCards,
        attackCards,
        singleSkipCards,
        shuffleDisruptCards,
        defuseCount,
        regularDefuseCount,
        hasGodcat,
        holdingBomb,
        canPocketBomb,
        canPassAll,
        canSkipAll,
        canCleanlyEscapeAll
    };
}

// ==================== SẮP XẾP BÀI TỐI ƯU CHO ALTER_2X / ALTER_3X / ALTER_5X / SHARE_FUTURE ====================
// Trả về mảng [bottom ... top], phần tử CUỐI CÙNG là lá #1 trên đỉnh!
function chooseSmartAlterOrderForBot(bot, pulled) {
    if (!Array.isArray(pulled) || pulled.length <= 1) return pulled ? pulled.slice() : [];
    const needTb = (bot.timebombTurnsLeft || 0) > 0;
    const safeCards = pulled
        .filter(k => !isBombLikeKey(k))
        .sort((a, b) => getCardTacticalValue(a, needTb) - getCardTacticalValue(b, needTb)); // tăng dần: phần tử cuối ngon nhất
    const bombCards = pulled.filter(k => isBombLikeKey(k));

    // Không có bom:
    if (bombCards.length === 0) {
        if (G.currentTurn !== bot.id) {
            return safeCards.slice().reverse(); // Đánh ngoài lượt -> đẩy lá rác lên đỉnh cho đối thủ
        }
        return safeCards; // Phần tử cuối = ngon nhất = đỉnh #1 để mình rút!
    }

    // Đánh ngoài lượt (ALTER_2X_NOW) -> đẩy BOM thẳng lên đỉnh #1!
    if (G.currentTurn !== bot.id) {
        return [...safeCards, ...bombCards];
    }

    const surv = getTurnSurvivalProfile(bot);
    const turns = surv.turns;

    // 1. Nếu đủ lá an toàn cho toàn bộ lượt phải rút (turns >= 2):
    //    Đặt `turns` lá an toàn NGON NHẤT lên đỉnh cho mình rút, nhét BOM ngay bên dưới bẫy người kế tiếp!
    if (turns >= 2 && safeCards.length >= turns) {
        const myTopSafe = safeCards.slice(safeCards.length - turns);
        const restSafe = safeCards.slice(0, safeCards.length - turns);
        return [...restSafe, ...bombCards, ...myTopSafe];
    }

    // 2. Nếu chỉ cần rút 1 lá và có ít nhất 1 lá an toàn:
    if (turns === 1 && safeCards.length >= 1) {
        const bestSafe = safeCards[safeCards.length - 1];
        const nextId = getNextAlivePlayerId(bot.id);
        const nextPlayer = getPlayerById(nextId);
        const nextEstDef = nextPlayer ? estimateTargetDefenseScore(bot, nextPlayer) : 1;

        // Ngoại lệ sát thủ: Nếu mình có Attack/TripleSlap/TargetAttack VÀ đối thủ yếu hết Defuse VÀ lá safe không quá quý -> đặt BOM lên #1 rồi Attack ngay!
        const wantsLethalAttack = surv.attackCards.length > 0 && nextEstDef < 0.45 && getCardTacticalValue(bestSafe, needTb) < 76;
        if (wantsLethalAttack) {
            return [...safeCards, ...bombCards];
        }
        // TỐI ƯU SỐ 1: Đặt lá AN TOÀN NGON NHẤT lên #1, BOM ở #2 -> mình tự rút lời 1 lá miễn phí + bẫy thẳng người sau!
        const topSafe = safeCards.pop();
        return [...safeCards, ...bombCards, topSafe];
    }

    // 3. Nếu bot có thể thoát TOÀN BỘ `turns` (có Attack/SuperSkip hoặc đủ Skip >= turns):
    //    Đặt BOM lên đỉnh #1 để đẩy thẳng cho người sau!
    if (surv.canCleanlyEscapeAll) {
        return [...safeCards, ...bombCards];
    }

    // 4. Nếu có Mèo Chạy Rông chưa ôm bom và bom trên đỉnh có thể giấu (BOMB/DEVILCAT) + chỉ rút 1 lượt:
    if (turns === 1 && surv.canPocketBomb && bombCards.some(b => isStreakingPocketableBomb(b))) {
        const pocketable = bombCards.find(b => isStreakingPocketableBomb(b));
        const otherBombs = bombCards.filter(b => b !== pocketable);
        return [...otherBombs, ...safeCards, pocketable];
    }

    // 5. Không thể thoát hết lượt -> chôn BOM xuống sâu nhất trong nhóm, đẩy lá an toàn lên trên để né tối đa!
    return [...bombCards, ...safeCards];
}

// ==================== CHỌN VỊ TRÍ NHÉT BOM THÔNG MINH & KHÔNG TỰ BẪY MÌNH ====================
function chooseSmartBombInsertPosition(bot, bombKey) {
    if (G.gameMode === "coop" && !bot.isBoss && typeof teamHasAugment === "function" && teamHasAugment("AUG_7_DEEP_BOMB_TRAP") && hostDeck.length >= 4) {
        const insertPos = Math.max(0, hostDeck.length - 3);
        hostDeck.splice(insertPos, 0, bombKey);
        insertIntoBotMemory(3, bombKey, bot.id, false);
        return;
    }

    const aliveCount = G.players.filter(x => x.alive).length;

    // Đang còn nhiều lượt phải rút -> đặt ngay sau lượt rút cuối của mình để người sau ăn đủ!
    if (G.turnsToTake > 1) {
        if (botIQLevel >= 180 && hostDeck.length >= G.turnsToTake - 1) {
            const targetIdxFromTop = G.turnsToTake - 1;
            const insertPos = Math.max(0, hostDeck.length - targetIdxFromTop);
            hostDeck.splice(insertPos, 0, bombKey);
            insertIntoBotMemory(targetIdxFromTop, bombKey, bot.id, false);
            return;
        }
        hostDeck.unshift(bombKey);
        insertIntoBotMemory("bottom", bombKey, bot.id, false);
        return;
    }

    // 1v1: #1 (idx 0) = đối thủ rút ngay; #2 (idx 1) = MÌNH TỰ RÚT (CẤM!); #3 (idx 2) = bẫy bất ngờ đối thủ!
    if (aliveCount <= 2) {
        if (hostDeck.length >= 2 && botIQLevel >= 280 && Math.random() < 0.28) {
            hostDeck.splice(hostDeck.length - 2, 0, bombKey);
            insertIntoBotMemory(2, bombKey, bot.id, false);
        } else {
            hostDeck.push(bombKey);
            insertIntoBotMemory(0, bombKey, bot.id, false);
        }
        return;
    }

    // Bàn >= 3 người: nhắm kẻ yếu nhất trong 1-3 vị trí đầu, TUYỆT ĐỐI tránh vị trí quay vòng trúng mình!
    const next1Id = getNextAlivePlayerId(G.currentTurn);
    const next1 = getPlayerById(next1Id);
    const next2Id = getNextAlivePlayerId(next1Id);
    const next2 = getPlayerById(next2Id);
    const next3Id = getNextAlivePlayerId(next2Id);
    const est1 = next1 ? estimateTargetDefenseScore(bot, next1) : 1;
    const est2 = next2 ? estimateTargetDefenseScore(bot, next2) : 1;

    if (botIQLevel >= 220 && hostDeck.length >= 2) {
        if (est1 < 0.5) {
            hostDeck.push(bombKey);
            insertIntoBotMemory(0, bombKey, bot.id, false);
            return;
        }
        if (next2Id !== bot.id && est2 + 0.30 < est1) {
            hostDeck.splice(hostDeck.length - 1, 0, bombKey);
            insertIntoBotMemory(1, bombKey, bot.id, false);
            return;
        }
        const roll = Math.random();
        if (roll < 0.58) {
            hostDeck.push(bombKey);
            insertIntoBotMemory(0, bombKey, bot.id, false);
        } else if (next2Id !== bot.id && roll < 0.85) {
            hostDeck.splice(hostDeck.length - 1, 0, bombKey);
            insertIntoBotMemory(1, bombKey, bot.id, false);
        } else if (aliveCount >= 4 && next3Id !== bot.id && hostDeck.length >= 3) {
            hostDeck.splice(hostDeck.length - 2, 0, bombKey);
            insertIntoBotMemory(2, bombKey, bot.id, false);
        } else {
            hostDeck.push(bombKey);
            insertIntoBotMemory(0, bombKey, bot.id, false);
        }
        return;
    }

    hostDeck.push(bombKey);
    insertIntoBotMemory(0, bombKey, bot.id, false);
}

// ==================== QUYẾT ĐỊNH ANTI-SHUFFLE & NOPE / YUP CHÍNH XÁC ====================
function shouldBotPlayAntiShuffle(bot, actor, actionType) {
    if (!bot || bot.cursed || !actor || actor.id === bot.id || actionType !== "SHUFFLE") return false;
    const visibleUnlocked = getBotVisibleUnlockedHand(bot);
    if (!visibleUnlocked.includes("ANTI_SHUFFLE_NOW")) return false;
    const know = getBotTopKnowledge(bot);
    if (know.isTopDead && G.currentTurn !== bot.id) return true;
    if (botIQLevel >= 200 && know.knownSafe >= 2 && getNextAlivePlayerId(actor.id) === bot.id) return true;
    return false;
}

function shouldBotPlayNope(bot, actor, actionType, targetObj, currentNopeCount) {
    if (!bot || !actor || bot.cursed) return false;
    if (botIQLevel <= 100 && Math.random() < 0.65) return false;

    const visibleUnlocked = getBotVisibleUnlockedHand(bot);
    const myNopeCount = visibleUnlocked.filter(k => k === "NOPE").length;
    if (myNopeCount <= 0) return false;

    const aliveCount = G.players.filter(x => x.alive).length;
    const nextPlayerId = getNextAlivePlayerId(G.currentTurn);
    const know = getBotTopKnowledge(bot);
    const deckLenNow = getPublicDeckLen();
    const bombsInDeck = getPublicEstimatedBombsInDeck();
    const bombProb = deckLenNow > 0 ? (bombsInDeck / deckLenNow) : 0;
    const surv = getTurnSurvivalProfile(bot);
    const demandedKey = G.pendingNope ? G.pendingNope.demandedCardKey : null;

    if (G.gameMode === "coop" && bot.isWingman) {
        if (currentNopeCount % 2 === 0) return !!(actor && actor.isBoss);
        return !!(actor && !actor.isBoss);
    }

    const bigTableDiscipline = aliveCount >= 12;

    if (currentNopeCount % 2 === 0) {
        if (bot.id === actor.id) return false;
        if (G.gameMode === "coop" && bot.isBoss && actor.isBoss) return false;

        // 1A. CHẶN KẺ ĐANG TRỐN QUẢ BOM ĐỈNH ĐÃ BIẾT (KẾT LIỄU HOẶC CHẶN KHÔNG CHO ĐẨY SANG MÌNH!)
        const actorEstDef = estimateTargetDefenseScore(bot, actor);
        const isEscapePlay = [
            "SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "TRIPLE_SLAP", "SLAP_1X",
            "REVERSE", "DRAW_BOTTOM", "SHUFFLE", "FLIP_FLOP", "ALTER_3X", "ALTER_5X", "SHARE_FUTURE",
            "SWAP_TOP_BOTTOM", "BURY", "DIG_DEEPER", "RAISING_HECK", "SEARCH", "ANTI_SHUFFLE_ROLLCALL", "GARBAGE_COLLECTION"
        ].includes(actionType);

        if (botIQLevel >= 220 && actor.id === G.currentTurn && isEscapePlay) {
            if (know.isTopDead) {
                const isPassingBombToMe =
                    (["SKIP", "ATTACK", "ATTACK_DEAD", "SLAP_1X"].includes(actionType) && nextPlayerId === bot.id) ||
                    (["TARGET_ATTACK", "TRIPLE_SLAP"].includes(actionType) && targetObj && targetObj.id === bot.id) ||
                    (actionType === "REVERSE" && getPrevAlivePlayerId(actor.id) === bot.id);
                if (isPassingBombToMe) return true;
                if (actorEstDef < 0.55 || aliveCount <= 3 || myNopeCount >= 2) {
                    return Math.random() < (botIQLevel >= 320 ? 0.92 : 0.78);
                }
            } else if (bombProb >= 0.48 && aliveCount <= 3 && actorEstDef < 0.45) {
                return Math.random() < 0.72;
            }
        }

        // 1B. Đối thủ ném Attack / Slap vào mặt MÌNH
        const isAttackingMe =
            (["ATTACK", "ATTACK_DEAD"].includes(actionType) && nextPlayerId === bot.id) ||
            (actionType === "SLAP_1X" && ((!G.lastSlapActive && nextPlayerId === bot.id) || (targetObj && targetObj.id === bot.id))) ||
            (["TARGET_ATTACK", "TRIPLE_SLAP"].includes(actionType) && targetObj && targetObj.id === bot.id);

        if (isAttackingMe) {
            if (know.knownSafe >= 2 && actionType !== "TRIPLE_SLAP") return false; // Đỉnh an toàn -> nhận bài miễn phí!
            if (know.isTopDead || surv.defuseCount === 0 || actionType === "TRIPLE_SLAP" || actionType === "ATTACK_DEAD" || bombProb >= 0.24) {
                return true;
            }
            if (myNopeCount >= 2 && bombProb >= 0.14) return Math.random() < 0.75;
            return false;
        }

        // 1C. Đối thủ cướp / đòi / khóa bài của MÌNH
        const isTargetingMe = targetObj && targetObj.id === bot.id;
        if (isTargetingMe) {
            if (actionType === "THREE_OF_A_KIND") {
                const iHaveDemanded = demandedKey && bot.hand.includes(demandedKey);
                if (iHaveDemanded && getCardTacticalValue(demandedKey, (bot.timebombTurnsLeft || 0) > 0) >= 62) return true;
                return false; // Đoán trượt -> cười thầm khỏi tốn Nope!
            }
            if (actionType === "FAVOR") {
                // Nếu đang ôm BOM (Streaking Kitten) -> ĐỪNG NOPE! Đưa thẳng quả bom nổ vào mặt đối thủ!
                if (surv.holdingBomb) return false;
                const hasCheapJunk = bot.hand.some(k => !isBombLikeKey(k) && k !== "STREAKING_KITTEN" && getCardTacticalValue(k) < 55);
                if (!hasCheapJunk && bot.hand.length <= 4) return true;
                return false;
            }
            if (["ANNOY", "ILL_TAKE_THAT", "ARMAGEDDON"].includes(actionType)) {
                if (myNopeCount >= 2 || bot.hand.length <= 4 || (surv.defuseCount > 0 && bombProb >= 0.22)) {
                    return Math.random() < 0.85;
                }
            }
            if (["STEAL_A_CARD", "DISCARD_FORCE", "PAIR", "CURSE_CAT_BUTT"].includes(actionType)) {
                if (!bot.hasCrown && bot.hand.length <= 3 && surv.defuseCount > 0 && myNopeCount >= 1) {
                    // Nếu chỉ có 2 lá (NOPE + DEFUSE), chặn STEAL/PAIR để giữ DEFUSE là xứng đáng nếu endgame/nguy hiểm
                    if (bombProb >= 0.22 || aliveCount <= 3 || myNopeCount >= 2) return true;
                }
                if (!bot.hasCrown && myNopeCount >= 2 && bot.hand.length <= 5) return Math.random() < 0.72;
                return false;
            }
        }

        // 1D. Đối thủ đào mộ Bộ 5 lấy bài vàng hoặc xả Catomic Bomb vào mặt mình
        if (!bigTableDiscipline && actionType === "FIVE_OF_A_KIND") {
            const graveHasGold = G.discardPile && G.discardPile.some(k => ["DEFUSE", "GODCAT", "ZOMBIE_KITTEN", "TIMEBOMB_DEFUSE", "SUPER_SKIP"].includes(k));
            if (graveHasGold && (aliveCount <= 4 || myNopeCount >= 2)) {
                return Math.random() < 0.78;
            }
        }
        if ((actionType === "CATOMIC_BOMB" || actionType === "ANTI_SHUFFLE_ROLLCALL") && nextPlayerId === bot.id) {
            if (!surv.canCleanlyEscapeAll || surv.defuseCount === 0 || myNopeCount >= 2) return true;
        }
    } else {
        // Phản Nope -> YUP! Chỉ phản khi đó là nước đi SỐNG CÒN của chính mình!
        if (bot.id === actor.id && botIQLevel >= 200) {
            const isLifeOrDeath = know.isTopDead || G.turnsToTake > 1 || bombProb >= 0.35 || (bot.timebombTurnsLeft || 0) === 1;
            const isHighImpact = ["SUPER_SKIP", "TARGET_ATTACK", "TRIPLE_SLAP", "ATTACK_DEAD", "FIVE_OF_A_KIND", "SEARCH"].includes(actionType);
            if (isLifeOrDeath && (isHighImpact || ["ATTACK", "SKIP", "REVERSE", "DRAW_BOTTOM", "SHUFFLE", "ALTER_3X", "ALTER_5X"].includes(actionType))) {
                return true;
            }
            if (actionType === "THREE_OF_A_KIND" && botKnowsTargetHasCard(bot, targetObj, demandedKey)) {
                return myNopeCount >= 1;
            }
            if (myNopeCount >= 2 && isHighImpact) return Math.random() < 0.80;
        }
    }

    return false;
}

// ==================== DANH SÁCH NƯỚC ĐI HỢP LỆ ====================
function getLegalActionsForBot(bot) {
    const actions = [];
    const seenKeys = new Set();
    const unlockedHand = getBotVisibleUnlockedHand(bot);
    const isShuffleBanned = (G.antiShuffleBanForPlayerId === bot.id);

    const nonGodHand = unlockedHand.filter(k => k !== "GODCAT");
    const hasTimebombDisarm = (typeof countUnlockedCard === "function")
        ? (countUnlockedCard(bot, "TIMEBOMB_DEFUSE") > 0 || countUnlockedCard(bot, "GODCAT") > 0)
        : (unlockedHand.includes("TIMEBOMB_DEFUSE") || unlockedHand.includes("GODCAT"));
    const needTimebombRescue = (bot.timebombTurnsLeft || 0) > 0 && !hasTimebombDisarm;
    const hasExtraDefuse = unlockedHand.filter(k => ["DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN"].includes(k)).length >= 2;
    const comboHandForHigh = (needTimebombRescue || hasExtraDefuse) ? unlockedHand : nonGodHand;

    const canFiveDiscard = (G.discardPile && G.discardPile.length > 0) || G.gameMode === "coop";
    if (canPlayFiveDifferentCats(comboHandForHigh) && canFiveDiscard) {
        const firstCat = comboHandForHigh.find(k => CARD_INFO[k] && CARD_INFO[k].isCat);
        if (firstCat) {
            actions.push({ code: `FIVE:${firstCat}`, desc: "Bộ 5 Mèo khác nhau" });
        }
    }

    const hasTargetWithCards = getValidOpponentsForBot(bot, true).length > 0;
    const deadPlayersCount = G.players.filter(x => !x.alive).length;

    unlockedHand.forEach(cardKey => {
        if (seenKeys.has(cardKey)) return;
        seenKeys.add(cardKey);
        const c = CARD_INFO[cardKey];
        if (!c) return;

        if (["DEFUSE", "ZOMBIE_KITTEN", "NOPE", "ANTI_SHUFFLE_NOW", "TIMEBOMB_DEFUSE", "ALTER_2X_NOW", "TIMEBOMB_KITTEN", "STREAKING_KITTEN", "BOMB", "DEVILCAT"].includes(cardKey)) {
            return;
        }
        if (cardKey === "SHUFFLE" && isShuffleBanned) return;
        if (cardKey === "CLONE" && (!G.lastActionCard || (G.lastActionCard === "SHUFFLE" && isShuffleBanned))) return;
        if (cardKey === "BURY" && bot.takeThatFrom !== null) return;
        if (cardKey === "AMATEUR_ARCHAEOLOGY" && (!G.discardPile || G.discardPile.length === 0)) return;
        if (["ATTACK_DEAD", "GRAVE_ROBBER", "FEED_DEAD"].includes(cardKey) && deadPlayersCount === 0) return;

        if (cardKey === "GODCAT") {
            const morphPool = ["SUPER_SKIP", "TRIPLE_SLAP", "TARGET_ATTACK", "ALTER_5X", "SEARCH", "STEAL_A_CARD", "ANNOY", "SLAP_1X", "FLIP_FLOP", "DRAW_BOTTOM"];
            if (!isShuffleBanned) morphPool.push("SHUFFLE");
            morphPool.forEach(mKey => {
                actions.push({ code: `GODMORPH:${mKey}`, desc: `Thần Mèo hóa ${CARD_INFO[mKey].vnName}` });
            });
            return;
        }

        if (c.isCat) {
            const maxPairCombo = getCatComboMaxCount(nonGodHand, cardKey);
            const maxTripleCombo = getCatComboMaxCount(comboHandForHigh, cardKey);
            if (maxPairCombo >= 2 && hasTargetWithCards) {
                actions.push({ code: `PAIR:${cardKey}`, desc: `Đánh Đôi ${c.vnName}` });
            }
            if (maxTripleCombo >= 3 && hasTargetWithCards) {
                actions.push({ code: `TRIPLE:${cardKey}`, desc: `Đánh Bộ Ba ${c.vnName}` });
            }
        } else {
            if (["FAVOR", "MARK", "CREEPY_PEEKY", "STEAL_A_CARD", "ANNOY", "DISCARD_FORCE"].includes(cardKey) && !hasTargetWithCards) return;
            actions.push({ code: `SINGLE:${cardKey}`, desc: c.vnName });
        }
    });

    actions.push({ code: "DRAW", desc: "Rút 1 lá từ đỉnh" });
    return actions;
}

function computeMultiDrawBombProb(deckLen, bombsInDeck, drawsNeeded) {
    if (deckLen <= 0 || bombsInDeck <= 0 || drawsNeeded <= 0) return 0;
    const safeCards = Math.max(0, deckLen - bombsInDeck);
    if (drawsNeeded > safeCards) return 1;
    let safeProb = 1;
    for (let i = 0; i < drawsNeeded; i++) {
        safeProb *= (safeCards - i) / (deckLen - i);
    }
    return Math.max(0, Math.min(1, 1 - safeProb));
}

// ==================== BỘ NÃO TÁC CHIẾN KỲ VỌNG EV ĐA BƯỚC (GRANDMASTER V2) ====================
function getTurnTraceKey(bot) {
    return `${G.matchEpoch || 0}_${bot.id}_${G.turnsToTake}_${G.deckCount}_${G.discardPile ? G.discardPile.length : 0}`;
}

function computeGrandmasterMove(p, legalActions) {
    const validCodes = legalActions.map(a => a.code);
    const surv = getTurnSurvivalProfile(p);
    const stealTarget = pickBestTargetForBot(p, true, false) || pickBestTargetForBot(p, false, false);
    const attackTarget = pickBestTargetForBot(p, false, true) || stealTarget;

    const deckLen = getPublicDeckLen();
    const bombsInDeck = getPublicEstimatedBombsInDeck();
    const bombProbSingle = deckLen > 0 ? (bombsInDeck / deckLen) : 0;
    const know = getBotTopKnowledge(p);

    const alivePlayers = G.players.filter(x => x.alive);
    const aliveCount = alivePlayers.length;
    const nextId = getNextAlivePlayerId(p.id);
    const nextPlayer = getPlayerById(nextId);
    const nextEstDef = nextPlayer ? estimateTargetDefenseScore(p, nextPlayer) : 1;
    const prevId = getPrevAlivePlayerId(p.id);
    const prevPlayer = getPlayerById(prevId);
    const prevEstDef = prevPlayer ? estimateTargetDefenseScore(p, prevPlayer) : 1;
    const temp = getBotTemperament(p);

    // Chống spam quá nhiều bài phụ trong 1 lượt
    const traceTurnPrefix = `${G.matchEpoch || 0}_${p.id}_${G.deckCount}`;
    if (!botMemory.turnTrace || !botMemory.turnTrace.key.startsWith(traceTurnPrefix)) {
        botMemory.turnTrace = { key: traceTurnPrefix, count: 0, actions: [] };
    }
    const actionsThisTurn = botMemory.turnTrace.actions || [];
    const actionsCountThisTurn = botMemory.turnTrace.count || 0;

    // 1. TÍNH XÁC SUẤT NỔ THỰC TẾ KHI RÚT BÀI (CÓ XÉT MÈO CHẠY RÔNG!)
    const canSafelyPocketKnownTop = surv.canPocketBomb && know.isTopDead && !know.isTopFaceUpImploding && know.topCard && isStreakingPocketableBomb(know.topCard);
    const topLethalForMe = know.isTopDead && !canSafelyPocketKnownTop;
    const secondLethalForMe = know.isSecondDead && !(surv.canPocketBomb && know.secondCard && isStreakingPocketableBomb(know.secondCard));

    const drawsUnseen = Math.max(0, surv.turns - know.knownSafe);
    let effectiveDanger = 0;
    if (topLethalForMe) {
        effectiveDanger = 1.0;
    } else if (know.knownSafe >= surv.turns) {
        effectiveDanger = 0.0;
    } else if (secondLethalForMe && surv.turns >= 2) {
        effectiveDanger = 1.0;
    } else {
        const effDeck = Math.max(1, deckLen - know.knownSafe);
        effectiveDanger = computeMultiDrawBombProb(effDeck, bombsInDeck, drawsUnseen);
        // Nếu có Mèo Chạy Rông chưa ôm bom, nguy cơ nổ thực tế giảm rất mạnh (chỉ sợ Imploding/Timebomb)
        if (surv.canPocketBomb && !know.isTopFaceUpImploding) {
            effectiveDanger *= 0.25;
        }
        if (know.suspectTopDead && !know.knownSafe) {
            const w = botIQLevel >= 350 ? know.suspectStrength : (know.suspectStrength * 0.8);
            effectiveDanger = Math.max(effectiveDanger, w);
        }
    }

    // Chi phí khi dẫm bom: không có Defuse = CHẾT (-900), còn 1 Defuse = rất đau (-320), còn >=2 Defuse = đau vừa (-210)
    const bombHitCost = (surv.defuseCount === 0 || know.isTopFaceUpImploding)
        ? 950
        : (surv.regularDefuseCount === 0 ? 480 : (surv.regularDefuseCount === 1 ? 310 : 210));

    // Ở 100 IQ: chơi nhẹ nhàng giải trí
    if (botIQLevel <= 100 && !topLethalForMe && Math.random() < 0.32) {
        return { code: "DRAW", targetId: null, demandedKey: null, reason: "Rút thử vận may!" };
    }

    const hasTimebombDisarm = (typeof countUnlockedCard === "function")
        ? (countUnlockedCard(p, "TIMEBOMB_DEFUSE") > 0 || countUnlockedCard(p, "GODCAT") > 0)
        : false;
    const needTimebombRescue = (p.timebombTurnsLeft || 0) > 0 && !hasTimebombDisarm;
    const trapSetForNext = (!topLethalForMe && know.knownSafe === 1 && know.isSecondDead && surv.turns === 1);
    const isSafeToDraw = (!topLethalForMe && know.knownSafe >= surv.turns);
    const isLowDanger = (!topLethalForMe && !know.suspectTopDead && surv.turns === 1 && effectiveDanger <= 0.16);
    const isEndgame = (aliveCount <= 3 || deckLen <= 12 || bombProbSingle >= 0.28);

    // Kiểm tra có đối thủ nào đang đặt ngửa Mèo Sủa (Barking Kitten) không!
    const barkingFaceUpOpp = alivePlayers.find(x => x.id !== p.id && x.barkingFaceUp);
    const myBarkingCount = surv.unlocked.filter(k => k === "BARKING_KITTEN").length;

    // Kiểm tra xem có bài soi / sửa chưa dùng trong lượt này không
    const alreadyPeekedThisTurn = actionsThisTurn.some(a => PEEK_CARDS.includes(a) || ALTER_CARDS.includes(a));
    const hasTripleOrAnnoy = validCodes.some(c => c.startsWith("TRIPLE:") || c === "SINGLE:ANNOY");
    const bestGraveCard = pickBestCardFromDiscardPile(p);

    const candidates = [];
    const pushScore = (code, score, targetId = null, demandedKey = null, reason = "") => {
        if (!validCodes.includes(code)) return;
        candidates.push({ code, score, targetId, demandedKey, reason });
    };

    // ==================== 1. TÍNH EV CỦA NƯỚC RÚT BÀI (DRAW) ====================
    // Rút 1 lá an toàn = +52 giá trị (thêm bài miễn phí không tốn lá thoát hiểm).
    // Nếu đang có bẫy #2 (mình rút #1 an toàn, người sau dẫm bom #2) -> thưởng lớn +110!
    // Nếu có thể giấu bom bằng Mèo Chạy Rông -> thưởng lớn +85!
    let drawEV = 52 - effectiveDanger * bombHitCost;
    if (canSafelyPocketKnownTop) {
        drawEV = 145; // Giấu quả bom vào tay miễn phí để bẫy Favor/Garbage!
    } else if (trapSetForNext) {
        drawEV = 165; // Đỉnh an toàn, lá #2 là bom -> rút ngay bẫy người sau!
    } else if (isSafeToDraw) {
        drawEV = 95; // Biết chắc đỉnh an toàn -> rất lời khi rút!
    } else if (topLethalForMe || (secondLethalForMe && surv.turns >= 2)) {
        drawEV = -1200; // Tuyệt đối không tự sát vào bom đã biết!
    } else {
        if (surv.turns >= 2) drawEV -= (surv.turns - 1) * 40;
        if (isLowDanger) drawEV += temp.patience * 14;
        if (needTimebombRescue && p.timebombTurnsLeft <= 1) drawEV -= 150;
    }
    pushScore("DRAW", drawEV, null, null, "Rút bài tích tài nguyên!");

    // ==================== 2. TÍNH EV CHO TỪNG LÁ BÀI HỢP LỆ ====================
    // Nếu bot đã đánh quá 3 lá phụ trong cùng 1 lượt và không gặp nguy hiểm -> hãm lại để không spam bài
    const chainFatiguePenalty = (!topLethalForMe && actionsCountThisTurn >= 3) ? (actionsCountThisTurn - 2) * 55 : 0;

    for (const action of legalActions) {
        const code = action.code;
        if (code === "DRAW") continue;
        const [modeStr, rawKey] = code.split(":");
        const isGodMorph = (modeStr === "GODMORPH");
        const effKey = rawKey;

        // Bảo vệ GODCAT cực chặt: chỉ hóa hình khi THẬT SỰ cần sống còn (hoặc cứu Timebomb) và không còn bài thoát thường!
        let godPenalty = 0;
        if (isGodMorph) {
            if (needTimebombRescue) godPenalty = -20;
            else if (topLethalForMe && !surv.canCleanlyEscapeAll && surv.shuffleDisruptCards.length === 0) godPenalty = -15;
            else if (effectiveDanger >= 0.65 && surv.regularDefuseCount === 0 && !surv.canCleanlyEscapeAll) godPenalty = -25;
            else godPenalty = -260;
        }

        // ---------- BỘ 5 LÁ KHÁC NHAU (FIVE_OF_A_KIND) ----------
        if (modeStr === "FIVE") {
            let sc = -20;
            if (needTimebombRescue && G.discardPile.includes("TIMEBOMB_DEFUSE")) {
                sc = 460;
            } else if (bestGraveCard && DEFUSE_LIKE_CARDS.includes(bestGraveCard)) {
                sc = surv.regularDefuseCount === 0 ? 250 : 185;
            } else if (bestGraveCard && ["SUPER_SKIP", "TRIPLE_SLAP", "TARGET_ATTACK", "NOPE", "ATTACK"].includes(bestGraveCard)) {
                sc = 155 + temp.greed * 20;
            } else if (bestGraveCard && getCardTacticalValue(bestGraveCard) >= 52) {
                sc = 105 + temp.greed * 15;
            }
            pushScore(code, sc - chainFatiguePenalty, null, bestGraveCard, `Bộ 5 thu hồi ${CARD_INFO[bestGraveCard]?.vnName || bestGraveCard}!`);
            continue;
        }

        // ---------- BỘ BA ĐÒI BÀI (TRIPLE) ----------
        if (modeStr === "TRIPLE") {
            if (!stealTarget) continue;
            const dKey = pickBestCardToDemand(p, stealTarget);
            const knowsExact = botKnowsTargetHasCard(p, stealTarget, dKey);
            const targetUsedDef = (botMemory.defusesUsedCount && botMemory.defusesUsedCount[stealTarget.id]) || 0;
            // Đòi Defuse khi đối thủ chưa đốt Defuse (hoặc biết chắc qua Creepy Peeky / Mark) có EV CỰC CAO!
            let sc = 85 + temp.greed * 20;
            if (knowsExact) sc += 55;
            if (needTimebombRescue && dKey === "TIMEBOMB_DEFUSE") {
                sc += knowsExact ? 420 : 210;
            } else if (dKey === "DEFUSE") {
                if (targetUsedDef === 0) sc += surv.regularDefuseCount === 0 ? 110 : 65;
                else if (!knowsExact) sc -= 35;
            } else if (["GODCAT", "ZOMBIE_KITTEN", "SUPER_SKIP", "NOPE"].includes(dKey)) {
                sc += knowsExact ? 80 : 25;
            }
            // COMBO SÁT THỦ: Đỉnh là bom + mình có bài thoát -> Lột Defuse của mục tiêu TRƯỚC khi đẩy bom!
            if (topLethalForMe && surv.canCleanlyEscapeAll && (dKey === "DEFUSE" || knowsExact)) {
                sc += 180;
            }
            // Nếu đang có bẫy #2 cho nextPlayer -> Lột Defuse của nextPlayer TRƯỚC khi rút #1!
            if (trapSetForNext && stealTarget.id === nextId && dKey === "DEFUSE" && targetUsedDef === 0) {
                sc += 110;
            }
            pushScore(code, sc - chainFatiguePenalty, stealTarget.id, dKey, `Bộ Ba đòi ${CARD_INFO[dKey]?.vnName || dKey}!`);
            continue;
        }

        // ---------- ĐÁNH ĐÔI CƯỚP BÀI (PAIR) ----------
        if (modeStr === "PAIR") {
            if (!stealTarget) continue;
            // Đừng phá Bộ Ba nếu đang giữ 3 lá cùng loại (trừ khi đã có TRIPLE tốt hơn sẽ thắng điểm tự nhiên)
            const targetHasCrown = !!(stealTarget.hasCrown && stealTarget.crownStash.length > 0);
            const targetUsedDef = (botMemory.defusesUsedCount && botMemory.defusesUsedCount[stealTarget.id]) || 0;
            // Đánh 2 mèo thường đổi lấy 1 lá random từ tay đối thủ -> tạo chênh lệch tài nguyên rất tốt!
            let sc = 78 + temp.greed * 22 + (p.hand.length >= 7 ? 24 : 0);
            if (targetHasCrown) sc -= 30;
            if (surv.regularDefuseCount === 0) sc += 42;
            if (targetUsedDef === 0 && stealTarget.hand.length <= 4) sc += 38; // Xác suất cướp trúng Defuse cực cao!
            if (topLethalForMe && surv.canCleanlyEscapeAll && stealTarget.hand.length <= 4) sc += 95; // Lột trước khi đẩy bom!
            if (trapSetForNext && stealTarget.id === nextId && stealTarget.hand.length <= 4) sc += 55;
            pushScore(code, sc - chainFatiguePenalty, stealTarget.id, null, `Đánh Đôi cướp bài ${stealTarget.name}!`);
            continue;
        }

        let sc = -50;
        let tId = null;
        let dKey = null;
        let reason = "";

        // ---------- THÁP QUYỀN LỰC (TOWER_OF_POWER) ----------
        if (effKey === "TOWER_OF_POWER") {
            sc = (p.hand.length >= 4 && surv.defuseCount >= 1) ? 142 : (p.hand.length >= 5 ? 120 : 62);
            if (p.hasCrown) sc = -100;
            reason = "Đội Tháp Quyền Lực bảo vệ tay bài!";
        }
        // ---------- MÈO SỦA (BARKING_KITTEN) — CHỈ KÍCH NỔ KHI BẮT ĐƯỢC ĐỐI THỦ HOẶC CẦM CẢ 2 LÁ! ----------
        else if (effKey === "BARKING_KITTEN") {
            if (barkingFaceUpOpp) {
                // ĐỐI THỦ ĐANG ĐẶT NGỬA MÈO SỦA -> KÍCH NỔ GIẾT / ĐỐT DEFUSE MIỄN PHÍ 100%!
                sc = 420;
                tId = barkingFaceUpOpp.id;
                reason = `Kích nổ Mèo Sủa kết liễu ${barkingFaceUpOpp.name}!`;
            } else if (myBarkingCount >= 2) {
                // MÌNH CẦM CẢ 2 LÁ -> BẮN THẲNG MỤC TIÊU YẾU NHẤT!
                sc = 320;
                tId = attackTarget ? attackTarget.id : null;
                reason = "Kích nổ song Mèo Sủa nhắm mục tiêu yếu nhất!";
            } else {
                // Chỉ cầm 1 lá và chưa ai đặt -> ĐỪNG TỰ ĐẶT NGỬA LÀM MỒI! Chỉ đặt khi 1v1 thừa Defuse muốn gây áp lực
                sc = (aliveCount <= 2 && surv.regularDefuseCount >= 2 && isEndgame) ? 65 : -140;
                reason = "Giữ Mèo Sủa rình đối thủ!";
            }
        }
        // ---------- THU GOM RÁC (GARBAGE_COLLECTION) ----------
        else if (effKey === "GARBAGE_COLLECTION") {
            if (surv.holdingBomb && !trapSetForNext) {
                sc = 230; // Tống quả bom đang ôm vào chồng bài và xào tung!
            } else if (isSafeToDraw || trapSetForNext) {
                sc = -420; // Không phá đỉnh an toàn hoặc bẫy #2!
            } else if (topLethalForMe && !surv.canCleanlyEscapeAll) {
                sc = 215; // Phá quả bom trên đỉnh!
            } else if (effectiveDanger >= 0.40 && !surv.canCleanlyEscapeAll) {
                sc = 110;
            } else {
                sc = -40;
            }
            reason = "Thu gom rác đảo lộn chồng bài!";
        }
        // ---------- TÌM KIẾM 5 LÁ (SEARCH) ----------
        else if (effKey === "SEARCH") {
            if (needTimebombRescue) {
                sc = 440;
            } else if (isSafeToDraw || trapSetForNext) {
                sc = -360; // Đừng xào mất đỉnh an toàn / bẫy #2!
            } else if (topLethalForMe && !surv.canCleanlyEscapeAll) {
                sc = 250; // Vừa lấy 1 lá xịn trong 5 lá đầu vừa xào bay bom!
            } else if (surv.regularDefuseCount === 0 && deckLen >= 6) {
                sc = 145; // Lục tìm Defuse / bài thoát hiểm cực lời!
            } else if (effectiveDanger >= 0.30) {
                sc = 120;
            } else {
                sc = 72; // Tìm 1 lá mạnh + xào deck cũng là lá tạo giá trị tốt
            }
            reason = "Tìm Kiếm 5 lá đầu chọn lá mạnh nhất!";
        }
        // ---------- TỪ THIỆN (CHARITY_CASE) ----------
        else if (effKey === "CHARITY_CASE") {
            const charityRisk = computeMultiDrawBombProb(Math.max(1, deckLen), bombsInDeck, aliveCount);
            if (needTimebombRescue && p.timebombTurnsLeft <= 1) {
                sc = 350;
            } else if (!topLethalForMe && charityRisk <= 0.25 && p.hand.length <= 5) {
                sc = 135 - charityRisk * 220;
            } else {
                sc = -180;
            }
            reason = "Từ Thiện kéo thêm tài nguyên!";
        }
        // ---------- SIÊU BỎ LƯỢT (SUPER_SKIP) ----------
        else if (effKey === "SUPER_SKIP") {
            if (topLethalForMe || (secondLethalForMe && surv.turns >= 2)) {
                // Nếu đang gánh >= 2 lượt: SUPER_SKIP cứu TOÀN BỘ lượt và để nguyên bom cho người sau!
                if (surv.turns >= 2) sc = 310;
                else sc = surv.singleSkipCards.length > 0 ? 185 : 265; // Nếu chỉ 1 lượt và có Skip thường -> để dành Super Skip!
            } else if (surv.turns >= 2 && effectiveDanger >= 0.22) {
                sc = 200 + (surv.turns - 1) * 45 + effectiveDanger * 140;
            } else if (isSafeToDraw || trapSetForNext) {
                sc = -260;
            } else if (effectiveDanger >= 0.50 && surv.regularDefuseCount === 0) {
                sc = 190;
            } else {
                sc = -110; // Luôn tiết kiệm Siêu Bỏ Lượt cho tình huống nguy hiểm!
            }
            reason = "Siêu Bỏ Lượt thoát toàn bộ chuỗi rút!";
        }
        // ---------- TẤN CÔNG / TÁT (ATTACK / TARGET_ATTACK / TRIPLE_SLAP / ATTACK_DEAD / SLAP_1X) ----------
        else if (ATTACK_LIKE_CARDS.includes(effKey)) {
            const victim = (effKey === "ATTACK" || effKey === "ATTACK_DEAD" || (effKey === "SLAP_1X" && !G.lastSlapActive)) ? nextPlayer : attackTarget;
            tId = victim ? victim.id : null;
            const victimEstDef = victim ? estimateTargetDefenseScore(p, victim) : 1;
            const killBonus = (victimEstDef < 0.45 ? 90 : (victimEstDef < 0.85 ? 36 : 0)) +
                              (victim && (victim.timebombTurnsLeft || 0) === 1 ? 45 : 0) +
                              (victim && victim.cursed ? 18 : 0);

            if (topLethalForMe) {
                // ĐỈNH LÀ BOM -> ĐẨY THẲNG SANG NẠN NHÂN YẾU NHẤT!
                sc = 320 + killBonus + (effKey === "TRIPLE_SLAP" ? 24 : (effKey === "TARGET_ATTACK" ? 18 : 0));
                if (surv.turns >= 2) sc += 45; // Phản Attack + Chồng lượt + Bom!
            } else if (secondLethalForMe && surv.turns >= 2) {
                sc = 295 + killBonus;
            } else if (isSafeToDraw || trapSetForNext) {
                sc = -200; // Đỉnh an toàn / bẫy #2 -> TỰ RÚT chứ không tặng lá an toàn cho đối thủ!
            } else if (surv.turns >= 2) {
                sc = 185 + killBonus * 0.8 + effectiveDanger * 160;
            } else if (effectiveDanger >= 0.30) {
                sc = 125 + killBonus * 0.8 + effectiveDanger * 170;
            } else if (isEndgame && victimEstDef < 0.5 && effectiveDanger >= 0.18) {
                sc = 95 + killBonus;
            } else {
                sc = -45 + temp.aggression * 20; // Không đốt Attack vô ích khi bộ bài còn cực an toàn!
            }
            reason = `Tấn công dồn lượt sang ${victim ? victim.name : "đối thủ"}!`;
        }
        // ---------- NÉ ĐƠN (SKIP / REVERSE / DRAW_BOTTOM) ----------
        else if (SINGLE_SKIP_CARDS.includes(effKey)) {
            if (topLethalForMe) {
                if (surv.turns === 1) {
                    if (effKey === "REVERSE" && aliveCount >= 3) {
                        const revBonus = (prevEstDef < nextEstDef) ? 38 : -16;
                        sc = 270 + revBonus;
                    } else if (effKey === "SKIP") {
                        const fwdBonus = (nextEstDef <= prevEstDef) ? 24 : 0;
                        sc = 270 + fwdBonus;
                    } else {
                        // DRAW_BOTTOM: vừa kéo 1 lá dưới đáy (xác suất an toàn cao) vừa giữ nguyên BOM trên đỉnh cho người sau!
                        const bottomDanger = computeMultiDrawBombProb(Math.max(1, deckLen - 1), Math.max(0, bombsInDeck - 1), 1);
                        sc = (deckLen > 4 ? 275 : 235) - bottomDanger * 90;
                    }
                } else {
                    // Đang phải rút >= 2 lượt khi đỉnh là BOM!
                    // QUAN TRỌNG: Chỉ dùng SKIP/REVERSE nếu đủ lá Skip cho TOÀN BỘ lượt (surv.canSkipAll)!
                    // Nếu chỉ có 1 Skip cho 2 lượt -> dùng Skip sẽ KHÔNG làm biến mất bom trên đỉnh -> NGU! Phải ưu tiên Shuffle/Alter/Attack!
                    if (effKey === "DRAW_BOTTOM") {
                        sc = surv.canSkipAll ? 230 : 120;
                    } else if (surv.canSkipAll) {
                        sc = 245;
                    } else {
                        sc = -60; // KHÔNG đốt Skip vô ích khi lượt sau vẫn phải rút đúng quả bom này!
                    }
                }
            } else if (isSafeToDraw || trapSetForNext) {
                sc = -220;
            } else if (effectiveDanger >= 0.30 || (surv.turns >= 2 && effectiveDanger >= 0.20)) {
                const evEscape = (effectiveDanger * bombHitCost) - (effKey === "DRAW_BOTTOM" ? 45 : 70);
                sc = Math.max(85, evEscape);
            } else {
                sc = -60;
            }
            reason = "Né quả rút trên đỉnh bộ bài!";
        }
        // ---------- ĐÀO SÂU / CHÔN GIẤU / TRIỆU HỒI ĐỊA NGỤC ----------
        else if (effKey === "DIG_DEEPER") {
            if (topLethalForMe && !secondLethalForMe && deckLen >= 2) {
                // Đỉnh là bom, lá #2 không phải bom đã biết -> Đào Sâu bỏ qua #1, lấy #2 (lời 1 lá!) và để bom #1 lại cho người sau!
                const p2Danger = computeMultiDrawBombProb(Math.max(1, deckLen - 1), Math.max(0, bombsInDeck - 1), 1);
                sc = (surv.turns === 1 ? 285 : 195) - p2Danger * bombHitCost * 0.6;
            } else if (topLethalForMe && secondLethalForMe) {
                sc = -300; // Cả #1 và #2 đều là bom -> tuyệt đối không Đào Sâu!
            } else if (isSafeToDraw || trapSetForNext) {
                sc = -180;
            } else if (effectiveDanger >= 0.22 && deckLen >= 2) {
                // Đào Sâu giảm nguy cơ nổ từ p xuống p^2!
                const twoBombProb = computeMultiDrawBombProb(deckLen, bombsInDeck, 1) * computeMultiDrawBombProb(Math.max(1, deckLen - 1), Math.max(0, bombsInDeck - 1), 1);
                sc = 52 + (effectiveDanger - twoBombProb) * bombHitCost - 38;
            } else {
                sc = -25;
            }
            reason = "Đào Sâu né lá #1 và rút lá #2!";
        }
        else if (effKey === "RAISING_HECK") {
            if (topLethalForMe) {
                // Lấy từ đáy -> tránh 100% quả bom trên đỉnh, nếu đáy là bom thì đặt lên đỉnh luôn!
                sc = surv.turns === 1 ? 260 : 180;
            } else if (isSafeToDraw || trapSetForNext) {
                sc = -180;
            } else if (effectiveDanger >= 0.24) {
                sc = 115 + effectiveDanger * 120;
            } else {
                sc = 10;
            }
            reason = "Triệu Hồi Địa Ngục kiểm soát lá đáy!";
        }
        else if (effKey === "BURY") {
            if (topLethalForMe) {
                // Với turns === 1: Bury nhấc bom lên xem rồi đặt lại đỉnh (giữ bom cho người sau).
                // Với turns >= 2: Bury nhấc bom lên và CHÔN XUỐNG ĐÁY + kết thúc 1 lượt! Cực xịn!
                sc = surv.turns >= 2 ? 255 : (surv.canCleanlyEscapeAll ? 175 : 245);
            } else if (isSafeToDraw || trapSetForNext) {
                sc = -180;
            } else if (effectiveDanger >= 0.26) {
                sc = 115 + effectiveDanger * 110;
            } else {
                sc = -30;
            }
            reason = "Chôn Giấu kiểm soát lá trên đỉnh!";
        }
        // ---------- SỬA TƯƠNG LAI (ALTER_3X / ALTER_5X / SHARE_FUTURE) ----------
        else if (ALTER_CARDS.includes(effKey)) {
            if (alreadyPeekedThisTurn && !topLethalForMe) {
                sc = -250; // Đã soi/sửa trong lượt này rồi, không lặp vô nghĩa!
            } else if (topLethalForMe) {
                // Nếu đỉnh là bom và có thể thoát hết lượt bằng Attack/Skip -> ưu tiên Attack/Skip giữ Alter lại; nếu KHÔNG thoát được -> Alter cứu mạng!
                sc = surv.canCleanlyEscapeAll ? 140 : 280;
            } else if (isSafeToDraw || trapSetForNext) {
                sc = -240;
            } else if (effectiveDanger >= 0.18 || surv.turns >= 2 || (isEndgame && know.knownSafe === 0)) {
                sc = 145 + effectiveDanger * 165 + (effKey === "ALTER_5X" ? 22 : 0) + (surv.turns >= 2 ? 55 : 0);
                if (effKey === "SHARE_FUTURE") sc -= 26;
            } else {
                sc = 30;
            }
            reason = "Sửa Tương Lai sắp xếp đỉnh bài có lợi nhất!";
        }
        // ---------- SOI TƯƠNG LAI (SEE / SEE_5X / SEE_1X / CLAIRVOYANCE / REVEAL_FUTURE) ----------
        else if (PEEK_CARDS.includes(effKey)) {
            if (alreadyPeekedThisTurn || topLethalForMe || isSafeToDraw || trapSetForNext) {
                sc = -260; // Đã biết đỉnh rồi -> KHÔNG soi thừa!
            } else if (effectiveDanger >= 0.14 || surv.turns >= 2 || surv.regularDefuseCount === 0 || know.suspectTopDead) {
                // SOI TRƯỚC KHI RÚT HOẶC XẢ ESCAPE: giá trị thông tin cực cao (nếu đỉnh an toàn sẽ tiết kiệm được cả lá Skip/Attack!)
                const infoValue = 95 + effectiveDanger * 185 + (surv.turns >= 2 ? 55 : 0) + (surv.regularDefuseCount === 0 ? 40 : 0);
                sc = infoValue + (effKey === "SEE_5X" ? 20 : (effKey === "SEE" ? 10 : 0));
                if (effKey === "REVEAL_FUTURE") sc -= 42; // Hạn chế cho cả bàn xem ké
                if (effKey === "CLAIRVOYANCE" && bombsInDeck === 0) sc = -150;
            } else {
                sc = 12;
            }
            reason = "Soi đỉnh bộ bài trước khi quyết định!";
        }
        // ---------- XÀO / ĐẢO ĐÁY (SHUFFLE / SWAP_TOP_BOTTOM / FLIP_FLOP) ----------
        else if (["SWAP_TOP_BOTTOM", "FLIP_FLOP", "SHUFFLE"].includes(effKey)) {
            if (isSafeToDraw || trapSetForNext) {
                sc = -460; // TUYỆT ĐỐI KHÔNG PHÁ ĐỈNH AN TOÀN HOẶC BẪY #2!
            } else if (topLethalForMe) {
                // Nếu không có Attack/Skip thoát hết lượt -> Xào/Tráo đáy ngay để bay quả bom khỏi đỉnh!
                sc = surv.canCleanlyEscapeAll ? 100 : 255;
            } else if (know.suspectTopDead && !surv.canCleanlyEscapeAll) {
                sc = 165;
            } else {
                sc = -110; // Không xào bài vô nghĩa!
            }
            reason = "Đảo lộn chồng bài phá vị trí bom!";
        }
        // ---------- KITTEN ROLL CALL / BOM NGUYÊN TỬ ----------
        else if (effKey === "ANTI_SHUFFLE_ROLLCALL") {
            // Đưa toàn bộ bom lên đỉnh + cấm người sau xào bài (KHÔNG kết thúc lượt) -> CHỈ đánh khi mình CÓ BÀI THOÁT HẾT LƯỢT!
            if (bombsInDeck > 0 && surv.canCleanlyEscapeAll && !topLethalForMe && (aliveCount <= 5 || nextEstDef < 0.75)) {
                sc = 275 + (nextEstDef < 0.5 ? 55 : 0);
            } else {
                sc = -220;
            }
            reason = "Gom toàn bộ Mèo Nổ lên đỉnh và cấm Xào Bài!";
        }
        else if (effKey === "CATOMIC_BOMB") {
            // Đưa toàn bộ bom lên đỉnh VÀ KẾT THÚC 1 LƯỢT!
            // Nếu turns === 1: mình thoát lượt luôn và ném toàn bộ bom vào mặt người kế tiếp! Cực mạnh ở mid/endgame!
            if (bombsInDeck >= 1 && surv.turns === 1 && !trapSetForNext && (nextEstDef < 0.65 || aliveCount <= 4 || topLethalForMe)) {
                sc = 215 + (nextEstDef < 0.45 ? 60 : 0) + (topLethalForMe ? 65 : 0);
            } else {
                sc = -180;
            }
            reason = "Bom Nguyên Tử đẩy toàn bộ Mèo Nổ vào người kế tiếp!";
        }
        // ---------- CƯỚP / KHÓA / XIN XỎ (STEAL_A_CARD / ANNOY / FAVOR) ----------
        else if (["STEAL_A_CARD", "ANNOY", "FAVOR"].includes(effKey)) {
            const target = (effKey === "ANNOY") ? attackTarget : stealTarget;
            if (!target) continue;
            tId = target.id;
            const targetHasCrown = !!(target.hasCrown && target.crownStash.length > 0);
            const comboBombTrap = (topLethalForMe && surv.canCleanlyEscapeAll) ? 145 : (trapSetForNext && target.id === nextId ? 75 : 0);
            if (effKey === "ANNOY") {
                const knowsDefuse = botKnowsTargetHasCard(p, target, "DEFUSE") || botKnowsTargetHasCard(p, target, "TIMEBOMB_DEFUSE");
                sc = 72 + comboBombTrap + (knowsDefuse ? 90 : 0) + (target.hand.length <= 4 ? 32 : 0) + temp.aggression * 18;
            } else if (effKey === "STEAL_A_CARD") {
                sc = 88 + comboBombTrap + (targetHasCrown ? -25 : 20) + (surv.regularDefuseCount === 0 ? 45 : 0) + (target.hand.length <= 4 ? 26 : 0) + temp.greed * 20;
            } else {
                // FAVOR: luôn tạo lời +1 lá cho mình và -1 lá cho đối thủ (kể cả đầu ván!)
                sc = 82 + (comboBombTrap * 0.5) + (targetHasCrown ? -20 : 12) + (p.hand.length <= 6 ? 18 : 0) + temp.greed * 18;
            }
            if (needTimebombRescue) sc += 95;
            sc -= chainFatiguePenalty;
            reason = `${CARD_INFO[effKey]?.vnName || effKey} nhắm vào ${target.name}!`;
        }
        // ---------- QUẤY RỐI & SOI TAY (CREEPY_PEEKY / MARK / DISCARD_FORCE / CURSE_CAT_BUTT / ILL_TAKE_THAT) ----------
        else if (effKey === "CREEPY_PEEKY") {
            const target = stealTarget;
            if (!target) continue;
            tId = target.id;
            const priv = getBotPrivateSlot(p.id);
            const alreadyKnowTarget = !!(priv && priv.knownHandByTarget && Array.isArray(priv.knownHandByTarget[target.id]) && Math.abs(priv.knownHandByTarget[target.id].length - target.hand.length) <= 1);
            if (alreadyKnowTarget) {
                sc = -120; // Đã biết tay đối thủ rồi!
            } else {
                // Nếu đang có TRIPLE hoặc ANNOY trên tay -> SOI TRƯỚC ĐỂ BẮN TRÚNG 100%!
                sc = (hasTripleOrAnnoy ? 185 : 78) + (target.hand.length >= 4 ? 18 : 0) - chainFatiguePenalty;
            }
            reason = `Nhìn trộm bài ${target.name} để lên kế hoạch!`;
        }
        else if (["DISCARD_FORCE", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT"].includes(effKey)) {
            const target = (effKey === "MARK") ? stealTarget : attackTarget;
            if (!target) continue;
            tId = target.id;
            if (effKey === "ILL_TAKE_THAT") {
                if (topLethalForMe || know.suspectTopDead || bombProbSingle >= 0.25 || target.takeThatFrom !== null) {
                    sc = -220; // TUYỆT ĐỐI không gắn "Của Tao Nhé" để tự hút bom vào tay mình!
                } else {
                    sc = 74 + (know.knownSafe >= 1 ? 35 : 0) - chainFatiguePenalty;
                }
            } else if (effKey === "CURSE_CAT_BUTT") {
                sc = target.cursed ? -120 : (76 + (target.hand.length >= 5 ? 28 : 0) + (topLethalForMe && surv.canCleanlyEscapeAll ? 90 : 0) - chainFatiguePenalty);
            } else if (effKey === "DISCARD_FORCE") {
                sc = 80 + (target.hand.length <= 4 ? 32 : 0) + (topLethalForMe && surv.canCleanlyEscapeAll ? 120 : 0) - chainFatiguePenalty;
            } else {
                // MARK
                sc = target.markedCard ? -80 : ((hasTripleOrAnnoy ? 115 : 68) - chainFatiguePenalty);
            }
            reason = `Quấy rối chiến thuật lên ${target.name}!`;
        }
        // ---------- KHẢO CỔ / ĐỒNG XU / NGÀY TẬN THẾ / NHÂN BẢN / KHÁC ----------
        else if (effKey === "AMATEUR_ARCHAEOLOGY") {
            const hasGoodDead = G.discardPile && G.discardPile.some(k => ["DEFUSE", "SUPER_SKIP", "TRIPLE_SLAP", "GODCAT"].includes(k));
            sc = (hasGoodDead && !isSafeToDraw && !trapSetForNext && !topLethalForMe) ? 62 - chainFatiguePenalty : -80;
            reason = "Khảo cổ đưa bài mạnh vào chồng rút!";
        }
        else if (effKey === "COIN_TOSS") {
            sc = (!topLethalForMe && !isSafeToDraw && !trapSetForNext && bombProbSingle < 0.20) ? 66 - chainFatiguePenalty : -90;
            reason = "Tung đồng xu tạo lợi thế!";
        }
        else if (effKey === "ARMAGEDDON") {
            tId = attackTarget ? attackTarget.id : null;
            dKey = Math.random() < 0.5 ? "SELF" : "TARGET";
            sc = (aliveCount <= 3 || surv.regularDefuseCount === 0) ? 130 : (temp.aggression > 0.72 ? 85 : -30);
            reason = "Thách đấu Ngày Tận Thế định đoạt Thần Mèo!";
        }
        else if (effKey === "CLONE") {
            const last = G.lastActionCard;
            const cloneVal = last ? getCardTacticalValue(last) : 0;
            if (topLethalForMe && ["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "TRIPLE_SLAP", "REVERSE", "DRAW_BOTTOM", "SHUFFLE", "ALTER_3X", "ALTER_5X"].includes(last)) {
                sc = 280;
            } else if (["FAVOR", "STEAL_A_CARD", "SEE_5X", "SEARCH", "ANNOY", "TOWER_OF_POWER"].includes(last) && !isSafeToDraw) {
                sc = 96 - chainFatiguePenalty;
            } else if (cloneVal >= 68 && isEndgame && !isSafeToDraw && !trapSetForNext) {
                sc = 110;
            } else {
                sc = -60;
            }
            tId = attackTarget?.id ?? stealTarget?.id ?? null;
            reason = "Nhân bản tuyệt chiêu vừa đánh!";
        }
        else if (effKey === "PERSONAL_ATTACK") {
            // Tự Tấn Công 3x CHỈ đáng chơi khi biết chắc >= 3 lá đầu đều an toàn (rút 3 lá miễn phí!)
            sc = (know.knownSafe >= 3 && surv.turns === 1) ? 175 : -240;
            reason = "Tự Tấn Công 3x hút 3 lá an toàn liên tiếp!";
        }
        else if (["POTLUCK", "FEED_DEAD", "GRAVE_ROBBER"].includes(effKey)) {
            tId = attackTarget?.id ?? null;
            if (effKey === "POTLUCK") {
                if (surv.holdingBomb && surv.canCleanlyEscapeAll) sc = 175;
                else if (isSafeToDraw || trapSetForNext) sc = -240;
                else sc = 42 - chainFatiguePenalty;
            } else if (effKey === "GRAVE_ROBBER") {
                sc = (isSafeToDraw || trapSetForNext) ? -220 : 52 - chainFatiguePenalty;
            } else {
                sc = 58 - chainFatiguePenalty;
            }
            reason = `Kích hoạt ${CARD_INFO[effKey]?.vnName || effKey}!`;
        }

        pushScore(code, sc + godPenalty, tId, dKey, reason);
    }

    if (candidates.length === 0) {
        return { code: "DRAW", targetId: null, demandedKey: null, reason: "Rút bài kết thúc lượt." };
    }

    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0];

    // Ở 350–400 IQ: chọn gần như tối ưu tuyệt đối (chỉ dao động rất nhỏ giữa các nước hòa điểm cực sát!)
    const band = botIQLevel >= 350 ? 6 : (botIQLevel >= 250 ? 14 : (botIQLevel >= 150 ? 28 : 50));
    const temperature = botIQLevel >= 350 ? 2.5 : (botIQLevel >= 250 ? 6.5 : 16);
    const viable = candidates.filter(c => (best.score - c.score) <= band && c.score > -120);

    let chosen = best;
    if (viable.length > 1) {
        const weights = viable.map(c => Math.exp((c.score - best.score) / temperature));
        const totalW = weights.reduce((s, w) => s + w, 0);
        let roll = Math.random() * totalW;
        for (let i = 0; i < viable.length; i++) {
            roll -= weights[i];
            if (roll <= 0) { chosen = viable[i]; break; }
        }
    }

    // Ghi nhận nhật ký hành động trong lượt để tránh lặp vô nghĩa
    if (chosen.code === "DRAW") {
        botMemory.turnTrace = { key: "", count: 0, actions: [] };
    } else {
        const [, chosenRawKey] = chosen.code.split(":");
        botMemory.turnTrace.count = actionsCountThisTurn + 1;
        botMemory.turnTrace.actions.push(chosenRawKey || chosen.code);
    }

    return chosen;
}

// ==================== XỬ LÝ MÙ BÀI (CURSE OF THE CAT BUTT) 100% CÔNG BẰNG CHO BOT ====================
function getUnlockedIndicesForBot(bot) {
    if (!bot || !Array.isArray(bot.hand)) return [];
    const indices = [];
    for (let i = 0; i < bot.hand.length; i++) {
        const locked = (typeof isHandIndexLocked === "function") ? isHandIndexLocked(bot, i) : false;
        if (!locked) indices.push(i);
    }
    return indices;
}

function isCardPlayableBlindSingle(bot, cardKey) {
    if (!cardKey || typeof CARD_INFO === "undefined" || !CARD_INFO[cardKey]) return false;
    const c = CARD_INFO[cardKey];
    if (c.isCat) return false;
    if ([
        "DEFUSE", "ZOMBIE_KITTEN", "NOPE", "ANTI_SHUFFLE_NOW",
        "STREAKING_KITTEN", "BOMB", "DEVILCAT",
        "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "TIMEBOMB_KITTEN",
        "CLONE"
    ].includes(cardKey)) {
        return false;
    }
    if (cardKey === "TIMEBOMB_DEFUSE") {
        return (bot.timebombTurnsLeft || 0) > 0;
    }
    if (cardKey === "ALTER_2X_NOW") {
        return getPublicDeckLen() >= 2;
    }
    const isShuffleBanned = (G.antiShuffleBanForPlayerId === bot.id);
    if (cardKey === "SHUFFLE" && isShuffleBanned) return false;
    if (cardKey === "BURY" && bot.takeThatFrom !== null) return false;
    if (cardKey === "AMATEUR_ARCHAEOLOGY" && (!G.discardPile || G.discardPile.length === 0)) return false;
    const deadPlayersCount = G.players.filter(x => !x.alive).length;
    if (["ATTACK_DEAD", "GRAVE_ROBBER", "FEED_DEAD"].includes(cardKey) && deadPlayersCount === 0) return false;

    const hasTargetWithCards = getValidOpponentsForBot(bot, true).length > 0;
    const hasAnyTarget = getValidOpponentsForBot(bot, false).length > 0;
    if (["FAVOR", "MARK", "CREEPY_PEEKY", "STEAL_A_CARD", "ANNOY", "DISCARD_FORCE"].includes(cardKey) && !hasTargetWithCards) return false;
    if (["TARGET_ATTACK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "ARMAGEDDON", "TRIPLE_SLAP"].includes(cardKey) && !hasAnyTarget) return false;
    if (cardKey === "SLAP_1X" && G.lastSlapActive && !hasAnyTarget) return false;
    if (cardKey === "TOWER_OF_POWER" && bot.hasCrown) return false;

    if (G.gameMode === "coop" && G.coop && G.coop.noEscapeLockRounds > 0) {
        if (["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "REVERSE", "TRIPLE_SLAP", "SLAP_1X"].includes(cardKey)) {
            return false;
        }
    }
    if (G.gameMode === "coop" && !bot.isBoss && bot.id === 1 && typeof bossHasMutator === "function" && bossHasMutator("MUT_3_RHYTHM_LOCK")) {
        const catGrp = (typeof getCardFuncGroup === "function") ? getCardFuncGroup(cardKey) : "OTHER";
        if (G.coop && G.coop.p1LastCategoryInRound && catGrp === G.coop.p1LastCategoryInRound) return false;
    }
    if (G.gameMode === "coop" && !bot.isBoss && typeof bossHasMutator === "function" && bossHasMutator("MUT_6_FORBIDDEN_ZONE") && cardKey === "SKIP" && bot.hand.length <= 1) {
        return false;
    }
    return true;
}

function computeCursedBlindMove(bot) {
    // Khi bị Mù Bài (Curse of the Cat Butt), bot TUYỆT ĐỐI KHÔNG thấy bài trên tay!
    // Không thể đánh Đôi/Bộ Ba/Bộ 5, không thể tự tìm Skip/Attack/Nope/Timebomb Defuse.
    // Chỉ có thể: (1) Rút bài thẳng để giải lời nguyền, hoặc (2) Bấm mò NGẪU NHIÊN 1 lá úp!
    const deckLen = getPublicDeckLen();
    const bombsInDeck = getPublicEstimatedBombsInDeck();
    const know = getBotTopKnowledge(bot);
    const turns = Math.max(1, (typeof G !== "undefined" && G.turnsToTake) ? G.turnsToTake : 1);

    const traceTurnPrefix = `${G.matchEpoch || 0}_${bot.id}_${G.deckCount}`;
    if (!botMemory.turnTrace || !botMemory.turnTrace.key.startsWith(traceTurnPrefix)) {
        botMemory.turnTrace = { key: traceTurnPrefix, count: 0, actions: [] };
    }
    const blindPlaysThisTurn = botMemory.turnTrace.count || 0;

    const unlockedIndices = getUnlockedIndicesForBot(bot);
    if (unlockedIndices.length === 0 || know.knownSafe >= turns || blindPlaysThisTurn >= 2) {
        botMemory.turnTrace = { key: "", count: 0, actions: [] };
        return { code: "DRAW", targetId: null, demandedKey: null, blindFumble: false, reason: "Rút bài giải Mù Bài!" };
    }

    const drawsUnseen = Math.max(0, turns - know.knownSafe);
    let effectiveDanger = know.isTopDead
        ? 1.0
        : computeMultiDrawBombProb(Math.max(1, deckLen - know.knownSafe), bombsInDeck, drawsUnseen);
    if (!know.isTopDead && know.suspectTopDead && !know.knownSafe) {
        effectiveDanger = Math.max(effectiveDanger, know.suspectStrength || 0.55);
    }

    // Xác suất đánh liều bấm mò lá úp (chỉ dựa trên độ nguy hiểm công khai của chồng bài, KHÔNG nhìn tay bài!)
    let gambleChance = 0.24;
    if (know.isTopDead) gambleChance = 0.92;
    else if (turns >= 2 || effectiveDanger >= 0.45) gambleChance = 0.78;
    else if (effectiveDanger >= 0.25) gambleChance = 0.48;
    if (blindPlaysThisTurn >= 1 && !know.isTopDead) gambleChance *= 0.45;

    if (Math.random() > gambleChance) {
        botMemory.turnTrace = { key: "", count: 0, actions: [] };
        return { code: "DRAW", targetId: null, demandedKey: null, blindFumble: false, reason: "Rút bài giải Mù Bài!" };
    }

    // Bốc ngẫu nhiên lá úp (tối đa 2 lần thử nếu biết chắc đỉnh là bom, tuyệt đối không lọc trước!)
    const maxAttempts = (know.isTopDead && unlockedIndices.length >= 2) ? 2 : 1;
    const pool = unlockedIndices.slice();
    let pickedKey = null;

    for (let attempt = 0; attempt < maxAttempts && pool.length > 0; attempt++) {
        const pickPos = Math.floor(Math.random() * pool.length);
        const handIdx = pool.splice(pickPos, 1)[0];
        const candidateKey = bot.hand[handIdx];
        if (isCardPlayableBlindSingle(bot, candidateKey)) {
            pickedKey = candidateKey;
            break;
        }
    }

    if (!pickedKey) {
        botMemory.turnTrace = { key: "", count: 0, actions: [] };
        return { code: "DRAW", targetId: null, demandedKey: null, blindFumble: true, reason: "Bấm mò trượt khi đang bị Mù Bài!" };
    }

    botMemory.turnTrace.count = blindPlaysThisTurn + 1;
    botMemory.turnTrace.actions.push(`BLIND:${pickedKey}`);

    if (pickedKey === "TIMEBOMB_DEFUSE" || pickedKey === "ALTER_2X_NOW") {
        return { code: `NOW:${pickedKey}`, targetId: null, demandedKey: null, blindPlay: true, reason: `Bấm mò trúng lá NOW ${pickedKey}!` };
    }

    const stealTarget = pickBestTargetForBot(bot, true, false) || pickBestTargetForBot(bot, false, false);
    const attackTarget = pickBestTargetForBot(bot, false, true) || stealTarget;

    if (pickedKey === "GODCAT") {
        const isShuffleBanned = (G.antiShuffleBanForPlayerId === bot.id);
        const morphKey = (know.isTopDead || effectiveDanger >= 0.40 || turns >= 2)
            ? (attackTarget ? "TARGET_ATTACK" : "SUPER_SKIP")
            : (!isShuffleBanned && Math.random() < 0.35 ? "SEARCH" : "STEAL_A_CARD");
        const t = ["TARGET_ATTACK", "TRIPLE_SLAP", "SLAP_1X"].includes(morphKey) ? attackTarget : stealTarget;
        return { code: `GODMORPH:${morphKey}`, targetId: t ? t.id : null, demandedKey: null, blindPlay: true, reason: "Bấm mò trúng Thần Mèo!" };
    }

    const isAttackCard = ["TARGET_ATTACK", "TRIPLE_SLAP", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "ARMAGEDDON", "ANNOY", "SLAP_1X"].includes(pickedKey);
    const chosenTarget = isAttackCard ? attackTarget : stealTarget;
    const demandedKey = pickedKey === "ARMAGEDDON" ? (Math.random() < 0.5 ? "SELF" : "TARGET") : null;

    return {
        code: `SINGLE:${pickedKey}`,
        targetId: chosenTarget ? chosenTarget.id : null,
        demandedKey,
        blindPlay: true,
        reason: `Bấm mò trúng ${CARD_INFO[pickedKey]?.vnName || pickedKey}!`
    };
}

// ==================== LOGIC LƯỢT ĐI CỦA BOT ====================
async function botTurnLogic() {
    if (G.winner || (G.paused && G.paused.active) || G.pendingNope || G.waitingFavor || G.waitingInsert || G.waitingAlter || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingSearch || G.waitingCharityDraws || G.waitingAugmentChoice || G.waitingTeamArmory || (G.coop && G.coop.emergencySave)) return;
    const p = getPlayerById(G.currentTurn);
    if (!p || !p.alive || !p.isBot || p.thinking) return;

    const capturedEpoch = G.matchEpoch;
    const capturedTurnId = G.currentTurn;

    // 1. CHẾ ĐỘ CO-OP BOSS RAID: ĐIỀU PHỐI BOSS RIÊNG
    if (G.gameMode === "coop" && p.isBoss) {
        await computeBossAction(p, capturedEpoch, capturedTurnId);
        return;
    }

    const aliveList = G.players.filter(x => x.alive);
    const aliveCount = aliveList.length;

    p.thinking = true;
    if (typeof broadcastBotThinking === "function") broadcastBotThinking(p.id, true);
    else renderUI();

    const thinkMs = getBotThinkDurationMs(aliveCount);
    await new Promise(r => setTimeout(r, thinkMs));

    p.thinking = false;

    if (G.matchEpoch !== capturedEpoch || G.winner || (G.paused && G.paused.active) || G.currentTurn !== capturedTurnId || !p.alive ||
        G.pendingNope || G.waitingFavor || G.waitingInsert || G.waitingAlter || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingSearch || G.waitingCharityDraws || G.waitingAugmentChoice || G.waitingTeamArmory || (G.coop && G.coop.emergencySave)) {
        return;
    }

    // Nếu bot KHÔNG bị Mù Bài -> mới được nhìn tay để kích hoạt các lá NOW chủ động
    if (!p.cursed) {
        const visibleUnlocked = getBotVisibleUnlockedHand(p);
        // Ưu tiên cứu Bom Hẹn Giờ ngay nếu có TIMEBOMB_DEFUSE, hoặc dùng GODCAT ở lượt cuối (timebombTurnsLeft <= 1)
        if ((p.timebombTurnsLeft || 0) > 0 && visibleUnlocked.includes("TIMEBOMB_DEFUSE")) {
            handleClientCommand({ cmd: "NOW_PLAY", playerId: p.id, cardKey: "TIMEBOMB_DEFUSE" });
            return;
        }
        if ((p.timebombTurnsLeft || 0) === 1 && visibleUnlocked.includes("GODCAT")) {
            handleClientCommand({ cmd: "NOW_PLAY", playerId: p.id, cardKey: "GODCAT", morphKey: "TIMEBOMB_DEFUSE" });
            return;
        }

        // Dùng ALTER_2X_NOW khi gặp nguy hiểm hoặc cuối ván (chỉ dùng ước lượng công khai, KHÔNG soi hostDeck!)
        const preBombs = getPublicEstimatedBombsInDeck();
        const preDeckLen = getPublicDeckLen();
        const preBombProb = preDeckLen > 0 ? Math.round((preBombs / preDeckLen) * 100) : 0;
        const preKnow = getBotTopKnowledge(p);
        if (visibleUnlocked.includes("ALTER_2X_NOW") && preDeckLen >= 2 && !preKnow.isTopDead && preKnow.knownSafe === 0 && (G.turnsToTake > 1 || preBombProb >= 24 || aliveCount <= 3)) {
            handleClientCommand({ cmd: "NOW_PLAY", playerId: p.id, cardKey: "ALTER_2X_NOW" });
            if (typeof scheduleBotTurn === "function") scheduleBotTurn(2000);
            return;
        }
    }

    let move;
    if (p.cursed) {
        move = computeCursedBlindMove(p);
    } else {
        const legalActions = getLegalActionsForBot(p);
        move = (G.gameMode === "coop" && p.isWingman)
            ? computeWingmanMove(p, legalActions)
            : computeGrandmasterMove(p, legalActions);
    }

    const selectedCode = move.code;
    const chosenTargetId = move.targetId;
    const chosenDemandedKey = move.demandedKey || "DEFUSE";

    p.chat = "";
    p.customAIChatUsed = true;

    if (selectedCode.startsWith("NOW:")) {
        const nowKey = selectedCode.split(":")[1];
        handleClientCommand({ cmd: "NOW_PLAY", playerId: p.id, cardKey: nowKey });
        if (nowKey === "ALTER_2X_NOW" && typeof scheduleBotTurn === "function") scheduleBotTurn(2000);
        return;
    }

    if (selectedCode === "DRAW") {
        if (p.cursed && move.blindFumble) {
            G.centerLog = `🍑 <b>${p.name}</b> đang bị <b>Mù Bài</b> đánh mò trúng lá không dùng được, đành phải rút bài!`;
            if (typeof syncState === "function") syncState();
            await new Promise(r => setTimeout(r, 900));
            if (G.matchEpoch !== capturedEpoch || G.winner || (G.paused && G.paused.active) || G.currentTurn !== capturedTurnId || !p.alive ||
                G.pendingNope || G.waitingFavor || G.waitingInsert || G.waitingAlter || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingSearch || G.waitingCharityDraws || G.waitingAugmentChoice || G.waitingTeamArmory || (G.coop && G.coop.emergencySave)) {
                return;
            }
        }
        executeDraw(p, false);
        return;
    }

    const [modeStr, rawKey] = selectedCode.split(":");
    const isGodMorph = (modeStr === "GODMORPH");
    const cardKey = isGodMorph ? "GODCAT" : rawKey;
    const morphKey = isGodMorph ? rawKey : null;
    const comboCount = modeStr === "FIVE" ? 5 : (modeStr === "TRIPLE" ? 3 : (modeStr === "PAIR" ? 2 : 1));

    let targetId = chosenTargetId;
    const validTargets = getValidOpponentsForBot(p, false);
    if (!validTargets.some(t => t.id === targetId)) {
        const smartFallback = pickBestTargetForBot(
            p,
            comboCount >= 2 || ["FAVOR", "CREEPY_PEEKY", "STEAL_A_CARD", "ANNOY", "DISCARD_FORCE"].includes(rawKey),
            ["TARGET_ATTACK", "TRIPLE_SLAP", "SLAP_1X", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "ARMAGEDDON"].includes(rawKey)
        );
        targetId = smartFallback ? smartFallback.id : (validTargets.length > 0 ? validTargets[0].id : null);
    }
    if (cardKey === "FEED_DEAD") {
        const deadT = G.players.find(x => !x.alive);
        targetId = deadT ? deadT.id : null;
    }

    let demandedCardKey = chosenDemandedKey;
    if (comboCount === 5) {
        if (G.discardPile && G.discardPile.length > 0 && !G.discardPile.includes(demandedCardKey)) {
            demandedCardKey = pickBestCardFromDiscardPile(p) || "DEFUSE";
        }
    } else if (cardKey === "ARMAGEDDON") {
        if (demandedCardKey !== "SELF" && demandedCardKey !== "TARGET") {
            demandedCardKey = Math.random() < 0.5 ? "SELF" : "TARGET";
        }
    }

    const effectiveKeyForTarget = morphKey || ((cardKey === "CLONE" && G.lastActionCard) ? G.lastActionCard : cardKey);
    const needTarget = (comboCount === 2 || comboCount === 3) ||
        ["FAVOR", "TARGET_ATTACK", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "FEED_DEAD", "ARMAGEDDON", "CREEPY_PEEKY", "TRIPLE_SLAP", "STEAL_A_CARD", "ANNOY", "DISCARD_FORCE"].includes(effectiveKeyForTarget) ||
        (effectiveKeyForTarget === "SLAP_1X" && G.lastSlapActive);

    handleClientCommand({
        cmd: "PLAY",
        playerId: p.id,
        cardKey: cardKey,
        morphKey: morphKey,
        comboCount: comboCount,
        targetId: needTarget ? targetId : null,
        demandedCardKey: demandedCardKey
    });
}

// ==================== BOSS ACTION & WINGMAN CO-OP ====================
async function computeBossAction(boss, capturedEpoch, capturedTurnId) {
    if (!boss || !boss.alive || !G.coop) return;
    boss.thinking = true;
    if (typeof broadcastBotThinking === "function") broadcastBotThinking(boss.id, true);
    else renderUI();

    await new Promise(r => setTimeout(r, 1200));
    boss.thinking = false;

    if (G.matchEpoch !== capturedEpoch || G.winner || (G.paused && G.paused.active) || G.currentTurn !== capturedTurnId || !boss.alive ||
        G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingAugmentChoice || G.waitingTeamArmory || G.coop.emergencySave) {
        return;
    }

    if (!G.coop.bossSkillUsedThisTurn) {
        if (G.bossState && G.bossState.intentNullified) {
            G.coop.bossSkillUsedThisTurn = true;
            G.bossState.intentNullified = false;
            G.centerLog = `👑⚡ <b>PHÁ CHIÊU THÀNH CÔNG!</b> Kỹ năng của <b>${boss.name}</b> trong vòng này đã bị vô hiệu hóa hoàn toàn!`;
            syncState();
            if (typeof scheduleBotTurn === "function") scheduleBotTurn(1600);
            else setTimeout(botTurnLogic, 1200);
            return;
        }
        if (typeof executeBossIntentSkill === "function") {
            executeBossIntentSkill(boss);
        }
        return;
    }

    let move;
    if (boss.cursed) {
        move = computeCursedBlindMove(boss);
    } else {
        const legalActions = getLegalActionsForBot(boss);
        move = computeCoopBossMove(boss, legalActions);
    }
    boss.customAIChatUsed = true;

    if (move.code.startsWith("NOW:")) {
        const nowKey = move.code.split(":")[1];
        handleClientCommand({ cmd: "NOW_PLAY", playerId: boss.id, cardKey: nowKey });
        if (nowKey === "ALTER_2X_NOW" && typeof scheduleBotTurn === "function") scheduleBotTurn(1600);
        return;
    }

    if (move.code === "DRAW") {
        if (boss.cursed && move.blindFumble) {
            G.centerLog = `🍑 <b>${boss.name}</b> đang bị <b>Mù Bài</b> đánh mò trượt, đành phải rút bài!`;
            if (typeof syncState === "function") syncState();
            await new Promise(r => setTimeout(r, 850));
            if (G.matchEpoch !== capturedEpoch || G.winner || (G.paused && G.paused.active) || G.currentTurn !== capturedTurnId || !boss.alive) return;
        }
        executeDraw(boss, false);
        return;
    }

    const [modeStr, rawKey] = move.code.split(":");
    const isGodMorph = (modeStr === "GODMORPH");
    handleClientCommand({
        cmd: "PLAY",
        playerId: boss.id,
        cardKey: isGodMorph ? "GODCAT" : rawKey,
        morphKey: isGodMorph ? rawKey : null,
        comboCount: modeStr === "PAIR" ? 2 : 1,
        targetId: move.targetId,
        demandedCardKey: move.demandedKey || null
    });
}

function computeCoopBossMove(boss, legalActions) {
    const validCodes = legalActions.map(a => a.code);
    const allyTarget = pickBestTargetForBot(boss, true, false) || pickBestTargetForBot(boss, false, false);
    if (botIQLevel >= 200 && allyTarget && Math.random() < 0.45) {
        for (const key of ["SINGLE:CURSE_CAT_BUTT", "SINGLE:MARK", "SINGLE:FAVOR"]) {
            if (validCodes.includes(key)) {
                return { code: key, targetId: allyTarget.id, demandedKey: null, reason: `Boss trừng phạt ${allyTarget.name}!` };
            }
        }
    }
    return { code: "DRAW", targetId: null, demandedKey: null, reason: `Boss rút bài (còn ${G.turnsToTake} lượt)!` };
}

function computeWingmanMove(bot, legalActions) {
    const validCodes = legalActions.map(a => a.code);
    const bossTarget = G.players.find(x => x.isBoss && x.alive) || pickBestTargetForBot(bot, false, true);
    const bossId = bossTarget ? bossTarget.id : 99;
    const directive = (G.coop && G.coop.wingmanDirective) ? G.coop.wingmanDirective : {};
    const know = getBotTopKnowledge(bot);
    const isTopBomb = !!(directive.topIsBombAlert || know.isTopDead);

    if (directive.burstDamageOrder) {
        const fiveMove = validCodes.find(c => c.startsWith("FIVE:"));
        if (fiveMove) return { code: fiveMove, targetId: bossId, demandedKey: pickBestCardFromDiscardPile(bot), reason: "Bộ 5 xuyên giáp Boss!" };
        const tripleMove = validCodes.find(c => c.startsWith("TRIPLE:"));
        if (tripleMove) return { code: tripleMove, targetId: bossId, demandedKey: "FAVOR", reason: "Bộ Ba cấu máu Boss!" };
        const pairMove = validCodes.find(c => c.startsWith("PAIR:"));
        if (pairMove) return { code: pairMove, targetId: bossId, demandedKey: null, reason: "Đôi Mèo cấu máu Boss!" };
        for (const atk of ["SINGLE:TARGET_ATTACK", "SINGLE:ATTACK", "GODMORPH:TARGET_ATTACK"]) {
            if (validCodes.includes(atk)) {
                if (G.coop && G.coop.wingmanDirective) G.coop.wingmanDirective.burstDamageOrder = false;
                return { code: atk, targetId: bossId, demandedKey: null, reason: "Dồn Attack sang Boss!" };
            }
        }
        if (G.coop && G.coop.wingmanDirective) G.coop.wingmanDirective.burstDamageOrder = false;
    }

    if (isTopBomb) {
        const escapePriority = [
            "SINGLE:SUPER_SKIP", "SINGLE:TARGET_ATTACK", "SINGLE:ATTACK",
            "SINGLE:SKIP", "SINGLE:REVERSE", "SINGLE:DRAW_BOTTOM",
            "SINGLE:ALTER_5X", "SINGLE:ALTER_3X", "SINGLE:SWAP_TOP_BOTTOM", "SINGLE:SHUFFLE",
            "SINGLE:DIG_DEEPER", "SINGLE:RAISING_HECK", "SINGLE:BURY",
            "GODMORPH:SUPER_SKIP", "GODMORPH:TARGET_ATTACK", "GODMORPH:SHUFFLE"
        ];
        for (const esc of escapePriority) {
            if (validCodes.includes(esc)) return { code: esc, targetId: bossId, demandedKey: null, reason: "Né Bom đỉnh bài!" };
        }
    }

    const fiveMove = validCodes.find(c => c.startsWith("FIVE:"));
    if (fiveMove && ((G.bossState && G.bossState.shieldLayers > 0) || (G.discardPile && G.discardPile.length > 0))) {
        return { code: fiveMove, targetId: bossId, demandedKey: pickBestCardFromDiscardPile(bot), reason: "Bộ 5 xuyên giáp Boss!" };
    }
    const tripleMove = validCodes.find(c => c.startsWith("TRIPLE:"));
    if (tripleMove) return { code: tripleMove, targetId: bossId, demandedKey: "FAVOR", reason: "Bộ Ba cấu máu Boss!" };
    const pairMove = validCodes.find(c => c.startsWith("PAIR:"));
    if (pairMove && Math.random() < 0.7) return { code: pairMove, targetId: bossId, demandedKey: null, reason: "Đôi Mèo cấu máu Boss!" };

    if (G.turnsToTake > 1) {
        for (const esc of ["SINGLE:SUPER_SKIP", "SINGLE:TARGET_ATTACK", "SINGLE:ATTACK", "SINGLE:SKIP", "SINGLE:DRAW_BOTTOM"]) {
            if (validCodes.includes(esc)) return { code: esc, targetId: bossId, demandedKey: null, reason: "Đẩy lượt sang Boss!" };
        }
    }

    return { code: "DRAW", targetId: null, demandedKey: null, reason: "Đồng đội rút bài." };
}

function handleWingmanBotResponse(pingType, senderId = 0) {
    if (G.gameMode !== "coop" || !G.coop) return;
    if (!G.coop.wingmanDirective) {
        G.coop.wingmanDirective = { topIsBombAlert: false, burstDamageOrder: false, helpRequested: false };
    }
    const sender = getPlayerById(senderId);
    const wingman = G.players.find(x => x.isWingman && x.alive);

    if (pingType === "TOP_BOMB") {
        botMemory.publicTopIsBomb = true;
        botMemory.publicSafeTopCards = 0;
        syncLegacyBotMemoryFromPublic();
        G.coop.wingmanDirective.topIsBombAlert = true;
        G.centerLog = `⚠️💀 <b>${sender ? sender.name : "Đồng đội"}</b> báo động: <b>ĐỈNH BÀI LÀ BOM!</b>`;
        syncState();
        return;
    }

    if (pingType === "BURST_DMG") {
        G.coop.wingmanDirective.burstDamageOrder = true;
        G.centerLog = `🔥⚔️ <b>${sender ? sender.name : "Đồng đội"}</b> ra lệnh: <b>DỒN SÁT THƯƠNG BOSS!</b>`;
        syncState();
        if (wingman && (G.currentTurn === wingman.id || (wingman.id === 1 && G.coop.p2Reinforce))) {
            if (typeof scheduleBotTurn === "function") scheduleBotTurn(1200);
            else setTimeout(botTurnLogic, 800);
        }
        return;
    }

    if (pingType === "CLOWN") {
        G.centerLog = `🤡 <b>${sender ? sender.name : "Đồng đội"}</b> vừa tung Ping: <b>CHÚA HỀ BÓP TEAM!</b>`;
        syncState();
        return;
    }

    if (pingType === "HELP") {
        G.coop.wingmanDirective.helpRequested = true;
        if (!wingman) {
            G.centerLog = `🆘 <b>${sender ? sender.name : "Đồng đội"}</b> đang kêu cứu: <b>CỨU TAO! (Cần Defuse / Skip)</b>`;
            syncState();
            return;
        }

        const rescuePriority = ["DEFUSE", "ZOMBIE_KITTEN", "GODCAT", "SUPER_SKIP", "SKIP", "SHUFFLE"];
        let foundIdx = -1;
        let foundKey = null;
        if (wingman.cursed) {
            // Đang bị Mù Bài -> không nhìn thấy bài trên tay, chỉ có thể ném mò ngẫu nhiên 1 lá úp!
            if (wingman.hand.length > 0) {
                foundIdx = Math.floor(Math.random() * wingman.hand.length);
                foundKey = wingman.hand[foundIdx];
            }
        } else {
            for (const k of rescuePriority) {
                const idx = wingman.hand.indexOf(k);
                if (idx !== -1) {
                    foundIdx = idx;
                    foundKey = k;
                    break;
                }
            }
        }

        const canTransferNow = (G.coop.supportCooldown === 0 && G.currentTurn !== 99 && !G.winner &&
            !G.pendingNope && !G.waitingInsert && !G.waitingAlter && !G.waitingFavor &&
            !G.waitingStealPick && !G.waitingDiscardPick && !G.waitingSpecialDecision &&
            !G.waitingMassContribute && !G.coop.emergencySave);

        if (foundIdx !== -1 && canTransferNow && sender && sender.alive && sender.id !== wingman.id) {
            const sentCard = wingman.hand.splice(foundIdx, 1)[0];
            if (wingman.markedCard === sentCard) wingman.markedCard = null;
            sender.hand.push(sentCard);
            const fastPass = (typeof teamHasAugment === "function" && teamHasAugment("AUG_2_FAST_PASS"));
            G.coop.supportCooldown = fastPass ? 1 : 2;
            G.coop.wingmanDirective.helpRequested = false;
            G.coop.supportFxTrigger = { id: nextId(), fromId: wingman.id, toId: sender.id, cardKey: sentCard };
            if (G.matchStats) G.matchStats.p2Saves = (G.matchStats.p2Saves || 0) + 1;
            G.centerLog = wingman.cursed
                ? `🍑🆘 <b>${wingman.name}</b> đang bị <b>Mù Bài</b> nên chỉ ném mò ngẫu nhiên 1 lá (<b>${CARD_INFO[sentCard]?.vnName || sentCard}</b>) sang cho <b>${sender.name}</b>!`
                : `🆘📦 <b>BOT ĐỒNG ĐỘI CHI VIỆN!</b> <b>${wingman.name}</b> đã ném ngay <b>${CARD_INFO[sentCard]?.vnName || sentCard}</b> sang cứu <b>${sender.name}</b>!`;
            if (typeof bossHasMutator === "function" && bossHasMutator("MUT_2_SUPPORT_TOLL") && hostDeck.length > 0) {
                const topSafeIdx = hostDeck.findIndex(k => !isBombLikeKey(k));
                if (topSafeIdx !== -1) {
                    const tollCard = hostDeck.splice(topSafeIdx, 1)[0];
                    wingman.hand.push(tollCard);
                    G.centerLog += ` <i>(⛓️ Cước Phí Chi Viện: ${wingman.name} phải rút thêm 1 lá!)</i>`;
                }
            }
        } else if (wingman.cursed && G.coop.supportCooldown > 0) {
            G.centerLog = `🍑🆘 <b>${sender ? sender.name : "Đồng đội"}</b> kêu cứu nhưng <b>${wingman.name}</b> đang bị Mù Bài và chưa hồi chiêu chi viện!`;
        } else if (foundKey && G.coop.supportCooldown > 0) {
            G.centerLog = `🆘 <b>${sender ? sender.name : "Đồng đội"}</b> kêu cứu! <b>${wingman.name}</b> đang giữ ${CARD_INFO[foundKey]?.vnName} chờ hết hồi chiêu!`;
        } else {
            G.centerLog = `🆘 <b>${sender ? sender.name : "Đồng đội"}</b> kêu cứu nhưng đồng đội chưa có Defuse/Skip!`;
        }
        syncState();
    }
}

function generateSmartContextualChat() {
    return "";
}