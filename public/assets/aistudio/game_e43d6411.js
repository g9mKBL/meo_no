// ==================== LOGIC GAME CHUẨN 100% THEO 5 BỘ LUẬT GỐC PDF + TỰ CHỌN BÀI DỌN RÁC + BOT 400 IQ ====================
let mqttClients = [], roomTopic = "", myPlayerId = 0, isHost = false, gameStarted = false;
let lastStateSeqReceived = -1;
let currentMatchEpoch = 0;

let lastRenderedHandSignature = "";
let lastOppSignature = "";
let lastDiscardSignature = "";

let localActionLockUntil = 0;
let stealPickSubmitted = false;
let skipNopeVotes = new Set();

const BROKERS = [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt"
];

let conn = {
    open: false,
    send: function(data) {
        const msgId = Date.now() + "-" + Math.random().toString(36).slice(2, 7);
        const msgStr = JSON.stringify({ msgId, sender: myPlayerId, payload: data });
        const activeClient = mqttClients.find(c => c && c.connected);
        if (activeClient) {
            activeClient.publish(roomTopic, msgStr);
        }
    }
};

let seenMsgIds = new Set();

window.addEventListener("DOMContentLoaded", () => {
    const extraModals = document.createElement("div");
    extraModals.innerHTML = `
        <!-- MODAL CHỌN ĐÁNH ĐÔI / BỘ BA / BỘ 5 HOẶC BIẾN HÌNH GODCAT -->
        <div id="combo-modal" class="fixed inset-0 bg-black/85 z-50 hidden items-center justify-center p-4 text-center">
            <div class="bg-stone-900 border-2 border-yellow-400 p-5 rounded-3xl max-w-2xl w-full shadow-2xl">
                <h3 class="text-lg font-black text-yellow-400 mb-1" id="combo-modal-title">🐾 CHỌN KIỂU KẾT HỢP MÈO</h3>
                <p class="text-xs text-gray-300 mb-4" id="combo-modal-sub">Chọn tuyệt chiêu bạn muốn tung ra:</p>
                <div id="combo-modal-content" class="flex flex-col gap-3 max-h-[62vh] overflow-y-auto p-1"></div>
                <button onclick="document.getElementById('combo-modal').classList.replace('flex','hidden')" class="mt-4 text-xs text-gray-400 hover:text-white underline">Hủy bỏ</button>
            </div>
        </div>

        <!-- MODAL NẠN NHÂN CHỌN BÀI KHI BỊ XIN XỎ (FAVOR) -->
        <div id="favor-give-modal" class="fixed inset-0 bg-black/90 z-50 hidden items-center justify-center p-4 text-center">
            <div class="bg-stone-900 border-4 border-pink-500 p-5 rounded-3xl max-w-4xl w-full shadow-2xl">
                <h3 class="text-lg md:text-xl font-black text-pink-400 uppercase" id="favor-give-title">BẠN ĐANG BỊ XIN XỎ!</h3>
                <p class="text-xs text-gray-200 mb-3" id="favor-give-desc">Hãy bấm chọn 1 lá bài trên tay bạn để đưa cho người kia:</p>
                <div id="favor-give-cards" class="flex items-end justify-center py-6 px-4 min-h-[210px] w-full overflow-visible"></div>
            </div>
        </div>

        <!-- MODAL NGƯỜI CHƠI TỰ CHỌN 1 LÁ BÀI ĐỂ NỘP KHI DỌN RÁC / GÓP GẠO / CÚNG CÔ HỒN / ĐÀO MỘ -->
        <div id="mass-contribute-modal" class="fixed inset-0 bg-black/90 z-50 hidden items-center justify-center p-4 text-center">
            <div class="bg-stone-900 border-4 border-lime-400 p-5 rounded-3xl max-w-4xl w-full shadow-2xl">
                <h3 class="text-lg md:text-xl font-black text-lime-400 uppercase" id="mass-contribute-title">🗑️ THU GOM RÁC: CHỌN 1 LÁ BÀI ĐỂ BỎ VÀO BỘ BÀI!</h3>
                <p class="text-xs text-gray-200 mb-3" id="mass-contribute-desc">Bấm chọn 1 lá bài trên tay bạn muốn nộp (Nếu đang giữ Mèo Nổ nhờ Mèo Chạy Rông, bạn có thể chọn nộp luôn quả Mèo Nổ đó!):</p>
                <div id="mass-contribute-cards" class="flex items-end justify-center py-6 px-4 min-h-[210px] w-full overflow-visible"></div>
            </div>
        </div>

        <!-- MODAL TRẢI BÀI ÚP CỦA ĐỐI THỦ CHO BẠN TỰ TAY BỐC & LẬT 3D -->
        <div id="steal-pick-modal" class="fixed inset-0 bg-black/90 z-50 hidden items-center justify-center p-4 text-center">
            <div class="bg-stone-900 border-4 border-amber-400 p-5 rounded-3xl max-w-5xl w-full shadow-2xl flex flex-col items-center">
                <div class="text-xs font-black uppercase tracking-widest text-amber-300 bg-amber-500/20 px-4 py-1 rounded-full border border-amber-400/50 mb-1">
                    ĐÁNH ĐÔI CƯỚP BÀI
                </div>
                <h3 class="text-xl md:text-2xl font-black text-white uppercase" id="steal-pick-title">BỐC 1 LÁ BÀI CỦA ĐỐI THỦ!</h3>
                <p class="text-xs text-gray-300 mb-2" id="steal-pick-desc">Đối thủ đang xòe bài úp trước mặt bạn. Hãy chọn 1 lá để lật mở!</p>
                <div id="steal-pick-fan" class="flex items-end justify-center py-8 px-6 min-h-[245px] w-full overflow-visible"></div>
                <div id="steal-reveal-banner" class="hidden mt-2 bg-emerald-600 border-2 border-white text-white font-black text-base px-6 py-2 rounded-full shadow-2xl animate-bounce"></div>
            </div>
        </div>

        <!-- MODAL LỤC KHAY BÀI ĐÃ ĐÁNH (BỘ 5 LÁ) -->
        <div id="discard-pick-modal" class="fixed inset-0 bg-black/90 z-50 hidden items-center justify-center p-4 text-center">
            <div class="bg-stone-900 border-4 border-fuchsia-400 p-5 rounded-3xl max-w-4xl w-full shadow-2xl flex flex-col items-center">
                <div class="text-xs font-black uppercase tracking-widest text-fuchsia-300 bg-fuchsia-500/20 px-4 py-1 rounded-full border border-fuchsia-400/50 mb-1">
                    ĐÁNH BỘ 5 LÁ KHÁC NHAU
                </div>
                <h3 class="text-xl font-black text-white uppercase mb-1">CHỌN LẤY 1 LÁ TỪ KHAY BÀI ĐÃ ĐÁNH!</h3>
                <p class="text-xs text-gray-300 mb-3">Bấm vào bất kỳ lá bài nào bên dưới để thu hồi ngay về tay bạn:</p>
                <div id="discard-pick-grid" class="flex flex-wrap gap-3 justify-center max-h-[58vh] overflow-y-auto p-3 w-full"></div>
            </div>
        </div>

        <!-- MODAL QUYẾT ĐỊNH ĐẶC BIỆT (DIG DEEPER, RAISING HECK, ARMAGEDDON KEEP/SWAP) -->
        <div id="special-decision-modal" class="fixed inset-0 bg-black/90 z-50 hidden items-center justify-center p-4 text-center">
            <div class="bg-stone-900 border-4 border-amber-400 p-6 rounded-3xl max-w-lg w-full shadow-2xl flex flex-col items-center">
                <h3 class="text-xl font-black text-amber-300 uppercase mb-1" id="sp-decision-title">QUYẾT ĐỊNH ĐỊNH MỆNH</h3>
                <p class="text-xs text-gray-300 mb-4" id="sp-decision-desc"></p>
                <div id="sp-decision-card" class="my-2 flex items-center justify-center"></div>
                <div id="sp-decision-btns" class="flex flex-col gap-2.5 w-full mt-4"></div>
            </div>
        </div>
    `;
    document.body.appendChild(extraModals);

    window.addEventListener("resize", () => {
        lastRenderedHandSignature = "";
        if (G && G.players && G.players.length > 0) renderUI();
    });
});

function connectCloudRoom(code, onReadyCallback) {
    roomTopic = "meono-khoa-chuyen-v10-2026/room-" + code;
    let firstConnected = false;

    BROKERS.forEach(url => {
        try {
            const client = mqtt.connect(url, { connectTimeout: 5000, reconnectPeriod: 2500 });
            mqttClients.push(client);

            client.on("connect", () => {
                client.subscribe(roomTopic, (err) => {
                    if (!err) {
                        conn.open = true;
                        if (!firstConnected) {
                            firstConnected = true;
                            onReadyCallback();
                        }
                    }
                });
            });

            client.on("message", (topic, message) => {
                try {
                    const msg = JSON.parse(message.toString());
                    if (msg.sender === myPlayerId) return;

                    if (msg.msgId) {
                        if (seenMsgIds.has(msg.msgId)) return;
                        seenMsgIds.add(msg.msgId);
                        if (seenMsgIds.size > 300) {
                            const firstKey = seenMsgIds.values().next().value;
                            seenMsgIds.delete(firstKey);
                        }
                    }

                    const data = msg.payload;
                    if (data && data.type === "EMOJI") {
                        spawnFloatingEmoji(data.emoji, data.senderName);
                        return;
                    }
                    if (data && data.type === "CLOSE_ROOM") {
                        alert("Người kia đã kết thúc và đóng phòng chơi!");
                        location.reload();
                        return;
                    }

                    if (isHost) {
                        if (data && data.cmd === "CLIENT_JOINED") {
                            if (!gameStarted) {
                                gameStarted = true;
                                document.getElementById("lobby-screen").classList.add("hidden");
                                document.getElementById("my-role-badge").innerText = "👦 Khoa";
                                initGameHost();
                            } else {
                                syncState();
                            }
                            return;
                        }
                        handleClientCommand(data);
                    } else {
                        if (data && data.type === "NOPE_TICK") {
                            if (G && G.pendingNope && data.matchEpoch === G.matchEpoch) {
                                G.pendingNope.timer = data.timer;
                                updateNopeTimerOnly();
                            }
                            return;
                        }
                        if (data && data.type === "STATE") {
                            document.getElementById("lobby-screen").classList.add("hidden");
                            document.getElementById("my-role-badge").innerText = "👧 Chuyên";
                            handleServerState(data);
                        }
                    }
                } catch (e) {}
            });
        } catch (err) {}
    });
}

function createRoom() {
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    document.getElementById("btn-host").classList.add("opacity-50", "pointer-events-none");
    document.getElementById("room-code-display").classList.remove("hidden");
    document.getElementById("room-code-text").innerText = code;

    isHost = true; myPlayerId = 0; gameStarted = false;
    connectCloudRoom(code, () => {
        document.getElementById("host-status-text").innerText = "✅ Phòng đã sẵn sàng! Đang chờ Chuyên vào...";
    });
}

function joinRoom() {
    const code = document.getElementById("join-code-input").value.trim();
    if (code.length !== 4) { alert("Nhập đúng mã 4 số nhé!"); return; }
    const joinBtn = document.getElementById("btn-join");
    joinBtn.innerText = "Đang vào...";
    joinBtn.classList.add("opacity-50", "pointer-events-none");

    isHost = false; myPlayerId = 1;
    connectCloudRoom(code, () => {
        conn.send({ cmd: "CLIENT_JOINED" });
        const retryTimer = setInterval(() => {
            if (!document.getElementById("lobby-screen").classList.contains("hidden")) {
                conn.send({ cmd: "CLIENT_JOINED" });
            } else {
                clearInterval(retryTimer);
            }
        }, 800);
    });
}

function leaveRoom() {
    if (conn && conn.open) conn.send({ type: "CLOSE_ROOM" });
    setTimeout(() => location.reload(), 200);
}

function requestRestart() { sendCommand({ cmd: "RESTART" }); }

// ==================== TRẠNG THÁI GAME ====================
let G = {
    matchEpoch: 0,
    stateSeq: 0,
    botIQ: 400,
    players: [],
    deckCount: 0,
    discardPile: [],
    currentTurn: 0,
    direction: 1,
    coneHolder: null,
    turnsToTake: 1,
    isBeenAttacked: false,
    lastPlayedCard: null,
    lastActionCard: null,
    implodingFaceUpPos: -1,
    topIsFaceUpImploding: false,
    centerLog: "Bắt đầu ván đấu!",
    pendingNope: null,
    waitingInsert: null,
    waitingAlter: null,
    waitingFavor: null,
    waitingStealPick: null,
    waitingDiscardPick: null,
    waitingSpecialDecision: null,
    waitingMassContribute: null, // Phục vụ Thu Gom Rác / Góp Gạo / Cúng Cô Hồn / Đào Mộ cho người chơi tự chọn bài!
    winner: null,
    boomTriggerCount: 0,
    fxTrigger: null,
    drawAnimTrigger: null
};

let hostDeck = [], towerStashPool = [], nopeInterval = null, pendingActionData = null;
let lastBoomSeen = 0, lastFxIdSeen = 0, lastDrawAnimIdSeen = 0;
let isAnimatingStealFlip = false;
let nextEventId = 1;

function nextId() { return ++nextEventId; }

// ==================== KHỞI TẠO BỘ BÀI CHUẨN THEO PDF + RANDOM TÍNH CÁCH BOT MỖI VÁN ====================
function initGameHost() {
    if (nopeInterval) { clearInterval(nopeInterval); nopeInterval = null; }
    botMemory = { knownTopCardIsBomb: false, knownSafeTopCards: 0, knownQueue: [], lastPeekedByPlayerId: null, defusesUsedCount: {} };
    lastRenderedHandSignature = "";
    lastOppSignature = "";
    lastDiscardSignature = "";
    lastBoomSeen = 0;
    lastFxIdSeen = 0;
    lastDrawAnimIdSeen = 0;
    isAnimatingStealFlip = false;
    stealPickSubmitted = false;
    localActionLockUntil = 0;
    skipNopeVotes.clear();

    const useImp = document.getElementById("exp-imploding").checked;
    const useStr = document.getElementById("exp-streaking").checked;
    const useBar = document.getElementById("exp-barking").checked;
    const useBonus = document.getElementById("exp-bonus").checked;
    const iqSlider = document.getElementById("bot-iq-slider");
    if (iqSlider) botIQLevel = parseInt(iqSlider.value, 10) || 400;
    G.botIQ = botIQLevel;

    G.players = [
        { id: 0, name: "Khoa", isBot: false, avatar: "👦", hand: [], alive: true, chat: "Sẵn sàng!", thinking: false, cursed: false, markedCard: null, hasCrown: false, crownStash: [], takeThatFrom: null, barkingFaceUp: false },
        { id: 1, name: "Chuyên", isBot: false, avatar: "👧", hand: [], alive: true, chat: "Nhường em nha!", thinking: false, cursed: false, markedCard: null, hasCrown: false, crownStash: [], takeThatFrom: null, barkingFaceUp: false }
    ];
    for (let i = 0; i < selectedBotCount; i++) {
        const tpl = BOT_TEMPLATES[i];
        G.players.push({
            id: 2 + i, name: tpl.name, isBot: true, avatar: tpl.avatar, type: tpl.type, persona: tpl.persona,
            hand: [], alive: true, chat: "Bàn này để tao tính!", thinking: false, cursed: false, markedCard: null, hasCrown: false, crownStash: [], takeThatFrom: null, barkingFaceUp: false
        });
    }

    // Random tính cách mới cho toàn bộ Bot trong ván này!
    if (typeof randomizeBotPersonasForNewMatch === "function") {
        randomizeBotPersonasForNewMatch(G.players);
    }

    const totalPlayers = G.players.length;

    hostDeck = [];
    for(let i=0; i<5; i++) hostDeck.push("NOPE");
    for(let i=0; i<4; i++) hostDeck.push("ATTACK");
    for(let i=0; i<4; i++) hostDeck.push("SKIP");
    for(let i=0; i<4; i++) hostDeck.push("FAVOR");
    for(let i=0; i<4; i++) hostDeck.push("SHUFFLE");
    for(let i=0; i<5; i++) hostDeck.push("SEE");
    ["CAT_TACO", "CAT_RAINBOW", "CAT_POTATO", "CAT_BEARD", "CAT_MELON"].forEach(cat => {
        for(let i=0; i<4; i++) hostDeck.push(cat);
    });

    if (useImp) {
        for(let i=0; i<4; i++) hostDeck.push("REVERSE");
        for(let i=0; i<4; i++) hostDeck.push("DRAW_BOTTOM");
        for(let i=0; i<4; i++) hostDeck.push("FERAL_CAT");
        for(let i=0; i<4; i++) hostDeck.push("ALTER_3X");
        for(let i=0; i<3; i++) hostDeck.push("TARGET_ATTACK");
    }

    if (useStr) {
        hostDeck.push("STREAKING_KITTEN");
        hostDeck.push("SUPER_SKIP");
        hostDeck.push("SEE_5X");
        hostDeck.push("ALTER_5X");
        hostDeck.push("GARBAGE_COLLECTION");
        hostDeck.push("CATOMIC_BOMB");
        for(let i=0; i<3; i++) hostDeck.push("SWAP_TOP_BOTTOM");
        for(let i=0; i<3; i++) hostDeck.push("MARK");
        for(let i=0; i<2; i++) hostDeck.push("CURSE_CAT_BUTT");
    }

    if (useBar) {
        for(let i=0; i<2; i++) hostDeck.push("BARKING_KITTEN");
        for(let i=0; i<4; i++) hostDeck.push("PERSONAL_ATTACK");
        for(let i=0; i<4; i++) hostDeck.push("ILL_TAKE_THAT");
        for(let i=0; i<2; i++) hostDeck.push("SHARE_FUTURE");
        for(let i=0; i<2; i++) hostDeck.push("ALTER_3X");
        for(let i=0; i<2; i++) hostDeck.push("BURY");
        for(let i=0; i<2; i++) hostDeck.push("POTLUCK");
        hostDeck.push("SUPER_SKIP");
    }

    if (useBonus) {
        for(let i=0; i<3; i++) hostDeck.push("ARMAGEDDON");
        for(let i=0; i<3; i++) hostDeck.push("CLONE");
        for(let i=0; i<4; i++) hostDeck.push("DIG_DEEPER");
        for(let i=0; i<3; i++) hostDeck.push("ATTACK_DEAD");
        for(let i=0; i<2; i++) hostDeck.push("CLAIRVOYANCE");
        for(let i=0; i<2; i++) hostDeck.push("FEED_DEAD");
        for(let i=0; i<1; i++) hostDeck.push("GRAVE_ROBBER");
        for(let i=0; i<2; i++) hostDeck.push("RAISING_HECK");
        for(let i=0; i<3; i++) hostDeck.push("REVEAL_FUTURE");
    }

    shuffleDrawDeck();

    towerStashPool = [];
    if (useBar) {
        for(let i=0; i<6; i++) towerStashPool.push(hostDeck.pop());
        hostDeck.push("TOWER_OF_POWER");
        shuffleDrawDeck();
    }

    G.players.forEach((p) => {
        p.hand = ["DEFUSE"];
        for(let i=0; i<7; i++) p.hand.push(hostDeck.pop());
    });

    hostDeck.push("DEFUSE");
    hostDeck.push("DEFUSE");
    if (useBonus) {
        hostDeck.push("ZOMBIE_KITTEN");
        hostDeck.push("ZOMBIE_KITTEN");
    }

    let totalBombsNeeded = (totalPlayers - 1) + (useStr ? 1 : 0);
    if (useImp && totalBombsNeeded >= 1) {
        hostDeck.push("IMPLODING_BOMB");
        totalBombsNeeded--;
    }
    for(let i=0; i<totalBombsNeeded; i++) hostDeck.push("BOMB");

    shuffleDrawDeck();

    G.matchEpoch = Date.now();
    currentMatchEpoch = G.matchEpoch;
    G.deckCount = hostDeck.length;
    G.discardPile = [];
    G.currentTurn = 0; G.direction = 1; G.coneHolder = null;
    G.turnsToTake = 1; G.isBeenAttacked = false; G.lastPlayedCard = null; G.lastActionCard = null;
    G.implodingFaceUpPos = -1; G.topIsFaceUpImploding = false;
    G.pendingNope = null; G.waitingInsert = null; G.waitingAlter = null; G.waitingFavor = null; G.waitingStealPick = null; G.waitingDiscardPick = null; G.waitingSpecialDecision = null; G.waitingMassContribute = null; G.winner = null;
    G.boomTriggerCount = 0; G.fxTrigger = null; G.drawAnimTrigger = null;
    syncState();
}

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
}

function shuffleDrawDeck() {
    shuffleArray(hostDeck);
    G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
    botMemory.knownTopCardIsBomb = false;
    botMemory.knownSafeTopCards = 0;
    botMemory.knownQueue = [];
}

function recordPlayedCardToDiscard(cardKey, count = 1) {
    if (!cardKey || ["BOMB", "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "DEVILCAT", "GODCAT"].includes(cardKey)) return;
    for (let i = 0; i < count; i++) {
        G.discardPile.push(cardKey);
    }
    G.lastPlayedCard = cardKey;
}

function syncState(extraAlert = null) {
    G.stateSeq = (G.stateSeq || 0) + 1;
    G.deckCount = hostDeck.length;
    G.topIsFaceUpImploding = (hostDeck[hostDeck.length - 1] === "IMPLODING_BOMB_FACEUP");
    if (conn && conn.open) conn.send({ type: "STATE", state: G, alert: extraAlert });
    if (extraAlert && extraAlert.playerId === 0) alert(extraAlert.msg);
    renderUI();
}

function broadcastNopeTick(timerVal) {
    if (conn && conn.open) {
        conn.send({ type: "NOPE_TICK", timer: timerVal, matchEpoch: G.matchEpoch });
    }
    updateNopeTimerOnly();
}

function handleServerState(data) {
    if (data.type === "STATE") {
        if (data.state.matchEpoch && data.state.matchEpoch !== currentMatchEpoch) {
            currentMatchEpoch = data.state.matchEpoch;
            lastStateSeqReceived = -1;
            lastBoomSeen = 0;
            lastFxIdSeen = 0;
            lastDrawAnimIdSeen = 0;
            lastRenderedHandSignature = "";
            lastOppSignature = "";
            lastDiscardSignature = "";
            isAnimatingStealFlip = false;
            stealPickSubmitted = false;
            localActionLockUntil = 0;
        }
        if (data.state.stateSeq && data.state.stateSeq < lastStateSeqReceived) return;
        lastStateSeqReceived = data.state.stateSeq || 0;
        localActionLockUntil = 0;
        G = data.state;
        renderUI();
        if (data.alert && data.alert.playerId === myPlayerId) alert(data.alert.msg);
    }
}

function calcDynamicScreenFitOverlap(cardCount, cardWidthPx = 126, maxContainerWidth = null) {
    if (cardCount <= 1) return 0;
    const availW = maxContainerWidth || Math.min(window.innerWidth - 70, 1280);
    const maxStep = (availW - cardWidthPx) / (cardCount - 1);
    const overlap = Math.floor(maxStep - cardWidthPx);
    return Math.min(8, overlap);
}

// ==================== RENDER GIAO DIỆN ====================
let alterSelectedOrder = [];
let lastNopeCardRendered = "";

function updateNopeTimerOnly() {
    if (!G.pendingNope) return;
    const tEl = document.getElementById("nope-timer");
    const bEl = document.getElementById("nope-progress-bar");
    if (tEl) tEl.innerText = G.pendingNope.timer;
    if (bEl) {
        const pct = Math.max(0, Math.min(100, (G.pendingNope.timer / 5) * 100));
        bEl.style.width = pct + "%";
    }
}

function renderUI() {
    if (!G.players || G.players.length === 0) return;

    document.getElementById("deck-count").innerText = G.deckCount;
    document.getElementById("turns-count").innerText = G.turnsToTake;
    document.getElementById("center-log").innerHTML = G.centerLog;

    const discardCountLabel = document.getElementById("discard-count-label");
    if (discardCountLabel) {
        discardCountLabel.innerText = `Khay bài đã đánh: ${G.discardPile ? G.discardPile.length : 0} lá`;
    }

    const dirBadge = document.getElementById("direction-badge");
    dirBadge.innerText = G.direction === 1 ? "↻ Thuận" : "↺ Ngược";

    const warnEl = document.getElementById("faceup-bomb-warning");
    if (G.topIsFaceUpImploding) warnEl.classList.remove("hidden");
    else warnEl.classList.add("hidden");

    const goModal = document.getElementById("gameover-modal");
    if (G.winner) {
        if (goModal.classList.contains("hidden")) fireWinnerConfetti();
        goModal.classList.replace("hidden", "flex");
        document.getElementById("winner-avatar").innerText = G.winner.avatar;
        document.getElementById("winner-name").innerText = `${G.winner.name} chiến thắng tuyệt đối!`;
    } else {
        goModal.classList.replace("flex", "hidden");
    }

    const currentP = G.players[G.currentTurn];
    const banner = document.getElementById("turn-banner");
    if (G.waitingMassContribute) {
        const names = G.waitingMassContribute.pendingPlayerIds.map(id => G.players[id]?.name).join(", ");
        banner.innerText = `🗑️ ĐANG CHỜ ${names.toUpperCase()} TỰ CHỌN 1 LÁ BÀI ĐỂ NỘP (${G.waitingMassContribute.title})...`;
        banner.className = "text-xs font-extrabold uppercase px-4 py-1 rounded-full bg-lime-700 text-white animate-pulse shadow-lg border border-white";
    } else if (G.waitingSpecialDecision) {
        banner.innerText = `⚡ ĐANG CHỜ ${G.waitingSpecialDecision.playerName.toUpperCase()} QUYẾT ĐỊNH (${G.waitingSpecialDecision.title})...`;
        banner.className = "text-xs font-extrabold uppercase px-4 py-1 rounded-full bg-amber-600 text-white animate-pulse shadow-lg border border-white";
    } else if (G.waitingDiscardPick) {
        banner.innerText = `🌟 ${G.waitingDiscardPick.playerName.toUpperCase()} ĐANG LỤC TÌM LÁ BÀI TRONG KHAY ĐÃ ĐÁNH...`;
        banner.className = "text-xs font-extrabold uppercase px-4 py-1 rounded-full bg-fuchsia-600 text-white animate-pulse shadow-lg border border-white";
    } else if (G.waitingStealPick) {
        banner.innerText = `🐾 ${G.waitingStealPick.stealerName.toUpperCase()} ĐANG BỐC 1 LÁ BÀI ÚP CỦA ${G.waitingStealPick.victimName.toUpperCase()}...`;
        banner.className = "text-xs font-extrabold uppercase px-4 py-1 rounded-full bg-amber-600 text-white animate-pulse shadow-lg border border-white";
    } else if (G.waitingFavor) {
        banner.innerText = `⏳ ĐANG CHỜ ${G.waitingFavor.victimName.toUpperCase()} CHỌN 1 LÁ BÀI ĐƯA CHO ${G.waitingFavor.requesterName.toUpperCase()}...`;
        banner.className = "text-xs font-extrabold uppercase px-4 py-1 rounded-full bg-pink-600 text-white animate-pulse shadow-lg border border-white";
    } else if (G.currentTurn === myPlayerId && G.players[myPlayerId].alive) {
        banner.innerText = "👉 LƯỢT CỦA BẠN: ĐÁNH BÀI HOẶC RÚT BÀI!";
        banner.className = "text-xs font-extrabold uppercase px-4 py-1 rounded-full bg-emerald-600 text-white animate-pulse shadow-lg border border-yellow-300";
    } else {
        banner.innerText = `${currentP.avatar} ${currentP.name} đang đi lượt...`;
        banner.className = "text-xs font-bold uppercase px-4 py-1 rounded-full bg-stone-900/90 text-amber-300 border border-stone-700";
    }

    const oppSig = G.currentTurn + "|" + G.direction + "|" + G.coneHolder + "|" +
        G.players.map(p => `${p.id}:${p.alive}:${p.hand.length}:${p.thinking}:${p.chat}:${p.hasCrown}:${p.crownStash.length}:${p.cursed}:${p.takeThatFrom}:${p.markedCard}:${p.barkingFaceUp}:${p.personaTitle || ''}`).join(";");

    if (oppSig !== lastOppSignature) {
        lastOppSignature = oppSig;
        const oppArea = document.getElementById("opponents-area");
        oppArea.innerHTML = "";
        const arrowChar = G.direction === 1 ? "❯" : "❮";

        G.players.forEach((p, idx) => {
            const isCurrent = idx === G.currentTurn;
            const isMe = idx === myPlayerId;
            let badges = "";
            if (G.coneHolder === p.id) badges += `<span title="Vòng cổ xấu hổ">📡</span>`;
            if (p.hasCrown) badges += `<span title="Tháp Quyền Lực">👑(${p.crownStash.length})</span>`;
            if (p.cursed) badges += `<span title="Mù Bài">🍑</span>`;
            if (p.takeThatFrom !== null) badges += `<span title="Bẫy Của Tao Nhé">🧲</span>`;
            if (p.barkingFaceUp) badges += `<span title="Đang lộ Mèo Sủa">🐶</span>`;

            const personaTag = (p.isBot && p.personaTitle)
                ? `<div class="text-[8px] text-cyan-300 font-bold truncate">🎭 ${p.personaTitle}</div>`
                : '';
            const markedInfo = p.markedCard ? `<div class="text-[8px] bg-orange-600 text-white px-1 rounded truncate">👁️ ${CARD_INFO[p.markedCard].vnName}</div>` : '';
            const chatBubble = p.thinking
                ? `<div class="text-[9.5px] text-cyan-300 font-bold animate-pulse truncate">🧠 Đang tính bài...</div>`
                : `<div class="text-[9.5px] text-amber-200/95 italic truncate">"${p.chat}"</div>`;

            oppArea.innerHTML += `
                <div id="player-node-${p.id}" class="player-node px-2 py-1 rounded-2xl ${isCurrent ? 'is-active-turn' : ''} ${!p.alive ? 'opacity-30 grayscale' : ''} flex items-center gap-1.5 w-[142px] lg:w-[166px] shrink-0 shadow-lg">
                    ${isCurrent ? `<div class="turn-ribbon">🎯 ĐANG ĐI LƯỢT</div>` : ''}
                    <div class="text-xl lg:text-2xl relative shrink-0">${p.avatar}</div>
                    <div class="text-left overflow-hidden flex-1">
                        <div class="font-bold text-[10.5px] flex items-center gap-1 ${isCurrent ? 'text-yellow-300' : 'text-white'} truncate">
                            <span class="truncate">${p.name}${isMe ? ' (Bạn)' : ''}</span> <span class="text-[9px] shrink-0">${badges}</span>
                        </div>
                        ${personaTag}
                        ${chatBubble}
                        <div class="text-[9.5px] text-gray-300 font-bold">${p.alive ? `🃏 ${p.hand.length} lá` : '💀 Đã nổ'}</div>
                        ${markedInfo}
                    </div>
                </div>
            `;

            if (idx < G.players.length - 1) {
                oppArea.innerHTML += `<span class="turn-dir-arrow shrink-0">${arrowChar}</span>`;
            }
        });
    }

    if (G.boomTriggerCount > lastBoomSeen) {
        lastBoomSeen = G.boomTriggerCount;
        triggerScreenExplosionEffect();
    }
    if (G.fxTrigger && G.fxTrigger.id > lastFxIdSeen) {
        lastFxIdSeen = G.fxTrigger.id;
        playCardUniqueFX(G.fxTrigger);
    }
    if (G.drawAnimTrigger && G.drawAnimTrigger.id > lastDrawAnimIdSeen) {
        lastDrawAnimIdSeen = G.drawAnimTrigger.id;
        animateDrawCardWith3DFlip(G.drawAnimTrigger);
    }

    const me = G.players[myPlayerId];
    const myBadges = [];
    if (G.coneHolder === me.id) myBadges.push("📡 Đang đeo Vòng Cổ Xấu Hổ");
    if (me.hasCrown) myBadges.push(`👑 Vương Miện Bảo Vệ (${me.crownStash.length} lá)`);
    if (me.cursed) myBadges.push("🍑 Đang bị Mù Bài");
    if (me.takeThatFrom !== null) myBadges.push("🧲 Đang dính bẫy Của Tao Nhé");
    if (me.barkingFaceUp) myBadges.push("🐶 Đang có Mèo Sủa lật ngửa trước mặt");
    document.getElementById("my-status-badges").innerHTML = myBadges.map(b => `<span class="bg-black/60 px-2.5 py-0.5 rounded-full border border-pink-500/40">${b}</span>`).join("");

    const discardSig = (G.lastPlayedCard || "NONE") + "|" + (G.discardPile ? G.discardPile.length : 0);
    if (discardSig !== lastDiscardSignature) {
        lastDiscardSignature = discardSig;
        const discardSlot = document.getElementById("discard-slot");
        if (G.lastPlayedCard) {
            const key = G.lastPlayedCard === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : G.lastPlayedCard;
            const rot = ((G.deckCount * 7) % 14) - 7;
            discardSlot.className = "flex items-center justify-center discard-anim";
            discardSlot.style.setProperty("--rot", rot + "deg");
            discardSlot.innerHTML = createCardHTML(key, "", 0, true, false, `transform: rotate(${rot}deg);`, 0);
        } else {
            discardSlot.className = "w-[120px] h-[172px] rounded-2xl border-2 border-dashed border-white/25 flex items-center justify-center text-xs text-white/40 p-2 text-center shrink-0";
            discardSlot.innerHTML = "Khay bài đánh";
        }
    }

    const drawBtn = document.getElementById("draw-btn");
    if (G.currentTurn === myPlayerId && me.alive && !G.pendingNope && !G.waitingInsert && !G.waitingAlter && !G.waitingFavor && !G.waitingStealPick && !G.waitingDiscardPick && !G.waitingSpecialDecision && !G.waitingMassContribute && !G.winner) {
        drawBtn.classList.remove("opacity-50", "pointer-events-none");
    } else {
        drawBtn.classList.add("opacity-50", "pointer-events-none");
    }

    const hasDiscardFlag = (G.discardPile && G.discardPile.length > 0) ? 1 : 0;
    const handSig = me.hand.join(",") + "|" + me.cursed + "|" + hasDiscardFlag;
    if (handSig !== lastRenderedHandSignature) {
        lastRenderedHandSignature = handSig;
        const handArea = document.getElementById("hand-area");
        handArea.innerHTML = "";
        const total = me.hand.length;
        const mid = (total - 1) / 2;
        const cardW = window.innerWidth >= 1024 ? 132 : 120;
        const overlapPx = calcDynamicScreenFitOverlap(total, cardW);
        const hasFiveDiffCats = canPlayFiveDifferentCats(me.hand) && hasDiscardFlag === 1;

        me.hand.forEach((cardKey, cIdx) => {
            const c = CARD_INFO[cardKey] || CARD_INFO.DEFUSE;
            const comboMax = getCatComboMaxCount(me.hand, cardKey);
            let comboLevel = comboMax >= 3 ? 3 : (comboMax === 2 ? 2 : 0);
            if (c.isCat && hasFiveDiffCats && comboLevel === 0) comboLevel = 5;

            const deg = (cIdx - mid) * Math.min(2.4, 18 / Math.max(1, total));
            const yOff = Math.abs(cIdx - mid) * Math.min(2.0, 14 / Math.max(1, total));
            const style = `--overlap: ${overlapPx}px; --rot: ${deg}deg; --y-off: ${yOff}px; z-index: ${cIdx + 10};`;
            handArea.innerHTML += createCardHTML(cardKey, `onMyCardClick(${cIdx})`, comboLevel, false, me.cursed, style, cIdx);
        });
    }

    const nopeModal = document.getElementById("nope-modal");
    if (G.pendingNope) {
        nopeModal.classList.replace("hidden", "flex");
        updateNopeTimerOnly();

        const cInfo = CARD_INFO[G.pendingNope.cardKey] || CARD_INFO.DEFUSE;
        if (lastNopeCardRendered !== G.pendingNope.cardKey) {
            lastNopeCardRendered = G.pendingNope.cardKey;
            document.getElementById("nope-card-preview").innerHTML = createCardHTML(G.pendingNope.cardKey, "", 0, true);
        }
        document.getElementById("nope-card-quote").innerText = `"${cInfo.quote}"`;

        let desc = `<span class="text-yellow-300">${G.pendingNope.playerName}</span> tung chiêu <span class="text-pink-400 underline">${G.pendingNope.cardName}</span>`;
        if (G.pendingNope.targetName) desc += ` nhắm vào <span class="text-cyan-300">${G.pendingNope.targetName}</span>`;
        if (G.pendingNope.demandedCardKey) {
            const dName = CARD_INFO[G.pendingNope.demandedCardKey]?.vnName || G.pendingNope.demandedCardKey;
            desc += `<br/><span class="text-amber-300 text-sm">👑 Đòi đích danh lá: <b>${dName}</b>!</span>`;
        }
        document.getElementById("nope-desc").innerHTML = desc;

        const isCanceled = G.pendingNope.nopeCount % 2 === 1;
        const st = document.getElementById("nope-status");
        if (G.pendingNope.nopeCount === 0) {
            st.innerHTML = "✅ CHIÊU THỨC ĐANG CÓ HIỆU LỰC";
            st.className = "text-xs font-black text-emerald-300 mb-3 py-2 px-3 bg-emerald-950/85 border border-emerald-500/50 rounded-xl text-center";
        } else if (isCanceled) {
            st.innerHTML = `🛑 ĐÃ BỊ CHẶN BỞI NOPE! (${G.pendingNope.nopeCount} lần)`;
            st.className = "text-xs font-black text-red-300 mb-3 py-2 px-3 bg-red-950/85 border border-red-500/50 rounded-xl text-center animate-bounce";
        } else {
            st.innerHTML = `🔥 YUP! NOPE CHỒNG NOPE (${G.pendingNope.nopeCount} lần) -> CÓ HIỆU LỰC TRỞ LẠI!`;
            st.className = "text-xs font-black text-yellow-300 mb-3 py-2 px-3 bg-yellow-950/85 border border-yellow-500/50 rounded-xl text-center animate-bounce";
        }

        const myNopeBtn = document.getElementById("my-nope-btn");
        if (me.alive && me.hand.includes("NOPE")) myNopeBtn.classList.remove("hidden");
        else myNopeBtn.classList.add("hidden");
    } else {
        lastNopeCardRendered = "";
        nopeModal.classList.replace("flex", "hidden");
    }

    const bombModal = document.getElementById("bomb-modal");
    if (G.waitingInsert && G.waitingInsert.playerId === myPlayerId) {
        bombModal.classList.replace("hidden", "flex");
        document.getElementById("insert-modal-title").innerText = G.waitingInsert.title;
        document.getElementById("insert-modal-desc").innerText = G.waitingInsert.desc;
    } else {
        bombModal.classList.replace("flex", "hidden");
    }

    const alterModal = document.getElementById("alter-modal");
    if (G.waitingAlter && G.waitingAlter.playerId === myPlayerId) {
        if (alterModal.classList.contains("hidden")) {
            alterSelectedOrder = [];
            renderAlterModalCards();
            alterModal.classList.replace("hidden", "flex");
        }
    } else {
        alterModal.classList.replace("flex", "hidden");
    }

    const favorModal = document.getElementById("favor-give-modal");
    if (favorModal) {
        if (G.waitingFavor && G.waitingFavor.victimId === myPlayerId) {
            favorModal.classList.replace("hidden", "flex");
            document.getElementById("favor-give-title").innerText = `🥺 ${G.waitingFavor.requesterName.toUpperCase()} ĐANG XIN XỎ BẠN!`;
            document.getElementById("favor-give-desc").innerText = `Hãy bấm vào 1 lá bài trên tay bạn để đưa cho ${G.waitingFavor.requesterName}:`;
            const fArea = document.getElementById("favor-give-cards");
            fArea.innerHTML = "";
            const fOverlap = calcDynamicScreenFitOverlap(me.hand.length, 130, Math.min(window.innerWidth - 120, 820));
            me.hand.forEach((cKey, idx) => {
                const style = `--overlap: ${fOverlap}px; z-index: ${idx + 10};`;
                fArea.innerHTML += createCardHTML(cKey, `confirmGiveFavorCard(${idx})`, 0, false, me.cursed, style, idx);
            });
        } else {
            favorModal.classList.replace("flex", "hidden");
        }
    }

    // MODAL NGƯỜI CHƠI TỰ CHỌN BÀI NỘP KHI DỌN RÁC / GÓP GẠO / CÚNG CÔ HỒN / ĐÀO MỘ
    const massModal = document.getElementById("mass-contribute-modal");
    if (massModal) {
        if (G.waitingMassContribute && G.waitingMassContribute.pendingPlayerIds.includes(myPlayerId)) {
            massModal.classList.replace("hidden", "flex");
            document.getElementById("mass-contribute-title").innerText = G.waitingMassContribute.title;
            document.getElementById("mass-contribute-desc").innerText = G.waitingMassContribute.desc;
            const mArea = document.getElementById("mass-contribute-cards");
            mArea.innerHTML = "";
            const mOverlap = calcDynamicScreenFitOverlap(me.hand.length, 130, Math.min(window.innerWidth - 120, 820));
            me.hand.forEach((cKey, idx) => {
                const style = `--overlap: ${mOverlap}px; z-index: ${idx + 10};`;
                mArea.innerHTML += createCardHTML(cKey, `confirmMassContributeCard(${idx})`, 0, false, me.cursed, style, idx);
            });
        } else {
            massModal.classList.replace("flex", "hidden");
        }
    }

    const stealModal = document.getElementById("steal-pick-modal");
    if (stealModal) {
        if (G.waitingStealPick && G.waitingStealPick.stealerId === myPlayerId && !isAnimatingStealFlip && !stealPickSubmitted) {
            const victim = G.players[G.waitingStealPick.victimId];
            if (victim && stealModal.classList.contains("hidden")) {
                stealModal.classList.replace("hidden", "flex");
                document.getElementById("steal-pick-title").innerText = `🐾 BỐC 1 LÁ BÀI CỦA ${victim.name.toUpperCase()}!`;
                document.getElementById("steal-pick-desc").innerText = `${victim.avatar} ${victim.name} đang xòe ${victim.hand.length} lá bài úp trước mặt bạn. Hãy chọn 1 lá để lật mở!`;
                document.getElementById("steal-reveal-banner").classList.add("hidden");

                const fanArea = document.getElementById("steal-pick-fan");
                fanArea.innerHTML = "";
                const vTotal = victim.hand.length;
                const vMid = (vTotal - 1) / 2;
                const sOverlap = calcDynamicScreenFitOverlap(vTotal, 118, Math.min(window.innerWidth - 130, 880));

                victim.hand.forEach((cKey, idx) => {
                    const deg = (idx - vMid) * Math.min(3.5, 22 / Math.max(1, vTotal));
                    const yOff = Math.abs(idx - vMid) * Math.min(2.5, 16 / Math.max(1, vTotal));
                    const c = CARD_INFO[cKey] || CARD_INFO.DEFUSE;
                    const imgSrc = getCardImageSrc(cKey, idx);
                    const marginStyle = idx === 0 ? "0px" : `${sOverlap}px`;
                    const isGodcatBack = (cKey === "GODCAT");

                    fanArea.innerHTML += `
                        <div onclick="onPickVictimFaceDownCard(${idx}, '${cKey}')" id="steal-card-slot-${idx}" style="margin-left: ${marginStyle}; transform: translateY(${yOff}px) rotate(${deg}deg); z-index: ${idx + 10};" class="steal-pick-card shrink-0">
                            <div id="steal-box-3d-${idx}" class="w-full h-full rounded-xl relative shadow-2xl">
                                <div id="steal-back-${idx}" class="w-full h-full rounded-xl ${isGodcatBack ? 'bg-gradient-to-b from-amber-300 via-yellow-500 to-amber-700 border-2 border-white' : 'bg-gradient-to-b from-red-600 via-red-800 to-red-950 border-2 border-white'} flex flex-col items-center justify-between p-2.5 text-center">
                                    <span class="text-[8px] font-black text-yellow-200 bg-black/50 px-2 py-0.5 rounded-full uppercase">${isGodcatBack ? '✨ LƯNG VÀNG!' : 'Bấm để rút'}</span>
                                    <div class="w-12 h-12 rounded-full bg-black/45 border-2 border-yellow-400 flex items-center justify-center text-2xl">${isGodcatBack ? '✨' : '💣'}</div>
                                    <span class="text-[9px] font-black text-white uppercase">LÁ SỐ ${idx + 1}</span>
                                </div>
                                <div id="steal-front-${idx}" style="display: none;" class="w-full h-full rounded-xl overflow-hidden border-4 border-yellow-300 bg-stone-900 shadow-[0_0_40px_#facc15] relative flex-col justify-between">
                                    ${imgSrc
                                        ? `<img src="${imgSrc}" class="w-full h-full object-fill bg-white" />`
                                        : createCardHTML(cKey, "", 0, true)}
                                    <div class="absolute bottom-0 inset-x-0 bg-black/85 text-white text-[9px] font-black py-1 text-center truncate">
                                        ${c.icon} ${c.vnName}
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                });
            }
        } else if (!G.waitingStealPick && !isAnimatingStealFlip) {
            stealPickSubmitted = false;
            stealModal.classList.replace("flex", "hidden");
        }
    }

    const discardModal = document.getElementById("discard-pick-modal");
    if (discardModal) {
        if (G.waitingDiscardPick && G.waitingDiscardPick.playerId === myPlayerId) {
            discardModal.classList.replace("hidden", "flex");
            const grid = document.getElementById("discard-pick-grid");
            grid.innerHTML = "";
            G.discardPile.forEach((cKey, idx) => {
                grid.innerHTML += createCardHTML(cKey, `confirmPickFromDiscard(${idx})`, 0, true, false, "", idx);
            });
        } else {
            discardModal.classList.replace("flex", "hidden");
        }
    }

    const spModal = document.getElementById("special-decision-modal");
    if (spModal) {
        if (G.waitingSpecialDecision && G.waitingSpecialDecision.playerId === myPlayerId) {
            spModal.classList.replace("hidden", "flex");
            const sd = G.waitingSpecialDecision;
            document.getElementById("sp-decision-title").innerText = sd.title;
            document.getElementById("sp-decision-desc").innerText = sd.desc;

            const cardWrap = document.getElementById("sp-decision-card");
            if (sd.previewCardKey) {
                const cleanKey = sd.previewCardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : sd.previewCardKey;
                cardWrap.innerHTML = createCardHTML(cleanKey, "", 0, true);
            } else {
                cardWrap.innerHTML = "";
            }

            const btnsWrap = document.getElementById("sp-decision-btns");
            btnsWrap.innerHTML = sd.options.map(opt => `
                <button onclick="sendSpecialDecision('${opt.choice}')" class="${opt.btnClass} py-3 px-4 rounded-2xl font-black text-xs text-white border-2 border-white/50 shadow-lg active:scale-95 transition">
                    ${opt.label}
                </button>
            `).join("");
        } else {
            spModal.classList.replace("flex", "hidden");
        }
    }
}

function confirmMassContributeCard(cardIndex) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 800;
    document.getElementById("mass-contribute-modal").classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "MASS_CONTRIBUTE_PICK", playerId: myPlayerId, cardIndex });
}

function sendSpecialDecision(choice) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 800;
    document.getElementById("special-decision-modal").classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "SPECIAL_DECISION", playerId: myPlayerId, choice });
}

function confirmPickFromDiscard(discardIdx) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 800;
    document.getElementById("discard-pick-modal").classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardFlipReveal(false);
    sendCommand({ cmd: "DISCARD_PICK", playerId: myPlayerId, discardIdx });
}

async function onPickVictimFaceDownCard(pickedIdx, revealedCardKey) {
    if (isAnimatingStealFlip || stealPickSubmitted) return;
    isAnimatingStealFlip = true;
    stealPickSubmitted = true;

    if (typeof SoundFX !== "undefined") SoundFX.cardFlipReveal(false);

    const allSlots = document.querySelectorAll("[id^='steal-card-slot-']");
    allSlots.forEach((el, i) => {
        if (i !== pickedIdx) {
            el.style.opacity = "0.2";
            el.style.pointerEvents = "none";
        } else {
            el.classList.add("is-picked");
            el.style.transform = "translateY(-32px) scale(1.48) rotate(0deg)";
            el.style.zIndex = "999";
        }
    });

    const box3d = document.getElementById(`steal-box-3d-${pickedIdx}`);
    const backEl = document.getElementById(`steal-back-${pickedIdx}`);
    const frontEl = document.getElementById(`steal-front-${pickedIdx}`);

    if (box3d) {
        await box3d.animate([
            { transform: "perspective(1000px) rotateY(0deg)" },
            { transform: "perspective(1000px) rotateY(90deg)" }
        ], { duration: 150, easing: "ease-in", fill: "forwards" }).finished;

        if (backEl) backEl.style.display = "none";
        if (frontEl) frontEl.style.display = "flex";

        await box3d.animate([
            { transform: "perspective(1000px) rotateY(-90deg)" },
            { transform: "perspective(1000px) rotateY(0deg)" }
        ], { duration: 240, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" }).finished;
    }

    const cInfo = CARD_INFO[revealedCardKey] || CARD_INFO.DEFUSE;
    const banner = document.getElementById("steal-reveal-banner");
    if (banner) {
        banner.innerText = `🎉 BẠN ĐÃ BỐC ĐƯỢC: ${cInfo.icon} ${cInfo.vnName}!`;
        banner.classList.remove("hidden");
    }

    await new Promise(r => setTimeout(r, 1100));

    isAnimatingStealFlip = false;
    document.getElementById("steal-pick-modal").classList.replace("flex", "hidden");
    sendCommand({ cmd: "STEAL_PICK", stealerId: myPlayerId, cardIndex: pickedIdx });
}

function confirmGiveFavorCard(cardIndex) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 800;
    document.getElementById("favor-give-modal").classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "FAVOR_GIVE", victimId: myPlayerId, cardIndex });
}

// ==================== SỬA TƯƠNG LAI (CÓ NÚT LÙI 1 LÁ, XẾP LẠI TỪ ĐẦU & BẤM LẠI BỎ CHỌN) ====================
function renderAlterModalCards() {
    if (!G.waitingAlter) return;
    const cards = G.waitingAlter.cards;
    const area = document.getElementById("alter-cards-area");
    area.innerHTML = "";

    cards.forEach((cKey, idx) => {
        const cleanKey = cKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cKey;
        const pickOrder = alterSelectedOrder.indexOf(idx);
        const isPicked = pickOrder !== -1;

        const posFromTop = cards.length - pickOrder;
        let orderBadge = "";
        if (isPicked) {
            const label = posFromTop === 1
                ? "🔥 TRÊN CÙNG (Rút đầu)"
                : `📍 Vị trí #${posFromTop} từ đỉnh`;
            orderBadge = `
                <div class="absolute inset-0 bg-black/60 rounded-2xl z-30 flex flex-col items-center justify-center p-2 pointer-events-none">
                    <div class="w-9 h-9 rounded-full bg-yellow-400 text-black font-black text-base flex items-center justify-center border-2 border-white shadow-lg mb-1">
                        ${pickOrder + 1}
                    </div>
                    <div class="bg-purple-700 text-white text-[9.5px] font-black px-2 py-0.5 rounded-full border border-white shadow">
                        ${label}
                    </div>
                    <div class="text-[8.5px] text-amber-200 font-bold mt-2 underline">
                        (Bấm lại để bỏ chọn)
                    </div>
                </div>
            `;
        }

        const wrapper = document.createElement("div");
        wrapper.className = `relative cursor-pointer transition-all duration-200 ${isPicked ? 'scale-95 ring-4 ring-yellow-400 rounded-2xl' : 'hover:-translate-y-2'}`;
        wrapper.onclick = () => pickAlterCard(idx);
        wrapper.innerHTML = createCardHTML(cleanKey, "", 0, true) + orderBadge;
        area.appendChild(wrapper);
    });

    const infoEl = document.getElementById("alter-picked-info");
    if (infoEl) {
        infoEl.innerHTML = `Đã xếp: <b class="text-white">${alterSelectedOrder.length} / ${cards.length}</b> lá ${alterSelectedOrder.length > 0 ? '<span class="text-gray-300 font-normal">(Bấm vào lá đã chọn hoặc nút bên phải để xếp lại)</span>' : ''}`;
    }

    const btn = document.getElementById("alter-confirm-btn");
    if (btn && btn.parentElement) {
        let resetGroup = document.getElementById("alter-reset-group");
        if (!resetGroup) {
            resetGroup = document.createElement("div");
            resetGroup.id = "alter-reset-group";
            resetGroup.className = "flex items-center gap-2";
            btn.parentElement.insertBefore(resetGroup, btn);
        }
        if (alterSelectedOrder.length > 0) {
            resetGroup.innerHTML = `
                <button onclick="undoLastAlterCard()" class="bg-stone-700 hover:bg-stone-600 px-3.5 py-2.5 rounded-xl font-bold text-xs text-amber-300 border border-stone-500 shadow active:scale-95 transition">
                    ↩️ Lùi 1 lá
                </button>
                <button onclick="resetAlterFuture()" class="bg-rose-700 hover:bg-rose-600 px-3.5 py-2.5 rounded-xl font-black text-xs text-white border border-rose-400 shadow active:scale-95 transition">
                    🔄 Xếp lại từ đầu
                </button>
            `;
        } else {
            resetGroup.innerHTML = "";
        }
    }

    if (btn) {
        if (alterSelectedOrder.length === cards.length) btn.classList.remove("hidden");
        else btn.classList.add("hidden");
    }
}

function pickAlterCard(idx) {
    const existingPos = alterSelectedOrder.indexOf(idx);
    if (existingPos !== -1) {
        alterSelectedOrder.splice(existingPos, 1);
        if (typeof SoundFX !== "undefined") SoundFX.cardHover(0);
    } else {
        alterSelectedOrder.push(idx);
        if (typeof SoundFX !== "undefined") SoundFX.balatroPop(alterSelectedOrder.length);
    }
    renderAlterModalCards();
}

function undoLastAlterCard() {
    if (alterSelectedOrder.length > 0) {
        alterSelectedOrder.pop();
        if (typeof SoundFX !== "undefined") SoundFX.cardHover(0);
        renderAlterModalCards();
    }
}

function resetAlterFuture() {
    alterSelectedOrder = [];
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    renderAlterModalCards();
}

function confirmAlterFuture() {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 800;
    document.getElementById("alter-modal").classList.replace("flex", "hidden");
    const newCards = alterSelectedOrder.map(i => G.waitingAlter.cards[i]);
    sendCommand({ cmd: "ALTER_DONE", playerId: myPlayerId, newCards });
}

// ==================== TƯƠNG TÁC NGƯỜI CHƠI ====================
function sendLockedPlay(payload) {
    localActionLockUntil = Date.now() + 700;
    sendCommand(payload);
}

function onMyCardClick(cardIndex) {
    if (Date.now() < localActionLockUntil) return;
    const me = G.players[myPlayerId];
    if (!me || !me.alive) return;

    if (G.currentTurn !== myPlayerId || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.winner) {
        if (G.currentTurn !== myPlayerId) alert("Chưa đến lượt của bạn!");
        return;
    }

    const cardKey = me.hand[cardIndex];
    const cInfo = CARD_INFO[cardKey];
    if (!cInfo) return;

    if (me.cursed) {
        if (["DEFUSE", "ZOMBIE_KITTEN", "NOPE", "STREAKING_KITTEN", "BOMB", "DEVILCAT"].includes(cardKey) || cInfo.isCat || cardKey === "CLONE") {
            alert("🍑 Bạn đang bị Mù Bài! Lá bạn vừa bấm mò không thể đánh trực tiếp một mình — hãy thử lá khác hoặc bấm Rút Bài!");
            return;
        }
    }

    if (cardKey === "DEFUSE" || cardKey === "ZOMBIE_KITTEN") { alert("🛡️ Lá Gỡ Bom / Mèo Zombie tự động kích hoạt khi bạn rút trúng Mèo Nổ!"); return; }
    if (cardKey === "STREAKING_KITTEN") { alert("🏃 Lá Mèo Chạy Rông dùng để giữ nguyên trên tay giúp bạn ôm 1 quả Mèo Nổ mà không chết!"); return; }
    if (cardKey === "BOMB" || cardKey === "DEVILCAT") { alert("💣 Đừng bấm vào quả Mèo Nổ đang giấu trên tay kẻo nó nổ banh xác đấy!"); return; }
    if (cardKey === "NOPE") { alert("🛑 Lá KHÔNG! (Nope) chỉ dùng để bấm chặn khi người khác tung chiêu!"); return; }

    if (cardKey === "BURY" && me.takeThatFrom !== null) {
        alert("🧲 Luật Barking Kittens: Bạn KHÔNG THỂ đánh lá Chôn Giấu (Bury) khi đang bị gắn bẫy Của Tao Nhé (I'll Take That)!");
        return;
    }

    const deadPlayers = G.players.filter(x => !x.alive);
    if (["ATTACK_DEAD", "GRAVE_ROBBER", "FEED_DEAD"].includes(cardKey) && deadPlayers.length === 0) {
        alert(`🪦 Luật Zombie Kittens: Lá ${cInfo.vnName} chỉ có thể đánh khi trên bàn đã có ít nhất 1 người chơi ĐÃ CHẾT!`);
        return;
    }

    if (cardKey === "GODCAT") {
        openGodcatMenuModal();
        return;
    }

    if (cardKey === "CLONE") {
        const clonedKey = G.lastActionCard;
        if (!clonedKey) {
            alert("🧬 Chưa có lá bài chức năng nào được đánh ra trước đó để Nhân Bản!");
            return;
        }
        if (["FAVOR", "TARGET_ATTACK", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "ARMAGEDDON"].includes(clonedKey)) {
            const needNonEmpty = ["FAVOR", "MARK"].includes(clonedKey);
            openTargetUI(`🧬 Nhân Bản (${CARD_INFO[clonedKey].vnName}) - Chọn mục tiêu:`, (targetId) => {
                sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 1, targetId, demandedCardKey: null });
            }, needNonEmpty);
            return;
        }
        sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 1, targetId: null, demandedCardKey: null });
        return;
    }

    if (cardKey === "ARMAGEDDON") {
        openTargetUI("☄️ NGÀY TẬN THẾ: Chọn đối thủ để đấu trí Thiện - Ác (Godcat vs Devilcat):", (targetId) => {
            openArmageddonSetupModal(cardKey, targetId);
        }, false);
        return;
    }

    if (cardKey === "FEED_DEAD") {
        openDeadTargetUI("✋ CÚNG CÔ HỒN: Chọn 1 người ĐÃ CHẾT để mọi người đang sống (trừ bạn) cống nạp 1 lá bài:", (deadTargetId) => {
            sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 1, targetId: deadTargetId, demandedCardKey: null });
        });
        return;
    }

    if (cInfo.isCat) {
        const comboMax = getCatComboMaxCount(me.hand, cardKey);
        const canFive = canPlayFiveDifferentCats(me.hand);

        if (comboMax < 2 && !canFive) {
            alert(`🐱 Bạn cần ít nhất 2 lá ${cInfo.vnName} giống nhau (Đánh Đôi), 3 lá giống nhau (Bộ Ba), hoặc 5 lá Mèo khác loại nhau (Bộ 5)!`);
            return;
        }
        openCatComboChoiceModal(cardKey, comboMax, canFive);
        return;
    }

    if (["FAVOR", "TARGET_ATTACK", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT"].includes(cardKey)) {
        const needNonEmpty = ["FAVOR", "MARK"].includes(cardKey);
        openTargetUI(`Chọn mục tiêu cho lá ${cInfo.vnName}:`, (targetId) => {
            sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 1, targetId, demandedCardKey: null });
        }, needNonEmpty);
        return;
    }

    sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 1, targetId: null, demandedCardKey: null });
}

function openGodcatMenuModal() {
    const me = G.players[myPlayerId];
    const comboMax = getCatComboMaxCount(me.hand, "GODCAT");
    const canFive = canPlayFiveDifferentCats(me.hand);

    const modal = document.getElementById("combo-modal");
    document.getElementById("combo-modal-title").innerText = "✨ QUYỀN NĂNG THẦN MÈO (GODCAT)";
    document.getElementById("combo-modal-sub").innerText = "Chuẩn luật Good vs Evil: Biến hình Thần Mèo thành bất kỳ lá chức năng nào (trừ Nope) hoặc ghép Combo Mèo:";

    const morphChoices = [
        "SUPER_SKIP", "TARGET_ATTACK", "ATTACK", "SEE_5X", "ALTER_5X",
        "FAVOR", "SHUFFLE", "DRAW_BOTTOM", "REVERSE", "DIG_DEEPER", "CATOMIC_BOMB"
    ];

    let html = `<div class="grid grid-cols-2 md:grid-cols-3 gap-2 mb-2">`;
    morphChoices.forEach(mKey => {
        const info = CARD_INFO[mKey];
        html += `
            <button onclick="triggerGodcatMorph('${mKey}')" class="${info.bg} hover:brightness-110 py-2.5 px-3 rounded-xl font-bold text-xs text-white border border-white/40 shadow flex items-center gap-2 text-left">
                <span class="text-lg shrink-0">${info.icon}</span>
                <span class="truncate">${info.vnName}</span>
            </button>
        `;
    });
    html += `</div>`;

    if (comboMax >= 2 || canFive) {
        html += `<div class="border-t border-stone-700 pt-2 mt-1 text-xs text-amber-300 font-bold">Hoặc dùng làm Mèo Đa Năng ghép bộ:</div>`;
        html += `<button onclick="openCatComboChoiceModal('GODCAT', ${comboMax}, ${canFive})" class="w-full bg-amber-500 hover:bg-amber-400 text-black font-black text-xs py-2.5 rounded-xl border border-white">🐾 Dùng ghép Đôi / Bộ Ba / Bộ 5 Mèo</button>`;
    }

    document.getElementById("combo-modal-content").innerHTML = html;
    modal.classList.replace("hidden", "flex");
}

function triggerGodcatMorph(morphKey) {
    document.getElementById("combo-modal").classList.replace("flex", "hidden");
    if (["FAVOR", "TARGET_ATTACK", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT"].includes(morphKey)) {
        const needNonEmpty = ["FAVOR", "MARK"].includes(morphKey);
        openTargetUI(`✨ Thần Mèo hóa ${CARD_INFO[morphKey].vnName} - Chọn mục tiêu:`, (targetId) => {
            sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey: "GODCAT", morphKey, comboCount: 1, targetId, demandedCardKey: null });
        }, needNonEmpty);
        return;
    }
    sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey: "GODCAT", morphKey, comboCount: 1, targetId: null, demandedCardKey: null });
}

function openArmageddonSetupModal(cardKey, targetId) {
    const targetP = G.players[targetId];
    const modal = document.getElementById("combo-modal");
    document.getElementById("combo-modal-title").innerText = `☄️ ĐẤU TRÍ VỚI ${targetP.name.toUpperCase()}`;
    document.getElementById("combo-modal-sub").innerText = `Bạn cầm 2 lá Godcat (Thần Mèo) & Devilcat (Quỷ Mèo Nổ). Sau khi bạn chia úp, ${targetP.name} sẽ được quyền chọn GIỮ NGUYÊN hoặc ĐỔI CHỖ 2 lá!`;

    document.getElementById("combo-modal-content").innerHTML = `
        <button onclick="confirmArmageddonPlay(${targetId}, 'SELF')" class="w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:brightness-110 py-3.5 px-4 rounded-2xl font-black text-xs text-black border-2 border-white shadow-lg">
            😇 Đặt GODCAT trước mặt BẠN — Đặt DEVILCAT trước mặt ${targetP.name.toUpperCase()}
        </button>
        <button onclick="confirmArmageddonPlay(${targetId}, 'TARGET')" class="w-full bg-gradient-to-r from-purple-700 to-rose-700 hover:brightness-110 py-3.5 px-4 rounded-2xl font-black text-xs text-white border-2 border-yellow-300 shadow-lg">
            😈 Đòn tâm lý: Đặt DEVILCAT trước mặt BẠN — Đặt GODCAT trước mặt ${targetP.name.toUpperCase()} (Lừa họ bấm Đổi!)
        </button>
    `;
    modal.classList.replace("hidden", "flex");
}

function confirmArmageddonPlay(targetId, godcatPlacement) {
    document.getElementById("combo-modal").classList.replace("flex", "hidden");
    sendLockedPlay({
        cmd: "PLAY",
        playerId: myPlayerId,
        cardKey: "ARMAGEDDON",
        comboCount: 1,
        targetId,
        demandedCardKey: godcatPlacement
    });
}

function openCatComboChoiceModal(cardKey, comboMax, canFive) {
    const cInfo = CARD_INFO[cardKey];
    const modal = document.getElementById("combo-modal");
    const title = document.getElementById("combo-modal-title");
    const sub = document.getElementById("combo-modal-sub");
    const content = document.getElementById("combo-modal-content");

    title.innerText = `🐾 KẾT HỢP ${cInfo.vnName.toUpperCase()}`;
    sub.innerText = "Chọn kiểu Combo Mèo bạn muốn đánh ra:";

    let html = "";
    if (comboMax >= 2) {
        html += `
            <button id="btn-choose-pair" class="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 py-3.5 px-4 rounded-2xl font-black text-sm text-black border-2 border-white shadow-lg flex items-center justify-between">
                <span>🔥 ĐÁNH ĐÔI (Tốn 2 lá cùng loại)</span>
                <span class="text-xs bg-black/25 text-white px-2.5 py-1 rounded-lg">Xòe bài úp của đối thủ để bốc!</span>
            </button>
        `;
    }
    if (comboMax >= 3) {
        html += `
            <button id="btn-choose-triple" class="w-full bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 hover:brightness-110 py-3.5 px-4 rounded-2xl font-black text-sm text-white border-2 border-yellow-300 shadow-lg flex items-center justify-between">
                <span>👑 ĐÁNH BỘ BA (Tốn 3 lá cùng loại)</span>
                <span class="text-xs bg-black/30 text-yellow-300 px-2.5 py-1 rounded-lg">Chỉ định tên lá bài muốn đòi!</span>
            </button>
        `;
    }
    if (canFive) {
        const discardCount = G.discardPile ? G.discardPile.length : 0;
        html += `
            <button id="btn-choose-five" class="w-full bg-gradient-to-r from-fuchsia-600 via-indigo-600 to-cyan-500 hover:brightness-110 py-3.5 px-4 rounded-2xl font-black text-sm text-white border-2 border-white shadow-lg flex items-center justify-between">
                <span>🌟 ĐÁNH BỘ 5 LÁ KHÁC NHAU (Tốn 5 lá Mèo khác loại)</span>
                <span class="text-xs bg-black/35 text-cyan-200 px-2.5 py-1 rounded-lg">Lấy 1 lá từ Khay Đã Đánh (${discardCount} lá)!</span>
            </button>
        `;
    }

    content.innerHTML = html;

    const btnPair = document.getElementById("btn-choose-pair");
    if (btnPair) {
        btnPair.onclick = () => {
            modal.classList.replace("flex", "hidden");
            openTargetUI(`🔥 Đánh Đôi ${cInfo.vnName} (Chọn người để xòe bài cướp 1 lá):`, (targetId) => {
                sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 2, targetId, demandedCardKey: null });
            }, true);
        };
    }

    const btnTriple = document.getElementById("btn-choose-triple");
    if (btnTriple) {
        btnTriple.onclick = () => {
            modal.classList.replace("flex", "hidden");
            openTargetUI(`👑 Đánh Bộ Ba ${cInfo.vnName} (Chọn nạn nhân bạn muốn đòi bài):`, (targetId) => {
                openDemandCardPickerModal(cardKey, targetId);
            }, true);
        };
    }

    const btnFive = document.getElementById("btn-choose-five");
    if (btnFive) {
        btnFive.onclick = () => {
            if (!G.discardPile || G.discardPile.length === 0) {
                alert("Hiện tại Khay Bài Đã Đánh đang trống (0 lá), chưa có bài để lấy!");
                return;
            }
            modal.classList.replace("flex", "hidden");
            sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 5, targetId: null, demandedCardKey: null });
        };
    }

    modal.classList.replace("hidden", "flex");
}

function openDemandCardPickerModal(cardKey, targetId) {
    const targetPlayer = G.players[targetId];
    const modal = document.getElementById("combo-modal");
    const title = document.getElementById("combo-modal-title");
    const sub = document.getElementById("combo-modal-sub");
    const content = document.getElementById("combo-modal-content");

    title.innerText = `👑 ĐÒI BÀI TỪ ${targetPlayer.name.toUpperCase()}`;
    sub.innerText = `Chọn đích danh lá bài bạn muốn đòi (Nếu ${targetPlayer.name} có trên tay, họ bắt buộc phải nộp cho bạn!):`;

    const demandableKeys = Object.keys(CARD_INFO).filter(k => !["BOMB", "IMPLODING_BOMB", "DEVILCAT"].includes(k));

    let gridHTML = `<div class="grid grid-cols-2 md:grid-cols-3 gap-2">`;
    demandableKeys.forEach(dKey => {
        const info = CARD_INFO[dKey];
        gridHTML += `
            <button onclick="confirmTripleDemand('${cardKey}', ${targetId}, '${dKey}')" class="${info.bg} hover:brightness-110 py-2.5 px-3 rounded-xl font-bold text-xs text-white border border-white/40 shadow flex items-center gap-2 text-left">
                <span class="text-lg shrink-0">${info.icon}</span>
                <span class="truncate">${info.vnName}</span>
            </button>
        `;
    });
    gridHTML += `</div>`;
    content.innerHTML = gridHTML;

    modal.classList.replace("hidden", "flex");
}

function confirmTripleDemand(cardKey, targetId, demandedCardKey) {
    document.getElementById("combo-modal").classList.replace("flex", "hidden");
    sendLockedPlay({
        cmd: "PLAY",
        playerId: myPlayerId,
        cardKey,
        comboCount: 3,
        targetId,
        demandedCardKey
    });
}

function openTargetUI(title, cb, requireNonEmptyHand = false) {
    const targets = G.players.filter(x => {
        if (!x.alive || x.id === myPlayerId) return false;
        if (!requireNonEmptyHand) return true;
        return x.hand.length > 0 || (x.hasCrown && x.crownStash.length > 0);
    });
    if (targets.length === 0) {
        alert("Các đối thủ còn sống hiện đều đã hết bài trên tay!");
        return;
    }
    document.getElementById("target-title").innerText = title;
    const area = document.getElementById("target-buttons");
    area.innerHTML = "";
    targets.forEach(t => {
        const btn = document.createElement("button");
        btn.className = "bg-amber-600 hover:bg-amber-500 py-2.5 px-3 rounded-xl font-bold text-xs flex justify-between items-center border border-white/20";
        btn.innerHTML = `<span>${t.avatar} ${t.name}</span> <span class="bg-black/30 px-2 py-0.5 rounded text-[10px]">${t.hand.length} lá</span>`;
        btn.onclick = () => {
            document.getElementById("target-modal").classList.replace("flex", "hidden");
            cb(t.id);
        };
        area.appendChild(btn);
    });
    document.getElementById("target-modal").classList.replace("hidden", "flex");
}

function openDeadTargetUI(title, cb) {
    const deadTargets = G.players.filter(x => !x.alive);
    if (deadTargets.length === 0) return;
    document.getElementById("target-title").innerText = title;
    const area = document.getElementById("target-buttons");
    area.innerHTML = "";
    deadTargets.forEach(t => {
        const btn = document.createElement("button");
        btn.className = "bg-emerald-800 hover:bg-emerald-700 py-2.5 px-3 rounded-xl font-bold text-xs flex justify-between items-center border border-white/20";
        btn.innerHTML = `<span>💀 ${t.name}</span> <span class="bg-black/30 px-2 py-0.5 rounded text-[10px]">${t.hand.length} lá</span>`;
        btn.onclick = () => {
            document.getElementById("target-modal").classList.replace("flex", "hidden");
            cb(t.id);
        };
        area.appendChild(btn);
    });
    document.getElementById("target-modal").classList.replace("hidden", "flex");
}

function sendDrawCard() {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 700;
    sendCommand({ cmd: "DRAW", playerId: myPlayerId, fromBottom: false });
}
function clickNope() {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 500;
    sendCommand({ cmd: "NOPE", playerId: myPlayerId });
}
function skipNopeWait() {
    sendCommand({ cmd: "SKIP_NOPE_WAIT", playerId: myPlayerId });
}
function sendInsertCard(pos) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 800;
    document.getElementById("bomb-modal").classList.replace("flex", "hidden");
    sendCommand({ cmd: "INSERT_CARD", playerId: myPlayerId, pos });
}

function sendCommand(cmdObj) {
    if (isHost) handleClientCommand(cmdObj);
    else conn.send(cmdObj);
}

// ==================== XỬ LÝ KHI NGƯỜI CHƠI CHỌN XONG BÀI NỘP (DỌN RÁC / GÓP GẠO / CÚNG CÔ HỒN / ĐÀO MỘ) ====================
function finalizeMassContributeIfComplete() {
    const mc = G.waitingMassContribute;
    if (!mc || mc.pendingPlayerIds.length > 0) {
        syncState();
        return;
    }

    G.waitingMassContribute = null;
    const actor = G.players[mc.actorId];

    if (mc.mode === "GARBAGE_COLLECTION") {
        mc.collectedCards.forEach(item => hostDeck.push(item.card));
        shuffleDrawDeck();
        G.centerLog = `🗑️ <b>${actor.name}</b> dùng <b>Thu Gom Rác</b>: Tất cả mọi người đã tự chọn 1 lá bài bỏ vào chồng bài và xào tung lên!`;
    } else if (mc.mode === "GRAVE_ROBBER") {
        mc.collectedCards.forEach(item => hostDeck.push(item.card));
        shuffleDrawDeck();
        G.centerLog = `🪦 <b>${actor.name}</b> dùng <b>Kẻ Đào Mộ</b>: Những người đã chết đã nộp bài vào chồng bài và xào tung lên!`;
    } else if (mc.mode === "POTLUCK") {
        // Sắp xếp các lá bài theo đúng thứ tự vòng đánh từ người đánh trở đi rồi đặt lên đỉnh bộ bài!
        mc.orderPlayerIds.forEach(pid => {
            const found = mc.collectedCards.find(x => x.playerId === pid);
            if (found) hostDeck.push(found.card);
        });
        const topCardNow = hostDeck[hostDeck.length - 1];
        botMemory.knownTopCardIsBomb = !!(topCardNow && (topCardNow.includes("BOMB") || topCardNow === "DEVILCAT"));
        botMemory.knownSafeTopCards = botMemory.knownTopCardIsBomb ? 0 : 1;
        botMemory.knownQueue = topCardNow ? [topCardNow] : [];
        G.centerLog = `🍲 <b>${actor.name}</b> dùng <b>Góp Gạo</b>: Mỗi người đã tự chọn 1 lá bài đặt lên thẳng ĐỈNH bộ bài!`;
    } else if (mc.mode === "FEED_DEAD") {
        const deadReceiver = G.players[mc.targetId];
        if (deadReceiver) {
            mc.collectedCards.forEach(item => deadReceiver.hand.push(item.card));
            G.centerLog = `✋ <b>${actor.name}</b> dùng <b>Cúng Cô Hồn</b>: Tất cả người đang sống đã chọn 1 lá bài cống nạp cho <b>${deadReceiver.name}</b>!`;
        }
    }

    syncState();
    if (G.players[G.currentTurn].isBot && !G.waitingInsert) {
        setTimeout(botTurnLogic, 2600);
    }
}

// ==================== XỬ LÝ LỆNH TRÊN HOST ====================
function handleClientCommand(data) {
    if (!data || !data.cmd) return;

    if (data.cmd === "RESTART") {
        G.centerLog = "🔄 Đã xào lại bộ bài và chia ván mới! Chiến thôi!";
        initGameHost();
        return;
    }

    if (data.cmd === "SKIP_NOPE_WAIT") {
        if (!G.pendingNope || !nopeInterval) return;

        if (!G.pendingNope.botCheckedNope) {
            const botActed = runBotNopeCheck();
            if (botActed) {
                syncState();
                return;
            }
        }

        const voterId = (data.playerId !== undefined) ? data.playerId : 0;
        skipNopeVotes.add(voterId);
        const aliveHumans = G.players.filter(x => !x.isBot && x.alive);

        if (aliveHumans.every(h => skipNopeVotes.has(h.id))) {
            clearInterval(nopeInterval);
            nopeInterval = null;
            resolvePendingAction();
        }
        return;
    }

    // XỬ LÝ KHI NGƯỜI CHƠI CHỌN 1 LÁ BÀI ĐỂ NỘP TRONG THU GOM RÁC / GÓP GẠO / CÚNG CÔ HỒN / ĐÀO MỘ
    if (data.cmd === "MASS_CONTRIBUTE_PICK") {
        if (!G.waitingMassContribute || !G.waitingMassContribute.pendingPlayerIds.includes(data.playerId)) return;
        const mc = G.waitingMassContribute;
        const pl = G.players[data.playerId];
        mc.pendingPlayerIds = mc.pendingPlayerIds.filter(id => id !== data.playerId);

        if (pl && pl.hand.length > 0) {
            const idx = Math.max(0, Math.min(data.cardIndex, pl.hand.length - 1));
            const chosenCard = pl.hand.splice(idx, 1)[0];
            if (pl.markedCard === chosenCard) pl.markedCard = null;
            mc.collectedCards.push({ playerId: pl.id, card: chosenCard });

            // Nếu người chơi vô tình chọn nộp lá Streaking Kitten mà vẫn còn giữ Mèo Nổ trên tay -> Phát nổ!
            checkStreakingBombExplosion(pl);
        }

        finalizeMassContributeIfComplete();
        return;
    }

    if (data.cmd === "SPECIAL_DECISION") {
        if (!G.waitingSpecialDecision || G.waitingSpecialDecision.playerId !== data.playerId) return;
        const sd = G.waitingSpecialDecision;
        G.waitingSpecialDecision = null;

        if (sd.type === "DIG_DEEPER") {
            const actor = G.players[sd.playerId];
            if (data.choice === "KEEP_FIRST") {
                actor.hand.push(sd.firstCard);
                actor.cursed = false;
                G.centerLog = `⛏️ <b>${actor.name}</b> dùng <b>Đào Sâu</b>: Quyết định giữ lá đầu tiên và kết thúc lượt!`;
                finishTurnStep();
            } else {
                G.centerLog = `⛏️ <b>${actor.name}</b> không lấy lá đầu, đặt nó lại lên đỉnh và bắt buộc rút lá thứ 2 bên dưới!`;
                executeDraw(actor, false, () => {
                    hostDeck.push(sd.firstCard);
                    botMemory.knownTopCardIsBomb = !!(sd.firstCard.includes("BOMB") || sd.firstCard === "DEVILCAT");
                    botMemory.knownSafeTopCards = botMemory.knownTopCardIsBomb ? 0 : 1;
                    botMemory.knownQueue.unshift(sd.firstCard);
                });
            }
            return;
        }

        if (sd.type === "RAISING_HECK") {
            const actor = G.players[sd.playerId];
            if (data.choice === "TAKE_HAND") {
                actor.hand.push(sd.bottomCard);
                actor.cursed = false;
                G.centerLog = `🔥 <b>${actor.name}</b> dùng <b>Triệu Hồi Địa Ngục</b>: Quyết định lấy lá dưới đáy vào tay và kết thúc lượt!`;
            } else {
                hostDeck.push(sd.bottomCard);
                botMemory.knownTopCardIsBomb = !!(sd.bottomCard.includes("BOMB") || sd.bottomCard === "DEVILCAT");
                botMemory.knownSafeTopCards = botMemory.knownTopCardIsBomb ? 0 : 1;
                botMemory.knownQueue.unshift(sd.bottomCard);
                G.centerLog = `🔥 <b>${actor.name}</b> dùng <b>Triệu Hồi Địa Ngục</b>: Đặt lá dưới đáy lên thẳng ĐỈNH bộ bài để bẫy người sau và kết thúc lượt!`;
            }
            finishTurnStep();
            return;
        }

        if (sd.type === "ARMAGEDDON_CHOICE") {
            const actor = G.players[sd.actorId];
            const target = G.players[sd.playerId];
            const didSwap = (data.choice === "SWAP");
            const godcatOnActorInitial = (sd.godcatPlacement === "SELF");
            const actorGetsGodcat = didSwap ? !godcatOnActorInitial : godcatOnActorInitial;

            const winnerP = actorGetsGodcat ? actor : target;
            const loserP = actorGetsGodcat ? target : actor;

            winnerP.hand.push("GODCAT");
            G.centerLog = `☄️ <b>NGÀY TẬN THẾ KẾT THÚC!</b> <b>${target.name}</b> chọn <b>${didSwap ? 'ĐỔI CHỖ' : 'GIỮ NGUYÊN'}</b> ➡️ <b>${winnerP.name}</b> nhận được <b>✨ Thần Mèo (Godcat)</b>, còn <b>${loserP.name}</b> dính <b>👹 Quỷ Mèo Nổ (Devilcat)</b>!`;

            triggerDevilcatExplosion(loserP);
            return;
        }
        return;
    }

    if (data.cmd === "DISCARD_PICK") {
        if (!G.waitingDiscardPick || G.waitingDiscardPick.playerId !== data.playerId) return;
        const p = G.players[data.playerId];
        G.waitingDiscardPick = null;

        if (p && G.discardPile.length > 0) {
            const idx = Math.max(0, Math.min(data.discardIdx, G.discardPile.length - 1));
            const taken = G.discardPile.splice(idx, 1)[0];
            p.hand.push(taken);
            G.lastPlayedCard = G.discardPile.length > 0 ? G.discardPile[G.discardPile.length - 1] : null;
            G.centerLog = `🌟 <b>${p.name}</b> đã thu hồi lá <b>${CARD_INFO[taken]?.vnName || taken}</b> từ Khay Bài Đã Đánh về tay!`;
        }
        syncState();
        if (G.players[G.currentTurn].isBot) setTimeout(botTurnLogic, 2500);
        return;
    }

    if (data.cmd === "STEAL_PICK") {
        if (!G.waitingStealPick || G.waitingStealPick.stealerId !== data.stealerId) return;
        const stealer = G.players[G.waitingStealPick.stealerId];
        const victim = G.players[G.waitingStealPick.victimId];
        G.waitingStealPick = null;

        if (stealer && victim && victim.hand.length > 0) {
            const idx = Math.max(0, Math.min(data.cardIndex, victim.hand.length - 1));
            const stolen = victim.hand.splice(idx, 1)[0];
            if (victim.markedCard === stolen) victim.markedCard = null;
            stealer.hand.push(stolen);
            G.centerLog = `🐾 <b>${stealer.name}</b> đã tự tay rút và lật mở 1 lá bài từ tay <b>${victim.name}</b>!`;
            if (checkStreakingBombExplosion(victim)) return;
            if (handleStolenBombIntoHand(stealer, stolen)) return;
        }
        syncState();
        if (G.players[G.currentTurn].isBot) setTimeout(botTurnLogic, 2500);
        return;
    }

    if (data.cmd === "FAVOR_GIVE") {
        if (!G.waitingFavor || G.waitingFavor.victimId !== data.victimId) return;
        const requester = G.players[G.waitingFavor.requesterId];
        const victim = G.players[G.waitingFavor.victimId];
        G.waitingFavor = null;

        if (victim && requester && victim.hand.length > 0) {
            const idx = Math.max(0, Math.min(data.cardIndex, victim.hand.length - 1));
            const givenCard = victim.hand.splice(idx, 1)[0];
            if (victim.markedCard === givenCard) victim.markedCard = null;
            requester.hand.push(givenCard);

            G.fxTrigger = {
                id: nextId(),
                actionType: "FAVOR",
                cardKey: "FAVOR",
                actorId: requester.id,
                targetId: victim.id
            };
            G.centerLog = `🥺 <b>${victim.name}</b> đã tự tay chọn và đưa 1 lá bài cho <b>${requester.name}</b>!`;
            if (checkStreakingBombExplosion(victim)) return;
            if (handleStolenBombIntoHand(requester, givenCard)) return;
        }
        syncState();
        if (G.players[G.currentTurn].isBot) setTimeout(botTurnLogic, 3000);
        return;
    }

    const p = G.players[data.playerId];
    if (!p || !p.alive) return;

    if (data.cmd === "PLAY") {
        if (G.currentTurn !== data.playerId || G.winner || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute) return;

        const cCount = data.comboCount || (data.isPair ? 2 : 1);
        const cInfo = CARD_INFO[data.cardKey];
        if (!cInfo) return;

        if (cCount === 5) {
            if (!canPlayFiveDifferentCats(p.hand) || G.discardPile.length === 0) return;
            const removed = removeFiveDifferentCatsFromHand(p.hand);
            removed.forEach(k => recordPlayedCardToDiscard(k, 1));
            G.lastPlayedCard = data.cardKey;
            startNopeCountdown(p, "FIVE_OF_A_KIND", data.cardKey, "BỘ 5 LÁ MÈO KHÁC NHAU", null, data.demandedCardKey);
        } else if (cCount === 3) {
            if (getCatComboMaxCount(p.hand, data.cardKey) < 3) return;
            const removed = removeCatComboCardsFromHand(p.hand, data.cardKey, 3);
            removed.forEach(k => recordPlayedCardToDiscard(k, 1));
            startNopeCountdown(p, "THREE_OF_A_KIND", data.cardKey, "BỘ BA " + cInfo.vnName, data.targetId, data.demandedCardKey);
        } else if (cCount === 2) {
            if (getCatComboMaxCount(p.hand, data.cardKey) < 2) return;
            const removed = removeCatComboCardsFromHand(p.hand, data.cardKey, 2);
            removed.forEach(k => recordPlayedCardToDiscard(k, 1));
            startNopeCountdown(p, "PAIR", data.cardKey, "ĐÔI " + cInfo.vnName, data.targetId, null);
        } else {
            const cardIdx = p.hand.indexOf(data.cardKey);
            if (cardIdx === -1) return;

            let effectiveAction = data.morphKey || data.cardKey;
            if (data.cardKey === "CLONE") {
                if (!G.lastActionCard) return;
                effectiveAction = G.lastActionCard;
            } else if (!cInfo.isCat && !["BOMB", "DEVILCAT", "IMPLODING_BOMB", "DEFUSE", "ZOMBIE_KITTEN", "NOPE"].includes(effectiveAction)) {
                G.lastActionCard = effectiveAction;
            }

            p.hand.splice(cardIdx, 1);
            recordPlayedCardToDiscard(data.cardKey, 1);

            if (effectiveAction === "BARKING_KITTEN") {
                pendingActionData = { player: p, actionType: "BARKING_KITTEN", cardKey: data.cardKey, cardName: cInfo.vnName, targetObj: null, demandedCardKey: null };
                G.pendingNope = { nopeCount: 0 };
                resolvePendingAction();
                return;
            }

            const dispName = data.morphKey ? `THẦN MÈO (${CARD_INFO[data.morphKey].vnName})` : cInfo.vnName;
            startNopeCountdown(p, effectiveAction, data.morphKey || data.cardKey, dispName, data.targetId, data.demandedCardKey);
        }
        checkStreakingBombExplosion(p);
    }
    else if (data.cmd === "NOPE") {
        if (!G.pendingNope) return;
        const idx = p.hand.indexOf("NOPE");
        if (idx !== -1) {
            p.hand.splice(idx, 1);
            recordPlayedCardToDiscard("NOPE", 1);
            p.chat = "NOPE thẳng mặt!";
            G.pendingNope.nopeCount++;
            G.pendingNope.cardKey = "NOPE";
            G.pendingNope.actorId = p.id;
            G.pendingNope.animId = nextId();
            G.pendingNope.timer = 5;
            G.pendingNope.botCheckedNope = false;
            skipNopeVotes.clear();
            syncState();
        }
    }
    else if (data.cmd === "DRAW") {
        if (G.currentTurn !== data.playerId || G.winner || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute) return;
        executeDraw(p, false);
    }
    else if (data.cmd === "INSERT_CARD") {
        if (!G.waitingInsert || G.waitingInsert.playerId !== data.playerId) return;
        const ins = G.waitingInsert;
        G.waitingInsert = null;
        const cKey = ins.cardKey;
        if (data.pos === 0) {
            hostDeck.push(cKey);
            if (cKey.includes("BOMB") || cKey === "DEVILCAT") {
                botMemory.knownTopCardIsBomb = true;
                botMemory.knownSafeTopCards = 0;
                botMemory.knownQueue.unshift(cKey);
            } else {
                botMemory.knownTopCardIsBomb = false;
                botMemory.knownSafeTopCards++;
                botMemory.knownQueue.unshift(cKey);
            }
        }
        else if (data.pos === 1) {
            hostDeck.splice(Math.max(0, hostDeck.length - 1), 0, cKey);
            if (botMemory.knownQueue.length >= 1) botMemory.knownQueue.splice(1, 0, cKey);
        }
        else if (data.pos === 2) {
            hostDeck.splice(Math.max(0, hostDeck.length - 2), 0, cKey);
            if (botMemory.knownQueue.length >= 2) botMemory.knownQueue.splice(2, 0, cKey);
        }
        else if (data.pos === "bottom") hostDeck.unshift(cKey);
        else {
            hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, cKey);
            botMemory.knownTopCardIsBomb = false;
            botMemory.knownSafeTopCards = 0;
            botMemory.knownQueue = [];
        }

        if (cKey === "IMPLODING_BOMB_FACEUP") G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
        G.centerLog = `🤫 <b>${p.name}</b> đã giấu lá bài vào lại trong chồng bài!`;
        if (ins.endTurnAfter) {
            finishTurnStep();
        } else {
            syncState();
            if (G.players[G.currentTurn].isBot) setTimeout(botTurnLogic, 2500);
        }
    }
    else if (data.cmd === "ALTER_DONE") {
        if (!G.waitingAlter || G.waitingAlter.playerId !== data.playerId) return;
        const alt = G.waitingAlter;
        G.waitingAlter = null;
        if (!Array.isArray(data.newCards) || data.newCards.length !== alt.cards.length) return;

        data.newCards.forEach(c => hostDeck.push(c));
        botMemory.knownQueue = data.newCards.slice().reverse();
        const topNow = hostDeck[hostDeck.length - 1];
        botMemory.knownTopCardIsBomb = !!(topNow && (topNow.includes("BOMB") || topNow === "DEVILCAT"));
        botMemory.knownSafeTopCards = botMemory.knownTopCardIsBomb ? 0 : 1;

        let alertObj = null;
        if (alt.shareWithNext) {
            const nextId = getNextAlivePlayerId(G.currentTurn);
            const str = data.newCards.slice().reverse().map(k => CARD_INFO[k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k].vnName).join(" ➡️ ");
            alertObj = { playerId: nextId, msg: `🔮 ${p.name} vừa Chia Sẻ Tương Lai 3 lá đầu cho bạn xem:\n\n${str}` };
        }
        G.centerLog = `🪄 <b>${p.name}</b> đã sắp xếp lại các lá bài tương lai trên đỉnh bộ bài!`;
        syncState(alertObj);
        if (p.isBot) setTimeout(botTurnLogic, 2600);
    }
}

function checkStreakingBombExplosion(p) {
    if (!p || !p.alive) return false;
    const heldBomb = p.hand.find(k => k === "BOMB" || k === "DEVILCAT");
    if (heldBomb && !p.hand.includes("STREAKING_KITTEN")) {
        p.hand.splice(p.hand.indexOf(heldBomb), 1);
        G.centerLog = `💥 <b>${p.name}</b> bị mất lá Mèo Chạy Rông nên quả Mèo Nổ giấu trên tay phát nổ!`;
        triggerBombOnPlayer(p, heldBomb, false);
        return true;
    }
    return false;
}

function handleStolenBombIntoHand(receiver, cardKey) {
    if (!receiver || !receiver.alive) return false;
    if (cardKey !== "BOMB" && cardKey !== "DEVILCAT") return false;
    const bombCount = receiver.hand.filter(k => k === "BOMB" || k === "DEVILCAT").length;
    const canHoldOneBomb = receiver.hand.includes("STREAKING_KITTEN") && bombCount <= 1;
    if (!canHoldOneBomb) {
        const bIdx = receiver.hand.lastIndexOf(cardKey);
        if (bIdx !== -1) receiver.hand.splice(bIdx, 1);
        G.centerLog = `😱💥 <b>${receiver.name}</b> vừa nhận/cướp trúng quả <b>${CARD_INFO[cardKey].vnName}</b>!`;
        triggerBombOnPlayer(receiver, cardKey, false);
        return true;
    }
    return false;
}

function handlePlayerDeathCleanup(deadPlayer) {
    if (!deadPlayer) return;
    deadPlayer.alive = false;
    deadPlayer.cursed = false;
    deadPlayer.takeThatFrom = null;
    deadPlayer.barkingFaceUp = false;

    let returnedCount = 0;

    if (deadPlayer.hasCrown && deadPlayer.crownStash && deadPlayer.crownStash.length > 0) {
        while (deadPlayer.crownStash.length > 0) {
            hostDeck.push(deadPlayer.crownStash.pop());
            returnedCount++;
        }
        deadPlayer.hasCrown = false;
    }

    for (let i = deadPlayer.hand.length - 1; i >= 0; i--) {
        const k = deadPlayer.hand[i];
        if (k === "BOMB" || k === "DEVILCAT" || k === "IMPLODING_BOMB" || k === "IMPLODING_BOMB_FACEUP") {
            hostDeck.push(deadPlayer.hand.splice(i, 1)[0]);
            returnedCount++;
        }
    }

    if (returnedCount > 0) {
        shuffleDrawDeck();
    }
}

function ensureDeckHasEnoughBombs() {
    const alivePlayers = G.players.filter(x => x.alive);
    if (alivePlayers.length <= 1) return;

    const bombsInDeck = hostDeck.filter(k => k === "BOMB" || k === "DEVILCAT" || k.includes("IMPLODING_BOMB")).length;
    const bombsInHands = alivePlayers.reduce((sum, pl) => sum + pl.hand.filter(k => k === "BOMB" || k === "DEVILCAT").length, 0);

    if (hostDeck.length === 0 || (bombsInDeck + bombsInHands) === 0) {
        hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, "BOMB");
    }
}

function triggerDevilcatExplosion(victim) {
    G.boomTriggerCount++;
    let dIdx = victim.hand.indexOf("DEFUSE");
    if (dIdx === -1) dIdx = victim.hand.indexOf("ZOMBIE_KITTEN");
    if (dIdx === -1) dIdx = victim.hand.indexOf("GODCAT");

    if (dIdx !== -1) {
        const usedCard = victim.hand.splice(dIdx, 1)[0];
        recordPlayedCardToDiscard(usedCard, 1);
        botMemory.defusesUsedCount[victim.id] = (botMemory.defusesUsedCount[victim.id] || 0) + 1;
        if (usedCard === "ZOMBIE_KITTEN") {
            const deadList = G.players.filter(x => !x.alive);
            if (deadList.length > 0) {
                deadList[0].alive = true;
                deadList[0].cursed = false;
                hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, "BOMB");
            }
        }
        G.centerLog += `<br/>🛡️ <b>${victim.name}</b> đã phải hy sinh lá <b>${CARD_INFO[usedCard].vnName}</b> để hóa giải Quỷ Mèo Nổ (Devilcat quay lại bàn)!`;
    } else {
        handlePlayerDeathCleanup(victim);
        G.centerLog += `<br/>💀 <b>${victim.name}</b> không có Gỡ Bom trước Quỷ Mèo Nổ và đã bay màu!`;
    }
    finishTurnStep();
}

function runBotNopeCheck() {
    if (!G.pendingNope || !pendingActionData) return false;
    G.pendingNope.botCheckedNope = true;

    const { player, actionType, targetObj } = pendingActionData;
    let acted = false;

    for (const bot of G.players) {
        if (!bot.alive || !bot.isBot) continue;
        const nIdx = bot.hand.indexOf("NOPE");
        if (nIdx === -1) continue;

        if (typeof shouldBotPlayNope === "function" && shouldBotPlayNope(bot, player, actionType, targetObj, G.pendingNope.nopeCount)) {
            bot.hand.splice(nIdx, 1);
            recordPlayedCardToDiscard("NOPE", 1);
            G.pendingNope.nopeCount++;
            G.pendingNope.cardKey = "NOPE";
            G.pendingNope.actorId = bot.id;
            G.pendingNope.animId = nextId();
            G.pendingNope.timer = 5;
            G.pendingNope.botCheckedNope = false;
            skipNopeVotes.clear();
            acted = true;
            break;
        }
    }
    return acted;
}

function startNopeCountdown(player, actionType, cardKey, cardName, targetId, demandedCardKey = null) {
    let effectiveTargetId = targetId;
    if (actionType === "ATTACK" || actionType === "ATTACK_DEAD") {
        effectiveTargetId = getNextAlivePlayerId(G.currentTurn);
    }
    const targetObj = (effectiveTargetId !== null && effectiveTargetId !== undefined) ? G.players[effectiveTargetId] : null;

    if (player.isBot && !player.customAIChatUsed) {
        player.chat = generateSmartContextualChat(player, cardKey, targetObj, botMemory.knownTopCardIsBomb);
    }
    player.customAIChatUsed = false;

    skipNopeVotes.clear();
    pendingActionData = { player, actionType, cardKey, cardName, targetObj, demandedCardKey };
    G.pendingNope = {
        animId: nextId(),
        actorId: player.id,
        playerName: player.name,
        cardKey: cardKey,
        cardName: cardName,
        targetName: targetObj ? targetObj.name : null,
        demandedCardKey: (actionType === "THREE_OF_A_KIND") ? demandedCardKey : null,
        nopeCount: 0,
        timer: 5,
        botCheckedNope: false
    };
    syncState();

    if (nopeInterval) clearInterval(nopeInterval);
    nopeInterval = setInterval(() => {
        if (!G.pendingNope) {
            clearInterval(nopeInterval);
            nopeInterval = null;
            return;
        }

        if (G.pendingNope.timer === 3 && !G.pendingNope.botCheckedNope) {
            const botNoped = runBotNopeCheck();
            if (botNoped) {
                syncState();
                return;
            }
        }

        G.pendingNope.timer--;
        if (G.pendingNope.timer <= 0) {
            clearInterval(nopeInterval);
            nopeInterval = null;
            resolvePendingAction();
        } else {
            broadcastNopeTick(G.pendingNope.timer);
        }
    }, 1000);
}

// ==================== THỰC THI HIỆU ỨNG BÀI CHUẨN LUẬT 5 PDF ====================
function resolvePendingAction() {
    if (!G.pendingNope || !pendingActionData) return;
    const nopeCount = G.pendingNope.nopeCount;
    G.pendingNope = null;
    skipNopeVotes.clear();
    const { player, actionType, cardKey, cardName, targetObj, demandedCardKey } = pendingActionData;
    pendingActionData = null;

    if (nopeCount % 2 === 1) {
        G.centerLog = `🛑 Chiêu <b>${cardName}</b> của <b>${player.name}</b> đã bị <b>NOPE</b> vô hiệu hóa!`;
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 2200);
        return;
    }

    // Cho Đại Não AI ghi nhận hành vi vừa đánh của người chơi (để bắt bài nếu họ soi bài rồi bỏ lượt!)
    if (typeof botRecordPlayerAction === "function") {
        botRecordPlayerAction(player, actionType);
    }

    let finalTargetObj = targetObj;

    const isHumanStealPick = (actionType === "PAIR" && !player.isBot && finalTargetObj && !(finalTargetObj.hasCrown && finalTargetObj.crownStash.length > 0) && finalTargetObj.hand.length > 0);
    const isHumanFavorChoice = (actionType === "FAVOR" && finalTargetObj && !finalTargetObj.isBot && !(finalTargetObj.hasCrown && finalTargetObj.crownStash.length > 0) && finalTargetObj.hand.length > 0);
    const isHumanFivePick = (actionType === "FIVE_OF_A_KIND" && !player.isBot && G.discardPile.length > 0);

    if (!isHumanFavorChoice && !isHumanStealPick && !isHumanFivePick) {
        G.fxTrigger = {
            id: nextId(),
            actionType: actionType === "THREE_OF_A_KIND" ? "PAIR" : actionType,
            cardKey: cardKey,
            actorId: player.id,
            targetId: finalTargetObj ? finalTargetObj.id : null
        };
    }

    if (actionType === "FIVE_OF_A_KIND") {
        if (!player.isBot && G.discardPile.length > 0) {
            G.waitingDiscardPick = { playerId: player.id, playerName: player.name };
            G.centerLog = `🌟 <b>${player.name}</b> đánh <b>Bộ 5 Lá Khác Nhau</b> và đang chọn 1 lá bài từ Khay Bài Đã Đánh!`;
            syncState();
            return;
        } else if (player.isBot && G.discardPile.length > 0) {
            let pickIdx = G.discardPile.lastIndexOf(demandedCardKey);
            if (pickIdx === -1) pickIdx = G.discardPile.length - 1;
            const taken = G.discardPile.splice(pickIdx, 1)[0];
            player.hand.push(taken);
            G.lastPlayedCard = G.discardPile.length > 0 ? G.discardPile[G.discardPile.length - 1] : null;
            G.centerLog = `🌟 <b>${player.name}</b> đánh <b>Bộ 5 Lá Khác Nhau</b> và lấy lại lá <b>${CARD_INFO[taken]?.vnName || taken}</b> từ Khay Bài Đã Đánh!`;
            syncState();
            setTimeout(botTurnLogic, 3000);
            return;
        }
    }

    if (actionType === "SKIP") {
        G.centerLog = `👟 <b>${player.name}</b> đã dùng <b>Bỏ Lượt</b>!`;
        finishTurnStep();
    }
    else if (actionType === "SUPER_SKIP") {
        G.turnsToTake = 1;
        G.isBeenAttacked = false;
        G.centerLog = `🚀 <b>${player.name}</b> dùng <b>Siêu Bỏ Lượt</b> xóa sạch toàn bộ mọi lượt phải rút!`;
        advanceNextPlayer();
    }
    else if (actionType === "REVERSE") {
        G.direction *= -1;
        G.coneHolder = player.id;
        G.centerLog = `🔄 <b>${player.name}</b> đeo <b>Vòng Cổ Xấu Hổ 📡</b>, Đảo Chiều vòng đánh và kết thúc 1 lượt!`;
        finishTurnStep();
    }
    else if (actionType === "DRAW_BOTTOM") {
        G.centerLog = `⬇️ <b>${player.name}</b> dùng <b>Rút Đáy</b> lấy lá cuối cùng của bộ bài!`;
        executeDraw(player, true);
    }
    else if (actionType === "ATTACK") {
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? G.turnsToTake : 0;
        G.turnsToTake = currentRemaining + 2;
        G.isBeenAttacked = true;
        G.centerLog = `⚡ <b>${player.name}</b> dùng <b>Tấn Công</b>! <b>${finalTargetObj ? finalTargetObj.name : 'Người kế tiếp'}</b> phải gánh <b>${G.turnsToTake} lượt</b>!`;
        advanceNextPlayer();
    }
    else if (actionType === "ATTACK_DEAD") {
        const deadCount = Math.max(1, G.players.filter(x => !x.alive).length);
        const addTurns = 3 * deadCount;
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? G.turnsToTake : 0;
        G.turnsToTake = currentRemaining + addTurns;
        G.isBeenAttacked = true;
        G.centerLog = `👻 <b>${player.name}</b> dùng <b>Tấn Công Vong Hồn</b> (${deadCount} người đã chết = +${addTurns} lượt)! Người kế tiếp phải gánh <b>${G.turnsToTake} lượt</b>!`;
        advanceNextPlayer();
    }
    else if (actionType === "TARGET_ATTACK") {
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? G.turnsToTake : 0;
        G.turnsToTake = currentRemaining + 2;
        G.isBeenAttacked = true;
        G.currentTurn = (finalTargetObj && finalTargetObj.alive) ? finalTargetObj.id : getNextAlivePlayerId(G.currentTurn);
        G.centerLog = `🎯 <b>${player.name}</b> dùng <b>Tấn Công Chỉ Định</b> bắt <b>${G.players[G.currentTurn].name}</b> gánh <b>${G.turnsToTake} lượt</b>!`;
        syncState();
        if (G.players[G.currentTurn].isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "PERSONAL_ATTACK") {
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? (G.turnsToTake - 1) : 0;
        G.turnsToTake = currentRemaining + 3;
        G.isBeenAttacked = true;
        G.centerLog = `🤳 <b>${player.name}</b> dùng <b>Tự Tấn Công 3x</b> (Đi ${G.turnsToTake} lượt liên tiếp)!`;
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "SHUFFLE") {
        shuffleDrawDeck();
        G.centerLog = `🔀 <b>${player.name}</b> đã <b>Xào Bài</b> tung tóe!`;
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "SEE" || actionType === "SEE_5X") {
        const count = actionType === "SEE_5X" ? 5 : 3;
        const topSlice = hostDeck.slice(-count).reverse();
        const topCards = topSlice.map(k => CARD_INFO[k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k].vnName).join(" ➡️ ");

        if (player.isBot) {
            botMemory.knownQueue = topSlice.slice();
            if (topSlice.length > 0) {
                if (topSlice[0].includes("BOMB") || topSlice[0] === "DEVILCAT") {
                    botMemory.knownTopCardIsBomb = true;
                    botMemory.knownSafeTopCards = 0;
                } else {
                    botMemory.knownTopCardIsBomb = false;
                    botMemory.knownSafeTopCards = 1;
                }
            }
        }

        G.centerLog = `🔮 <b>${player.name}</b> vừa nhìn lén ${count} lá đầu của bộ bài!`;
        syncState(!player.isBot ? { playerId: player.id, msg: `🔮 ${count} lá trên cùng (từ trên xuống):\n\n${topCards}` } : null);
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "REVEAL_FUTURE") {
        const topSlice = hostDeck.slice(-3).reverse();
        const topCards = topSlice.map(k => CARD_INFO[k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k].vnName).join(" ➡️ ");
        botMemory.knownQueue = topSlice.slice();
        if (topSlice.length > 0 && (topSlice[0].includes("BOMB") || topSlice[0] === "DEVILCAT")) {
            botMemory.knownTopCardIsBomb = true;
            botMemory.knownSafeTopCards = 0;
        } else if (topSlice.length > 0) {
            botMemory.knownTopCardIsBomb = false;
            botMemory.knownSafeTopCards = 1;
        }
        G.centerLog = `👀 <b>CÔNG KHAI 3 LÁ ĐẦU BỘ BÀI:</b> [ ${topCards} ]`;
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "CLAIRVOYANCE") {
        let dist = -1;
        for (let i = hostDeck.length - 1; i >= 0; i--) {
            if (hostDeck[i].includes("BOMB") || hostDeck[i] === "DEVILCAT") {
                dist = hostDeck.length - i;
                break;
            }
        }
        if (player.isBot) {
            if (dist === 1) {
                botMemory.knownTopCardIsBomb = true;
                botMemory.knownSafeTopCards = 0;
            } else if (dist > 1) {
                botMemory.knownTopCardIsBomb = false;
                botMemory.knownSafeTopCards = dist - 1;
            }
        }
        const msg = dist !== -1 ? `📡 Quả Mèo Nổ gần nhất đang nằm ở vị trí số ${dist} từ trên xuống!` : `📡 Không còn quả Mèo Nổ nào trong bộ bài!`;
        G.centerLog = `📡 <b>${player.name}</b> dùng <b>Thấu Thị Wifi</b> dò tìm vị trí Mèo Nổ!`;
        syncState(!player.isBot ? { playerId: player.id, msg } : null);
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "DIG_DEEPER") {
        if (hostDeck.length <= 1) {
            G.centerLog = `⛏️ Chồng bài chỉ còn 1 lá nên <b>Đào Sâu</b> không có tác dụng!`;
            syncState();
            if (player.isBot) setTimeout(botTurnLogic, 2500);
            return;
        }
        const firstCard = hostDeck.pop();
        const cleanName = CARD_INFO[firstCard === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : firstCard].vnName;
        if (!player.isBot) {
            G.waitingSpecialDecision = {
                type: "DIG_DEEPER",
                playerId: player.id,
                playerName: player.name,
                firstCard: firstCard,
                previewCardKey: firstCard,
                title: `⛏️ ĐÀO SÂU: BẠN VỪA LẬT LÁ ĐẦU TIÊN`,
                desc: `Lá trên cùng là [${cleanName}]. Bạn muốn giữ nó (kết thúc lượt) hay bỏ nó lại lên đỉnh và bắt buộc rút lá thứ 2 bên dưới?`,
                options: [
                    { choice: "KEEP_FIRST", label: `✅ Giữ lá [${cleanName}] vào tay và Kết thúc lượt`, btnClass: "bg-emerald-600 hover:bg-emerald-500" },
                    { choice: "DRAW_SECOND", label: `⛏️ Không lấy! Đặt lại lên đỉnh và rút lá thứ 2 bên dưới`, btnClass: "bg-amber-600 hover:bg-amber-500" }
                ]
            };
            syncState();
            return;
        } else {
            if (firstCard.includes("BOMB") || firstCard === "DEVILCAT") {
                G.centerLog = `⛏️ <b>${player.name}</b> dùng <b>Đào Sâu</b>: Thấy lá đầu nguy hiểm nên đặt lại lên đỉnh và rút lá thứ 2!`;
                executeDraw(player, false, () => {
                    hostDeck.push(firstCard);
                    botMemory.knownTopCardIsBomb = true;
                    botMemory.knownSafeTopCards = 0;
                    botMemory.knownQueue.unshift(firstCard);
                });
            } else {
                player.hand.push(firstCard);
                player.cursed = false;
                G.centerLog = `⛏️ <b>${player.name}</b> dùng <b>Đào Sâu</b>: Giữ lá đầu tiên vào tay và kết thúc lượt!`;
                finishTurnStep();
            }
            return;
        }
    }
    else if (actionType === "RAISING_HECK") {
        if (hostDeck.length === 0) {
            finishTurnStep();
            return;
        }
        const botCard = hostDeck.shift();
        const cleanName = CARD_INFO[botCard === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : botCard].vnName;
        if (!player.isBot) {
            G.waitingSpecialDecision = {
                type: "RAISING_HECK",
                playerId: player.id,
                playerName: player.name,
                bottomCard: botCard,
                previewCardKey: botCard,
                title: `🔥 TRIỆU HỒI ĐỊA NGỤC: LÁ DƯỚI ĐÁY BỘ BÀI`,
                desc: `Lá dưới đáy bộ bài là [${cleanName}]. Chọn lấy vào tay hoặc đặt lên ĐỈNH bộ bài (Dù chọn gì cũng kết thúc lượt của bạn):`,
                options: [
                    { choice: "TAKE_HAND", label: `🤲 Lấy [${cleanName}] vào tay và Kết thúc lượt`, btnClass: "bg-emerald-600 hover:bg-emerald-500" },
                    { choice: "PUT_TOP", label: `🔥 Đặt [${cleanName}] lên ĐỈNH bộ bài bẫy người sau (Kết thúc lượt)`, btnClass: "bg-rose-600 hover:bg-rose-500" }
                ]
            };
            syncState();
            return;
        } else {
            if (botCard.includes("BOMB") || botCard === "DEVILCAT") {
                hostDeck.push(botCard);
                botMemory.knownTopCardIsBomb = true;
                botMemory.knownSafeTopCards = 0;
                botMemory.knownQueue.unshift(botCard);
                G.centerLog = `🔥 <b>${player.name}</b> dùng <b>Triệu Hồi Địa Ngục</b> đặt lá dưới đáy lên ĐỈNH bộ bài và kết thúc lượt!`;
            } else {
                player.hand.push(botCard);
                player.cursed = false;
                G.centerLog = `🔥 <b>${player.name}</b> dùng <b>Triệu Hồi Địa Ngục</b> lấy lá dưới đáy vào tay và kết thúc lượt!`;
            }
            finishTurnStep();
            return;
        }
    }
    else if (actionType === "ARMAGEDDON") {
        const opponent = (finalTargetObj && finalTargetObj.alive) ? finalTargetObj : pickBestTargetForBot(player, false);
        if (!opponent) {
            finishTurnStep();
            return;
        }
        const godcatPlacement = (demandedCardKey === "TARGET") ? "TARGET" : "SELF";

        if (!opponent.isBot) {
            G.waitingSpecialDecision = {
                type: "ARMAGEDDON_CHOICE",
                actorId: player.id,
                playerId: opponent.id,
                playerName: opponent.name,
                godcatPlacement: godcatPlacement,
                previewCardKey: null,
                title: `☄️ NGÀY TẬN THẾ: ${player.name.toUpperCase()} THÁCH ĐẤU BẠN!`,
                desc: `${player.name} đã bí mật đặt 1 lá trước mặt bạn và 1 lá trước mặt họ (1 lá là Thần Mèo Godcat, 1 lá là Quỷ Mèo Nổ Devilcat). Bạn quyết định GIỮ NGUYÊN hay ĐỔI CHỖ 2 lá bài?`,
                options: [
                    { choice: "KEEP", label: `🛡️ GIỮ NGUYÊN lá bài trước mặt bạn`, btnClass: "bg-blue-600 hover:bg-blue-500" },
                    { choice: "SWAP", label: `🔄 ĐỔI CHỖ lấy lá bài trước mặt ${player.name}`, btnClass: "bg-amber-600 hover:bg-amber-500" }
                ]
            };
            G.centerLog = `☄️ <b>${player.name}</b> phát động <b>NGÀY TẬN THẾ</b> với <b>${opponent.name}</b>! Đang chờ <b>${opponent.name}</b> chọn Giữ hoặc Đổi...`;
            syncState();
            return;
        } else {
            const botSwaps = Math.random() < 0.5;
            const godcatOnActorInitial = (godcatPlacement === "SELF");
            const actorGetsGodcat = botSwaps ? !godcatOnActorInitial : godcatOnActorInitial;
            const winnerP = actorGetsGodcat ? player : opponent;
            const loserP = actorGetsGodcat ? opponent : player;

            winnerP.hand.push("GODCAT");
            G.centerLog = `☄️ <b>NGÀY TẬN THẾ!</b> <b>${opponent.name}</b> chọn <b>${botSwaps ? 'ĐỔI CHỖ' : 'GIỮ NGUYÊN'}</b> ➡️ <b>${winnerP.name}</b> nhận <b>✨ Thần Mèo (Godcat)</b>, còn <b>${loserP.name}</b> dính <b>👹 Quỷ Mèo Nổ</b>!`;
            triggerDevilcatExplosion(loserP);
            return;
        }
    }
    else if (["ALTER_3X", "ALTER_5X", "SHARE_FUTURE"].includes(actionType)) {
        const maxC = actionType === "ALTER_5X" ? 5 : 3;
        const count = Math.min(hostDeck.length, maxC);
        const pulled = [];
        for(let i=0; i<count; i++) pulled.push(hostDeck.pop());
        if (!player.isBot && count > 0) {
            G.waitingAlter = { playerId: player.id, cards: pulled, shareWithNext: actionType === "SHARE_FUTURE" };
            syncState();
            return;
        } else {
            // Bot 400 IQ sắp xếp bài cực hiểm theo đúng số lượt phải rút (G.turnsToTake)
            const hasEscape = player.hand.some(k => ["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "REVERSE", "DRAW_BOTTOM"].includes(k));
            const safeCards = pulled.filter(k => !k.includes("BOMB") && k !== "DEVILCAT");
            const bombCards = pulled.filter(k => k.includes("BOMB") || k === "DEVILCAT");

            let arranged = [];
            if (hasEscape && G.turnsToTake === 1 && bombCards.length > 0) {
                // Có bài thoát lượt -> Đặt Bom lên ĐỈNH (cuối mảng push) để lát nữa đánh Skip/Attack giết người kế tiếp!
                arranged = [...safeCards, ...bombCards];
            } else if (G.turnsToTake > 1 && safeCards.length >= G.turnsToTake && bombCards.length > 0) {
                // Đang bị bắt rút N lượt -> Đặt đúng N lá an toàn lên đỉnh để mình rút hết, còn quả Bom nằm ngay dưới cho người kế tiếp!
                const mySafeDraws = safeCards.slice(0, G.turnsToTake);
                const restSafe = safeCards.slice(G.turnsToTake);
                arranged = [...restSafe, ...bombCards, ...mySafeDraws];
            } else {
                // Không có bài thoát -> Nhét hết Bom xuống dưới cùng, để lá an toàn lên đỉnh!
                arranged = [...bombCards, ...safeCards];
            }

            arranged.forEach(c => hostDeck.push(c));
            botMemory.knownQueue = arranged.slice().reverse();
            const topNow = hostDeck[hostDeck.length - 1];
            botMemory.knownTopCardIsBomb = !!(topNow && (topNow.includes("BOMB") || topNow === "DEVILCAT"));
            botMemory.knownSafeTopCards = botMemory.knownTopCardIsBomb ? 0 : safeCards.length;

            G.centerLog = `🪄 <b>${player.name}</b> đã dùng <b>${cardName}</b> tính toán sắp xếp lại đỉnh bộ bài!`;
            syncState();
            if (player.isBot) setTimeout(botTurnLogic, 3000);
        }
    }
    else if (actionType === "SWAP_TOP_BOTTOM") {
        if (hostDeck.length >= 2) {
            const top = hostDeck.pop();
            const bot = hostDeck.shift();
            hostDeck.push(bot);
            hostDeck.unshift(top);
            botMemory.knownTopCardIsBomb = false;
            botMemory.knownSafeTopCards = 0;
            botMemory.knownQueue = [];
        }
        G.centerLog = `🔃 <b>${player.name}</b> đã <b>Tráo Đầu Đuôi</b> lá trên cùng và dưới đáy bộ bài!`;
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "CATOMIC_BOMB") {
        const bombs = hostDeck.filter(k => k === "BOMB" || k === "DEVILCAT");
        hostDeck = hostDeck.filter(k => k !== "BOMB" && k !== "DEVILCAT");
        shuffleDrawDeck();
        bombs.forEach(b => hostDeck.push(b));
        botMemory.knownTopCardIsBomb = bombs.length > 0;
        botMemory.knownSafeTopCards = 0;
        botMemory.knownQueue = bombs.slice().reverse();
        G.centerLog = `☢️ <b>${player.name}</b> kích hoạt <b>BOM NGUYÊN TỬ</b>: Đưa toàn bộ ${bombs.length} quả Mèo Nổ lên đỉnh bộ bài và kết thúc lượt!`;
        finishTurnStep();
    }
    // =========================================================================
    // THU GOM RÁC / GÓP GẠO / CÚNG CÔ HỒN / KẺ ĐÀO MỘ -> CHO NGƯỜI CHƠI TỰ CHỌN BÀI NỘP!
    // =========================================================================
    else if (["GARBAGE_COLLECTION", "POTLUCK", "FEED_DEAD", "GRAVE_ROBBER"].includes(actionType)) {
        const collected = [];
        const pendingHumans = [];
        const orderIds = [];

        let participants = [];
        if (actionType === "GARBAGE_COLLECTION") {
            participants = G.players.filter(pl => pl.alive && pl.hand.length > 0);
        } else if (actionType === "GRAVE_ROBBER") {
            participants = G.players.filter(pl => !pl.alive && pl.hand.length > 0);
        } else if (actionType === "FEED_DEAD") {
            participants = G.players.filter(pl => pl.alive && pl.id !== player.id && pl.hand.length > 0);
        } else if (actionType === "POTLUCK") {
            // Theo chiều vòng đánh bắt đầu từ người đánh
            let curr = player.id;
            for (let step = 0; step < G.players.length; step++) {
                const pl = G.players[curr];
                if (pl.alive && pl.hand.length > 0) {
                    participants.push(pl);
                    orderIds.push(pl.id);
                }
                curr = (curr + G.direction + G.players.length) % G.players.length;
            }
        }

        participants.forEach(pl => {
            if (pl.isBot) {
                const pickIdx = (typeof chooseSmartCardToContribute === "function")
                    ? chooseSmartCardToContribute(pl, actionType)
                    : 0;
                const chosen = pl.hand.splice(pickIdx, 1)[0];
                if (pl.markedCard === chosen) pl.markedCard = null;
                collected.push({ playerId: pl.id, card: chosen });
                checkStreakingBombExplosion(pl);
            } else {
                pendingHumans.push(pl.id);
            }
        });

        let modalTitle = "🗑️ THU GOM RÁC: CHỌN 1 LÁ BÀI BỎ VÀO CHỒNG BÀI!";
        let modalDesc = "Bấm chọn 1 lá bài trên tay bạn để bỏ vào chồng bài rút rồi xào lên (Có thể chọn nộp luôn Mèo Nổ đang giấu!):";
        if (actionType === "POTLUCK") {
            modalTitle = "🍲 GÓP GẠO: CHỌN 1 LÁ BÀI ĐẶT LÊN ĐỈNH BỘ BÀI!";
            modalDesc = "Bấm chọn 1 lá bài trên tay bạn để đặt úp lên ĐỈNH chồng bài rút:";
        } else if (actionType === "FEED_DEAD") {
            const deadT = (finalTargetObj && !finalTargetObj.alive) ? finalTargetObj : G.players.find(x => !x.alive);
            modalTitle = `✋ CÚNG CÔ HỒN: CHỌN 1 LÁ BÀI ĐƯA CHO ${deadT ? deadT.name.toUpperCase() : 'VONG HỒN'}!`;
            modalDesc = "Bấm chọn 1 lá bài trên tay bạn để cống nạp cho người chơi đã chết:";
        } else if (actionType === "GRAVE_ROBBER") {
            modalTitle = "🪦 KẺ ĐÀO MỘ: CHỌN 1 LÁ BÀI NỘP VÀO CHỒNG BÀI!";
            modalDesc = "Bạn đang ở dưới mộ — hãy chọn 1 lá bài trên tay để bỏ vào chồng bài rút:";
        }

        const deadReceiver = (finalTargetObj && !finalTargetObj.alive) ? finalTargetObj : G.players.find(x => !x.alive);
        G.waitingMassContribute = {
            mode: actionType,
            actorId: player.id,
            targetId: deadReceiver ? deadReceiver.id : null,
            title: modalTitle,
            desc: modalDesc,
            pendingPlayerIds: pendingHumans,
            orderPlayerIds: orderIds,
            collectedCards: collected
        };

        finalizeMassContributeIfComplete();
    }
    else if (actionType === "BURY") {
        if (hostDeck.length > 0) {
            const top = hostDeck.pop();
            const cleanName = CARD_INFO[top === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : top].vnName;
            if (!player.isBot) {
                G.waitingInsert = {
                    playerId: player.id, cardKey: top, endTurnAfter: true,
                    title: `🕳️ CHÔN GIẤU: BẠN VỪA RÚT LÁ [${cleanName}]`,
                    desc: "Chọn vị trí để bí mật chôn lá bài này vào chồng bài (Lượt của bạn sẽ kết thúc ngay sau khi chôn):"
                };
                syncState();
                return;
            } else {
                if (top.includes("BOMB") || top === "DEVILCAT") {
                    if (G.turnsToTake <= 1) {
                        hostDeck.push(top);
                        botMemory.knownTopCardIsBomb = true;
                        botMemory.knownSafeTopCards = 0;
                    } else {
                        hostDeck.unshift(top);
                    }
                } else {
                    if (G.turnsToTake > 1) {
                        hostDeck.push(top);
                        botMemory.knownTopCardIsBomb = false;
                        botMemory.knownSafeTopCards = 1;
                    } else {
                        hostDeck.unshift(top);
                    }
                }
                G.centerLog = `🕳️ <b>${player.name}</b> đã dùng <b>Chôn Giấu</b> kiểm tra, cài lại lá bài và kết thúc lượt!`;
            }
        }
        finishTurnStep();
    }
    else if (actionType === "MARK") {
        if (finalTargetObj && finalTargetObj.hand.length > 0) {
            finalTargetObj.markedCard = finalTargetObj.hand[Math.floor(Math.random() * finalTargetObj.hand.length)];
            G.centerLog = `🎯 <b>${player.name}</b> đã <b>Đánh Dấu</b> làm lộ lá <b>${CARD_INFO[finalTargetObj.markedCard].vnName}</b> của <b>${finalTargetObj.name}</b>!`;
        }
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "CURSE_CAT_BUTT") {
        if (finalTargetObj) {
            finalTargetObj.cursed = true;
            shuffleArray(finalTargetObj.hand);
            G.centerLog = `🍑 <b>${player.name}</b> nguyền rủa <b>${finalTargetObj.name}</b> bị <b>Mù Bài (Úp toàn bộ bài trên tay)</b>!`;
        }
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "TOWER_OF_POWER") {
        player.hasCrown = true;
        if (towerStashPool.length > 0) {
            player.crownStash.push(...towerStashPool.splice(0));
        }
        G.centerLog = `👑 <b>${player.name}</b> đội <b>Vương Miện Tháp Quyền Lực (${player.crownStash.length} lá bảo vệ)</b> lên đầu!`;
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "ILL_TAKE_THAT") {
        if (finalTargetObj) {
            finalTargetObj.takeThatFrom = player.id;
            G.centerLog = `🧲 <b>${player.name}</b> gắn bẫy <b>Của Tao Nhé</b> lên <b>${finalTargetObj.name}</b>!`;
        }
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "BARKING_KITTEN") {
        let holder = G.players.find(x => x.alive && x.id !== player.id && (x.hand.includes("BARKING_KITTEN") || x.barkingFaceUp));
        if (!holder && player.hand.includes("BARKING_KITTEN")) {
            player.hand.splice(player.hand.indexOf("BARKING_KITTEN"), 1);
            recordPlayedCardToDiscard("BARKING_KITTEN", 1);
            holder = pickBestTargetForBot(player, false);
        }

        if (holder) {
            if (holder.hand.includes("BARKING_KITTEN")) {
                holder.hand.splice(holder.hand.indexOf("BARKING_KITTEN"), 1);
                recordPlayedCardToDiscard("BARKING_KITTEN", 1);
            }
            holder.barkingFaceUp = false;
            player.barkingFaceUp = false;

            G.fxTrigger = { id: nextId(), actionType: "BARKING_KITTEN", cardKey: "BARKING_KITTEN", actorId: player.id, targetId: holder.id };
            G.boomTriggerCount++;

            let dIdx = holder.hand.indexOf("DEFUSE");
            if (dIdx === -1) dIdx = holder.hand.indexOf("ZOMBIE_KITTEN");
            if (dIdx === -1) dIdx = holder.hand.indexOf("GODCAT");

            if (dIdx !== -1) {
                const usedDef = holder.hand.splice(dIdx, 1)[0];
                recordPlayedCardToDiscard(usedDef, 1);
                botMemory.defusesUsedCount[holder.id] = (botMemory.defusesUsedCount[holder.id] || 0) + 1;
                G.centerLog = `🐶💥 <b>MÈO SỦA KÍCH NỔ!</b> <b>${holder.name}</b> giữ lá Mèo Sủa còn lại nên bị phát nổ và mất 1 lá <b>${CARD_INFO[usedDef].vnName}</b>!`;
            } else {
                handlePlayerDeathCleanup(holder);
                G.centerLog = `🐶💥 <b>MÈO SỦA KÍCH NỔ!</b> <b>${holder.name}</b> giữ lá Mèo Sủa còn lại nhưng không có Gỡ Bom và đã nổ banh xác!`;
                if (checkWinCondition()) return;
            }
        } else {
            player.barkingFaceUp = true;
            G.centerLog = `🐶 <b>${player.name}</b> đặt ngửa <b>Mèo Sủa (Woof!)</b> trước mặt! Chưa ai cầm lá Mèo Sủa thứ 2 (Ai đánh lá thứ 2 ra sau sẽ làm ${player.name} nổ!).`;
        }
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "THREE_OF_A_KIND") {
        const dName = CARD_INFO[demandedCardKey]?.vnName || demandedCardKey;
        if (finalTargetObj) {
            if (finalTargetObj.hasCrown && finalTargetObj.crownStash.length > 0) {
                const stolen = finalTargetObj.crownStash.pop();
                player.hand.push(stolen);
                G.centerLog = `👑 <b>${finalTargetObj.name}</b> có <b>Tháp Quyền Lực</b> đỡ đòn nên <b>${player.name}</b> chỉ lấy được 1 lá trong Vương Miện!`;
            } else {
                const foundIdx = finalTargetObj.hand.indexOf(demandedCardKey);
                if (foundIdx !== -1) {
                    const stolen = finalTargetObj.hand.splice(foundIdx, 1)[0];
                    if (finalTargetObj.markedCard === stolen) finalTargetObj.markedCard = null;
                    player.hand.push(stolen);
                    G.centerLog = `👑 <b>ĐÁNH BỘ BA TRÚNG PHÓC!</b> <b>${player.name}</b> đã chỉ định và lột sạch lá <b>${dName}</b> từ tay <b>${finalTargetObj.name}</b>!`;
                    if (checkStreakingBombExplosion(finalTargetObj)) return;
                    if (handleStolenBombIntoHand(player, stolen)) return;
                } else {
                    G.centerLog = `💨 <b>ĐÁNH BỘ BA HỤT!</b> <b>${player.name}</b> đòi lá <b>${dName}</b> nhưng trên tay <b>${finalTargetObj.name}</b> không có lá này!`;
                }
            }
        }
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "PAIR") {
        if (finalTargetObj) {
            if (finalTargetObj.hasCrown && finalTargetObj.crownStash.length > 0) {
                const stolen = finalTargetObj.crownStash.pop();
                player.hand.push(stolen);
                G.centerLog = `👑 <b>${finalTargetObj.name}</b> có <b>Tháp Quyền Lực</b> bảo vệ nên <b>${player.name}</b> chỉ lấy được 1 lá trong Vương Miện!`;
            } else if (finalTargetObj.hand.length > 0) {
                if (!player.isBot) {
                    shuffleArray(finalTargetObj.hand);
                    G.waitingStealPick = {
                        stealerId: player.id,
                        stealerName: player.name,
                        victimId: finalTargetObj.id,
                        victimName: finalTargetObj.name
                    };
                    G.centerLog = `🐾 <b>${finalTargetObj.name}</b> đang xòe bài úp ra cho <b>${player.name}</b> chọn 1 lá!`;
                    syncState();
                    return;
                } else {
                    const sIdx = Math.floor(Math.random() * finalTargetObj.hand.length);
                    const stolen = finalTargetObj.hand.splice(sIdx, 1)[0];
                    if (finalTargetObj.markedCard === stolen) finalTargetObj.markedCard = null;
                    player.hand.push(stolen);
                    G.centerLog = `🐾 <b>${player.name}</b> đánh đôi cướp ngẫu nhiên 1 lá bài từ tay <b>${finalTargetObj.name}</b>!`;
                    if (checkStreakingBombExplosion(finalTargetObj)) return;
                    if (handleStolenBombIntoHand(player, stolen)) return;
                }
            }
        }
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "FAVOR") {
        if (finalTargetObj) {
            if (finalTargetObj.hasCrown && finalTargetObj.crownStash.length > 0) {
                const stolen = finalTargetObj.crownStash.pop();
                player.hand.push(stolen);
                G.centerLog = `👑 <b>${finalTargetObj.name}</b> có <b>Tháp Quyền Lực</b> nên đưa 1 lá từ Vương Miện cho <b>${player.name}</b>!`;
            } else if (finalTargetObj.hand.length > 0) {
                if (!finalTargetObj.isBot) {
                    G.waitingFavor = {
                        requesterId: player.id,
                        requesterName: player.name,
                        victimId: finalTargetObj.id,
                        victimName: finalTargetObj.name
                    };
                    G.centerLog = `🥺 <b>${player.name}</b> dùng <b>Xin Xỏ</b>! Đang chờ <b>${finalTargetObj.name}</b> tự chọn 1 lá bài để đưa...`;
                    syncState();
                    return;
                } else {
                    const sIdx = (typeof chooseSmartCardToContribute === "function")
                        ? chooseSmartCardToContribute(finalTargetObj, "FAVOR")
                        : 0;
                    const stolen = finalTargetObj.hand.splice(sIdx, 1)[0];
                    if (finalTargetObj.markedCard === stolen) finalTargetObj.markedCard = null;
                    player.hand.push(stolen);
                    G.centerLog = `🥺 <b>${finalTargetObj.name}</b> đã chọn 1 lá bài trên tay và đưa cho <b>${player.name}</b>!`;
                    if (checkStreakingBombExplosion(finalTargetObj)) return;
                    if (handleStolenBombIntoHand(player, stolen)) return;
                }
            }
        }
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else {
        G.centerLog = `✨ <b>${player.name}</b> vừa đánh lá <b>${cardName}</b>!`;
        syncState();
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
}

// ==================== RÚT BÀI ====================
function executeDraw(p, fromBottom = false, afterPopCallback = null) {
    ensureDeckHasEnoughBombs();

    if (typeof botRecordPlayerAction === "function") {
        botRecordPlayerAction(p, "DRAW");
    }

    if (p.isBot && !p.customAIChatUsed) {
        p.chat = generateSmartContextualChat(p, "DRAW", null, false);
    }
    p.customAIChatUsed = false;

    if (!fromBottom) {
        if (botMemory.knownSafeTopCards > 0) botMemory.knownSafeTopCards--;
        if (botMemory.knownQueue.length > 0) botMemory.knownQueue.shift();
        botMemory.knownTopCardIsBomb = false;
    }

    let drawn = fromBottom ? hostDeck.shift() : hostDeck.pop();
    if (typeof afterPopCallback === "function") {
        afterPopCallback();
    }

    let receiver = p;
    if (p.takeThatFrom !== null && G.players[p.takeThatFrom] && G.players[p.takeThatFrom].alive) {
        receiver = G.players[p.takeThatFrom];
        p.takeThatFrom = null;
        G.centerLog = `🧲 Do dính bẫy <b>Của Tao Nhé</b>, lá bài <b>${p.name}</b> vừa rút đã bay thẳng sang cho <b>${receiver.name}</b>!`;
    } else {
        p.takeThatFrom = null;
    }

    const cleanDrawnKey = drawn === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : drawn;
    G.drawAnimTrigger = { id: nextId(), playerId: receiver.id, cardKey: cleanDrawnKey, fromBottom };

    if (drawn === "IMPLODING_BOMB") {
        G.lastPlayedCard = "IMPLODING_BOMB";
        G.boomTriggerCount++;
        if (!receiver.isBot) {
            G.waitingInsert = {
                playerId: receiver.id, cardKey: "IMPLODING_BOMB_FACEUP", endTurnAfter: true,
                title: "🕳️ RÚT TRÚNG MÈO NỔ XÁM (LẦN 1)!",
                desc: "Bạn thoát chết lần này! Chọn vị trí để nhét nó lại ở trạng thái LẬT NGỬA (Ai rút trúng lần sau sẽ chết ngay!):"
            };
            syncState();
            return;
        } else {
            chooseSmartBombInsertPosition(receiver, "IMPLODING_BOMB_FACEUP");
            G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
            G.centerLog = `🕳️ <b>${receiver.name}</b> rút trúng <b>Mèo Nổ Xám</b> lần 1 và đã cài lại ở trạng thái <b>LẬT NGỬA</b>!`;
            finishTurnStep();
            return;
        }
    }
    if (drawn === "IMPLODING_BOMB_FACEUP") {
        G.lastPlayedCard = "IMPLODING_BOMB";
        G.boomTriggerCount++;
        handlePlayerDeathCleanup(receiver);
        p.cursed = false;
        G.centerLog = `🕳️💥 BÙM! <b>${receiver.name}</b> rút trúng <b>MÈO NỔ XÁM ĐANG LẬT NGỬA</b> (Không thể dùng Gỡ Bom) và bay màu!`;

        if (checkWinCondition()) return;

        if (receiver.id === G.currentTurn) {
            G.turnsToTake = 1; G.isBeenAttacked = false;
            syncState();
            setTimeout(advanceNextPlayer, 2600);
        } else {
            finishTurnStep();
        }
        return;
    }

    if (drawn === "BOMB" || drawn === "DEVILCAT") {
        if (receiver.hand.includes("STREAKING_KITTEN") && !receiver.hand.includes("BOMB") && !receiver.hand.includes("DEVILCAT")) {
            receiver.hand.push(drawn);
            receiver.cursed = false;
            p.cursed = false;
            G.centerLog = `🎴 <b>${receiver.name}</b> đã rút 1 lá bài an toàn (Nhờ <b>🏃 Mèo Chạy Rông</b> âm thầm giấu quả Mèo Nổ trên tay!).`;
            finishTurnStep();
            return;
        }
        p.cursed = false;
        triggerBombOnPlayer(receiver, drawn, true);
        return;
    }

    receiver.hand.push(drawn);
    p.cursed = false;
    if (receiver.id === p.id) {
        G.centerLog = `🎴 <b>${p.name}</b> đã rút 1 lá bài an toàn.`;
    }
    finishTurnStep();
}

function triggerBombOnPlayer(p, bombKey = "BOMB", endTurnAfterDefuse = true) {
    G.lastPlayedCard = bombKey;
    G.boomTriggerCount++;
    let dIdx = p.hand.indexOf("DEFUSE");
    let usedZombie = false;
    if (dIdx === -1) {
        dIdx = p.hand.indexOf("ZOMBIE_KITTEN");
        if (dIdx !== -1) usedZombie = true;
    }
    if (dIdx === -1) {
        dIdx = p.hand.indexOf("GODCAT");
    }

    if (dIdx !== -1) {
        const usedCardKey = p.hand.splice(dIdx, 1)[0];
        p.cursed = false;
        recordPlayedCardToDiscard(usedCardKey, 1);
        botMemory.defusesUsedCount[p.id] = (botMemory.defusesUsedCount[p.id] || 0) + 1;

        let revivedText = "";
        if (usedZombie) {
            const deadPlayers = G.players.filter(x => !x.alive);
            if (deadPlayers.length > 0) {
                const revived = deadPlayers[0];
                revived.alive = true;
                revived.cursed = false;
                revived.takeThatFrom = null;
                revived.chat = "Đội mồ sống dậy báo thù đây! 🧟";
                revivedText = ` và <b>HỒI SINH ${revived.name}</b> sống lại`;
                hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, "BOMB");
            }
        }

        if (!p.isBot) {
            G.waitingInsert = {
                playerId: p.id, cardKey: bombKey, endTurnAfter: endTurnAfterDefuse,
                title: usedZombie ? `🧟 ĐÃ DÙNG MÈO ZOMBIE GỠ BOM${revivedText.toUpperCase()}!` : `🛡️ ĐÃ DÙNG ${CARD_INFO[usedCardKey].vnName} GỠ BOM!`,
                desc: "Bạn muốn lén giấu lại quả Mèo Nổ này vào đâu trong chồng bài?"
            };
            G.centerLog = `💣 <b>${p.name}</b> trúng MÈO NỔ nhưng đã dùng <b>${CARD_INFO[usedCardKey].vnName}</b>${revivedText}!`;
            syncState();
            return;
        } else {
            chooseSmartBombInsertPosition(p, bombKey);
            G.centerLog = `💣 <b>${p.name}</b> trúng MÈO NỔ nhưng đã dùng <b>${CARD_INFO[usedCardKey].vnName}</b>${revivedText}!`;
            if (endTurnAfterDefuse) {
                finishTurnStep();
            } else {
                syncState();
                if (G.players[G.currentTurn].isBot) setTimeout(botTurnLogic, 2500);
            }
        }
    } else {
        if (p.isBot) p.chat = "Tạm biệt Khoa và Chuyên... Bùm! 💀";
        handlePlayerDeathCleanup(p);
        G.centerLog = `💥 BÙM! <b>${p.name}</b> trúng MÈO NỔ và đã bay màu!`;

        if (checkWinCondition()) return;

        if (p.id === G.currentTurn || endTurnAfterDefuse) {
            G.turnsToTake = 1; G.isBeenAttacked = false;
            syncState();
            setTimeout(advanceNextPlayer, 2600);
        } else {
            syncState();
            if (G.players[G.currentTurn].isBot) setTimeout(botTurnLogic, 2600);
        }
    }
}

function checkWinCondition() {
    const alive = G.players.filter(x => x.alive);
    if (alive.length === 1) {
        G.winner = { name: alive[0].name, avatar: alive[0].avatar };
        G.centerLog = `🎉 CHÚC MỪNG <b>${alive[0].name}</b> ĐÃ CHIẾN THẮNG CUỐI CÙNG! 🎉`;
        syncState();
        return true;
    }
    return false;
}

function finishTurnStep() {
    if (checkWinCondition()) return;
    if (!G.players[G.currentTurn].alive) {
        G.turnsToTake = 1;
        G.isBeenAttacked = false;
        advanceNextPlayer();
        return;
    }
    G.turnsToTake--;
    if (G.turnsToTake <= 0) {
        G.turnsToTake = 1;
        G.isBeenAttacked = false;
        advanceNextPlayer();
    } else {
        syncState();
        if (G.players[G.currentTurn].isBot) setTimeout(botTurnLogic, 3000);
    }
}

function getNextAlivePlayerId(fromTurn) {
    let idx = fromTurn;
    let safety = 0;
    do {
        idx = (idx + G.direction + G.players.length) % G.players.length;
        safety++;
    } while (!G.players[idx].alive && safety <= G.players.length);
    return idx;
}

function advanceNextPlayer() {
    if (checkWinCondition()) return;
    G.currentTurn = getNextAlivePlayerId(G.currentTurn);
    syncState();
    if (G.players[G.currentTurn].isBot) setTimeout(botTurnLogic, 3000);
}