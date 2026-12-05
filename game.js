// ==================== LOGIC GAME CHUẨN 100% THEO 5 BỘ LUẬT GỐC PDF + SẢNH 1-50 NGƯỜI + SANDBOX GOD-MODE ====================
let roomWs = null, wsPingTimer = null, wsReconnectTimer = null, wsZombieTimer = null;
let wsExplicitClosed = false, wsWantHost = false, wsReconnectAttempts = 0;
let wsLastMessageAt = 0, wsPingSentAt = 0, wsRttMs = 0, wsCurrentRoomCode = "", wsMissedPongs = 0, wsConnectStartedAt = 0;
let outboundCmdSeq = 0;
let pendingOutboundCommands = [];
let processedCmdIds = new Set();
let processedCmdQueue = [];
let lastSentHostSecretsSig = "";
let hostSyncCount = 0;
let localNopeTicker = null;
let localEmergencyTicker = null;
let oppTimerTicker = null;
let myPlayerId = 0, isHost = true, gameStarted = false;
let lastStateSeqReceived = -1;
let currentMatchEpoch = 0;

let lastRenderedHandSignature = "";
let lastOppSignature = "";
let lastRailTurnId = null;
let lastOppAnimTurnId = null;
let lastOppAnimTableKey = "";
let oppAnimCleanupTimer = null;
let currentRosterFilter = "order";
let spectatePovPlayerId = null;
let spectatePovTableId = "";
let rosterWindowGeo = null;
let lastDiscardSignature = "";
let lastPingIdSeen = 0;
let lastDismissedShareFutureId = 0;
let lastDismissedPrivatePeekId = 0;
let activeLocalShareFutureSnapshot = null;
let activeLocalPrivatePeekSnapshot = null;
let lastVictimAlertIdSeen = 0;
let mobileChatOpen = false;
let appConfirmCallback = null;
let sandboxAutoEntering = false;

let localActionLockUntil = 0;
let stealPickSubmitted = false;
let skipNopeVotes = new Set();
let isResolvingPendingAction = false;
let lastNopeAutoNudgeAnimId = 0;
let nopeZeroStuckSinceMs = 0;

const AVATAR_CHOICES = ["😺", "😎", "👧", "🦊", "🦁", "🐼", "😼", "🐰", "🐶", "🤖", "👑", "💀"];

function svgToDataUri(svgStr) {
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svgStr.trim())}`;
}

const ARENA_THEMES = [
    {
        id: "tavern_wood",
        name: "Bàn Gỗ Đèn Lồng",
        shortName: "Gỗ Đèn Lồng",
        image: "/assets/arenas/arena_tavern_wood.jpg",
        previewBg: "linear-gradient(135deg, #6e4526, #362013)",
        fallbackSvg: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#4f311b"/><path d="M0 18h160M0 36h160M0 54h160M0 72h160" stroke="#2a170b" stroke-width="2" opacity="0.6"/><circle cx="28" cy="24" r="14" fill="#f5b942" opacity="0.35"/><circle cx="132" cy="24" r="14" fill="#f5b942" opacity="0.35"/><rect x="52" y="24" width="56" height="42" rx="6" fill="#6b4122" stroke="#2a170b" stroke-width="2.5"/></svg>`)
    },
    {
        id: "royal_felt",
        name: "Casino Xanh Ngọc",
        shortName: "Casino Xanh",
        image: "/assets/arenas/arena_royal_felt.jpg",
        previewBg: "linear-gradient(135deg, #1b6b42, #0d3a23)",
        fallbackSvg: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#145836"/><rect x="8" y="8" width="144" height="74" rx="14" fill="none" stroke="#f2c45a" stroke-width="2.5" opacity="0.8"/><ellipse cx="80" cy="45" rx="46" ry="24" fill="#1c7246" stroke="#f2c45a" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.85"/><path d="M80 31l7 14-7 14-7-14z" fill="#f2c45a" opacity="0.7"/></svg>`)
    },
    {
        id: "sakura_dojo",
        name: "Sân Hoa Anh Đào",
        shortName: "Anh Đào",
        image: "/assets/arenas/arena_sakura_dojo.jpg",
        previewBg: "linear-gradient(135deg, #e5c998, #c89a64)",
        fallbackSvg: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#d9b984"/><path d="M0 30h160M0 60h160M53 0v90M107 0v90" stroke="#8a6235" stroke-width="2" opacity="0.45"/><circle cx="32" cy="22" r="9" fill="#f7a8b8"/><circle cx="44" cy="28" r="6" fill="#fbc4cf"/><circle cx="128" cy="64" r="9" fill="#f7a8b8"/><circle cx="116" cy="56" r="5" fill="#fbc4cf"/><circle cx="80" cy="45" r="14" fill="none" stroke="#c93e31" stroke-width="2.5" opacity="0.65"/></svg>`)
    },
    {
        id: "pirate_deck",
        name: "Boong Tàu Hải Tặc",
        shortName: "Hải Tặc",
        image: "/assets/arenas/arena_pirate_deck.jpg",
        previewBg: "linear-gradient(135deg, #9a6032, #4d2e18)",
        fallbackSvg: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#774824"/><path d="M0 15h160M0 30h160M0 45h160M0 60h160M0 75h160" stroke="#361e0c" stroke-width="2" opacity="0.6"/><circle cx="80" cy="45" r="22" fill="none" stroke="#f0c869" stroke-width="2.5" opacity="0.8"/><path d="M80 18v54M53 45h54M64 29l32 32M96 29L64 61" stroke="#f0c869" stroke-width="1.8" opacity="0.7"/><circle cx="80" cy="45" r="5" fill="#f0c869"/></svg>`)
    },
    {
        id: "starlight_velvet",
        name: "Đấu Trường Đêm Trăng",
        shortName: "Đêm Trăng",
        image: "/assets/arenas/arena_starlight_velvet.jpg",
        previewBg: "linear-gradient(135deg, #16244d, #0a1026)",
        fallbackSvg: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#131e42"/><circle cx="80" cy="45" r="26" fill="none" stroke="#8cb6ff" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.6"/><path d="M124 22a13 13 0 1 0 0 26 10 10 0 1 1 0-26z" fill="#ffe184"/><circle cx="30" cy="24" r="2" fill="#fff5cc"/><circle cx="48" cy="64" r="2.2" fill="#fff5cc"/><circle cx="110" cy="68" r="1.8" fill="#a7c8ff"/><circle cx="62" cy="20" r="1.6" fill="#a7c8ff"/><circle cx="24" cy="52" r="1.5" fill="#fff5cc"/></svg>`)
    },
    {
        id: "classic_wood",
        name: "Gỗ Cổ Điển (Nhẹ)",
        shortName: "Gỗ Nhẹ",
        image: "",
        previewBg: "repeating-linear-gradient(180deg, #4b3426 0px, #4b3426 14px, #2b1c14 14px, #2b1c14 16px)",
        fallbackSvg: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#462f20"/><path d="M0 18h160M0 36h160M0 54h160M0 72h160" stroke="#24160e" stroke-width="2.5"/><path d="M40 0v18M112 18v18M64 36v18M124 54v18M48 72v18" stroke="#24160e" stroke-width="1.8" opacity="0.7"/><rect x="10" y="10" width="140" height="70" rx="8" fill="none" stroke="#d9a85b" stroke-width="2" opacity="0.65"/><circle cx="18" cy="18" r="2.5" fill="#e5ba6b"/><circle cx="142" cy="18" r="2.5" fill="#e5ba6b"/><circle cx="18" cy="72" r="2.5" fill="#e5ba6b"/><circle cx="142" cy="72" r="2.5" fill="#e5ba6b"/><rect x="64" y="30" width="32" height="30" rx="4" fill="#5e3e29" stroke="#d9a85b" stroke-width="1.6" opacity="0.85"/></svg>`)
    }
];

let currentArenaThemeId = "tavern_wood";
try {
    const savedTheme = localStorage.getItem("meono_arena_theme_v1");
    if (savedTheme && ARENA_THEMES.some(t => t.id === savedTheme)) {
        currentArenaThemeId = savedTheme;
    }
} catch (e) {}

function applyArenaTheme(themeId, persist = true) {
    const theme = ARENA_THEMES.find(t => t.id === themeId) || ARENA_THEMES[0];
    currentArenaThemeId = theme.id;
    if (persist) {
        try { localStorage.setItem("meono_arena_theme_v1", theme.id); } catch (e) {}
    }

    const layers = [
        document.getElementById("arena-bg-layer"),
        document.getElementById("lobby-bg-layer")
    ];
    layers.forEach(layer => {
        if (!layer) return;
        layer.dataset.arenaTheme = theme.id;
        if (theme.image) {
            layer.style.backgroundImage = `url('${theme.image}')`;
            layer.classList.add("has-bg-image");
        } else {
            layer.style.backgroundImage = "none";
            layer.classList.remove("has-bg-image");
        }
    });

    const activeLabel = document.getElementById("arena-theme-active-label");
    if (activeLabel) activeLabel.textContent = theme.name;

    renderArenaThemePickers();
}

function renderArenaThemeThumbContent(t) {
    if (t.image) {
        return `<img src="${t.image}" alt="${t.name}" loading="eager" decoding="async" class="arena-theme-thumb-img" onerror="this.src='${t.fallbackSvg}'; this.onerror=null;" />`;
    }
    return `<img src="${t.fallbackSvg}" alt="${t.name}" decoding="async" class="arena-theme-thumb-img" />`;
}

function renderArenaThemePickers() {
    const lobbyGrid = document.getElementById("arena-theme-grid-lobby");
    if (lobbyGrid) {
        lobbyGrid.innerHTML = ARENA_THEMES.map(t => {
            const active = t.id === currentArenaThemeId;
            return `
                <button type="button" onclick="selectArenaTheme('${t.id}')" class="arena-theme-card ${active ? "is-active" : ""}">
                    <div class="arena-theme-thumb" style="background-image: url('${t.fallbackSvg}'); background-size: cover;">
                        ${renderArenaThemeThumbContent(t)}
                    </div>
                    <div class="px-2.5 py-2 flex items-center justify-between gap-1 bg-[#f5e7cb]">
                        <span class="font-display text-xs sm:text-sm font-extrabold text-[#1a120d] truncate">${t.name}</span>
                        ${active ? `<span class="text-xs font-extrabold text-[#c93e31] shrink-0">✔</span>` : ""}
                    </div>
                </button>
            `;
        }).join("");
    }

    const menuGrid = document.getElementById("arena-theme-grid-menu");
    if (menuGrid) {
        menuGrid.innerHTML = ARENA_THEMES.map(t => {
            const active = t.id === currentArenaThemeId;
            return `
                <button type="button" onclick="selectArenaTheme('${t.id}')" title="${t.name}" class="arena-theme-mini-btn ${active ? "is-active" : ""}">
                    <div class="w-full h-11 overflow-hidden" style="background-image: url('${t.fallbackSvg}'); background-size: cover;">
                        ${renderArenaThemeThumbContent(t)}
                    </div>
                    <div class="px-1.5 py-1 bg-[#f5e7cb] text-[11px] font-extrabold text-[#1a120d] truncate text-center leading-tight">${t.shortName}</div>
                </button>
            `;
        }).join("");
    }
}

window.selectArenaTheme = function(themeId) {
    applyArenaTheme(themeId, true);
    if (typeof SoundFX !== "undefined" && typeof SoundFX.cardSnap === "function") {
        try { SoundFX.cardSnap(); } catch (_) {}
    }
};
window.renderArenaThemePickers = renderArenaThemePickers;

function setArenaVisible(visible) {
    const lobbyEl = document.getElementById("lobby-screen");
    const arenaEl = document.getElementById("pixi-arena");
    const chatBubble = document.getElementById("mobile-chat-bubble");
    const chatDock = document.getElementById("table-chat-dock");

    if (visible) {
        if (lobbyEl) {
            lobbyEl.classList.add("hidden");
            lobbyEl.setAttribute("aria-hidden", "true");
            lobbyEl.inert = true;
        }
        if (arenaEl) {
            arenaEl.classList.remove("hidden");
            arenaEl.classList.add("flex");
            arenaEl.removeAttribute("aria-hidden");
            arenaEl.inert = false;
        }
        if (chatBubble) chatBubble.classList.remove("hidden");
        if (chatDock) chatDock.classList.remove("hidden");
        requestAnimationFrame(() => {
            if (typeof ArenaRenderer !== "undefined" && ArenaRenderer.app && ArenaRenderer.app.renderer) {
                try { ArenaRenderer.app.resize(); } catch (_) {}
            }
            if (typeof relayoutHandCardsInPlace === "function") {
                relayoutHandCardsInPlace();
            }
            if (typeof syncMobileChatBubblePosition === "function") {
                syncMobileChatBubblePosition(true);
            }
        });
    } else {
        if (typeof closeTopPopovers === "function") {
            try { closeTopPopovers(); } catch (_) {}
        }
        if (arenaEl) {
            arenaEl.classList.add("hidden");
            arenaEl.classList.remove("flex");
            arenaEl.setAttribute("aria-hidden", "true");
            arenaEl.inert = true;
        }
        if (lobbyEl) {
            lobbyEl.classList.remove("hidden");
            lobbyEl.removeAttribute("aria-hidden");
            lobbyEl.inert = false;
        }
        if (chatBubble) chatBubble.classList.add("hidden");
        if (chatDock) chatDock.classList.add("hidden");
        if (oppTimerTicker) {
            clearInterval(oppTimerTicker);
            oppTimerTicker = null;
        }
        spectatePovPlayerId = null;
        spectatePovTableId = "";
        if (typeof closePlayersRosterModal === "function") {
            closePlayersRosterModal();
        }
        if (typeof VoiceChat !== "undefined") {
            VoiceChat.syncDom();
        }
    }
    updateTournamentMenuVisibility();
}
window.setArenaVisible = setArenaVisible;

function updateTournamentMenuVisibility() {
    const restartBtn = document.getElementById("menu-restart-btn");
    const inTournamentMode = Boolean(
        (typeof G !== "undefined" && G && G.isTournament) ||
        (window.TournamentClient && typeof window.TournamentClient.isActive === "function" && window.TournamentClient.isActive() && !(typeof window.TournamentClient.isInWarmup === "function" && window.TournamentClient.isInWarmup()))
    );
    if (restartBtn) {
        restartBtn.classList.toggle("hidden", inTournamentMode);
    }
}
window.updateTournamentMenuVisibility = updateTournamentMenuVisibility;

function sanitizeSafeTextField(str, maxLen, fallback) {
    const cleaned = String(str ?? "")
        .replace(/[<>"'&\x00-\x1f\x7f]/g, "")
        .trim()
        .slice(0, maxLen);
    return cleaned || fallback;
}

function getOrCreatePersistentClientToken() {
    try {
        const saved = localStorage.getItem("meono_client_token_v1");
        if (saved && saved.startsWith("cli-") && saved.length >= 16) {
            return saved;
        }
    } catch (e) {}
    let randHex = "";
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
        const bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        randHex = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
    } else {
        randHex = Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    }
    const fresh = "cli-" + randHex;
    try { localStorage.setItem("meono_client_token_v1", fresh); } catch (e) {}
    return fresh;
}
const myClientToken = getOrCreatePersistentClientToken();
let myRoomSessionSecret = "";
function getStoredRoomSessionSecret(roomCode) {
    if (!roomCode) return "";
    if (myRoomSessionSecret && wsCurrentRoomCode === roomCode) return myRoomSessionSecret;
    try {
        const fromSession = sessionStorage.getItem(`meono_room_secret_${roomCode}`);
        if (fromSession) return fromSession;
    } catch (e) {}
    try {
        return localStorage.getItem(`meono_room_secret_${roomCode}`) || "";
    } catch (e) { return ""; }
}
function storeRoomSessionSecret(roomCode, secret) {
    if (!roomCode || !secret) return;
    myRoomSessionSecret = secret;
    try {
        sessionStorage.setItem(`meono_room_secret_${roomCode}`, secret);
    } catch (e) {}
    try {
        localStorage.setItem(`meono_room_secret_${roomCode}`, secret);
    } catch (e) {}
}

let myProfile = { name: "Người chơi", avatar: "😺" };
let lastRoomConnectAttemptAt = 0;
let lobbyConnected = false;
let lobbyJoinRetryTimer = null;
let lobbyNoticeTimer = null;
let hasReceivedLobbyFromHost = false;
let sandboxDrawerOpen = true;
let sandboxSelectedDeckPos = 1;
let chatCollapsed = true;
let chatUnreadCount = 0;
let chatHistory = [];
let savedRejoinRoomCode = "";

try {
    const saved = localStorage.getItem("meono_player_profile_v1");
    if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.name === "string" && parsed.name.trim()) {
            const cleanName = sanitizeSafeTextField(parsed.name, 16, "Người chơi");
            if (cleanName !== "Khoa" && cleanName !== "Chuyên") {
                myProfile.name = cleanName;
            }
        }
        if (parsed && typeof parsed.avatar === "string" && parsed.avatar) {
            myProfile.avatar = sanitizeSafeTextField(parsed.avatar, 8, "😺");
        }
    }
} catch (e) {}

function saveActiveRoomSession(code) {
    if (!code || (G && G.isSandboxMode)) return;
    try {
        localStorage.setItem("meono_last_room_v1", JSON.stringify({
            code: String(code).trim(),
            name: myProfile.name,
            avatar: myProfile.avatar,
            savedAt: Date.now()
        }));
    } catch (e) {}
}

function clearActiveRoomSession() {
    const codeToClear = savedRejoinRoomCode || wsCurrentRoomCode || (G && G.room && G.room.code) || "";
    savedRejoinRoomCode = "";
    myRoomSessionSecret = "";
    try {
        if (codeToClear) {
            sessionStorage.removeItem(`meono_room_secret_${codeToClear}`);
            localStorage.removeItem(`meono_room_secret_${codeToClear}`);
        }
        localStorage.removeItem("meono_last_room_v1");
    } catch (e) {}
    const banner = document.getElementById("rejoin-room-banner");
    if (banner) banner.classList.add("hidden");
}

let conn = {
    open: false,
    sendRaw: function(obj) {
        if (G && G.isSandboxMode) return;
        if (!roomWs || roomWs.readyState !== WebSocket.OPEN) return;
        try {
            roomWs.send(JSON.stringify(obj));
        } catch (e) {}
    },
    send: function(data) {
        if (G && G.isSandboxMode) return;
        if (this.open && roomWs && roomWs.readyState === WebSocket.OPEN) {
            try {
                roomWs.send(JSON.stringify({ type: "RELAY", payload: data }));
                return;
            } catch (e) {}
        }
        // Buffer client gameplay commands while socket is briefly reconnecting so clicks are NEVER lost
        if (data && data.cmd && !isHost && (lobbyConnected || gameStarted)) {
            if (pendingOutboundCommands.length >= 8) pendingOutboundCommands.shift();
            pendingOutboundCommands.push({ data, queuedAt: Date.now() });
        }
    }
};

function flushPendingOutboundCommands() {
    if (!conn.open || !roomWs || roomWs.readyState !== WebSocket.OPEN || pendingOutboundCommands.length === 0) return;
    const now = Date.now();
    const batch = pendingOutboundCommands.splice(0, pendingOutboundCommands.length);
    for (const item of batch) {
        if (now - item.queuedAt <= 4500) {
            conn.send(item.data);
        }
    }
}

function broadcastBotThinking(playerId, thinking) {
    if (!G || G.isSandboxMode) {
        renderUI();
        return;
    }
    if (isHost && conn && conn.open) {
        conn.send({ type: "BOT_THINK", playerId, thinking: !!thinking, matchEpoch: G.matchEpoch });
    }
    renderUI();
}

function disconnectRoomSocket(sendExplicitLeave = false) {
    wsExplicitClosed = true;
    wsCurrentRoomCode = "";
    wsPingSentAt = 0;
    pendingOutboundCommands.length = 0;
    if (lobbyJoinRetryTimer) {
        clearInterval(lobbyJoinRetryTimer);
        lobbyJoinRetryTimer = null;
    }
    if (wsPingTimer) {
        clearInterval(wsPingTimer);
        wsPingTimer = null;
    }
    if (wsZombieTimer) {
        clearInterval(wsZombieTimer);
        wsZombieTimer = null;
    }
    if (wsReconnectTimer) {
        clearTimeout(wsReconnectTimer);
        wsReconnectTimer = null;
    }
    if (typeof VoiceChat !== "undefined") {
        VoiceChat.leave(true);
    }
    if (roomWs) {
        const wsToClose = roomWs;
        roomWs = null;
        try {
            if (sendExplicitLeave && wsToClose.readyState === WebSocket.OPEN) {
                wsToClose.send(JSON.stringify({ type: "EXPLICIT_LEAVE" }));
            }
            wsToClose.onclose = null;
            wsToClose.onmessage = null;
            wsToClose.onerror = null;
            wsToClose.close(1000, "Client closed");
        } catch (e) {}
    }
    conn.open = false;
}
function disconnectMqttClients() {
    disconnectRoomSocket(false);
}

function pickRandomUnusedBotTemplateIndex(slotsList = null) {
    const list = Array.isArray(slotsList) ? slotsList : (G && G.room && Array.isArray(G.room.slots) ? G.room.slots : []);
    const used = new Set(
        list.filter(s => s && s.status === "bot" && s.botTemplateIndex !== null && s.botTemplateIndex !== undefined)
            .map(s => s.botTemplateIndex)
    );
    const usedNames = new Set(
        list.filter(s => s && s.status === "bot" && s.name).map(s => s.name)
    );
    const available = [];
    for (let i = 0; i < BOT_TEMPLATES.length; i++) {
        if (!used.has(i) && !usedNames.has(BOT_TEMPLATES[i].name)) available.push(i);
    }
    const fallbackAvail = [];
    if (available.length === 0) {
        for (let i = 0; i < BOT_TEMPLATES.length; i++) {
            if (!used.has(i)) fallbackAvail.push(i);
        }
    }
    const pool = available.length > 0 ? available : (fallbackAvail.length > 0 ? fallbackAvail : BOT_TEMPLATES.map((_, i) => i));
    return pool[Math.floor(Math.random() * pool.length)];
}

function clampLobbyMaxSlots(val) {
    const n = parseInt(val, 10);
    if (isNaN(n)) return 10;
    return Math.max(1, Math.min(200, n));
}

function createInitialLobbySlots(maxSlots = null) {
    const total = clampLobbyMaxSlots(maxSlots !== null ? maxSlots : (G && G.room ? G.room.maxSlots : 10));
    if (G && G.room) G.room.maxSlots = total;
    const slots = [];
    const shuffledBots = BOT_TEMPLATES.map((_, i) => i).sort(() => Math.random() - 0.5);
    const initialBotLimit = Math.min(3, Math.max(0, total - 1));
    for (let i = 0; i < total; i++) {
        if (i === 0) {
            slots.push({
                slotIndex: 0,
                status: "human",
                clientToken: myClientToken,
                name: myProfile.name,
                avatar: myProfile.avatar,
                isBot: false,
                isHost: true,
                botTemplateIndex: null
            });
        } else if (i <= initialBotLimit) {
            const tplIdx = shuffledBots[(i - 1) % shuffledBots.length];
            const tpl = BOT_TEMPLATES[tplIdx];
            slots.push({
                slotIndex: i,
                status: "bot",
                clientToken: null,
                name: tpl.name,
                avatar: tpl.avatar,
                style: tpl.style,
                isBot: true,
                isHost: false,
                botTemplateIndex: tplIdx
            });
        } else {
            slots.push({
                slotIndex: i,
                status: "empty",
                clientToken: null,
                name: "",
                avatar: "",
                isBot: false,
                isHost: false,
                botTemplateIndex: null
            });
        }
    }
    return slots;
}

window.addEventListener("beforeunload", () => {
    // Để WebSocket đóng tự nhiên để máy chủ tự động chuyển quyền Chủ phòng + Tạm dừng ván đấu (hoặc giữ ghế 10s ở Sảnh)
});

window.addEventListener("DOMContentLoaded", () => {
    const extraModals = document.createElement("div");
    extraModals.innerHTML = `
        <!-- MODAL CHỌN ĐÁNH ĐÔI / BỘ BA / BỘ 5 HOẶC BIẾN HÌNH GODCAT -->
        <div id="combo-modal" onclick="closeComboModal()" class="fixed inset-0 bg-[#120b07]/76 z-[101] hidden items-center justify-center p-3 sm:p-4 text-center">
            <div onclick="event.stopPropagation()" class="flat-modal-2d overflow-hidden max-w-2xl w-full">
                <div class="bg-[#f2b93b] border-b-[2.5px] border-[#1b140f] py-2.5 px-5">
                    <h3 class="font-display text-lg sm:text-xl font-extrabold text-[#1b140f]" id="combo-modal-title">🐾 Chọn kiểu kết hợp Mèo</h3>
                </div>
                <div class="p-4 sm:p-5">
                    <p class="text-xs sm:text-sm font-bold text-[#5a422b] mb-3.5" id="combo-modal-sub">Chọn tuyệt chiêu bạn muốn tung ra:</p>
                    <div id="combo-modal-content" class="flex flex-col gap-2.5 max-h-[60dvh] overflow-y-auto casino-scroll p-1"></div>
                    <button type="button" onclick="closeComboModal()" class="mt-4 btn-2d btn-2d-cream px-6 py-2 text-sm font-extrabold">✕ Hủy bỏ</button>
                </div>
            </div>
        </div>

        <!-- MODAL RIÊNG CHỌN CÁC LÁ MÈO CỤ THỂ ĐỂ ĐÁNH ĐÔI / BỘ BA / BỘ 5 -->
        <div id="cat-combo-picker-modal" class="fixed inset-0 bg-[#120b07]/78 z-[101] hidden items-center justify-center p-3 sm:p-4 text-center">
            <div class="flat-modal-2d overflow-hidden max-w-2xl w-full flex flex-col max-h-[88dvh]">
                <div class="bg-[#f2b93b] border-b-[2.5px] border-[#1b140f] py-2.5 px-4 flex items-center justify-between gap-2 shrink-0">
                    <h3 class="font-display text-base sm:text-lg font-extrabold text-[#1b140f] text-left" id="cat-picker-title">🐾 Chọn các lá Mèo muốn đánh</h3>
                    <span id="cat-picker-counter" class="font-mono text-xs sm:text-sm font-extrabold bg-[#fffaf0] text-[#d14031] border-2 border-[#1b140f] px-2.5 py-0.5 rounded-lg shrink-0">0/2</span>
                </div>
                <div class="p-4 sm:p-5 flex flex-col gap-3 min-h-0 flex-1">
                    <p class="text-xs sm:text-sm font-bold text-[#5a422b] leading-snug" id="cat-picker-sub">Chạm chọn đúng các lá Mèo bạn muốn dùng:</p>
                    <div id="cat-picker-grid" class="grid grid-cols-3 sm:grid-cols-4 gap-2.5 overflow-y-auto casino-scroll p-1.5 pt-3 flex-1 min-h-0"></div>
                    <div class="flex flex-wrap items-center justify-center gap-2 pt-1 shrink-0">
                        <button type="button" id="cat-picker-back-btn" class="btn-2d btn-2d-cream px-4 py-2 text-xs sm:text-sm">← Quay lại</button>
                        <button type="button" onclick="closeCatComboCardPickerModal()" class="btn-2d btn-2d-cream px-4 py-2 text-xs sm:text-sm">Hủy</button>
                        <button type="button" id="cat-picker-confirm-btn" disabled class="btn-2d btn-2d-crimson px-5 py-2 text-xs sm:text-sm opacity-50 pointer-events-none">✔ Xác nhận</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- MODAL NẠN NHÂN CHỌN BÀI KHI BỊ XIN XỎ (FAVOR) -->
        <div id="favor-give-modal" class="fixed inset-0 bg-[#1b1714]/55 backdrop-blur-[2px] z-50 hidden items-center justify-center p-4 text-center">
            <div class="sketch-modal overflow-hidden max-w-4xl w-full">
                <div class="bg-[#e8462a] border-b-[3px] border-[#1b1714] py-2.5 px-5">
                    <h3 class="font-display text-lg sm:text-xl font-extrabold text-[#fbf7ef]" id="favor-give-title">🙏 Bạn đang bị xin xỏ!</h3>
                </div>
                <div class="p-5 sm:p-6">
                    <p class="text-xs sm:text-sm font-bold text-[#5e544b] mb-3" id="favor-give-desc">Chọn 1 lá bài trên tay để đưa cho đối phương:</p>
                    <div id="favor-give-cards" class="flex items-end justify-center py-6 px-4 min-h-[210px] w-full overflow-visible"></div>
                </div>
            </div>
        </div>

        <!-- MODAL NGƯỜI CHƠI TỰ CHỌN 1 LÁ BÀI ĐỂ NỘP -->
        <div id="mass-contribute-modal" class="fixed inset-0 bg-[#1b1714]/55 backdrop-blur-[2px] z-50 hidden items-center justify-center p-4 text-center">
            <div class="sketch-modal overflow-hidden max-w-4xl w-full">
                <div class="bg-[#5ca35d] border-b-[3px] border-[#1b1714] py-2.5 px-5">
                    <h3 class="font-display text-lg sm:text-xl font-extrabold text-[#fbf7ef]" id="mass-contribute-title">Chọn 1 lá bài để nộp</h3>
                </div>
                <div class="p-5 sm:p-6">
                    <p class="text-xs sm:text-sm font-bold text-[#5e544b] mb-3" id="mass-contribute-desc">Chọn 1 lá bài trên tay bạn muốn nộp vào chồng bài:</p>
                    <div id="mass-contribute-cards" class="flex items-end justify-center py-6 px-4 min-h-[210px] w-full overflow-visible"></div>
                </div>
            </div>
        </div>

        <!-- MODAL TRẢI BÀI ÚP CỦA ĐỐI THỦ -->
        <div id="steal-pick-modal" class="fixed inset-0 bg-[#1b1714]/55 backdrop-blur-[2px] z-50 hidden items-center justify-center p-4 text-center">
            <div class="sketch-modal overflow-hidden max-w-5xl w-full">
                <div class="bg-[#f07c29] border-b-[3px] border-[#1b1714] py-2 px-5 font-display text-xs font-extrabold uppercase tracking-wider text-[#fbf7ef]">
                    🐾 Đánh đôi cướp bài
                </div>
                <div class="p-5 sm:p-6 flex flex-col items-center">
                    <h3 class="font-display text-xl sm:text-2xl font-extrabold text-[#1b1714]" id="steal-pick-title">Bốc 1 lá bài của đối thủ!</h3>
                    <p class="text-xs sm:text-sm font-bold text-[#5e544b] mt-1 mb-2" id="steal-pick-desc">Chọn 1 lá bài úp bên dưới để lật mở:</p>
                    <div id="steal-pick-fan" class="flex items-end justify-center py-8 px-6 min-h-[245px] w-full overflow-visible"></div>
                    <div id="steal-reveal-banner" class="hidden mt-2 bg-[#dcecd9] border-2 border-[#1b1714] shadow-[3px_3px_0_#1b1714] text-[#285c29] font-display font-extrabold text-base px-5 py-2 rounded-md"></div>
                </div>
            </div>
        </div>

        <!-- MODAL LỤC KHAY BÀI ĐÃ ĐÁNH -->
        <div id="discard-pick-modal" class="fixed inset-0 bg-[#1b1714]/55 backdrop-blur-[2px] z-50 hidden items-center justify-center p-4 text-center">
            <div class="sketch-modal overflow-hidden max-w-4xl w-full">
                <div id="discard-pick-badge" class="bg-[#ede0cb] border-b-[3px] border-[#1b1714] py-2 px-5 font-display text-xs font-extrabold uppercase tracking-wider text-[#1b1714]">
                    ★ Khay bài đã đánh
                </div>
                <div class="p-5 sm:p-6 flex flex-col items-center">
                    <h3 id="discard-pick-title" class="font-display text-xl font-extrabold text-[#1b1714] mb-1">Chọn lấy 1 lá từ khay bài đã đánh!</h3>
                    <p id="discard-pick-desc" class="text-xs sm:text-sm font-bold text-[#5e544b] mb-3">Bấm vào lá bài bên dưới để thu hồi về tay bạn:</p>
                    <div id="discard-pick-grid" class="flex flex-wrap gap-3 justify-center max-h-[58vh] overflow-y-auto casino-scroll p-3 w-full"></div>
                </div>
            </div>
        </div>

        <!-- MODAL QUYẾT ĐỊNH ĐẶC BIỆT -->
        <div id="special-decision-modal" class="fixed inset-0 bg-[#1b1714]/55 backdrop-blur-[2px] z-50 hidden items-center justify-center p-4 text-center">
            <div class="sketch-modal overflow-hidden max-w-lg w-full">
                <div class="bg-[#f4be55] border-b-[3px] border-[#1b1714] py-2.5 px-5">
                    <h3 class="font-display text-xl font-extrabold text-[#1b1714]" id="sp-decision-title">⚡ Quyết định định mệnh</h3>
                </div>
                <div class="p-6 flex flex-col items-center">
                    <p class="text-xs sm:text-sm font-bold text-[#5e544b] mb-4" id="sp-decision-desc"></p>
                    <div id="sp-decision-card" class="my-2 flex items-center justify-center"></div>
                    <div id="sp-decision-btns" class="flex flex-col gap-2.5 w-full mt-4"></div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(extraModals);

    let lastResizeBreakpointTier = "";
    let unifiedResizeTimer = null;
    const getViewportTier = () => (window.innerWidth < 768 ? "P" : (window.innerWidth < 1024 ? "M" : (window.innerWidth < 1280 ? "LG" : "XL")));
    lastResizeBreakpointTier = getViewportTier();

    window.addEventListener("resize", () => {
        if (window.innerWidth >= 1024) {
            if (mobileChatOpen) {
                mobileChatOpen = false;
            }
            const dock = document.getElementById("table-chat-dock");
            if (dock) {
                dock.classList.remove("mobile-chat-open");
                dock.style.left = "";
                dock.style.top = "";
                dock.style.width = "";
                dock.style.height = "";
                dock.style.transformOrigin = "";
            }
            const bubble = document.getElementById("mobile-chat-bubble");
            if (bubble) {
                bubble.classList.remove("is-open");
                bubble.setAttribute("aria-expanded", "false");
            }
        } else {
            syncMobileChatBubblePosition(true);
            if (mobileChatOpen) positionMobileChatPanelNearBubble();
        }

        // Update hand card transforms in-place immediately (zero DOM rebuild, zero white image flash!)
        if (typeof relayoutHandCardsInPlace === "function") {
            relayoutHandCardsInPlace();
        }

        clearTimeout(unifiedResizeTimer);
        unifiedResizeTimer = setTimeout(() => {
            if (typeof relayoutHandCardsInPlace === "function") {
                relayoutHandCardsInPlace();
            }
            if (typeof clampRosterWindowToViewport === "function") {
                clampRosterWindowToViewport();
            }
            const nextTier = getViewportTier();
            if (nextTier !== lastResizeBreakpointTier) {
                lastResizeBreakpointTier = nextTier;
                lastOppSignature = "";
                if (G && G.players && G.players.length > 0 && gameStarted) renderUI();
            }
        }, 90);
    });

    applyArenaTheme(currentArenaThemeId, false);
    setArenaVisible(false);
    initLobbyUI();
    initCardTouchAndInspectController();
    initMobileChatBubbleController();
    initRosterWindowController();
    initSpectatorPovController();
});

function showLobbyNotice(msg, durationMs = 3500) {
    const el = document.getElementById("lobby-rate-limit-msg");
    if (!el) return;
    el.innerText = msg;
    el.classList.remove("hidden");
    if (lobbyNoticeTimer) clearTimeout(lobbyNoticeTimer);
    lobbyNoticeTimer = setTimeout(() => {
        el.classList.add("hidden");
    }, durationMs);
}

function updateNameReminderUI() {
    // Removed name reminder pill per user request
}

function initLobbyUI() {
    G.room.slots = createInitialLobbySlots();

    const nameInput = document.getElementById("player-name-input");
    if (nameInput) nameInput.value = myProfile.name;

    const avPreview = document.getElementById("my-avatar-preview");
    if (avPreview) avPreview.innerText = myProfile.avatar;

    updateNameReminderUI();
    renderAvatarPicker();
    updateDeckSizeButtonsUI(G.room.deckSizeMode || "compact", G.room.customDeckCount || 60);
    renderLobbyUI();
    checkSavedRoomOnLoad();
}

function renderAvatarPicker() {
    const container = document.getElementById("avatar-picker");
    if (!container) return;
    container.innerHTML = AVATAR_CHOICES.map(av => {
        const active = av === myProfile.avatar;
        return `<button type="button" onclick="selectAvatar('${av}')" class="h-9 rounded-sm text-lg flex items-center justify-center transition ${active ? 'bg-[#f4be55] border-2 border-[#1b1714] shadow-[2px_2px_0_#1b1714] -translate-y-0.5' : 'bg-[#fbf7ef] border-2 border-[#1b1714]/25 hover:border-[#1b1714] hover:bg-[#f9e4ad]'}">${av}</button>`;
    }).join("");
}

function saveProfileLocal() {
    try {
        localStorage.setItem("meono_player_profile_v1", JSON.stringify(myProfile));
    } catch (e) {}
}

function selectAvatar(av) {
    myProfile.avatar = av;
    const avPreview = document.getElementById("my-avatar-preview");
    if (avPreview) avPreview.innerText = av;
    renderAvatarPicker();
    saveProfileLocal();
    syncMyProfileToLobby();
}

function onProfileInputChange() {
    const nameInput = document.getElementById("player-name-input");
    const raw = nameInput ? nameInput.value : "";
    myProfile.name = sanitizeSafeTextField(raw, 16, "Người chơi");
    updateNameReminderUI();
    saveProfileLocal();
    syncMyProfileToLobby();
}

function syncMyProfileToLobby() {
    if (isHost) {
        const mySlot = G.room.slots.find(s => s.clientToken === myClientToken) || G.room.slots[0];
        if (mySlot) {
            mySlot.name = myProfile.name;
            mySlot.avatar = myProfile.avatar;
        }
        renderLobbySlots();
        if (lobbyConnected && conn.open && G.room.mode !== "sandbox") {
            broadcastLobbyUpdate();
        }
    } else if (lobbyConnected && conn.open) {
        conn.send({
            cmd: "UPDATE_PROFILE",
            clientToken: myClientToken,
            name: myProfile.name,
            avatar: myProfile.avatar
        });
    }
}

function onLobbyBotIQChange(val) {
    if (typeof updateBotIQSlider === "function") updateBotIQSlider(val);
    if (!isHost && lobbyConnected) return;
    G.room.botIQ = parseInt(val, 10) || 400;
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

function onLobbyConfigChange() {
    if (!isHost && lobbyConnected) return;
    G.room.expansions = {
        imp: !!document.getElementById("exp-imploding")?.checked,
        str: !!document.getElementById("exp-streaking")?.checked,
        bar: !!document.getElementById("exp-barking")?.checked,
        bonus: !!document.getElementById("exp-bonus")?.checked
    };
    // Reset custom per-card overrides when toggling expansion packs so new packs immediately populate
    G.room.customCardCounts = null;
    updateDeckSizeButtonsUI(G.room.deckSizeMode || "compact", G.room.customDeckCount || 60);
    renderLobbyCardCountsEditor();
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

const MAX_CUSTOM_DECK_CARDS = 2000;

function clampCustomDeckCount(val) {
    const n = parseInt(val, 10);
    if (isNaN(n)) return 60;
    return Math.max(20, Math.min(MAX_CUSTOM_DECK_CARDS, n));
}

function getLobbyActivePlayerCount() {
    const slots = (G && G.room && Array.isArray(G.room.slots)) ? G.room.slots : [];
    const active = slots.filter(s => s && (s.status === "human" || s.status === "bot")).length;
    return Math.max(1, active);
}

function computeTargetDeckCount(mode, customCount, totalPlayers) {
    const n = Math.max(1, parseInt(totalPlayers, 10) || 1);
    if (mode === "custom") {
        return clampCustomDeckCount(customCount);
    }
    if (mode === "full") {
        // Cân bằng theo số người chơi (6P ~ 82 lá, 10P ~ 114 lá, 50P ~ 434 lá, 200P ~ 1634 lá, tối đa 2000 lá)
        return Math.min(MAX_CUSTOM_DECK_CARDS, Math.max(42, 34 + n * 8));
    }
    // Mức 1 (Ít bài / Nhanh gọn): 6P ~ 42 lá, 10P ~ 58 lá, 50P ~ 218 lá, 200P ~ 818 lá
    return Math.min(MAX_CUSTOM_DECK_CARDS, Math.max(24, 18 + n * 4));
}

// Danh mục toàn bộ lá bài có thể chỉnh số lượng trong tab Bộ Bài
const DECK_EDITOR_GROUPS = [
    { group: "bom", label: "Bom & Gỡ", keys: ["BOMB", "IMPLODING_BOMB", "TIMEBOMB_KITTEN", "DEFUSE", "ZOMBIE_KITTEN", "TIMEBOMB_DEFUSE", "GODCAT"] },
    { group: "base", label: "Cơ Bản", keys: ["NOPE", "ATTACK", "SKIP", "FAVOR", "SHUFFLE", "SEE", "CAT_TACO", "CAT_RAINBOW", "CAT_POTATO", "CAT_BEARD", "CAT_MELON"] },
    { group: "imp", label: "Imploding", keys: ["REVERSE", "DRAW_BOTTOM", "FERAL_CAT", "ALTER_3X", "TARGET_ATTACK"] },
    { group: "str", label: "Streaking", keys: ["STREAKING_KITTEN", "SUPER_SKIP", "SEE_5X", "ALTER_5X", "SWAP_TOP_BOTTOM", "GARBAGE_COLLECTION", "CATOMIC_BOMB", "MARK", "CURSE_CAT_BUTT"] },
    { group: "bar", label: "Barking", keys: ["BARKING_KITTEN", "TOWER_OF_POWER", "PERSONAL_ATTACK", "ILL_TAKE_THAT", "SHARE_FUTURE", "BURY", "POTLUCK"] },
    { group: "bonus", label: "Good & Zombie", keys: ["ARMAGEDDON", "CLONE", "DIG_DEEPER", "ATTACK_DEAD", "CLAIRVOYANCE", "FEED_DEAD", "GRAVE_ROBBER", "RAISING_HECK", "REVEAL_FUTURE", "AMATEUR_ARCHAEOLOGY", "CREEPY_PEEKY", "SEE_1X", "TRIPLE_SLAP", "COIN_TOSS", "ANTI_SHUFFLE_NOW", "ANTI_SHUFFLE_ROLLCALL", "STEAL_A_CARD", "ANNOY", "FLIP_FLOP", "SLAP_1X", "DISCARD_FORCE", "SEARCH", "ALTER_2X_NOW", "CHARITY_CASE"] }
];

function getAllEditableDeckCardKeys() {
    const list = [];
    const seen = new Set();
    DECK_EDITOR_GROUPS.forEach(g => {
        g.keys.forEach(k => {
            if (typeof CARD_INFO !== "undefined" && CARD_INFO[k] && !seen.has(k)) {
                seen.add(k);
                list.push({ key: k, group: g.group, groupLabel: g.label });
            }
        });
    });
    if (typeof CARD_INFO !== "undefined") {
        Object.keys(CARD_INFO).forEach(k => {
            if (k === "DEVILCAT" || k === "IMPLODING_BOMB_FACEUP" || seen.has(k)) return;
            seen.add(k);
            list.push({ key: k, group: "bonus", groupLabel: "Khác" });
        });
    }
    return list;
}

function getBaseActionWeightsForExpansions(exp, richPool) {
    const useImp = exp ? !!exp.imp : true;
    const useStr = exp ? !!exp.str : true;
    const useBar = exp ? !!exp.bar : true;
    const useBonus = exp ? !!exp.bonus : true;
    const w = {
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
        CAT_MELON: richPool ? 6 : 4
    };
    if (useImp) {
        w.REVERSE = richPool ? 6 : 4;
        w.DRAW_BOTTOM = richPool ? 6 : 4;
        w.FERAL_CAT = richPool ? 6 : 4;
        w.ALTER_3X = (w.ALTER_3X || 0) + (richPool ? 6 : 4);
        w.TARGET_ATTACK = richPool ? 5 : 3;
    }
    if (useStr) {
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
    if (useBar) {
        w.BARKING_KITTEN = 2;
        w.PERSONAL_ATTACK = richPool ? 6 : 4;
        w.ILL_TAKE_THAT = richPool ? 6 : 4;
        w.SHARE_FUTURE = richPool ? 4 : 2;
        w.ALTER_3X = (w.ALTER_3X || 0) + (richPool ? 3 : 2);
        w.BURY = richPool ? 3 : 2;
        w.POTLUCK = richPool ? 3 : 2;
        w.SUPER_SKIP = (w.SUPER_SKIP || 0) + 1;
    }
    if (useBonus) {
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

function computeDefaultCardCounts(mode, customCount, exp, totalPlayers) {
    const n = Math.max(1, parseInt(totalPlayers, 10) || 1);
    const useImp = exp ? !!exp.imp : true;
    const useStr = exp ? !!exp.str : true;
    const useBar = exp ? !!exp.bar : true;
    const useBonus = exp ? !!exp.bonus : true;
    const targetDeck = computeTargetDeckCount(mode, customCount, n);
    const isRich = (mode === "full" || (mode === "custom" && targetDeck >= 75));

    const counts = {};
    getAllEditableDeckCardKeys().forEach(item => { counts[item.key] = 0; });

    // Bombs & Mandatory special cards in draw pile
    const isSolo = (n === 1);
    let bombsNeeded = isSolo ? 2 : ((n - 1) + (useStr ? 1 : 0));
    if (useImp && bombsNeeded >= 1) {
        counts.IMPLODING_BOMB = 1;
        bombsNeeded--;
    }
    counts.BOMB = Math.max(1, bombsNeeded);
    if (useBar) counts.TOWER_OF_POWER = 1;

    const extraDefuses = Math.min(40, Math.max(1, Math.round(targetDeck / 45) + (n >= 15 ? Math.ceil(n / 10) : 0)));
    counts.DEFUSE = extraDefuses;
    if (useBonus) {
        counts.ZOMBIE_KITTEN = Math.min(25, Math.max(1, Math.round(targetDeck / 85)));
        counts.TIMEBOMB_DEFUSE = Math.min(30, Math.max(1, Math.round(targetDeck / 75)));
        counts.TIMEBOMB_KITTEN = Math.min(25, Math.max(1, Math.round(targetDeck / 90)));
        counts.COIN_TOSS = Math.min(n, 200);
    }

    const mandatorySum = Object.values(counts).reduce((a, b) => a + b, 0);
    const remainingBudget = Math.max(10, Math.min(MAX_CUSTOM_DECK_CARDS, targetDeck) - mandatorySum);

    const weights = getBaseActionWeightsForExpansions(exp, isRich);
    const weightKeys = Object.keys(weights);
    const weightSum = weightKeys.reduce((acc, k) => acc + weights[k], 0) || 1;

    let allocated = 0;
    const remainders = [];
    weightKeys.forEach(k => {
        const exact = (weights[k] / weightSum) * remainingBudget;
        const floored = Math.floor(exact);
        counts[k] = floored;
        allocated += floored;
        remainders.push({ key: k, frac: exact - floored, weight: weights[k] });
    });
    remainders.sort((a, b) => (b.frac - a.frac) || (b.weight - a.weight));
    let leftover = remainingBudget - allocated;
    for (let i = 0; i < remainders.length && leftover > 0; i++) {
        counts[remainders[i].key]++;
        leftover--;
    }

    // Clamp total strictly <= MAX_CUSTOM_DECK_CARDS
    let totalNow = Object.values(counts).reduce((a, b) => a + b, 0);
    if (totalNow > MAX_CUSTOM_DECK_CARDS) {
        let excess = totalNow - MAX_CUSTOM_DECK_CARDS;
        const shrinkKeys = Object.keys(counts).filter(k => k !== "BOMB" && counts[k] > 0).sort((a, b) => counts[b] - counts[a]);
        for (const k of shrinkKeys) {
            if (excess <= 0) break;
            const take = Math.min(counts[k], excess);
            counts[k] -= take;
            excess -= take;
        }
    }
    return counts;
}

function getEffectiveLobbyCardCounts() {
    if (G && G.room && G.room.customCardCounts && typeof G.room.customCardCounts === "object") {
        return G.room.customCardCounts;
    }
    const mode = (G && G.room && G.room.deckSizeMode) || "compact";
    const customCount = (G && G.room && G.room.customDeckCount) || 60;
    const exp = (G && G.room && G.room.expansions) || { imp: true, str: true, bar: true, bonus: true };
    return computeDefaultCardCounts(mode, customCount, exp, getLobbyActivePlayerCount());
}

function sumCardCountsMap(countsMap) {
    if (!countsMap || typeof countsMap !== "object") return 0;
    let total = 0;
    Object.keys(countsMap).forEach(k => {
        const v = parseInt(countsMap[k], 10);
        if (!isNaN(v) && v > 0) total += v;
    });
    return total;
}

function renderLobbyCardCountsEditor() {
    const grid = document.getElementById("lobby-card-counts-grid");
    const totalBadge = document.getElementById("lobby-deck-total-badge");
    const resetBtn = document.getElementById("btn-reset-card-counts");
    if (!grid) return;

    const counts = getEffectiveLobbyCardCounts();
    const totalCards = sumCardCountsMap(counts);
    const isCustomized = !!(G && G.room && G.room.customCardCounts);
    const readOnly = (!isHost && lobbyConnected);

    if (totalBadge) {
        totalBadge.innerText = `${totalCards} / ${MAX_CUSTOM_DECK_CARDS} lá`;
        totalBadge.className = totalCards >= MAX_CUSTOM_DECK_CARDS
            ? "font-mono text-xs font-extrabold bg-[#fde2dc] text-[#9e2514] border-2 border-[#1b140f] px-2.5 py-0.5 rounded-md"
            : "font-mono text-xs font-extrabold bg-[#fff2be] text-[#1b140f] border-2 border-[#1b140f] px-2.5 py-0.5 rounded-md";
    }
    if (resetBtn) {
        resetBtn.disabled = readOnly;
        resetBtn.classList.toggle("opacity-50", readOnly);
        resetBtn.innerText = isCustomized ? "↺ Về mặc định" : "↺ Cân bằng";
    }

    const searchInput = document.getElementById("lobby-card-search");
    const q = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const items = getAllEditableDeckCardKeys();

    const filtered = q
        ? items.filter(item => {
            const info = CARD_INFO[item.key];
            const text = `${info ? info.vnName : item.key} ${item.key} ${item.groupLabel}`.toLowerCase();
            return text.includes(q);
        })
        : items;

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="col-span-full text-center text-xs font-bold text-[#6b4f35] py-4">Không tìm thấy lá bài khớp với "${escapeChatHtml(q)}"</div>`;
        return;
    }

    const htmlParts = [];
    for (let i = 0; i < filtered.length; i++) {
        const item = filtered[i];
        const info = CARD_INFO[item.key];
        if (!info) continue;
        const qty = Math.max(0, parseInt(counts[item.key], 10) || 0);
        const disableMinus = readOnly || qty <= 0;
        const disablePlus = readOnly || totalCards >= MAX_CUSTOM_DECK_CARDS;
        htmlParts.push(`
            <div class="deck-card-item ${qty === 0 ? 'is-zero' : ''}">
                <div class="deck-card-meta">
                    <span class="deck-card-icon" aria-hidden="true">${info.icon || "🃏"}</span>
                    <div class="min-w-0 flex-1">
                        <div class="text-xs font-extrabold text-[#1b140f] leading-tight truncate" title="${escapeChatHtml(info.vnName)}">${escapeChatHtml(info.vnName)}</div>
                        <div class="text-[10px] font-bold text-[#6b4f35] leading-tight truncate">${escapeChatHtml(item.groupLabel)}</div>
                    </div>
                </div>
                <div class="deck-qty-stepper">
                    <button type="button" class="deck-qty-btn" ${disableMinus ? 'disabled' : ''} onclick="adjustLobbyCardCount('${item.key}', -1, event)" aria-label="Giảm ${escapeChatHtml(info.vnName)}">−</button>
                    <span class="deck-qty-val">${qty}</span>
                    <button type="button" class="deck-qty-btn is-plus" ${disablePlus ? 'disabled' : ''} onclick="adjustLobbyCardCount('${item.key}', 1, event)" aria-label="Tăng ${escapeChatHtml(info.vnName)}">+</button>
                </div>
            </div>
        `);
    }
    grid.innerHTML = htmlParts.join("");
}

function adjustLobbyCardCount(cardKey, delta, evt = null) {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được thêm/bớt số lượng lá bài!");
        return;
    }
    if (!CARD_INFO[cardKey]) return;
    if (!G.room.customCardCounts || typeof G.room.customCardCounts !== "object") {
        G.room.customCardCounts = Object.assign({}, getEffectiveLobbyCardCounts());
    }
    const step = (evt && evt.shiftKey) ? delta * 5 : delta;
    const current = Math.max(0, parseInt(G.room.customCardCounts[cardKey], 10) || 0);
    const totalBefore = sumCardCountsMap(G.room.customCardCounts);
    let nextVal = Math.max(0, current + step);
    if (nextVal > current) {
        const roomLeft = Math.max(0, MAX_CUSTOM_DECK_CARDS - totalBefore);
        nextVal = current + Math.min(nextVal - current, roomLeft);
    }
    if (nextVal === current) return;

    G.room.customCardCounts[cardKey] = nextVal;
    const newTotal = sumCardCountsMap(G.room.customCardCounts);
    G.room.deckSizeMode = "custom";
    G.room.customDeckCount = clampCustomDeckCount(Math.max(20, newTotal));
    updateDeckSizeButtonsUI("custom", G.room.customDeckCount);
    renderLobbyCardCountsEditor();
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

function resetLobbyCardCounts() {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được đặt lại bộ bài!");
        return;
    }
    G.room.customCardCounts = null;
    updateDeckSizeButtonsUI(G.room.deckSizeMode || "compact", G.room.customDeckCount || 60);
    renderLobbyCardCountsEditor();
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

function updateDeckSizeButtonsUI(mode = "compact", customCount = null) {
    const normalized = (mode === "full" || mode === "custom") ? mode : "compact";
    const resolvedCustom = clampCustomDeckCount(customCount !== null ? customCount : (G && G.room ? G.room.customDeckCount : 60));
    const activePlayers = getLobbyActivePlayerCount();
    const compactTarget = computeTargetDeckCount("compact", resolvedCustom, activePlayers);
    const fullTarget = computeTargetDeckCount("full", resolvedCustom, activePlayers);
    const customExact = (G && G.room && G.room.customCardCounts) ? sumCardCountsMap(G.room.customCardCounts) : resolvedCustom;

    const btnCompact = document.getElementById("deck-size-compact");
    const btnFull = document.getElementById("deck-size-full");
    const btnCustom = document.getElementById("deck-size-custom");
    const compactSub = document.getElementById("deck-compact-sub");
    const fullSub = document.getElementById("deck-full-sub");
    const customSub = document.getElementById("deck-custom-sub");
    const customWrap = document.getElementById("deck-custom-wrap");
    const customSlider = document.getElementById("deck-custom-slider");
    const customInput = document.getElementById("deck-custom-input");
    const badge = document.getElementById("deck-size-badge");

    if (compactSub) compactSub.innerText = `~${compactTarget} lá`;
    if (fullSub) fullSub.innerText = `~${fullTarget} lá`;
    if (customSub) customSub.innerText = `${customExact} lá`;

    if (btnCompact) {
        btnCompact.className = normalized === "compact"
            ? "deck-size-option is-selected p-2.5 text-left"
            : "deck-size-option p-2.5 text-left opacity-85";
    }
    if (btnFull) {
        btnFull.className = normalized === "full"
            ? "deck-size-option is-selected p-2.5 text-left"
            : "deck-size-option p-2.5 text-left opacity-85";
    }
    if (btnCustom) {
        btnCustom.className = normalized === "custom"
            ? "deck-size-option is-selected p-2.5 text-left"
            : "deck-size-option p-2.5 text-left opacity-85";
    }
    if (customWrap) {
        customWrap.classList.toggle("hidden", normalized !== "custom");
    }
    const readOnlyClient = (!isHost && lobbyConnected);
    if (customSlider) {
        customSlider.value = String(resolvedCustom);
        customSlider.disabled = readOnlyClient;
    }
    if (customInput) {
        if (document.activeElement !== customInput || readOnlyClient) {
            customInput.value = String(resolvedCustom);
        }
        customInput.disabled = readOnlyClient;
    }
    if (badge) {
        if (normalized === "custom") {
            badge.innerText = `${customExact} lá · Custom`;
        } else if (normalized === "full") {
            badge.innerText = `~${fullTarget} lá`;
        } else {
            badge.innerText = `~${compactTarget} lá`;
        }
        badge.className = "font-mono text-xs font-extrabold text-[#d9480f]";
    }
}

function onLobbyDeckSizeChange(mode) {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được đổi mức số lượng bài rút!");
        return;
    }
    G.room.deckSizeMode = (mode === "full" || mode === "custom") ? mode : "compact";
    G.room.customDeckCount = clampCustomDeckCount(G.room.customDeckCount || 60);
    if (mode !== "custom") {
        G.room.customCardCounts = null;
    }
    updateDeckSizeButtonsUI(G.room.deckSizeMode, G.room.customDeckCount);
    renderLobbyCardCountsEditor();
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

function onLobbyCustomDeckCountChange(val, normalizeInput = false) {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được chỉnh số lượng bài Custom!");
        return;
    }
    const rawNum = parseInt(val, 10);
    if (!normalizeInput && (isNaN(rawNum) || rawNum < 20)) {
        return;
    }
    const clamped = clampCustomDeckCount(val);
    G.room.deckSizeMode = "custom";
    G.room.customDeckCount = clamped;
    // Recalculate auto-balanced counts to match the new custom total target
    G.room.customCardCounts = null;
    updateDeckSizeButtonsUI("custom", clamped);
    renderLobbyCardCountsEditor();
    if (normalizeInput) {
        const inputEl = document.getElementById("deck-custom-input");
        if (inputEl) inputEl.value = String(clamped);
    }
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

function onLobbyTurnTimerToggle(checked) {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được bật/tắt giới hạn thời gian lượt!");
        renderLobbyUI();
        return;
    }
    G.room.turnTimerEnabled = Boolean(checked);
    G.room.turnTimerSec = Math.max(10, Math.min(120, parseInt(G.room.turnTimerSec || 20, 10) || 20));
    renderLobbyUI();
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

function onLobbyTurnTimerSecChange(val) {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được chỉnh thời gian đánh lượt!");
        renderLobbyUI();
        return;
    }
    const parsed = Math.max(10, Math.min(120, parseInt(val, 10) || 20));
    G.room.turnTimerSec = parsed;
    renderLobbyUI();
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

function onLobbyMaxSlotsChange(val, normalizeInput = false) {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được chỉnh số lượng người chơi!");
        return;
    }
    const rawStr = String(val ?? "").trim();
    if (!normalizeInput && rawStr === "") return;
    const rawNum = parseInt(rawStr, 10);
    if (!normalizeInput && (isNaN(rawNum) || rawNum < 1)) return;

    const targetMax = clampLobbyMaxSlots(rawNum);
    G.room.maxSlots = targetMax;
    const oldSlots = Array.isArray(G.room.slots) ? G.room.slots : [];

    // Bảo toàn người chơi/bot hiện có theo thứ tự hợp lý nếu thu nhỏ bàn
    if (oldSlots.length > targetMax) {
        const droppedHumans = oldSlots.slice(targetMax).filter(s => s && s.status === "human" && !s.isHost && s.clientToken);
        if (lobbyConnected && conn && conn.open) {
            droppedHumans.forEach(s => {
                conn.send({ type: "JOIN_REJECTED", targetToken: s.clientToken, reason: `Chủ phòng đã giảm kích thước bàn xuống còn ${targetMax} ghế.` });
            });
        }
        G.room.slots = oldSlots.slice(0, targetMax);
    } else {
        G.room.slots = oldSlots.slice();
        while (G.room.slots.length < targetMax) {
            const idx = G.room.slots.length;
            G.room.slots.push({
                slotIndex: idx,
                status: "empty",
                clientToken: null,
                name: "",
                avatar: "",
                isBot: false,
                isHost: false,
                botTemplateIndex: null
            });
        }
    }
    G.room.slots.forEach((s, i) => { if (s) s.slotIndex = i; });

    if (normalizeInput) {
        const inp = document.getElementById("lobby-max-slots-input");
        if (inp) inp.value = String(targetMax);
    }
    renderLobbyUI();
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

function hostToggleLockSlot() {
    // Seat locking removed per user request
}

function hostAssignBotToSlot(slotIdx, botIdxStr) {
    if (!isHost) return;
    const slot = G.room.slots[slotIdx];
    if (!slot || slot.isHost) return;
    const idx = parseInt(botIdxStr, 10);
    if (isNaN(idx) || idx < 0 || idx >= BOT_TEMPLATES.length) return;
    const tpl = BOT_TEMPLATES[idx];
    slot.status = "bot";
    slot.isBot = true;
    slot.clientToken = null;
    slot.botTemplateIndex = idx;
    slot.name = tpl.name;
    slot.avatar = tpl.avatar;
    slot.style = tpl.style;
    renderLobbyUI();
    if (lobbyConnected && conn.open && G.room.mode !== "sandbox") broadcastLobbyUpdate();
}

function hostAssignRandomBotToSlot(slotIdx) {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được gán Bot!");
        return;
    }
    const slot = G.room.slots[slotIdx];
    if (!slot || slot.isHost) return;
    const usedExcludingCurrent = G.room.slots.filter((_, i) => i !== slotIdx);
    const idx = pickRandomUnusedBotTemplateIndex(usedExcludingCurrent);
    const tpl = BOT_TEMPLATES[idx];
    if (!tpl) return;
    slot.status = "bot";
    slot.isBot = true;
    slot.clientToken = null;
    slot.botTemplateIndex = idx;
    slot.name = tpl.name;
    slot.avatar = tpl.avatar;
    slot.style = tpl.style;
    renderLobbyUI();
    if (lobbyConnected && conn.open && G.room.mode !== "sandbox") broadcastLobbyUpdate();
}

function hostFillEmptySlotsWithBots(limitCount = Infinity) {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được thêm Bot!");
        return;
    }
    let added = 0;
    const maxToAdd = Math.max(1, limitCount);
    for (let i = 0; i < G.room.slots.length && added < maxToAdd; i++) {
        const slot = G.room.slots[i];
        if (slot && slot.status === "empty") {
            const idx = pickRandomUnusedBotTemplateIndex(G.room.slots);
            const tpl = BOT_TEMPLATES[idx];
            if (tpl) {
                slot.status = "bot";
                slot.isBot = true;
                slot.clientToken = null;
                slot.botTemplateIndex = idx;
                slot.name = G.room.slots.length > BOT_TEMPLATES.length ? `${tpl.name} #${i + 1}` : tpl.name;
                slot.avatar = tpl.avatar;
                slot.style = tpl.style;
                added++;
            }
        }
    }
    if (added === 0) {
        showLobbyNotice("Không còn ghế trống nào để điền Bot!");
        return;
    }
    renderLobbyUI();
    if (lobbyConnected && conn.open && G.room.mode !== "sandbox") broadcastLobbyUpdate();
}

function hostClearAllBots() {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được xóa Bot!");
        return;
    }
    let removed = 0;
    (G.room.slots || []).forEach(slot => {
        if (slot && slot.status === "bot") {
            slot.status = "empty";
            slot.isBot = false;
            slot.clientToken = null;
            slot.botTemplateIndex = null;
            slot.name = "";
            slot.avatar = "";
            removed++;
        }
    });
    if (removed > 0) {
        renderLobbyUI();
        if (lobbyConnected && conn.open && G.room.mode !== "sandbox") broadcastLobbyUpdate();
    }
}

function hostClearSlot(slotIdx) {
    if (!isHost) return;
    const slot = G.room.slots[slotIdx];
    if (!slot || slot.isHost) return;
    if (slot.status === "human" && slot.clientToken && lobbyConnected && conn.open) {
        conn.send({ type: "JOIN_REJECTED", targetToken: slot.clientToken, reason: "Chủ phòng đã mời bạn ra khỏi ghế." });
    }
    slot.status = "empty";
    slot.isBot = false;
    slot.clientToken = null;
    slot.botTemplateIndex = null;
    slot.name = "";
    slot.avatar = "";
    renderLobbyUI();
    if (lobbyConnected && conn.open && G.room.mode !== "sandbox") broadcastLobbyUpdate();
}

function broadcastLobbyUpdate() {
    if (!isHost || !conn.open || G.room.mode === "sandbox") return;
    conn.sendRaw({ type: "HOST_LOBBY", room: G.room, keepGameStarted: !!gameStarted });
}

function syncLobbySeatPresetButtons(totalSeats, readOnlyLobby = false) {
    const seats = Number(totalSeats) || 10;
    document.querySelectorAll(".lobby-max-preset").forEach(btn => {
        const val = parseInt(btn.dataset.seatPreset || btn.textContent, 10);
        const isActive = (val === seats);
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
        btn.disabled = !!readOnlyLobby;
    });
}

function renderLobbyUI() {
    const roleTag = document.getElementById("lobby-role-tag");
    if (roleTag) {
        if (!isHost && lobbyConnected) {
            roleTag.innerHTML = `<svg class="w-3.5 h-3.5 shrink-0"><use href="#ico-star"/></svg><span>Khách (Client)</span>`;
            roleTag.className = "inline-flex items-center gap-1.5 font-display text-xs sm:text-sm font-extrabold text-[#285c29] bg-[#dcecd9] px-3 py-1 rounded-sm border-2 border-[#1b1714] shadow-[2px_2px_0_#1b1714]";
        } else {
            roleTag.innerHTML = `<svg class="w-3.5 h-3.5 shrink-0"><use href="#ico-crown"/></svg><span>Chủ phòng (Host)</span>`;
            roleTag.className = "inline-flex items-center gap-1.5 font-display text-xs sm:text-sm font-extrabold text-[#1b1714] bg-[#fbf7ef] px-3 py-1 rounded-sm border-2 border-[#1b1714] shadow-[2px_2px_0_#1b1714]";
        }
    }

    const netControls = document.getElementById("lobby-network-controls");
    const preConnect = document.getElementById("pre-connect-actions");
    const roomCodeDisplay = document.getElementById("room-code-display");
    const startBtn = document.getElementById("btn-start-match");
    const waitBanner = document.getElementById("client-wait-banner");

    if (netControls) {
        netControls.classList.remove("hidden");
        if (lobbyConnected) {
            if (preConnect) preConnect.classList.add("hidden");
            if (roomCodeDisplay) roomCodeDisplay.classList.remove("hidden");
            const rcText = document.getElementById("room-code-text");
            if (rcText) rcText.innerText = G.room.code || "----";
        } else {
            if (preConnect) preConnect.classList.remove("hidden");
            if (roomCodeDisplay) roomCodeDisplay.classList.add("hidden");
        }
    }

    if (startBtn && waitBanner) {
        if (!isHost && lobbyConnected) {
            startBtn.classList.add("hidden");
            waitBanner.classList.remove("hidden");
        } else {
            startBtn.classList.remove("hidden");
            waitBanner.classList.add("hidden");
            startBtn.innerText = "🚀 BẮT ĐẦU TRẬN ĐẤU!";
        }
    }

    if (!isHost && lobbyConnected) {
        if (G.room.expansions) {
            const expImp = document.getElementById("exp-imploding");
            const expStr = document.getElementById("exp-streaking");
            const expBar = document.getElementById("exp-barking");
            const expBon = document.getElementById("exp-bonus");
            if (expImp) expImp.checked = !!G.room.expansions.imp;
            if (expStr) expStr.checked = !!G.room.expansions.str;
            if (expBar) expBar.checked = !!G.room.expansions.bar;
            if (expBon) expBon.checked = !!G.room.expansions.bonus;
        }
        const iqSl = document.getElementById("bot-iq-slider");
        if (iqSl && G.room.botIQ) {
            iqSl.value = G.room.botIQ;
            if (typeof updateBotIQSlider === "function") updateBotIQSlider(G.room.botIQ);
        }
    }

    const totalSeats = (G.room.slots && G.room.slots.length > 0) ? G.room.slots.length : clampLobbyMaxSlots(G.room.maxSlots || 10);
    G.room.maxSlots = totalSeats;
    const readOnlyLobby = (!isHost && lobbyConnected);

    const turnTimerToggleEl = document.getElementById("lobby-turn-timer-toggle");
    const turnTimerSecEl = document.getElementById("lobby-turn-timer-sec");
    if (turnTimerToggleEl) {
        turnTimerToggleEl.checked = Boolean(G.room.turnTimerEnabled);
        turnTimerToggleEl.disabled = readOnlyLobby;
    }
    if (turnTimerSecEl) {
        const secVal = Math.max(10, Math.min(120, parseInt(G.room.turnTimerSec || 20, 10) || 20));
        turnTimerSecEl.value = String(secVal);
        turnTimerSecEl.disabled = readOnlyLobby || !G.room.turnTimerEnabled;
        turnTimerSecEl.classList.toggle("opacity-50", !G.room.turnTimerEnabled);
    }

    const maxSlotsInp = document.getElementById("lobby-max-slots-input");
    if (maxSlotsInp) {
        if (document.activeElement !== maxSlotsInp || readOnlyLobby) {
            maxSlotsInp.value = String(totalSeats);
        }
        maxSlotsInp.disabled = readOnlyLobby;
    }
    const seatsHeading = document.getElementById("lobby-seats-heading");
    if (seatsHeading) {
        seatsHeading.innerText = `🪑 Sơ đồ ${totalSeats} ghế ngồi`;
    }
    const roomMaxEl = document.getElementById("room-code-max-players");
    if (roomMaxEl) {
        roomMaxEl.innerText = String(totalSeats);
    }
    syncLobbySeatPresetButtons(totalSeats, readOnlyLobby);

    renderLobbySlots();
    updateDeckSizeButtonsUI(G.room.deckSizeMode || "compact", G.room.customDeckCount || 60);
    const rulesTab = document.getElementById("lobby-tab-rules");
    if (rulesTab && !rulesTab.classList.contains("hidden")) {
        renderLobbyCardCountsEditor();
    }
}

function renderLobbySlots() {
    const grid = document.getElementById("lobby-slots-grid");
    if (!grid) return;
    const slots = G.room.slots || [];
    const maxSeats = slots.length || clampLobbyMaxSlots(G.room.maxSlots || 10);
    const readOnlyLobby = (!isHost && lobbyConnected);
    syncLobbySeatPresetButtons(maxSeats, readOnlyLobby);

    const humans = slots.filter(s => s.status === "human").length;
    const bots = slots.filter(s => s.status === "bot").length;
    const emptyCount = slots.filter(s => s.status === "empty").length;
    const summaryEl = document.getElementById("lobby-seats-summary");
    if (summaryEl) {
        const modeHint = (humans === 1 && bots === 0) ? " · 🎯 Solo Practice" : "";
        summaryEl.innerText = `${humans} người chơi · ${bots} Bot AI (${humans + bots}/${maxSeats} ghế)${modeHint}`;
    }

    const canManage = isHost || !lobbyConnected;
    const fillBtn = document.getElementById("btn-fill-bots");
    if (fillBtn) {
        fillBtn.classList.toggle("hidden", !canManage || emptyCount === 0);
    }
    const clearBotsBtn = document.getElementById("btn-clear-bots");
    if (clearBotsBtn) {
        clearBotsBtn.classList.toggle("hidden", !canManage || bots === 0);
    }

    // Ultra-fast compact list mode for large lobbies (25–200 seats) so mobile/desktop never lags rendering 200 DOM plaques
    if (maxSeats > 24) {
        grid.className = "grid grid-cols-1 sm:grid-cols-2 gap-1.5 lg:max-h-[340px] lg:overflow-y-auto casino-scroll pr-0.5 content-start";
        const parts = [];
        slots.forEach((slot, idx) => {
            if (!slot || (slot.status !== "human" && slot.status !== "bot")) return;
            const seatNum = idx + 1;
            const isSelf = slot.status === "human" && Boolean(slot.isSelf || (slot.clientToken && slot.clientToken === myClientToken));
            const fullName = escapeChatHtml(slot.name || (slot.status === "bot" ? "Bot AI" : "Người chơi"));
            const safeAv = escapeChatHtml(slot.avatar || "😺");
            const badge = slot.isHost
                ? `<span class="font-mono text-[10px] font-extrabold text-[#8c4308] bg-[#fff2be] border border-[#1b140f] px-1.5 rounded">HOST</span>`
                : (slot.status === "bot"
                    ? `<span class="font-mono text-[10px] font-extrabold text-[#5a422b] bg-[#e6d1a8] border border-[#1b140f] px-1.5 rounded">BOT</span>`
                    : `<span class="font-mono text-[10px] font-extrabold text-[#2f6e30] bg-[#e2f5dc] border border-[#1b140f] px-1.5 rounded">NGƯỜI</span>`);
            const actBtn = (canManage && !slot.isHost)
                ? `<button type="button" onclick="hostClearSlot(${idx})" class="tavern-chip-btn text-[11px] text-[#b52c1e] px-2 py-0.5 shrink-0" title="Gỡ khỏi ghế">✕</button>`
                : "";
            parts.push(`
                <div class="lobby-seat-compact-row ${isSelf ? 'is-self' : (slot.status === 'bot' ? 'is-bot' : '')}">
                    <div class="flex items-center gap-2 min-w-0 flex-1">
                        <span class="font-mono text-[11px] font-extrabold text-[#6b4f35] shrink-0">#${seatNum}</span>
                        <span class="text-lg leading-none shrink-0">${safeAv}</span>
                        <span class="text-xs font-extrabold text-[#1b140f] truncate" title="${fullName}">${fullName}${isSelf ? ' (Bạn)' : ''}</span>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">${badge}${actBtn}</div>
                </div>
            `);
        });
        if (emptyCount > 0) {
            const quickAddHtml = canManage ? `
                <div class="flex flex-wrap items-center gap-1.5">
                    <button type="button" onclick="hostFillEmptySlotsWithBots(1)" class="tavern-chip-btn text-xs">+1 Bot</button>
                    <button type="button" onclick="hostFillEmptySlotsWithBots(10)" class="tavern-chip-btn text-xs">+10 Bot</button>
                    <button type="button" onclick="hostFillEmptySlotsWithBots()" class="tavern-chip-btn text-xs font-extrabold">🤖 Điền hết (${emptyCount})</button>
                </div>
            ` : "";
            parts.push(`
                <div class="col-span-full flat-subpanel-2d p-3 flex flex-wrap items-center justify-between gap-2">
                    <div class="text-xs font-extrabold text-[#5a422b]">
                        🪑 Còn <span class="font-mono text-[#2f6e30]">${emptyCount}</span> ghế trống sẵn sàng đón người chơi (tối đa ${maxSeats} người)
                    </div>
                    ${quickAddHtml}
                </div>
            `);
        }
        grid.innerHTML = parts.join("");
        return;
    }

    grid.className = "grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 lg:max-h-[340px] lg:overflow-y-auto casino-scroll pr-0.5 content-start";
    grid.innerHTML = slots.map((slot, idx) => {
        const seatNum = idx + 1;
        if (slot.status === "human") {
            const isSelf = Boolean(slot.isSelf || (slot.clientToken && slot.clientToken === myClientToken));
            const roleLabel = slot.isHost
                ? `<span class="font-mono text-[11px] sm:text-xs font-extrabold text-[#8c4308] inline-flex items-center gap-1"><svg class="w-3.5 h-3.5 sm:w-4 sm:h-4"><use href="#ico-crown"/></svg>HOST</span>`
                : `<span class="font-mono text-[11px] sm:text-xs font-extrabold text-[#2f6e30] inline-flex items-center gap-1"><svg class="w-3.5 h-3.5 sm:w-4 sm:h-4"><use href="#ico-star"/></svg>NGƯỜI</span>`;
            const kickBtn = (canManage && !slot.isHost)
                ? `<button type="button" onclick="hostClearSlot(${idx})" class="tavern-chip-btn text-xs text-[#b52c1e]">Mời ra</button>`
                : "";
            const fullName = escapeChatHtml(slot.name || "Người chơi");
            const safeAv = escapeChatHtml(slot.avatar || "😺");
            return `
                <div class="tavern-seat-plaque ${isSelf ? 'is-self' : 'is-human'} p-2.5 sm:p-3 flex flex-col justify-between gap-2 min-h-[118px]">
                    <div class="flex items-center justify-between gap-1">
                        <span class="font-mono text-xs font-extrabold text-[#6b4f35]">#${seatNum}</span>
                        ${roleLabel}
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-2xl sm:text-3xl shrink-0 leading-none">${safeAv}</span>
                        <div class="min-w-0 flex-1">
                            <div title="${fullName}${isSelf ? ' (Bạn)' : ''}" class="text-[13px] sm:text-sm font-extrabold text-[#23170e] leading-tight line-clamp-2 break-words">${fullName}</div>
                            <div class="text-[11px] sm:text-xs text-[#2f6e30] font-extrabold mt-0.5">${isSelf ? "✦ Bạn · Sẵn sàng!" : "✦ Sẵn sàng!"}</div>
                        </div>
                    </div>
                    <div class="flex justify-end min-h-[22px]">${kickBtn}</div>
                </div>
            `;
        }

        if (slot.status === "bot") {
            const botControls = canManage ? `
                <div class="flex items-center gap-1.5 mt-0.5">
                    <button type="button" onclick="hostAssignRandomBotToSlot(${idx})" class="tavern-chip-btn flex-1 text-xs" title="Đổi ngẫu nhiên Bot khác">🎲 Đổi</button>
                    <button type="button" onclick="hostClearSlot(${idx})" class="tavern-chip-btn text-xs text-[#b52c1e]" title="Gỡ Bot">✕</button>
                </div>
            ` : `<div class="text-xs font-bold text-[#6b4f35]">AI điều khiển</div>`;
            const botName = escapeChatHtml(slot.name || "Bot AI");
            const safeBotAv = escapeChatHtml(slot.avatar || "🤖");

            return `
                <div class="tavern-seat-plaque is-bot p-2.5 sm:p-3 flex flex-col justify-between gap-2 min-h-[118px]">
                    <div class="flex items-center justify-between gap-1">
                        <span class="font-mono text-xs font-extrabold text-[#6b4f35]">#${seatNum}</span>
                        <span class="font-mono text-[11px] sm:text-xs font-extrabold text-[#5a422b] inline-flex items-center gap-1"><svg class="w-3.5 h-3.5 sm:w-4 sm:h-4"><use href="#ico-gear"/></svg>BOT</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-2xl sm:text-3xl shrink-0 leading-none">${safeBotAv}</span>
                        <div class="min-w-0 flex-1">
                            <div title="${botName}" class="text-[13px] sm:text-sm font-extrabold text-[#23170e] leading-tight line-clamp-2 break-words">${botName}</div>
                        </div>
                    </div>
                    ${botControls}
                </div>
            `;
        }

        const emptyActions = canManage ? `
            <div class="flex items-center gap-1.5">
                <button type="button" onclick="hostAssignRandomBotToSlot(${idx})" class="tavern-chip-btn flex-1 text-xs">
                    + Thêm Bot
                </button>
            </div>
        ` : `<div class="text-xs font-bold text-[#7a6045] text-center">Ghế trống</div>`;

        return `
            <div class="tavern-seat-plaque is-empty p-3 flex flex-col justify-between gap-2 min-h-[120px]">
                <div class="flex items-center justify-between">
                    <span class="font-mono text-xs font-bold text-[#7a6045]">#${seatNum}</span>
                    <span class="font-mono text-xs font-extrabold text-[#2f6e30]">TRỐNG</span>
                </div>
                <div class="text-center text-xs sm:text-sm font-bold text-[#7a6045] my-auto">Chờ người vào...</div>
                ${emptyActions}
            </div>
        `;
    }).join("");
}

function connectCloudRoom(code, onReadyCallback, wantHost = false) {
    disconnectRoomSocket(false);
    wsExplicitClosed = false;
    wsWantHost = !!wantHost;
    wsReconnectAttempts = 0;
    wsCurrentRoomCode = String(code || "").trim();

    let readyFired = false;

    const openSocket = (isReconnectAttempt) => {
        if (wsExplicitClosed || (G && G.isSandboxMode)) return;
        const proto = location.protocol === "https:" ? "wss://" : "ws://";
        const wsUrl = `${proto}${location.host}/ws`;
        let ws;
        try {
            ws = new WebSocket(wsUrl);
        } catch (err) {
            showLobbyNotice("❌ Không thể khởi tạo kết nối WebSocket đến máy chủ!");
            return;
        }
        roomWs = ws;
        wsConnectStartedAt = Date.now();

        ws.onopen = () => {
            if (roomWs !== ws || wsExplicitClosed) return;
            if (wsReconnectTimer) {
                clearTimeout(wsReconnectTimer);
                wsReconnectTimer = null;
            }
            wsReconnectAttempts = 0;
            wsMissedPongs = 0;
            wsLastMessageAt = Date.now();
            wsPingSentAt = 0;
            conn.open = true;
            conn.sendRaw({
                type: "JOIN_WS",
                code: wsCurrentRoomCode,
                token: myClientToken,
                sessionSecret: getStoredRoomSessionSecret(wsCurrentRoomCode),
                name: myProfile.name,
                avatar: myProfile.avatar,
                wantHost: isReconnectAttempt ? (isHost && !gameStarted && wsWantHost) : wsWantHost
            });
            if (wsPingTimer) clearInterval(wsPingTimer);
            wsPingTimer = setInterval(() => {
                if (roomWs !== ws || ws.readyState !== WebSocket.OPEN) return;
                if (wsPingSentAt > 0 && Date.now() - wsPingSentAt > 9000) {
                    wsMissedPongs++;
                }
                wsPingSentAt = Date.now();
                conn.sendRaw({ type: "PING", t: wsPingSentAt });
            }, 12000);

            // Gentle zombie watchdog: never self-kill while tab is hidden or on a single jittery tick!
            if (wsZombieTimer) clearInterval(wsZombieTimer);
            wsZombieTimer = setInterval(() => {
                if (roomWs !== ws || wsExplicitClosed) return;
                if (document.visibilityState === "hidden") return;
                const silentMs = Date.now() - wsLastMessageAt;
                if (wsMissedPongs >= 2 && silentMs > 22000) {
                    wsMissedPongs = 0;
                    wsPingSentAt = 0;
                    try { ws.close(4000, "Ping timeout"); } catch (e) {}
                }
            }, 4000);
        };

        ws.onmessage = (event) => {
            if (roomWs !== ws || (G && G.isSandboxMode)) return;
            wsLastMessageAt = Date.now();
            wsPingSentAt = 0;
            wsMissedPongs = 0;
            let msg;
            try {
                msg = JSON.parse(event.data);
            } catch (e) {
                return;
            }
            if (!msg || typeof msg !== "object") return;
            if (msg.type === "PONG") {
                if (typeof msg.t === "number") {
                    wsRttMs = Math.max(1, Date.now() - msg.t);
                }
                return;
            }
            if (typeof VoiceChat !== "undefined" && VoiceChat.handleWsMessage(msg)) {
                return;
            }

            if (msg.type === "CMD_ACK") {
                localActionLockUntil = 0;
                return;
            }

            if (msg.type === "WS_WELCOME") {
                isHost = (msg.role === "host");
                if (msg.roomCode) {
                    G.room.code = msg.roomCode;
                    saveActiveRoomSession(msg.roomCode);
                    if (msg.sessionSecret) storeRoomSessionSecret(msg.roomCode, msg.sessionSecret);
                }
                const banner = document.getElementById("rejoin-room-banner");
                if (banner) banner.classList.add("hidden");

                if (typeof VoiceChat !== "undefined") {
                    VoiceChat.bindTransport("room", (payload) => {
                        if (roomWs && roomWs.readyState === WebSocket.OPEN) {
                            roomWs.send(JSON.stringify(payload));
                            return true;
                        }
                        return false;
                    }, true);
                }

                if (msg.gameStarted && msg.state) {
                    gameStarted = true;
                    lobbyConnected = true;
                    setArenaVisible(true);
                    handleServerState({ type: "STATE", state: msg.state });
                    G.paused = msg.paused || null;
                    renderUI();
                    flushPendingOutboundCommands();
                    if (msg.rejoined) {
                        showGameNotice(`🎉 Đã kết nối lại vào phòng #${msg.roomCode}!`, 3200);
                    }
                    return;
                }

                if (msg.lobbyRoom && !isHost) {
                    hasReceivedLobbyFromHost = true;
                    G.room = msg.lobbyRoom;
                    const statusEl = document.getElementById("host-status-text");
                    if (statusEl) statusEl.innerText = "✅ Đã kết nối phòng siêu tốc! Đang chờ Chủ phòng bấm Bắt đầu...";
                    renderLobbyUI();
                }

                flushPendingOutboundCommands();

                if (!readyFired && typeof onReadyCallback === "function") {
                    readyFired = true;
                    onReadyCallback(msg);
                } else if (isHost && !gameStarted) {
                    broadcastLobbyUpdate();
                }
                return;
            }

            if (msg.type === "JOIN_REJECTED") {
                if (!msg.targetToken || msg.targetToken === myClientToken) {
                    disconnectRoomSocket(false);
                    clearActiveRoomSession();
                    lobbyConnected = false;
                    hasReceivedLobbyFromHost = false;
                    isHost = true;
                    gameStarted = false;
                    G.room.code = "";
                    G.room.slots = createInitialLobbySlots();
                    setArenaVisible(false);
                    renderLobbyUI();
                    showLobbyNotice("❌ " + (msg.reason || "Không thể vào phòng!"), 5000);
                }
                return;
            }

            if (msg.type === "LOBBY_UPDATE" && msg.room) {
                if (!isHost) {
                    hasReceivedLobbyFromHost = true;
                    G.room = msg.room;
                    const statusEl = document.getElementById("host-status-text");
                    if (statusEl) statusEl.innerText = "✅ Đã kết nối phòng siêu tốc! Đang chờ Chủ phòng bấm Bắt đầu...";
                    renderLobbyUI();
                }
                return;
            }

            if (msg.type === "STATE") {
                setArenaVisible(true);
                handleServerState(msg);
                return;
            }

            if (msg.type === "PROMOTE_HOST") {
                handlePromoteHost(msg);
                return;
            }

            if (msg.type === "HOST_MIGRATED") {
                G.paused = msg.paused || null;
                const noticeTxt = `👑 ${msg.oldHostName || "Chủ phòng cũ"} đã rời phòng — ${msg.newHostName} đã tiếp quản quyền Chủ phòng!`;
                if (gameStarted) {
                    showGameNotice(noticeTxt, 5200);
                    renderUI();
                } else {
                    showLobbyNotice(noticeTxt, 4500);
                    renderLobbyUI();
                }
                return;
            }

            if (msg.type === "PLAYER_DISCONNECTED") {
                handlePlayerDisconnected(msg);
                return;
            }

            if (msg.type === "PLAYER_REJOINED") {
                handlePlayerRejoined(msg);
                return;
            }

            if (msg.type === "PAUSE_UPDATE") {
                G.paused = msg.paused || null;
                if (msg.notice && gameStarted) {
                    showGameNotice(msg.notice, 4200);
                }
                if (gameStarted) renderUI();
                return;
            }

            if (msg.type === "RELAY" && msg.payload) {
                const data = msg.payload;
                if (data.type === "EMOJI") {
                    spawnFloatingEmoji(data.emoji, data.senderName);
                    return;
                }
                if (data.type === "CHAT") {
                    handleIncomingTableChat(data);
                    return;
                }
                if (data.type === "BOT_THINK") {
                    if (G && Array.isArray(G.players) && data.matchEpoch === G.matchEpoch) {
                        const bp = getPlayerById(data.playerId);
                        if (bp) {
                            bp.thinking = !!data.thinking;
                            // O(1) targeted DOM update — zero full-board re-render lag!
                            const node = document.getElementById(`player-node-${bp.id}`);
                            if (node) {
                                node.classList.toggle("is-thinking", bp.thinking);
                                const slot = node.querySelector(".opp-think-slot");
                                if (slot) slot.classList.toggle("hidden", !bp.thinking);
                            }
                        }
                    }
                    return;
                }
                if (data.type === "NOPE_TICK") {
                    if (G && G.pendingNope && data.matchEpoch === G.matchEpoch) {
                        G.pendingNope.timer = data.timer;
                        G.pendingNope.remainingMs = Math.max(0, data.timer * 1000);
                        G.pendingNope._localSyncedAt = performance.now();
                        updateNopeTimerOnly();
                    }
                    return;
                }
                if (data.type === "EMERGENCY_TICK") {
                    if (G && G.coop && G.coop.emergencySave && data.matchEpoch === G.matchEpoch) {
                        G.coop.emergencySave.timer = data.timer;
                        G.coop.emergencySave.remainingMs = Math.max(0, data.timer * 1000);
                        G.coop.emergencySave._localSyncedAt = performance.now();
                        updateEmergencyTimerOnly();
                    }
                    return;
                }
                if (data.type === "JOIN_REJECTED" && data.targetToken === myClientToken) {
                    disconnectRoomSocket(false);
                    clearActiveRoomSession();
                    lobbyConnected = false;
                    hasReceivedLobbyFromHost = false;
                    isHost = true;
                    gameStarted = false;
                    G.room.code = "";
                    G.room.slots = createInitialLobbySlots();
                    renderLobbyUI();
                    showLobbyNotice("❌ " + (data.reason || "Không thể vào phòng!"), 5000);
                    return;
                }
                if (data.type === "CLOSE_ROOM") {
                    clearActiveRoomSession();
                    showGameNotice("Chủ phòng đã đóng phòng chơi!", 3200);
                    setTimeout(() => {
                        if (typeof leaveRoom === "function") leaveRoom(true);
                    }, 900);
                    return;
                }

                if (isHost) {
                    if (data.cmd === "JOIN_LOBBY") {
                        handleHostLobbyJoin(data);
                        return;
                    }
                    if (data.cmd === "UPDATE_PROFILE") {
                        const s = G.room.slots.find(x => x.status === "human" && x.clientToken === data.clientToken);
                        if (s) {
                            s.name = sanitizeSafeTextField(data.name, 16, "Người chơi");
                            s.avatar = sanitizeSafeTextField(data.avatar, 8, "😀");
                            renderLobbyUI();
                            broadcastLobbyUpdate();
                        }
                        return;
                    }
                    if (data.cmd === "LEAVE_LOBBY") {
                        const s = G.room.slots.find(x => x.status === "human" && x.clientToken === data.clientToken);
                        if (s && !s.isHost) {
                            s.status = "empty";
                            s.clientToken = null;
                            s.name = "";
                            s.avatar = "";
                            s.isBot = false;
                            renderLobbyUI();
                            broadcastLobbyUpdate();
                            showLobbyNotice(`👋 Một người chơi vừa rời ghế #${s.slotIndex + 1}.`);
                        }
                        return;
                    }
                    if (data.cmd === "CLIENT_JOINED") {
                        if (gameStarted) syncState(null, true);
                        return;
                    }
                    // Deduplicate retried client commands by _cmdId
                    if (data._cmdId) {
                        if (processedCmdIds.has(data._cmdId)) {
                            if (msg.sender) conn.sendRaw({ type: "CMD_ACK", targetToken: msg.sender, cmdId: data._cmdId });
                            return;
                        }
                        processedCmdIds.add(data._cmdId);
                        processedCmdQueue.push(data._cmdId);
                        if (processedCmdQueue.length > 80) {
                            const oldId = processedCmdQueue.shift();
                            processedCmdIds.delete(oldId);
                        }
                    }
                    const seqBefore = G.stateSeq || 0;
                    handleClientCommand(data);
                    // If command didn't emit a STATE broadcast (e.g., race/invalid click), send instant CMD_ACK to unlock client!
                    if ((G.stateSeq || 0) === seqBefore && msg.sender && data._cmdId) {
                        conn.sendRaw({ type: "CMD_ACK", targetToken: msg.sender, cmdId: data._cmdId });
                    }
                }
            }
        };

        ws.onerror = () => {
            // onclose sẽ xử lý tự động kết nối lại ngay lập tức
        };

        ws.onclose = () => {
            if (roomWs !== ws) return;
            roomWs = null;
            conn.open = false;
            wsPingSentAt = 0;
            if (wsPingTimer) {
                clearInterval(wsPingTimer);
                wsPingTimer = null;
            }
            if (wsZombieTimer) {
                clearInterval(wsZombieTimer);
                wsZombieTimer = null;
            }
            if (!wsExplicitClosed && (lobbyConnected || gameStarted) && wsCurrentRoomCode && !G.isSandboxMode) {
                wsReconnectAttempts++;
                // Fast initial reconnect lands inside the server's 6.5s silent grace window!
                const baseDelay = wsReconnectAttempts === 1 ? 180 : Math.min(2800, 220 + wsReconnectAttempts * 360);
                const jitter = Math.floor(Math.random() * 140);
                if (wsReconnectAttempts === 3 && gameStarted) {
                    showGameNotice("📡 Đang khôi phục kết nối phòng...", 2400);
                }
                if (wsReconnectTimer) clearTimeout(wsReconnectTimer);
                wsReconnectTimer = setTimeout(() => {
                    wsReconnectTimer = null;
                    openSocket(true);
                }, baseDelay + jitter);
            }
        };
    };

    openSocket(false);
}

// Wakeup probe & instant 1-hop SYNC_REQ when switching back to app/tab or regaining network
function probeOrRecoverRoomConnection() {
    if (wsExplicitClosed || !(lobbyConnected || gameStarted) || !wsCurrentRoomCode || (G && G.isSandboxMode)) return;
    if (roomWs && roomWs.readyState === WebSocket.CONNECTING) {
        // Don't tear down a fresh connecting socket; only recover if stuck > 5s
        if (Date.now() - wsConnectStartedAt < 5000) return;
    }
    if (!roomWs || roomWs.readyState === WebSocket.CLOSED || roomWs.readyState === WebSocket.CLOSING || roomWs.readyState === WebSocket.CONNECTING) {
        if (wsReconnectTimer) {
            clearTimeout(wsReconnectTimer);
            wsReconnectTimer = null;
        }
        connectCloudRoom(wsCurrentRoomCode, null, isHost);
        return;
    }
    if (roomWs.readyState === WebSocket.OPEN) {
        wsMissedPongs = 0;
        if (Date.now() - wsLastMessageAt > 8000) {
            wsPingSentAt = Date.now();
            conn.sendRaw({ type: "PING", t: wsPingSentAt });
        }
        if (!isHost && gameStarted) {
            conn.sendRaw({ type: "SYNC_REQ", lastSeq: lastStateSeqReceived });
        }
    }
}
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") probeOrRecoverRoomConnection();
});
window.addEventListener("pageshow", probeOrRecoverRoomConnection);
window.addEventListener("online", probeOrRecoverRoomConnection);

function handleHostLobbyJoin(data) {
    if (!data || !data.clientToken) return;
    if (gameStarted) {
        const existingPlayer = G.players.find(p => p.clientToken === data.clientToken);
        if (existingPlayer) {
            existingPlayer.disconnected = false;
            syncState();
        } else {
            conn.send({ type: "JOIN_REJECTED", targetToken: data.clientToken, reason: "Trận đấu đang diễn ra, không thể vào thêm!" });
        }
        return;
    }

    let slot = G.room.slots.find(s => s.status === "human" && s.clientToken === data.clientToken);
    if (!slot) {
        slot = G.room.slots.find(s => s.status === "empty");
    }
    if (!slot) {
        conn.send({ type: "JOIN_REJECTED", targetToken: data.clientToken, reason: "Phòng đã đầy hoặc các ghế trống đã bị Chủ phòng khóa!" });
        return;
    }

    slot.status = "human";
    slot.clientToken = data.clientToken;
    slot.name = sanitizeSafeTextField(data.name, 16, "Khách");
    slot.avatar = sanitizeSafeTextField(data.avatar, 8, "😀");
    slot.isBot = false;
    slot.botTemplateIndex = null;

    const statusEl = document.getElementById("host-status-text");
    if (statusEl) {
        const humanCnt = G.room.slots.filter(s => s.status === "human").length;
        statusEl.innerText = `✅ Phòng đang mở (${humanCnt} người chơi thật đã vào)!`;
    }
    renderLobbyUI();
    broadcastLobbyUpdate();
}

function checkRoomConnectRateLimit() {
    const now = Date.now();
    const elapsed = now - lastRoomConnectAttemptAt;
    if (elapsed < 1200) {
        const remain = ((1200 - elapsed) / 1000).toFixed(1);
        showLobbyNotice(`⏳ Vui lòng chờ ${remain}s trước khi kết nối phòng!`);
        return false;
    }
    lastRoomConnectAttemptAt = now;
    return true;
}

function generateSecureRoomCode(length = 4) {
    if (length === 4) {
        if (window.crypto && typeof window.crypto.getRandomValues === "function") {
            const buf = new Uint32Array(1);
            window.crypto.getRandomValues(buf);
            return String(1000 + (buf[0] % 9000));
        }
        return String(Math.floor(1000 + Math.random() * 9000));
    }
    let out = "";
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
        const bytes = new Uint8Array(length);
        window.crypto.getRandomValues(bytes);
        for (let i = 0; i < length; i++) {
            out += String(bytes[i] % 10);
        }
        return out;
    }
    for (let i = 0; i < length; i++) {
        out += String(Math.floor(Math.random() * 10));
    }
    return out;
}

function onJoinCodeInput(valOrEl) {
    const raw = (valOrEl && typeof valOrEl === "object" && "value" in valOrEl) ? valOrEl.value : valOrEl;
    const cleaned = String(raw || "").replace(/\D/g, "").slice(0, 5);
    if (valOrEl && typeof valOrEl === "object" && "value" in valOrEl && valOrEl.value !== cleaned) {
        valOrEl.value = cleaned;
    }
    if (cleaned === "12345" && !sandboxAutoEntering && !gameStarted) {
        sandboxAutoEntering = true;
        enterSecretSandboxRoom();
    }
}

function enterSecretSandboxRoom() {
    disconnectRoomSocket(false);
    lobbyConnected = false;
    hasReceivedLobbyFromHost = false;
    isHost = true;
    gameStarted = true;
    sandboxDrawerOpen = true;
    G.room.mode = "sandbox";
    G.isSandboxMode = true;
    const joinInp = document.getElementById("join-code-input");
    if (joinInp) joinInp.value = "";
    setArenaVisible(true);
    initGameHost();
    sandboxAutoEntering = false;
}

function createRoom() {
    if (!checkRoomConnectRateLimit()) return;

    disconnectRoomSocket(false);
    const code = generateSecureRoomCode(4);
    isHost = true;
    myPlayerId = 0;
    gameStarted = false;
    lobbyConnected = true;
    hasReceivedLobbyFromHost = true;
    G.isSandboxMode = false;
    G.room.mode = "normal";
    G.room.code = code;

    if (!G.room.slots || G.room.slots.length === 0) {
        G.room.slots = createInitialLobbySlots(G.room.maxSlots || 10);
    }
    G.room.slots[0].name = myProfile.name;
    G.room.slots[0].avatar = myProfile.avatar;
    G.room.slots[0].clientToken = myClientToken;
    G.room.slots[0].isHost = true;

    renderLobbyUI();
    const statusEl = document.getElementById("host-status-text");
    if (statusEl) statusEl.innerText = "🔄 Đang mở phòng kết nối siêu tốc...";

    connectCloudRoom(code, () => {
        if (statusEl) statusEl.innerText = "✅ Phòng đã sẵn sàng! Gửi mã 4 số cho bạn bè hoặc bấm Bắt đầu.";
        broadcastLobbyUpdate();
    }, true);
}

function joinRoom(forcedCode = null) {
    const inp = document.getElementById("join-code-input");
    const rawCode = forcedCode !== null ? forcedCode : (inp ? inp.value : "");
    const code = String(rawCode || "").trim().replace(/\D/g, "");
    if (code === "12345") {
        enterSecretSandboxRoom();
        return;
    }
    if (!/^\d{4}$/.test(code)) {
        showLobbyNotice("⚠️ Vui lòng nhập đúng mã phòng gồm 4 chữ số!");
        return;
    }
    if (forcedCode === null && !checkRoomConnectRateLimit()) return;

    disconnectRoomSocket(false);
    isHost = false;
    gameStarted = false;
    lobbyConnected = true;
    hasReceivedLobbyFromHost = false;
    G.isSandboxMode = false;
    G.room.mode = "normal";
    G.room.code = code;

    renderLobbyUI();
    const statusEl = document.getElementById("host-status-text");
    if (statusEl) statusEl.innerText = "⏳ Đang kết nối vào phòng #" + code + "...";

    connectCloudRoom(code, () => {
        // Máy chủ tự động gửi JOIN_LOBBY tới Host hoặc tự động phục hồi ghế nếu trận đấu đang diễn ra
    }, false);
}

async function checkSavedRoomOnLoad() {
    const banner = document.getElementById("rejoin-room-banner");
    if (!banner || lobbyConnected || gameStarted) return;
    let savedObj = null;
    try {
        const raw = localStorage.getItem("meono_last_room_v1");
        if (raw) savedObj = JSON.parse(raw);
    } catch (e) {}
    if (!savedObj || !savedObj.code) return;
    if (Date.now() - (savedObj.savedAt || 0) > 2 * 60 * 60 * 1000) {
        clearActiveRoomSession();
        return;
    }

    try {
        const q = new URLSearchParams({ token: myClientToken });
        const resp = await fetch(`/api/room/${encodeURIComponent(savedObj.code)}/status?${q.toString()}`);
        if (!resp.ok) return;
        const info = await resp.json();
        if (info && info.exists && info.canRejoin && !info.finished) {
            savedRejoinRoomCode = info.code;
            const txt = document.getElementById("rejoin-room-text");
            if (txt) {
                const stateLabel = info.gameStarted
                    ? (info.paused ? "đang TẠM DỪNG chờ bạn" : "đang diễn ra")
                    : "đang mở tại sảnh chờ";
                txt.innerText = `Phòng #${info.code} (${stateLabel})`;
            }
            banner.classList.remove("hidden");
        } else {
            clearActiveRoomSession();
        }
    } catch (e) {}
}

function rejoinSavedRoom() {
    if (!savedRejoinRoomCode) return;
    joinRoom(savedRejoinRoomCode);
}

function dismissSavedRoomBanner() {
    clearActiveRoomSession();
}

function leaveLobby() {
    clearActiveRoomSession();
    disconnectRoomSocket(true);
    isHost = true;
    lobbyConnected = false;
    hasReceivedLobbyFromHost = false;
    gameStarted = false;
    G.room.code = "";
    G.room.slots = createInitialLobbySlots();
    setArenaVisible(false);
    renderLobbyUI();
}

function startLobbyMatch() {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("⏳ Chỉ Chủ phòng mới có quyền bấm Bắt đầu!");
        return;
    }

    const activeSlots = (G.room.slots || []).filter(s => s.status === "human" || s.status === "bot");
    if (activeSlots.length === 0) {
        showLobbyNotice("⚠️ Cần ít nhất 1 người chơi trên bàn để bắt đầu!");
        return;
    }

    G.room.mode = "normal";
    G.isSandboxMode = false;

    isHost = true;
    gameStarted = true;
    sandboxDrawerOpen = true;
    if (G.room.code) saveActiveRoomSession(G.room.code);
    setArenaVisible(true);
    initGameHost();
}

let _savedWarmupRoomState = null;

window.startTournamentWarmupBotMatch = function() {
    disconnectRoomSocket(false);
    _savedWarmupRoomState = {
        maxSlots: G.room.maxSlots,
        slots: Array.isArray(G.room.slots) ? G.room.slots.slice() : [],
        mode: G.room.mode,
    };
    lobbyConnected = false;
    hasReceivedLobbyFromHost = false;
    isHost = true;
    gameStarted = true;
    G.isSandboxMode = false;
    G.room.mode = "normal";
    G.room.slots = createInitialLobbySlots(4);
    setArenaVisible(true);
    initGameHost();
};

window.abortWarmupToTournament = function() {
    if (nopeInterval) { clearInterval(nopeInterval); nopeInterval = null; }
    if (emergencyInterval) { clearInterval(emergencyInterval); emergencyInterval = null; }
    if (localNopeTicker) { clearInterval(localNopeTicker); localNopeTicker = null; }
    if (localEmergencyTicker) { clearInterval(localEmergencyTicker); localEmergencyTicker = null; }
    pendingActionData = null;
    gameStarted = false;
    lastStateSeqReceived = -1;
    currentMatchEpoch = 0;
    if (G) {
        G.winner = null;
        G.paused = null;
        G.pendingNope = null;
        if (_savedWarmupRoomState) {
            G.room.maxSlots = _savedWarmupRoomState.maxSlots;
            G.room.slots = _savedWarmupRoomState.slots;
            G.room.mode = _savedWarmupRoomState.mode;
            _savedWarmupRoomState = null;
        }
    }
    const goModal = document.getElementById("gameover-modal");
    if (goModal) goModal.classList.replace("flex", "hidden");
    const pModal = document.getElementById("pause-modal");
    if (pModal) pModal.classList.replace("flex", "hidden");
    setArenaVisible(false);
};

function performLeaveRoom() {
    if (typeof VoiceChat !== "undefined") {
        VoiceChat.leave(true);
    }
    setArenaVisible(false);
    if (G && G.isSandboxMode) {
        location.reload();
        return;
    }
    if (G && G.winner) {
        clearActiveRoomSession();
    }
    // Gửi EXPLICIT_LEAVE để máy chủ chuyển quyền Chủ phòng + Tạm dừng ván đấu thay vì đá mọi người ra!
    disconnectRoomSocket(true);
    setTimeout(() => location.reload(), 120);
}

function leaveRoom(skipConfirm = false) {
    if (window.TournamentClient && window.TournamentClient.isActive()) {
        if (window.TournamentClient.isInWarmup()) {
            if (!skipConfirm && typeof openAppConfirm === "function") {
                openAppConfirm("Bạn có chắc muốn rời trận khởi động để quay về giải đấu?", () => {
                    window.TournamentClient.exitWarmupBackToLobby();
                });
                return;
            }
            window.TournamentClient.exitWarmupBackToLobby();
        } else {
            window.TournamentClient.leaveTournament(skipConfirm);
        }
        return;
    }
    if (!skipConfirm && typeof openAppConfirm === "function") {
        openAppConfirm("Bạn có chắc muốn rời bàn đấu để về sảnh chính?", performLeaveRoom);
        return;
    }
    performLeaveRoom();
}

function requestRestart() {
    if (window.TournamentClient && window.TournamentClient.isActive() && !window.TournamentClient.isInWarmup()) return;
    sendCommand({ cmd: "RESTART" });
}

// ==================== TRẠNG THÁI GAME ====================
let G = {
    matchEpoch: 0,
    stateSeq: 0,
    paused: null,
    botIQ: 400,
    gameMode: "normal",
    isSoloPractice: false,
    isSandboxMode: false,
    sandboxXRay: false,
    room: {
        code: "",
        mode: "normal",
        bossType: 1,
        maxSlots: 10,
        botIQ: 400,
        turnTimerEnabled: false,
        turnTimerSec: 20,
        deckSizeMode: "compact",
        customDeckCount: 60,
        customCardCounts: null,
        expansions: { imp: true, str: true, bar: true, bonus: true },
        slots: []
    },
    turnTimerEnabled: false,
    turnDurationMs: 20000,
    turnDeadlineAt: 0,
    players: [],
    deckCount: 0,
    discardPile: [],
    currentTurn: 0,
    recentTurnIds: [],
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
    sharedFutureView: null,
    waitingAugmentChoice: null,  // PHASE 4: Chọn Lõi Công Nghệ đầu trận
    waitingTeamArmory: null,     // PHASE 4: Kho Báu Đồng Đội mỗi 5 vòng
    teamAugments: { p1: [], p2: [] },
    bossMutators: [],
    matchStats: {
        p1Damage: 0,
        p2Damage: 0,
        p1Saves: 0,
        p2Saves: 0,
        p1BombsBaited: 0,
        p2BombsBaited: 0,
        teamMisplays: 0,
        p1Misplays: 0,
        p2Misplays: 0,
        roundsPlayed: 1,
        lastBombTrapSetterId: 0
    },
    roguelikeFxTrigger: null,
    winner: null,
    victimAlerts: [],
    boomTriggerCount: 0,
    fxTrigger: null,
    drawAnimTrigger: null,
    boss: {
        id: 99,
        type: 1,
        hp: 250,
        maxHp: 250,
        shield: 0,
        enraged: false
    },
    bossState: {
        type: 1,
        currentIntent: null,
        intentNullified: false,
        enrageTriggered: false,
        shieldLayers: 0,
        ironLayerBuffer: 0,
        nopeImmunityUsedThisRound: false,
        runeShieldUsed: false,
        selfDestructTriggered: false
    },
    coop: {
        active: false,
        teamLives: 2,
        maxTeamLives: 2,
        supportCooldown: 0,
        p1Reinforce: false,
        p2Reinforce: false,
        p2PendingCoverReduction: 0,
        forceNextDrawBottom: false,
        teamExplodedThisRound: false,
        bossHp: 250,
        bossMaxHp: 250,
        bossShield: 0,
        pendingHumanPenaltyTurns: 0,
        emergencySave: null,
        bossIntent: null,
        bossSkillUsedThisTurn: false,
        supportFxTrigger: null,
        pingTrigger: null,
        sixthSenseTopBomb: false,
        p1LastCategoryInRound: null,
        decoyProtectedIds: [],
        noEscapeLockRounds: 0,
        skipBossNextTurn: false,
        cosmicReversalUsed: false,
        doubleCounterActors: [],
        doubleCounterFirstAt: 0,
        armoryOpenedAtRounds: [],
        wingmanDirective: {
            topIsBombAlert: false,
            burstDamageOrder: false,
            helpRequested: false
        }
    }
};

let hostDeck = [], hostBossDeck = [], towerStashPool = [], nopeInterval = null, emergencyInterval = null, pendingActionData = null;
let lastBoomSeen = 0, lastFxIdSeen = 0, lastDrawAnimIdSeen = 0, lastSupportFxIdSeen = 0, lastRoguelikeFxIdSeen = 0;
let lastSixthSenseAlertSeq = -1;
let isAnimatingStealFlip = false;
let nextEventId = 1;

function nextId() { return ++nextEventId; }

function rollBossMutatorsForBoss(bossType) {
    if (typeof BOSS_MUTATOR_CATALOG === "undefined" || !Array.isArray(BOSS_MUTATOR_CATALOG)) return [];
    const allIds = BOSS_MUTATOR_CATALOG.map(m => m.id);
    const shuffled = allIds.slice().sort(() => Math.random() - 0.5);
    const count = bossType <= 1 ? 1 : (bossType <= 3 ? 2 : 3);
    return shuffled.slice(0, count);
}

function rollThreeTieredAugments(excludeIds = []) {
    if (typeof AUGMENT_CATALOG === "undefined" || !Array.isArray(AUGMENT_CATALOG)) return [];
    const avail = AUGMENT_CATALOG.filter(a => !excludeIds.includes(a.id));
    const pool = (avail.length >= 3 ? avail : AUGMENT_CATALOG).slice().sort(() => Math.random() - 0.5);
    return pool.slice(0, 3).map(a => a.id);
}

function applyInitialAugmentEffects() {
    if (G.gameMode !== "coop" || !G.coop) return;
    const allies = G.players.filter(p => !p.isBoss && p.alive).sort((a, b) => a.id - b.id);

    // AUG_6_TACTICAL_POUCH: Túi Đệm Chiến Thuật -> Tăng giới hạn khởi đầu lên 8 lá (+1 lá an toàn cho mỗi đồng đội)
    if (typeof teamHasAugment === "function" && teamHasAugment("AUG_6_TACTICAL_POUCH")) {
        allies.forEach(al => {
            const safeIdx = hostDeck.findIndex(k => !k.includes("BOMB") && k !== "DEVILCAT");
            if (safeIdx !== -1) {
                al.hand.push(hostDeck.splice(safeIdx, 1)[0]);
            }
        });
    }

    // MUT_1_BOMB_SEDIMENT: Trầm Tích Mèo Nổ -> Khởi đầu trận đấu bộ bài bị nhét thêm +1 quả Mèo Nổ
    if (typeof bossHasMutator === "function" && bossHasMutator("MUT_1_BOMB_SEDIMENT")) {
        hostDeck.push("BOMB");
        shuffleDrawDeck();
    }
}

function buildBossDeck(bossType) {
    const def = (typeof BOSS_CATALOG !== "undefined" && BOSS_CATALOG[bossType]) ? BOSS_CATALOG[bossType] : { intents: ["ATTACK", "TRAP_BOMB", "DEFENSE_HEAL"] };
    const pool = [...def.intents, ...def.intents];
    shuffleArray(pool);
    return pool;
}

function drawNextBossIntent(prevType = null) {
    const bType = G.bossState ? G.bossState.type : 1;
    if (!hostBossDeck || hostBossDeck.length === 0) {
        hostBossDeck = buildBossDeck(bType);
    }
    let nextKey = hostBossDeck.pop();
    if (nextKey === prevType && hostBossDeck.length > 0) {
        const alt = hostBossDeck.pop();
        hostBossDeck.unshift(nextKey);
        nextKey = alt;
    }
    const meta = (typeof BOSS_INTENT_META !== "undefined" && BOSS_INTENT_META[nextKey]) ? BOSS_INTENT_META[nextKey] : {
        type: nextKey || "ATTACK",
        icon: "⚔️",
        title: "⚔️ Tuyệt Kỹ Boss",
        shortLabel: "Kỹ năng bất ngờ",
        tooltip: "Boss sẽ tung tuyệt kỹ bất ngờ trong Boss Phase!"
    };
    if (G.bossState) {
        G.bossState.currentIntent = meta;
    }
    if (G.coop) G.coop.bossIntent = meta;
    return meta;
}

// ==================== KHỞI TẠO BỘ BÀI CHUẨN THEO PDF + RANDOM TÍNH CÁCH BOT MỖI VÁN ====================
function initGameHost() {
    if (nopeInterval) { clearInterval(nopeInterval); nopeInterval = null; }
    if (emergencyInterval) { clearInterval(emergencyInterval); emergencyInterval = null; }
    if (typeof botTurnTimeoutId !== "undefined" && botTurnTimeoutId) { clearTimeout(botTurnTimeoutId); botTurnTimeoutId = null; }
    if (typeof resetBotMemory === "function") {
        resetBotMemory();
    } else {
        botMemory = { knownTopCardIsBomb: false, knownSafeTopCards: 0, knownQueue: [], lastPeekedByPlayerId: null, defusesUsedCount: {} };
    }
    lastRenderedHandSignature = "";
    lastOppSignature = "";
    lastOppAnimTurnId = null;
    lastOppAnimTableKey = "";
    lastDiscardSignature = "";
    lastBoomSeen = 0;
    lastFxIdSeen = 0;
    lastDrawAnimIdSeen = 0;
    lastSupportFxIdSeen = 0;
    lastPingIdSeen = 0;
    lastRoguelikeFxIdSeen = 0;
    lastSixthSenseAlertSeq = -1;
    lastDismissedShareFutureId = 0;
    lastDismissedPrivatePeekId = 0;
    activeLocalShareFutureSnapshot = null;
    activeLocalPrivatePeekSnapshot = null;
    lastVictimAlertIdSeen = 0;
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

    G.players = [];
    const activeSlots = (G.room && Array.isArray(G.room.slots) && G.room.slots.length > 0)
        ? G.room.slots.filter(s => s.status === "human" || s.status === "bot")
        : [{ slotIndex: 0, status: "human", clientToken: myClientToken, name: myProfile.name, avatar: myProfile.avatar, isBot: false, isHost: true }];

    const gameMode = (G.room && G.room.mode === "sandbox") ? "sandbox" : "normal";
    G.gameMode = gameMode;
    G.isSandboxMode = (gameMode === "sandbox");
    if (!G.isSandboxMode) G.sandboxXRay = false;

    const bossDef = { type: 1, name: "", avatar: "", maxHp: 250, shieldLayers: 0 };

    activeSlots.forEach((slot, idx) => {
        if (slot.status === "bot") {
            const tplIdx = (slot.botTemplateIndex !== null && slot.botTemplateIndex !== undefined)
                ? slot.botTemplateIndex
                : (idx % BOT_TEMPLATES.length);
            const tpl = BOT_TEMPLATES[tplIdx] || BOT_TEMPLATES[idx % BOT_TEMPLATES.length];
            G.players.push({
                id: idx,
                slotIndex: slot.slotIndex,
                clientToken: null,
                name: slot.name || tpl.name,
                isBot: true,
                isOriginalBot: true,
                disconnected: false,
                tempBotTakeover: false,
                isBoss: false,
                team: "solo",
                avatar: slot.avatar || tpl.avatar,
                type: tpl.type,
                style: slot.style || tpl.style,
                persona: tpl.persona,
                hand: [],
                alive: true,
                chat: "",
                thinking: false,
                cursed: false,
                blindCardsCount: 0,
                markedCard: null,
                hasCrown: false,
                crownStash: [],
                takeThatFrom: null,
                barkingFaceUp: false,
                timebombTurnsLeft: 0,
                timebombFresh: false,
                annoyedLocks: []
            });
        } else {
            G.players.push({
                id: idx,
                slotIndex: slot.slotIndex,
                clientToken: slot.clientToken || myClientToken,
                name: slot.name || "Người chơi " + (idx + 1),
                isBot: false,
                isOriginalBot: false,
                disconnected: false,
                tempBotTakeover: false,
                isBoss: false,
                team: "solo",
                avatar: slot.avatar || "😺",
                hand: [],
                alive: true,
                chat: "",
                thinking: false,
                cursed: false,
                blindCardsCount: 0,
                markedCard: null,
                hasCrown: false,
                crownStash: [],
                takeThatFrom: null,
                barkingFaceUp: false,
                timebombTurnsLeft: 0,
                timebombFresh: false,
                annoyedLocks: []
            });
        }
    });

    const myFoundPlayer = G.players.find(p => p.clientToken === myClientToken);
    myPlayerId = myFoundPlayer ? myFoundPlayer.id : (G.players[0] ? G.players[0].id : 0);

    const humanCount = G.players.filter(p => !p.isBot).length;
    const botCount = G.players.filter(p => p.isBot).length;
    G.isSoloPractice = (humanCount === 1 && botCount === 0);

    // Random tính cách mới cho toàn bộ Bot trong ván này!
    if (typeof randomizeBotPersonasForNewMatch === "function") {
        randomizeBotPersonasForNewMatch(G.players);
    }

    const totalPlayers = G.players.length;
    const rawDeckMode = (G.room && G.room.deckSizeMode) || "compact";
    const deckSizeMode = (rawDeckMode === "full" || rawDeckMode === "custom") ? rawDeckMode : "compact";
    const customDeckCount = clampCustomDeckCount(G.room ? G.room.customDeckCount : 60);
    const targetDeckCount = computeTargetDeckCount(deckSizeMode, customDeckCount, totalPlayers);
    const isPartyPool = (deckSizeMode === "full" || (deckSizeMode === "custom" && targetDeckCount >= 75));
    const hasCustomPerCard = !!(G.room && G.room.customCardCounts && typeof G.room.customCardCounts === "object" && sumCardCountsMap(G.room.customCardCounts) > 0);

    if (hasCustomPerCard) {
        const customMap = G.room.customCardCounts;
        const nonBombPool = [];
        const mandatoryBombs = [];
        let extraTower = false;
        let coinTossBudget = 0;

        Object.keys(customMap).forEach(k => {
            if (!CARD_INFO[k] || k === "DEVILCAT" || k === "IMPLODING_BOMB_FACEUP") return;
            const qty = Math.max(0, Math.min(MAX_CUSTOM_DECK_CARDS, parseInt(customMap[k], 10) || 0));
            if (qty <= 0) return;
            if (k === "BOMB" || k === "IMPLODING_BOMB" || k === "TIMEBOMB_KITTEN") {
                for (let i = 0; i < qty; i++) mandatoryBombs.push(k);
            } else if (k === "TOWER_OF_POWER") {
                extraTower = true;
                for (let i = 0; i < qty; i++) nonBombPool.push(k);
            } else if (k === "COIN_TOSS") {
                coinTossBudget += qty;
            } else {
                for (let i = 0; i < qty; i++) nonBombPool.push(k);
            }
        });

        // Split extra DEFUSE vs general action/cat cards so every player starts safely with 1 Defuse
        const drawPoolWithoutStartDefuse = [];
        const defuseReserve = [];
        nonBombPool.forEach(k => {
            if (k === "DEFUSE") defuseReserve.push(k);
            else drawPoolWithoutStartDefuse.push(k);
        });

        shuffleArray(drawPoolWithoutStartDefuse);

        // Adapt initial hand size gracefully for huge 50–200 player rooms when custom deck is compact
        const reserveForDeck = Math.min(12, Math.floor(drawPoolWithoutStartDefuse.length * 0.25));
        const dealableCount = Math.max(0, drawPoolWithoutStartDefuse.length - reserveForDeck);
        const cardsPerPlayer = Math.max(0, Math.min(7, Math.floor(dealableCount / Math.max(1, totalPlayers))));

        G.players.forEach((p) => {
            p.hand = ["DEFUSE"];
            for (let i = 0; i < cardsPerPlayer && drawPoolWithoutStartDefuse.length > 0; i++) {
                p.hand.push(drawPoolWithoutStartDefuse.pop());
            }
            if (coinTossBudget > 0) {
                p.hand.push("COIN_TOSS");
                coinTossBudget--;
            }
        });

        towerStashPool = [];
        if (extraTower) {
            for (let i = 0; i < 6 && drawPoolWithoutStartDefuse.length > 0; i++) {
                towerStashPool.push(drawPoolWithoutStartDefuse.pop());
            }
        }

        hostDeck = [...drawPoolWithoutStartDefuse, ...defuseReserve, ...mandatoryBombs];
        if (hostDeck.length === 0) hostDeck.push("BOMB");
        shuffleDrawDeck();
    } else {
        const actionPool = [];
        const appendActionPoolRound = (richPool) => {
            const weights = getBaseActionWeightsForExpansions(
                { imp: useImp, str: useStr, bar: useBar, bonus: useBonus },
                richPool
            );
            Object.keys(weights).forEach(k => {
                const cnt = weights[k];
                for (let i = 0; i < cnt; i++) actionPool.push(k);
            });
        };

        appendActionPoolRound(isPartyPool);

        // Các lá bắt buộc trong chồng bài rút (Bom, Gỡ, Tháp Quyền Lực, Timebomb)
        const mandatoryDeckCards = [];
        if (useBar) mandatoryDeckCards.push("TOWER_OF_POWER");

        const extraDefuses = Math.min(40, Math.max(1, Math.round(targetDeckCount / 45) + (totalPlayers >= 15 ? Math.ceil(totalPlayers / 10) : 0)));
        for (let i = 0; i < extraDefuses; i++) mandatoryDeckCards.push("DEFUSE");
        if (useBonus) {
            const zombieCnt = Math.min(25, Math.max(1, Math.round(targetDeckCount / 85)));
            for (let i = 0; i < zombieCnt; i++) mandatoryDeckCards.push("ZOMBIE_KITTEN");
            const tbDefuseCnt = Math.min(30, Math.max(1, Math.round(targetDeckCount / 75)));
            for (let i = 0; i < tbDefuseCnt; i++) mandatoryDeckCards.push("TIMEBOMB_DEFUSE");
            const tbBombCnt = Math.min(25, Math.max(1, Math.round(targetDeckCount / 90)));
            for (let i = 0; i < tbBombCnt; i++) mandatoryDeckCards.push("TIMEBOMB_KITTEN");
        }

        let totalBombsNeeded = G.isSoloPractice ? 2 : ((totalPlayers - 1) + (useStr ? 1 : 0));
        if (useImp && totalBombsNeeded >= 1) {
            mandatoryDeckCards.push("IMPLODING_BOMB");
            totalBombsNeeded--;
        }
        for (let i = 0; i < totalBombsNeeded; i++) mandatoryDeckCards.push("BOMB");

        const cardsPerPlayer = totalPlayers > 60 ? 5 : 7;
        const actionSlotsNeeded = Math.max(0, Math.min(MAX_CUSTOM_DECK_CARDS, targetDeckCount) - mandatoryDeckCards.length);
        const towerReserveCount = useBar ? 6 : 0;
        const minPoolNeeded = (totalPlayers * cardsPerPlayer) + towerReserveCount + actionSlotsNeeded + 8;
        while (actionPool.length < minPoolNeeded) {
            appendActionPoolRound(false);
        }

        shuffleArray(actionPool);

        G.players.forEach((p) => {
            p.hand = ["DEFUSE"];
            for (let i = 0; i < cardsPerPlayer && actionPool.length > 0; i++) p.hand.push(actionPool.pop());
            if (useBonus) p.hand.push("COIN_TOSS");
        });

        towerStashPool = [];
        if (useBar) {
            for (let i = 0; i < 6 && actionPool.length > 0; i++) towerStashPool.push(actionPool.pop());
        }

        hostDeck = actionPool.slice(0, actionSlotsNeeded);
        if (useStr && hostDeck.length > 0) {
            const hasStreakingAnywhere = G.players.some(p => p.hand.includes("STREAKING_KITTEN"))
                || hostDeck.includes("STREAKING_KITTEN")
                || towerStashPool.includes("STREAKING_KITTEN");
            if (!hasStreakingAnywhere) {
                hostDeck[0] = "STREAKING_KITTEN";
            }
        }
        hostDeck.push(...mandatoryDeckCards);
        shuffleDrawDeck();
    }

    if (typeof setPublicBombsRemaining === "function") {
        const startBombsCount = hostDeck.filter(k => typeof isBombLikeKey === "function" ? isBombLikeKey(k) : (k === "BOMB" || k === "DEVILCAT" || k.includes("IMPLODING_BOMB") || k === "TIMEBOMB_KITTEN")).length;
        setPublicBombsRemaining(startBombsCount);
    }

    G.matchEpoch = Date.now();
    currentMatchEpoch = G.matchEpoch;
    G.paused = null;
    G.turnTimerEnabled = Boolean(G.room && G.room.turnTimerEnabled && !G.isSandboxMode && !G.isSoloPractice);
    G.turnDurationMs = Math.max(10, Math.min(120, parseInt(G.room && G.room.turnTimerSec ? G.room.turnTimerSec : 20, 10) || 20)) * 1000;
    G.turnDeadlineAt = G.turnTimerEnabled ? (Date.now() + G.turnDurationMs) : 0;
    hostTurnStepSig = "";
    if (hostTurnTimeoutTimer) {
        clearTimeout(hostTurnTimeoutTimer);
        hostTurnTimeoutTimer = null;
    }
    G.deckCount = hostDeck.length;
    G.discardPile = [];
    G.currentTurn = G.players[0] ? G.players[0].id : 0;
    G.recentTurnIds = [];
    G.direction = 1; G.coneHolder = null;
    G.turnsToTake = 1; G.isBeenAttacked = false; G.lastPlayedCard = null; G.lastActionCard = null;
    G.antiShuffleBanForPlayerId = null; G.lastSlapActive = false;
    G.implodingFaceUpPos = -1; G.topIsFaceUpImploding = false;
    G.pendingNope = null; G.waitingInsert = null; G.waitingAlter = null; G.waitingFavor = null; G.waitingStealPick = null; G.waitingDiscardPick = null; G.waitingSpecialDecision = null; G.waitingMassContribute = null;
    G.waitingSearch = null; G.waitingCharityDraws = null;
    G.sharedFutureView = null; G.privatePeekView = null;
    G.waitingAugmentChoice = null; G.waitingTeamArmory = null; G.winner = null;
    G.victimAlerts = [];
    G.boomTriggerCount = 0; G.fxTrigger = null; G.drawAnimTrigger = null; G.roguelikeFxTrigger = null;
    G.teamAugments = { p1: [], p2: [] };
    G.bossMutators = (gameMode === "coop") ? rollBossMutatorsForBoss(bossDef.type || 1) : [];
    G.matchStats = {
        p1Damage: 0,
        p2Damage: 0,
        p1Saves: 0,
        p2Saves: 0,
        p1BombsBaited: 0,
        p2BombsBaited: 0,
        teamMisplays: 0,
        p1Misplays: 0,
        p2Misplays: 0,
        roundsPlayed: 1,
        lastBombTrapSetterId: 0,
        lastAttackerId: 0
    };
    G.boss = {
        id: 99,
        type: bossDef.type || 1,
        hp: bossDef.maxHp || 250,
        maxHp: bossDef.maxHp || 250,
        shield: 0,
        enraged: false
    };
    G.bossState = {
        type: bossDef.type || 1,
        currentIntent: null,
        intentNullified: false,
        enrageTriggered: false,
        shieldLayers: bossDef.shieldLayers || 0,
        ironLayerBuffer: (bossDef.shieldLayers || 0) > 0 ? 100 : 0,
        nopeImmunityUsedThisRound: false,
        runeShieldUsed: false,
        selfDestructTriggered: false
    };
    hostBossDeck = (gameMode === "coop") ? buildBossDeck(G.bossState.type) : [];
    G.coop = {
        active: (gameMode === "coop"),
        teamLives: 2,
        maxTeamLives: 2,
        supportCooldown: 0,
        p1Reinforce: false,
        p2Reinforce: false,
        p2PendingCoverReduction: 0,
        forceNextDrawBottom: false,
        teamExplodedThisRound: false,
        bossHp: bossDef.maxHp || 250,
        bossMaxHp: bossDef.maxHp || 250,
        bossShield: 0,
        pendingHumanPenaltyTurns: 0,
        emergencySave: null,
        bossIntent: null,
        bossSkillUsedThisTurn: false,
        supportFxTrigger: null,
        pingTrigger: null,
        sixthSenseTopBomb: false,
        p1LastCategoryInRound: null,
        decoyProtectedIds: [],
        noEscapeLockRounds: 0,
        skipBossNextTurn: false,
        cosmicReversalUsed: false,
        doubleCounterActors: [],
        doubleCounterFirstAt: 0,
        armoryOpenedAtRounds: [],
        wingmanDirective: {
            topIsBombAlert: false,
            burstDamageOrder: false,
            helpRequested: false
        }
    };
    if (gameMode === "coop") {
        drawNextBossIntent();
        // Khởi tạo vòng chọn Lõi Chiến Thuật (8 Lõi Thuần Chiến Thuật) đầu trận
        const allies = G.players.filter(p => !p.isBoss);
        const p1Opts = rollThreeTieredAugments([]);
        const p2Opts = rollThreeTieredAugments(p1Opts);
        const pendingHumanIds = [];
        allies.forEach(al => {
            if (al.isBot) {
                const chosen = (al.id === 1 ? p2Opts[0] : p1Opts[0]);
                if (chosen) {
                    if (al.id === 0) G.teamAugments.p1 = [chosen];
                    else G.teamAugments.p2 = [chosen];
                }
            } else {
                pendingHumanIds.push(al.id);
            }
        });
        if (pendingHumanIds.length > 0) {
            G.waitingAugmentChoice = {
                pendingIds: pendingHumanIds,
                optionsByPlayer: {
                    0: p1Opts,
                    1: p2Opts
                }
            };
        } else {
            applyInitialAugmentEffects();
        }
    }

    if (G.isSandboxMode) {
        G.centerLog = "🛠️ <b>PHÒNG THÍ NGHIỆM GOD-MODE</b>: Chế độ Local (Không gửi MQTT) — Tự do in bài, soi bộ bài & test VFX!";
    } else if (G.isSoloPractice) {
        G.centerLog = "🎯 <b>SOLO PRACTICE</b>: Chế độ luyện tập 1 người chơi — Thoải mái rút và thử bài cho tới khi nổ!";
    } else if (G.gameMode === "coop") {
        G.centerLog = `⚔️ <b>CO-OP BOSS RAID</b>: Đối đầu <b>${bossDef.avatar} ${bossDef.name} (${bossDef.maxHp} HP)</b>! Hãy chọn <b>Lõi Chiến Thuật</b> để bắt đầu!`;
    } else {
        const deckModeLabel = deckSizeMode === "custom"
            ? `Custom (${hostDeck.length} lá)`
            : (deckSizeMode === "full" ? "Mức 2: Chuẩn" : "Mức 1: Ít bài");
        G.centerLog = `🔥 Ván đấu <b>${totalPlayers} người chơi</b> bắt đầu (Chồng bài: <b>${hostDeck.length} lá</b> • ${deckModeLabel})!`;
    }

    lastSentHostSecretsSig = "";
    hostSyncCount = 0;
    processedCmdIds.clear();
    processedCmdQueue.length = 0;
    resetChatForNewMatch();
    syncState(null, true);
    const firstTurnP = getPlayerById(G.currentTurn);
    if (firstTurnP && firstTurnP.isBot && !G.waitingAugmentChoice) {
        scheduleBotTurn(1800);
    }
}

let botTurnTimeoutId = null;
function scheduleBotTurn(baseMs = 2400) {
    if (G.paused && G.paused.active) return;
    if (botTurnTimeoutId) {
        clearTimeout(botTurnTimeoutId);
        botTurnTimeoutId = null;
    }
    const delay = (typeof getBotTurnDelayMs === "function") ? getBotTurnDelayMs(baseMs) : baseMs;
    botTurnTimeoutId = setTimeout(() => {
        botTurnTimeoutId = null;
        botTurnLogic();
    }, delay);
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
    G.sharedFutureView = null;
    if (typeof invalidateBotTopMemory === "function") {
        invalidateBotTopMemory();
    } else {
        botMemory.knownTopCardIsBomb = false;
        botMemory.knownSafeTopCards = 0;
        botMemory.knownQueue = [];
    }
}

function recordPlayedCardToDiscard(cardKey, count = 1) {
    if (!cardKey || ["BOMB", "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "DEVILCAT", "GODCAT"].includes(cardKey)) return;
    for (let i = 0; i < count; i++) {
        G.discardPile.push(cardKey);
    }
    G.lastPlayedCard = cardKey;
}

function showGameNotice(msg, durationMs = 4200) {
    if (!msg) return;
    let container = document.getElementById("game-notice-toast-stack");
    if (!container) {
        container = document.createElement("div");
        container.id = "game-notice-toast-stack";
        container.className = "fixed top-4 left-1/2 -translate-x-1/2 z-[960] flex flex-col items-center gap-2 pointer-events-none max-w-[92vw] w-[520px]";
        document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-md bg-[#fbf7ef] border-[2.5px] border-[#1b1714] text-[#1b1714] shadow-[4px_4px_0_#1b1714] transition-all duration-300 opacity-0 -translate-y-2";
    toast.innerHTML = `
        <div class="text-xs md:text-sm font-extrabold leading-snug text-[#1b1714] whitespace-pre-line">${String(msg).replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>
        <button type="button" class="shrink-0 px-2.5 py-1 rounded-sm bg-[#f4be55] hover:bg-[#e5aa3d] border-2 border-[#1b1714] shadow-[1.5px_2px_0_#1b1714] text-[#1b1714] text-[11px] font-extrabold transition">Đóng</button>
    `;
    const closeBtn = toast.querySelector("button");
    const dismiss = () => {
        toast.classList.add("opacity-0", "-translate-y-2");
        setTimeout(() => { if (toast.parentNode) toast.remove(); }, 280);
    };
    if (closeBtn) closeBtn.onclick = dismiss;
    container.appendChild(toast);
    requestAnimationFrame(() => {
        toast.classList.remove("opacity-0", "-translate-y-2");
    });
    setTimeout(dismiss, durationMs);
}

function buildWireState(fullState) {
    if (!fullState) return fullState;
    const isCoop = fullState.gameMode === "coop";
    const wire = {
        matchEpoch: fullState.matchEpoch,
        stateSeq: fullState.stateSeq,
        paused: fullState.paused || null,
        botIQ: fullState.botIQ,
        gameMode: fullState.gameMode,
        isSoloPractice: !!fullState.isSoloPractice,
        isSandboxMode: !!fullState.isSandboxMode,
        sandboxXRay: false,
        // Strip 50-slot lobby array during gameplay (server already holds lobbyRoom)
        room: fullState.room ? {
            code: fullState.room.code,
            mode: fullState.room.mode,
            maxSlots: fullState.room.maxSlots,
            botIQ: fullState.room.botIQ,
            deckSizeMode: fullState.room.deckSizeMode,
            turnTimerEnabled: !!fullState.room.turnTimerEnabled,
            turnTimerSec: fullState.room.turnTimerSec || 20
        } : null,
        turnTimerEnabled: !!fullState.turnTimerEnabled,
        turnDurationMs: fullState.turnDurationMs || 20000,
        turnDeadlineAt: fullState.turnDeadlineAt || 0,
        players: fullState.players,
        deckCount: fullState.deckCount,
        discardPile: fullState.discardPile,
        currentTurn: fullState.currentTurn,
        recentTurnIds: Array.isArray(fullState.recentTurnIds) ? fullState.recentTurnIds.slice(-4) : [],
        direction: fullState.direction,
        coneHolder: fullState.coneHolder,
        turnsToTake: fullState.turnsToTake,
        isBeenAttacked: !!fullState.isBeenAttacked,
        lastPlayedCard: fullState.lastPlayedCard,
        lastActionCard: fullState.lastActionCard,
        topIsFaceUpImploding: !!fullState.topIsFaceUpImploding,
        antiShuffleBanForPlayerId: fullState.antiShuffleBanForPlayerId ?? null,
        lastSlapActive: !!fullState.lastSlapActive,
        centerLog: fullState.centerLog,
        pendingNope: fullState.pendingNope,
        waitingInsert: fullState.waitingInsert,
        waitingAlter: fullState.waitingAlter,
        waitingFavor: fullState.waitingFavor,
        waitingStealPick: fullState.waitingStealPick,
        waitingDiscardPick: fullState.waitingDiscardPick,
        waitingSpecialDecision: fullState.waitingSpecialDecision,
        waitingMassContribute: fullState.waitingMassContribute,
        waitingSearch: fullState.waitingSearch || null,
        waitingCharityDraws: fullState.waitingCharityDraws || null,
        sharedFutureView: fullState.sharedFutureView || null,
        privatePeekView: fullState.privatePeekView || null,
        roguelikeFxTrigger: fullState.roguelikeFxTrigger || null,
        winner: fullState.winner || null,
        victimAlerts: Array.isArray(fullState.victimAlerts) ? fullState.victimAlerts.slice(-6) : [],
        boomTriggerCount: fullState.boomTriggerCount || 0,
        fxTrigger: fullState.fxTrigger || null,
        drawAnimTrigger: fullState.drawAnimTrigger || null
    };
    if (isCoop) {
        wire.waitingAugmentChoice = fullState.waitingAugmentChoice || null;
        wire.waitingTeamArmory = fullState.waitingTeamArmory || null;
        wire.teamAugments = fullState.teamAugments;
        wire.bossMutators = fullState.bossMutators;
        wire.matchStats = fullState.matchStats;
        wire.boss = fullState.boss;
        wire.bossState = fullState.bossState;
        wire.coop = fullState.coop;
    }
    return wire;
}

let hostTurnStepSig = "";
let hostTurnTimeoutTimer = null;

function computeHostTurnStepSignature() {
    if (!G || G.winner || (G.paused && G.paused.active)) return "";
    if (G.pendingNope || (G.coop && G.coop.emergencySave)) return "PAUSED_MODAL";
    if (G.waitingInsert) return `INS:${G.waitingInsert.playerId}`;
    if (G.waitingAlter) return `ALT:${G.waitingAlter.playerId}`;
    if (G.waitingFavor) return `FAV:${G.waitingFavor.victimId}`;
    if (G.waitingStealPick) return `STL:${G.waitingStealPick.stealerId}`;
    if (G.waitingDiscardPick) return `DSC:${G.waitingDiscardPick.playerId}`;
    if (G.waitingSpecialDecision) return `SPD:${G.waitingSpecialDecision.playerId}:${G.waitingSpecialDecision.type}`;
    if (G.waitingSearch) return `SRC:${G.waitingSearch.playerId}`;
    if (G.waitingMassContribute && Array.isArray(G.waitingMassContribute.pendingPlayerIds)) {
        return `MC:${G.waitingMassContribute.pendingPlayerIds.join(",")}`;
    }
    if (G.waitingCharityDraws) return `CHR:${G.waitingCharityDraws.playerId}:${G.waitingCharityDraws.remaining}`;
    return `TURN:${G.currentTurn}:${G.turnsToTake}:${G.discardPile ? G.discardPile.length : 0}:${G.deckCount}`;
}

function syncHostTurnTimer() {
    if (!isHost || (window.TournamentClient && window.TournamentClient.isActive && window.TournamentClient.isActive())) {
        return;
    }
    if (!G.turnTimerEnabled || G.winner || (G.paused && G.paused.active)) {
        G.turnDeadlineAt = 0;
        hostTurnStepSig = "";
        if (hostTurnTimeoutTimer) {
            clearTimeout(hostTurnTimeoutTimer);
            hostTurnTimeoutTimer = null;
        }
        return;
    }
    const sig = computeHostTurnStepSignature();
    if (!sig || sig === "PAUSED_MODAL") {
        G.turnDeadlineAt = 0;
        hostTurnStepSig = sig;
        if (hostTurnTimeoutTimer) {
            clearTimeout(hostTurnTimeoutTimer);
            hostTurnTimeoutTimer = null;
        }
        return;
    }
    const durMs = Math.max(10000, Number(G.turnDurationMs) || 20000);
    if (sig !== hostTurnStepSig || !G.turnDeadlineAt || G.turnDeadlineAt <= Date.now()) {
        hostTurnStepSig = sig;
        G.turnDeadlineAt = Date.now() + durMs;
        if (hostTurnTimeoutTimer) clearTimeout(hostTurnTimeoutTimer);
        hostTurnTimeoutTimer = setTimeout(() => {
            hostTurnTimeoutTimer = null;
            executeHostTurnTimeoutAction();
        }, durMs + 150);
    }
}

function executeHostTurnTimeoutAction() {
    if (!isHost || !G.turnTimerEnabled || G.winner || (G.paused && G.paused.active)) return;
    if (window.TournamentClient && window.TournamentClient.isActive && window.TournamentClient.isActive()) return;
    if (G.pendingNope || (G.coop && G.coop.emergencySave)) return;
    if (G.turnDeadlineAt && Date.now() < G.turnDeadlineAt - 100) {
        const remain = Math.max(150, G.turnDeadlineAt - Date.now());
        if (hostTurnTimeoutTimer) clearTimeout(hostTurnTimeoutTimer);
        hostTurnTimeoutTimer = setTimeout(() => {
            hostTurnTimeoutTimer = null;
            executeHostTurnTimeoutAction();
        }, remain);
        return;
    }

    hostTurnStepSig = "";
    if (G.waitingInsert) {
        handleClientCommand({ cmd: "INSERT_CARD", playerId: G.waitingInsert.playerId, pos: "random" });
        return;
    }
    if (G.waitingAlter) {
        handleClientCommand({ cmd: "ALTER_DONE", playerId: G.waitingAlter.playerId, newCards: (G.waitingAlter.cards || []).slice() });
        return;
    }
    if (G.waitingFavor) {
        handleClientCommand({ cmd: "FAVOR_GIVE", victimId: G.waitingFavor.victimId, cardIndex: 0 });
        return;
    }
    if (G.waitingStealPick) {
        handleClientCommand({ cmd: "STEAL_PICK", stealerId: G.waitingStealPick.stealerId, cardIndex: 0 });
        return;
    }
    if (G.waitingDiscardPick) {
        handleClientCommand({ cmd: "DISCARD_PICK", playerId: G.waitingDiscardPick.playerId, discardIdx: Math.max(0, (G.discardPile?.length || 1) - 1) });
        return;
    }
    if (G.waitingSpecialDecision) {
        const sd = G.waitingSpecialDecision;
        const defaultChoice = sd.type === "DIG_DEEPER"
            ? "KEEP_FIRST"
            : (sd.type === "RAISING_HECK" ? "TAKE_HAND" : (sd.type === "ARMAGEDDON_CHOICE" ? "KEEP" : `TARGET_${sd.playerId}`));
        handleClientCommand({ cmd: "SPECIAL_DECISION", playerId: sd.playerId, choice: defaultChoice });
        return;
    }
    if (G.waitingSearch) {
        handleClientCommand({ cmd: "SEARCH_PICK", playerId: G.waitingSearch.playerId, pickIdx: 0 });
        return;
    }
    if (G.waitingMassContribute && Array.isArray(G.waitingMassContribute.pendingPlayerIds) && G.waitingMassContribute.pendingPlayerIds.length > 0) {
        const pid = G.waitingMassContribute.pendingPlayerIds[0];
        handleClientCommand({ cmd: "MASS_CONTRIBUTE_PICK", playerId: pid, cardIndex: 0 });
        return;
    }
    if (G.waitingCharityDraws) {
        const actor = getPlayerById(G.waitingCharityDraws.playerId);
        if (actor && actor.alive) stepCharityCaseDraws(actor);
        return;
    }
    const curP = getPlayerById(G.currentTurn);
    if (curP && curP.alive) {
        if (curP.isBot) {
            scheduleBotTurn(200);
        } else {
            G.centerLog = `⏰ <b>Hết giờ đánh lượt!</b> Tự động rút bài cho <b>${curP.name}</b>!`;
            handleClientCommand({ cmd: "DRAW", playerId: curP.id });
        }
    }
}

function syncState(extraAlert = null, forceFullSecrets = false) {
    G.stateSeq = (G.stateSeq || 0) + 1;
    G.deckCount = hostDeck.length;
    const topCard = hostDeck.length > 0 ? hostDeck[hostDeck.length - 1] : null;
    G.topIsFaceUpImploding = (topCard === "IMPLODING_BOMB_FACEUP");
    syncHostTurnTimer();
    if (G.gameMode === "coop" && G.coop) {
        G.boss = {
            id: 99,
            type: G.bossState ? G.bossState.type : 1,
            hp: G.coop.bossHp,
            maxHp: G.coop.bossMaxHp,
            shield: G.coop.bossShield,
            enraged: !!(G.bossState && G.bossState.enrageTriggered)
        };
    }
    if (G.pendingNope) {
        G.pendingNope._localSyncedAt = performance.now();
        ensureLocalNopeTicker();
    }
    if (G.coop && G.coop.emergencySave) {
        G.coop.emergencySave._localSyncedAt = performance.now();
        ensureLocalEmergencyTicker();
    }
    if (!G.isSandboxMode && conn && conn.open && isHost) {
        hostSyncCount++;
        const secretsSig = `${hostDeck.length}|${topCard || ""}|${hostDeck[0] || ""}|${hostBossDeck.length}|${towerStashPool.length}|${pendingActionData ? pendingActionData.actionType + ":" + (pendingActionData.player ? pendingActionData.player.id : "") : ""}`;
        let hostSecretsPayload = null;
        const secretsPeriod = hostDeck.length > 300 ? 25 : 12;
        if (forceFullSecrets || secretsSig !== lastSentHostSecretsSig || (hostSyncCount % secretsPeriod === 0)) {
            lastSentHostSecretsSig = secretsSig;
            let slimBotMem = null;
            if (typeof botMemory !== "undefined" && botMemory) {
                slimBotMem = {
                    knownTopDeckByBot: botMemory.knownTopDeckByBot || {},
                    knownBombIndexByBot: botMemory.knownBombIndexByBot || {},
                    knownBottomByBot: botMemory.knownBottomByBot || {},
                    knownDefuseCounts: botMemory.knownDefuseCounts || {}
                };
            }
            hostSecretsPayload = {
                hostDeck: hostDeck.slice(),
                hostBossDeck: hostBossDeck.slice(),
                towerStashPool: towerStashPool.slice(),
                nextEventId: nextEventId,
                botMemory: slimBotMem,
                pendingActionData: pendingActionData ? {
                    playerId: pendingActionData.player ? pendingActionData.player.id : null,
                    actionType: pendingActionData.actionType,
                    cardKey: pendingActionData.cardKey,
                    cardName: pendingActionData.cardName,
                    targetId: pendingActionData.targetObj ? pendingActionData.targetObj.id : null,
                    demandedCardKey: pendingActionData.demandedCardKey,
                    isReinforce: !!pendingActionData.isReinforce
                } : null
            };
        }
        const wireState = buildWireState(G);
        conn.sendRaw({ type: "HOST_SYNC", state: wireState, hostSecrets: hostSecretsPayload, alert: extraAlert });
    }
    renderUI();
    if (extraAlert && extraAlert.playerId === myPlayerId) showGameNotice(extraAlert.msg);
    if (G.isSandboxMode) renderSandboxPanel();
}

function broadcastNopeTick(timerVal) {
    // Clients smoothly count down locally via remainingMs — no redundant network tick flood!
    if (G && G.pendingNope) {
        G.pendingNope.remainingMs = Math.max(0, timerVal * 1000);
        G.pendingNope._localSyncedAt = performance.now();
    }
    updateNopeTimerOnly();
}

function broadcastEmergencyTick(timerVal) {
    if (G && G.coop && G.coop.emergencySave) {
        G.coop.emergencySave.remainingMs = Math.max(0, timerVal * 1000);
        G.coop.emergencySave._localSyncedAt = performance.now();
    }
    updateEmergencyTimerOnly();
}

function handleServerState(data) {
    if (data.type === "STATE") {
        gameStarted = true;
        const incoming = data.state;
        if (!incoming) return;
        const isNewEpoch = !!(incoming.matchEpoch && incoming.matchEpoch !== currentMatchEpoch);
        if (isNewEpoch) {
            currentMatchEpoch = incoming.matchEpoch;
            lastStateSeqReceived = -1;
            lastBoomSeen = 0;
            lastFxIdSeen = 0;
            lastDrawAnimIdSeen = 0;
            lastSupportFxIdSeen = 0;
            lastPingIdSeen = 0;
            lastRoguelikeFxIdSeen = 0;
            lastSixthSenseAlertSeq = -1;
            lastDismissedShareFutureId = 0;
            lastDismissedPrivatePeekId = 0;
            activeLocalShareFutureSnapshot = null;
            activeLocalPrivatePeekSnapshot = null;
            lastVictimAlertIdSeen = 0;
            lastRenderedHandSignature = "";
            lastOppSignature = "";
            lastOppAnimTurnId = null;
            lastOppAnimTableKey = "";
            lastDiscardSignature = "";
            isAnimatingStealFlip = false;
            stealPickSubmitted = false;
            localActionLockUntil = 0;
            resetChatForNewMatch();
        }
        if (!isNewEpoch && incoming.stateSeq && incoming.stateSeq <= lastStateSeqReceived) return;
        lastStateSeqReceived = incoming.stateSeq || 0;
        localActionLockUntil = 0;

        const preservedRoom = G && G.room ? G.room : null;
        if (preservedRoom && incoming.room && !Array.isArray(incoming.room.slots)) {
            incoming.room = Object.assign({}, preservedRoom, incoming.room);
        }
        G = incoming;

        if (G.pendingNope) {
            if (typeof G.pendingNope.remainingMs !== "number") {
                G.pendingNope.remainingMs = Math.max(0, (G.pendingNope.timer || 5) * 1000);
            }
            G.pendingNope._localSyncedAt = performance.now();
            ensureLocalNopeTicker();
        }
        if (G.coop && G.coop.emergencySave) {
            if (typeof G.coop.emergencySave.remainingMs !== "number") {
                G.coop.emergencySave.remainingMs = Math.max(0, (G.coop.emergencySave.timer || 5) * 1000);
            }
            G.coop.emergencySave._localSyncedAt = performance.now();
            ensureLocalEmergencyTicker();
        }

        const nextTableId = (incoming.tournamentTable && incoming.tournamentTable.tableId) ? String(incoming.tournamentTable.tableId) : "";
        if (isNewEpoch || nextTableId !== spectatePovTableId) {
            spectatePovTableId = nextTableId;
            spectatePovPlayerId = null;
        }
        const prevMyId = myPlayerId;
        if (incoming.isTournament && incoming.tournamentSpectating) {
            myPlayerId = -1;
            if (!incoming.tournamentTable || !incoming.tournamentTable.spectatorsSeeHands) {
                spectatePovPlayerId = null;
            }
        } else {
            spectatePovPlayerId = null;
            const foundMe = (G.players || []).find(p => p.clientToken === myClientToken);
            if (foundMe) myPlayerId = foundMe.id;
        }
        if (!incoming.isTournament && roomWs && roomWs.readyState === WebSocket.OPEN && typeof VoiceChat !== "undefined") {
            if (isNewEpoch || prevMyId !== myPlayerId) {
                VoiceChat.refreshJoin();
            }
        }
        renderUI();
        if (data.alert && data.alert.playerId === myPlayerId) showGameNotice(data.alert.msg);
    }
}

// ==================== HỆ THỐNG CHAT BÀN ĐẤU ====================
function escapeChatHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function resetChatForNewMatch() {
    chatHistory = [];
    chatUnreadCount = 0;
    const badge = document.getElementById("chat-unread-badge");
    if (badge) badge.classList.add("hidden");
    const mBadge = document.getElementById("chat-mobile-unread-badge");
    if (mBadge) mBadge.classList.add("hidden");
    const bBadge = document.getElementById("chat-bubble-unread-badge");
    if (bBadge) {
        bBadge.innerText = "0";
        bBadge.classList.add("hidden");
    }
    const box = document.getElementById("chat-messages");
    if (box) {
        box.innerHTML = `<div class="text-[#7a6f64] italic text-xs font-bold text-center py-1">★ Ván mới bắt đầu! Nhắn tin với người chơi ở đây...</div>`;
    }
}

function toggleTableChat() {
    chatCollapsed = !chatCollapsed;
    const dock = document.getElementById("table-chat-dock");
    const bodyWrap = document.getElementById("chat-body-wrap");
    const toggleBtn = document.getElementById("chat-toggle-btn");
    const badge = document.getElementById("chat-unread-badge");
    if (dock) dock.classList.toggle("is-collapsed-desktop", chatCollapsed);
    if (bodyWrap) {
        bodyWrap.classList.toggle("hidden", chatCollapsed);
        bodyWrap.classList.toggle("flex", !chatCollapsed);
    }
    if (toggleBtn) toggleBtn.innerText = chatCollapsed ? "Mở rộng" : "Thu gọn";
    if (!chatCollapsed) {
        chatUnreadCount = 0;
        if (badge) badge.classList.add("hidden");
        const box = document.getElementById("chat-messages");
        if (box) box.scrollTop = box.scrollHeight;
    }
}

function appendChatMessage(entry) {
    if (!entry || !entry.text || entry.isBot) return;
    chatHistory.push(entry);
    if (chatHistory.length > 80) chatHistory.shift();

    const box = document.getElementById("chat-messages");
    if (!box) return;

    const isMine = entry.senderId === myPlayerId && !entry.isSystem;
    const nameCls = entry.isSystem
        ? "text-[#9a5508]"
        : (isMine ? "text-[#2f6e30]" : "text-[#c23b22]");
    const bubbleBg = entry.isSystem
        ? "bg-[#f9e4ad] border-[#1b1714]/45"
        : (isMine ? "bg-[#dcecd9] border-[#1b1714]/45" : "bg-[#f5ede0] border-[#1b1714]/35");

    const row = document.createElement("div");
    row.className = `px-2.5 py-1.5 rounded-sm border-2 ${bubbleBg} leading-snug break-words`;
    if (entry.isSystem) {
        row.innerHTML = `<span class="text-[11.5px] font-extrabold ${nameCls}">${escapeChatHtml(entry.text)}</span>`;
    } else {
        row.innerHTML = `
            <span class="font-extrabold ${nameCls} mr-1">${escapeChatHtml(entry.senderAvatar || "😺")} ${escapeChatHtml(entry.senderName || "Người chơi")}:</span>
            <span class="text-[#1b1714] font-semibold">${escapeChatHtml(entry.text)}</span>
        `;
    }
    box.appendChild(row);
    while (box.children.length > 80) {
        box.removeChild(box.firstElementChild);
    }
    box.scrollTop = box.scrollHeight;

    const isMobileViewport = window.innerWidth < 1024;
    const isDesktopHidden = (!isMobileViewport && chatCollapsed);
    const isMobileHidden = (isMobileViewport && !mobileChatOpen);
    if (isDesktopHidden || isMobileHidden) {
        chatUnreadCount++;
        const txt = chatUnreadCount > 99 ? "99+" : String(chatUnreadCount);
        const badge = document.getElementById("chat-unread-badge");
        if (badge && isDesktopHidden) {
            badge.innerText = txt;
            badge.classList.remove("hidden");
        }
        const mBadge = document.getElementById("chat-mobile-unread-badge");
        if (mBadge && isMobileHidden) {
            mBadge.innerText = txt;
            mBadge.classList.remove("hidden");
        }
        const bBadge = document.getElementById("chat-bubble-unread-badge");
        if (bBadge && isMobileHidden) {
            bBadge.innerText = txt;
            bBadge.classList.remove("hidden");
        }
        const bubble = document.getElementById("mobile-chat-bubble");
        if (bubble && isMobileHidden) {
            bubble.classList.remove("is-nudge");
            void bubble.offsetWidth;
            bubble.classList.add("is-nudge");
        }
    }
}

function publishBotChat() {}

function handleIncomingTableChat(data) {
    if (!data || !data.text) return;
    const cleanText = String(data.text).trim().slice(0, 140);
    if (!cleanText) return;

    const sender = (G.players || []).find(p => p.id === data.senderId || (data.senderToken && p.clientToken === data.senderToken));
    const senderIsBot = !!(data.isBot || (sender && sender.isBot));
    if (senderIsBot) return;

    const displayName = data.senderName || (sender ? sender.name : "Người chơi");
    const resolvedSenderId = sender ? sender.id : data.senderId;

    appendChatMessage({
        senderId: resolvedSenderId,
        senderName: displayName,
        senderAvatar: data.senderAvatar || (sender ? sender.avatar : "😺"),
        text: cleanText,
        isBot: false
    });
}

function sendTableChat(quickText = null) {
    const inputEl = document.getElementById("chat-input");
    const raw = quickText !== null ? String(quickText) : (inputEl ? inputEl.value : "");
    const cleanText = raw.trim().slice(0, 140);
    if (!cleanText) return;

    if (quickText === null && inputEl) {
        inputEl.value = "";
    }

    if (window.TournamentClient && window.TournamentClient.isActive() && !window.TournamentClient.isInWarmup()) {
        window.TournamentClient.sendTableChat(cleanText);
        if (typeof SoundFX !== "undefined" && typeof SoundFX.cardSnap === "function") {
            SoundFX.cardSnap();
        }
        return;
    }

    const me = getPlayerById(myPlayerId);
    const senderName = me ? me.name : myProfile.name;
    const senderAvatar = me ? me.avatar : myProfile.avatar;

    appendChatMessage({
        senderId: myPlayerId,
        senderName,
        senderAvatar,
        text: cleanText,
        isBot: false
    });

    if (!G.isSandboxMode && conn && conn.open) {
        conn.send({
            type: "CHAT",
            senderId: myPlayerId,
            senderToken: myClientToken,
            senderName,
            senderAvatar,
            text: cleanText,
            isBot: false
        });
    }

    if (typeof SoundFX !== "undefined" && typeof SoundFX.cardSnap === "function") {
        SoundFX.cardSnap();
    }
}

function getRenderedCardWidthPx() {
    if (window.innerHeight <= 520 && window.innerWidth > window.innerHeight) return 82;
    if (window.innerWidth < 640) return 94;
    if (window.innerWidth < 1024) return 102;
    return 122;
}

function calcDynamicScreenFitOverlap(cardCount, cardWidthPx = getRenderedCardWidthPx(), maxContainerWidth = null) {
    if (cardCount <= 1) return 0;
    const pad = window.innerWidth < 768 ? 20 : 56;
    const availW = Math.max(180, maxContainerWidth || Math.min(window.innerWidth - pad, 1280));
    const maxStep = (availW - cardWidthPx) / (cardCount - 1);
    const overlap = Math.floor(maxStep - cardWidthPx);
    return Math.min(8, overlap);
}

let cardSpacingLevel = parseFloat(typeof localStorage !== "undefined" && localStorage.getItem("meo_no_card_spacing") || "1.0");
function adjustCardSpacing(delta) {
    cardSpacingLevel = Math.max(0.5, Math.min(2.5, cardSpacingLevel + delta * 0.25));
    if (typeof localStorage !== "undefined") {
        localStorage.setItem("meo_no_card_spacing", cardSpacingLevel.toString());
    }
    const valEl = document.getElementById("card-spacing-val");
    if (valEl) valEl.innerText = cardSpacingLevel.toFixed(2) + "x";
    lastRenderedHandSignature = "";
    if (typeof relayoutHandCardsInPlace === "function") relayoutHandCardsInPlace();
}

function calcHandLayoutMetrics(cardCount, containerEl) {
    const cardW = getRenderedCardWidthPx();
    if (cardCount <= 1) return { overlapPx: 0, needsScroll: false, cardW };
    const isMobilePortrait = window.innerWidth < 640;
    const safePad = isMobilePortrait ? 20 : (window.innerWidth < 1024 ? 32 : 56);
    const measuredW = (containerEl && containerEl.clientWidth > 120)
        ? containerEl.clientWidth - safePad
        : Math.min(window.innerWidth - safePad, 1280);
    const availW = Math.max(200, measuredW);
    const idealStep = ((availW - cardW) / (cardCount - 1)) * cardSpacingLevel;
    const minStep = (isMobilePortrait ? 46 : 36) * cardSpacingLevel;
    if (idealStep < minStep || cardSpacingLevel > 1.2 || cardCount > 10) {
        return {
            overlapPx: Math.floor(minStep - cardW),
            needsScroll: true,
            cardW
        };
    }
    return {
        overlapPx: Math.min(16, Math.max(-20, Math.floor(idealStep - cardW))),
        needsScroll: cardSpacingLevel > 1.2,
        cardW
    };
}

function relayoutHandCardsInPlace() {
    const handArea = document.getElementById("hand-area");
    if (!handArea) return;
    const cards = handArea.querySelectorAll(".ek-card");
    const total = cards.length;
    if (total === 0) return;
    const mid = (total - 1) / 2;
    const { overlapPx, needsScroll } = calcHandLayoutMetrics(total, handArea);
    handArea.classList.toggle("is-scrollable", needsScroll);
    cards.forEach((cardEl, cIdx) => {
        const deg = needsScroll ? 0 : (cIdx - mid) * Math.min(2.2, 12 / Math.max(1, total));
        const yOff = needsScroll ? 0 : Math.abs(cIdx - mid) * Math.min(1.6, 10 / Math.max(1, total));
        cardEl.style.setProperty("--overlap", `${overlapPx}px`);
        cardEl.style.setProperty("--rot", `${deg}deg`);
        cardEl.style.setProperty("--y-off", `${yOff}px`);
    });
}
window.relayoutHandCardsInPlace = relayoutHandCardsInPlace;

// ==================== RENDER GIAO DIỆN ====================
let alterSelectedOrder = [];
let lastNopeCardRendered = "";

function ensureLocalNopeTicker() {
    if (localNopeTicker) return;
    localNopeTicker = setInterval(() => {
        if (!G || !G.pendingNope || (G.paused && G.paused.active)) {
            clearInterval(localNopeTicker);
            localNopeTicker = null;
            return;
        }
        updateNopeTimerOnly();
    }, 100);
}

function ensureLocalEmergencyTicker() {
    if (localEmergencyTicker) return;
    localEmergencyTicker = setInterval(() => {
        if (!G || !G.coop || !G.coop.emergencySave || (G.paused && G.paused.active)) {
            clearInterval(localEmergencyTicker);
            localEmergencyTicker = null;
            return;
        }
        updateEmergencyTimerOnly();
    }, 100);
}

function updateActiveAvatarTimerRing() {
    const ringEl = document.getElementById("active-opp-timer-ring");
    const secEl = document.getElementById("active-opp-timer-sec");
    if (!G || !G.turnTimerEnabled || !G.turnDeadlineAt || G.winner || (G.paused && G.paused.active)) {
        if (secEl) secEl.classList.add("hidden");
        if (ringEl) {
            ringEl.style.strokeDashoffset = "0";
            ringEl.style.stroke = ringEl.dataset.baseColor || "#ffd266";
        }
        return;
    }
    const totalMs = Math.max(1000, Number(G.turnDurationMs) || 20000);
    const remainMs = Math.max(0, Number(G.turnDeadlineAt) - Date.now());
    const remainSec = Math.max(0, Math.ceil(remainMs / 1000));
    const ratio = Math.max(0, Math.min(1, remainMs / totalMs));
    const offset = ((1 - ratio) * 100).toFixed(2);
    if (ringEl) {
        ringEl.style.strokeDashoffset = offset;
        ringEl.style.stroke = remainSec <= 5
            ? "#ef4444"
            : (remainSec <= 8 ? "#f59e0b" : (ringEl.dataset.baseColor || "#ffd266"));
    }
    if (secEl) {
        secEl.classList.remove("hidden", "is-warn", "is-urgent");
        secEl.textContent = `${remainSec}s`;
        if (remainSec <= 5) secEl.classList.add("is-urgent");
        else if (remainSec <= 8) secEl.classList.add("is-warn");
    }
}

function ensureOppTimerTicker() {
    const arenaEl = document.getElementById("pixi-arena");
    const shouldRun = Boolean(
        arenaEl && !arenaEl.classList.contains("hidden") &&
        G && G.turnTimerEnabled && G.turnDeadlineAt && !G.winner && !(G.paused && G.paused.active)
    );
    if (!shouldRun) {
        if (oppTimerTicker) {
            clearInterval(oppTimerTicker);
            oppTimerTicker = null;
        }
        return;
    }
    if (oppTimerTicker) return;
    oppTimerTicker = setInterval(() => {
        const el = document.getElementById("pixi-arena");
        if (!el || el.classList.contains("hidden") || !G || !G.turnTimerEnabled || !G.turnDeadlineAt || G.winner || (G.paused && G.paused.active)) {
            clearInterval(oppTimerTicker);
            oppTimerTicker = null;
            return;
        }
        updateActiveAvatarTimerRing();
    }, 100);
}

function requestForceUnstickNope() {
    if (!G || !G.pendingNope || (G.paused && G.paused.active)) return;
    if (isHost) {
        resolvePendingAction();
    } else if (conn && conn.open) {
        conn.send({ cmd: "FORCE_RESOLVE_NOPE", animId: G.pendingNope.animId, playerId: myPlayerId });
        if (typeof roomWs !== "undefined" && roomWs && roomWs.readyState === WebSocket.OPEN) {
            conn.sendRaw({ type: "SYNC_REQ", lastSeq: Math.max(-1, (lastStateSeqReceived || 0) - 1) });
        }
        showGameNotice("⚡ Đã gửi tín hiệu đồng bộ lại lượt tới Chủ phòng...", 2400);
    }
}

function updateNopeTimerOnly() {
    const unstickBtn = document.getElementById("nope-force-unstick-btn");
    if (!G || !G.pendingNope) {
        nopeZeroStuckSinceMs = 0;
        if (unstickBtn) unstickBtn.classList.add("hidden");
        return;
    }
    const totalMs = G.pendingNope.totalMs || 5000;
    const baseMs = typeof G.pendingNope.remainingMs === "number"
        ? G.pendingNope.remainingMs
        : Math.max(0, (G.pendingNope.timer || 0) * 1000);
    const isPausedNow = !!(G.paused && G.paused.active);
    const elapsed = isPausedNow
        ? 0
        : (G.pendingNope._localSyncedAt ? Math.max(0, performance.now() - G.pendingNope._localSyncedAt) : 0);
    const remainMs = Math.max(0, baseMs - elapsed);
    const tEl = document.getElementById("nope-timer");
    const bEl = document.getElementById("nope-progress-bar");
    if (tEl) tEl.innerText = (remainMs / 1000).toFixed(1);
    if (bEl) {
        const pct = Math.max(0, Math.min(100, (remainMs / totalMs) * 100));
        bEl.style.width = pct + "%";
    }

    // Auto-recovery if countdown reaches 0.0s and stays stuck due to lag / throttled Host tab
    if (remainMs <= 0 && !isPausedNow) {
        const nowMs = performance.now();
        if (!nopeZeroStuckSinceMs) nopeZeroStuckSinceMs = nowMs;
        const stuckMs = nowMs - nopeZeroStuckSinceMs;
        const curAnimId = G.pendingNope.animId || 0;
        if (stuckMs >= 1600 && lastNopeAutoNudgeAnimId !== curAnimId) {
            lastNopeAutoNudgeAnimId = curAnimId;
            if (isHost) {
                resolvePendingAction();
                return;
            } else if (conn && conn.open) {
                conn.send({ cmd: "FORCE_RESOLVE_NOPE", animId: curAnimId, playerId: myPlayerId });
                conn.sendRaw({ type: "SYNC_REQ", lastSeq: Math.max(-1, (lastStateSeqReceived || 0) - 1) });
            }
        }
        if (unstickBtn && stuckMs >= 2800) {
            unstickBtn.classList.remove("hidden");
        }
    } else {
        nopeZeroStuckSinceMs = 0;
        if (unstickBtn) unstickBtn.classList.add("hidden");
    }
}

function updateEmergencyTimerOnly() {
    if (!G.coop || !G.coop.emergencySave) return;
    const es = G.coop.emergencySave;
    const totalMs = es.totalMs || 5000;
    const baseMs = typeof es.remainingMs === "number"
        ? es.remainingMs
        : Math.max(0, (es.timer || 0) * 1000);
    const elapsed = (G.paused && G.paused.active)
        ? 0
        : (es._localSyncedAt ? Math.max(0, performance.now() - es._localSyncedAt) : 0);
    const remainMs = Math.max(0, baseMs - elapsed);
    const tEl = document.getElementById("coop-emergency-timer");
    const bEl = document.getElementById("coop-emergency-bar");
    if (tEl) tEl.innerText = (remainMs / 1000).toFixed(1);
    if (bEl) {
        const pct = Math.max(0, Math.min(100, (remainMs / totalMs) * 100));
        bEl.style.width = pct + "%";
    }
}

function renderCoopHUD(meSafe) {
    const isCoop = (G.gameMode === "coop" && G.coop);
    const bossHud = document.getElementById("coop-boss-hud");
    const bottomBar = document.getElementById("coop-bottom-bar");
    const oppArea = document.getElementById("opponents-area");
    const deckPingBadge = document.getElementById("deck-bomb-ping-badge");

    if (!isCoop) {
        if (bossHud) bossHud.classList.add("hidden");
        if (bottomBar) bottomBar.classList.add("hidden");
        if (oppArea) oppArea.classList.remove("hidden");
        if (deckPingBadge) deckPingBadge.classList.add("hidden");
        const emModal = document.getElementById("coop-emergency-modal");
        if (emModal) emModal.classList.replace("flex", "hidden");
        const augModal = document.getElementById("augment-select-modal");
        if (augModal) augModal.classList.replace("flex", "hidden");
        const armModal = document.getElementById("team-armory-modal");
        if (armModal) armModal.classList.replace("flex", "hidden");
        return;
    }

    if (bossHud) bossHud.classList.remove("hidden");
    if (bottomBar) bottomBar.classList.remove("hidden");
    if (oppArea) oppArea.classList.add("hidden");

    if (deckPingBadge) {
        if (G.coop.wingmanDirective && G.coop.wingmanDirective.topIsBombAlert) {
            deckPingBadge.classList.remove("hidden");
        } else {
            deckPingBadge.classList.add("hidden");
        }
    }

    const boss = G.players.find(p => p.isBoss) || getPlayerById(99);
    const bState = G.bossState || { type: 1, currentIntent: G.coop.bossIntent, enrageTriggered: false, shieldLayers: 0 };
    const bCatalog = (typeof BOSS_CATALOG !== "undefined" && BOSS_CATALOG[bState.type]) ? BOSS_CATALOG[bState.type] : null;
    const bossCard = document.getElementById("coop-boss-card");
    const isBossTurn = !!(boss && G.currentTurn === boss.id);
    if (bossCard) {
        bossCard.classList.toggle("is-boss-turn", isBossTurn);
        bossCard.classList.toggle("is-enraged", !!bState.enrageTriggered);
    }
    if (boss) {
        const bAv = document.getElementById("coop-boss-avatar");
        const bName = document.getElementById("coop-boss-name");
        const bTurnBadge = document.getElementById("coop-boss-turn-badge");
        const bEnrageBadge = document.getElementById("coop-boss-enrage-badge");
        const bPassiveBadge = document.getElementById("coop-boss-passive-badge");
        if (bAv) bAv.innerText = boss.avatar || (bCatalog ? bCatalog.avatar : "👹");
        if (bName) bName.innerText = `${boss.name} (${boss.hand.length} lá)`;
        if (bTurnBadge) bTurnBadge.classList.toggle("hidden", !isBossTurn);
        if (bEnrageBadge) bEnrageBadge.classList.toggle("hidden", !bState.enrageTriggered);
        if (bPassiveBadge && bCatalog) {
            let extraNote = bCatalog.tag;
            if (bState.type === 2 || (typeof bossHasMutator === "function" && bossHasMutator("MUT_4_RUNE_SHIELD"))) {
                extraNote += bState.nopeImmunityUsedThisRound ? " • Khiên Miễn Nope #1: Đã phá!" : " • Khiên Miễn Nope #1: Đang bật!";
            } else if (bState.type === 3) {
                extraNote += " • Bom Hạt Nhân (2 Defuse)";
            } else if (bState.type === 4) {
                extraNote += ` • ${bState.selfDestructTriggered ? "ĐÃ TỰ HỦY!" : "Xuyên Giáp: Bộ 5 Mèo"}`;
            }
            bPassiveBadge.innerText = extraNote;
            bPassiveBadge.title = bCatalog.passiveText;
        }
    }

    const hp = Math.max(0, G.coop.bossHp || 0);
    const maxHp = Math.max(1, G.coop.bossMaxHp || 250);
    const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    const shield = Math.max(0, G.coop.bossShield || 0);
    const shieldPct = Math.max(0, Math.min(100, (shield / 120) * 100));

    const hpText = document.getElementById("coop-boss-hp-text");
    const hpBar = document.getElementById("coop-boss-hp-bar");
    const shText = document.getElementById("coop-boss-shield-text");
    const shBar = document.getElementById("coop-boss-shield-bar");
    const ironEl = document.getElementById("coop-boss-iron-layers");
    const armorSegWrap = document.getElementById("coop-boss-armor-segments");
    if (hpText) hpText.innerText = `${hp} / ${maxHp}`;
    if (hpBar) hpBar.style.width = hpPct + "%";
    if (shText) shText.innerText = `${shield}`;
    if (shBar) shBar.style.width = shieldPct + "%";
    if (ironEl) {
        if (bState.type === 4) {
            ironEl.classList.remove("hidden");
            const layers = Math.max(0, bState.shieldLayers || 0);
            const buf = Math.max(0, bState.ironLayerBuffer || 0);
            const totalIronHp = layers > 0 ? ((layers - 1) * 100 + buf) : 0;
            ironEl.innerText = layers > 0 ? `🔩 ${layers} Giáp Sắt (${buf} HP/lớp)` : "💥 Đã vỡ hết Giáp Sắt!";
            if (shText) shText.innerText = `${totalIronHp + shield}`;
            if (shBar) shBar.style.width = Math.max(0, Math.min(100, (totalIronHp / 300) * 100)) + "%";
            if (armorSegWrap) armorSegWrap.classList.remove("hidden");
        } else {
            ironEl.classList.add("hidden");
            if (armorSegWrap) armorSegWrap.classList.add("hidden");
        }
    }

    const intentIconEl = document.getElementById("coop-boss-intent-icon");
    const intentEl = document.getElementById("coop-boss-intent");
    const intentTipEl = document.getElementById("coop-boss-intent-tooltip");
    if (intentIconEl) intentIconEl.innerText = bState.intentNullified ? "🚫" : (isBossTurn ? "⚡" : "❓");
    if (intentEl) {
        intentEl.innerText = bState.intentNullified
            ? "🚫 Bộ Ba Mèo đã làm gián đoạn & khóa kỹ năng Boss trong vòng này!"
            : (isBossTurn
                ? `⚡ Lượt Boss: ${boss ? boss.name : "Boss"} đang tung kỹ năng bất ngờ & rút bài!`
                : "❓ Hành động Boss hoàn toàn bất ngờ khi đến Boss Phase (Không báo trước)");
    }
    if (intentTipEl) {
        intentTipEl.innerText = bCatalog ? bCatalog.passiveText : "Boss sẽ tung kỹ năng bất ngờ khi đến lượt Boss!";
    }

    // PHASE 4: Render Đột Biến Hắc Ám (Boss Mutators)
    const mutBar = document.getElementById("coop-mutators-bar");
    if (mutBar) {
        if (Array.isArray(G.bossMutators) && G.bossMutators.length > 0 && typeof BOSS_MUTATOR_MAP !== "undefined") {
            mutBar.classList.remove("hidden");
            mutBar.innerHTML = G.bossMutators.map(mId => {
                const m = BOSS_MUTATOR_MAP[mId];
                if (!m) return "";
                return `<span title="${m.desc}" class="bg-purple-950/90 border border-purple-400/60 text-purple-200 text-[9px] font-black px-2 py-0.5 rounded-full cursor-help">${m.icon} ${m.name}</span>`;
            }).join("");
        } else {
            mutBar.classList.add("hidden");
            mutBar.innerHTML = "";
        }
    }

    const heartsEl = document.getElementById("coop-team-hearts");
    if (heartsEl) {
        const lives = Math.max(0, G.coop.teamLives || 0);
        const maxL = G.coop.maxTeamLives || 2;
        heartsEl.innerText = "❤️".repeat(lives) + "🖤".repeat(Math.max(0, maxL - lives));
    }

    const allies = G.players.filter(p => !p.isBoss).sort((a, b) => a.id - b.id);
    const p1 = allies[0] || null;
    const p2 = allies[1] || null;

    const updateWing = (panelId, avId, nameId, statusId, player, reinforceFlag) => {
        const panel = document.getElementById(panelId);
        const avEl = document.getElementById(avId);
        const nEl = document.getElementById(nameId);
        const stEl = document.getElementById(statusId);
        if (!panel) return;
        if (!player) {
            panel.classList.add("hidden");
            return;
        }
        panel.classList.remove("hidden", "is-active-wing", "is-reinforce-wing");
        if (G.currentTurn === player.id) panel.classList.add("is-active-wing");
        else if (reinforceFlag) panel.classList.add("is-reinforce-wing");
        if (avEl) avEl.innerText = player.avatar || "😀";
        if (nEl) nEl.innerText = `${player.name}${player.id === myPlayerId ? " (Bạn)" : (player.isWingman ? " (AI)" : "")} • ${player.hand.length} lá`;
        if (stEl) {
            if (!player.alive) stEl.innerText = "💀 Đã gục";
            else if (G.currentTurn === player.id) stEl.innerText = "🎯 Đang đi lượt";
            else if (reinforceFlag) stEl.innerText = "⚡ Rảnh tay: Đánh hộ 1 lá!";
            else stEl.innerText = "⏳ Chờ phối hợp";
        }
    };
    updateWing("coop-p1-panel", "coop-p1-avatar", "coop-p1-name", "coop-p1-status", p1, !!G.coop.p1Reinforce);
    updateWing("coop-p2-panel", "coop-p2-avatar", "coop-p2-name", "coop-p2-status", p2, !!G.coop.p2Reinforce);

    const supBtn = document.getElementById("btn-coop-support");
    if (supBtn) {
        const ally = allies.find(h => h.id !== myPlayerId && h.alive);
        const cd = Math.max(0, G.coop.supportCooldown || 0);
        const canSupport = !!(meSafe && meSafe.alive && ally && meSafe.hand.length > 0 && cd === 0 && G.currentTurn !== 99 &&
            !G.winner && !G.pendingNope && !G.waitingInsert && !G.waitingAlter && !G.waitingFavor &&
            !G.waitingStealPick && !G.waitingDiscardPick && !G.waitingSpecialDecision && !G.waitingMassContribute &&
            !G.waitingAugmentChoice && !G.waitingTeamArmory && !G.coop.emergencySave);
        const hasFastPass = (typeof teamHasAugment === "function" && teamHasAugment("AUG_2_FAST_PASS"));
        const defaultCd = hasFastPass ? 1 : 2;
        supBtn.innerText = cd > 0 ? `📦 Chi Viện (${cd} lượt)` : `📦 Chi Viện (${defaultCd} lượt)`;
        if (canSupport) {
            supBtn.classList.remove("opacity-45", "pointer-events-none");
        } else {
            supBtn.classList.add("opacity-45", "pointer-events-none");
        }
    }

    const twinBtn = document.getElementById("btn-coop-twin-strike");
    if (twinBtn) twinBtn.classList.add("hidden");
    const cosmicBtn = document.getElementById("btn-coop-cosmic-reversal");
    if (cosmicBtn) cosmicBtn.classList.add("hidden");

    // PHASE 4: Thanh hiển thị Lõi Chiến Thuật của P1 & P2 (#coop-augments-bar)
    const augBar = document.getElementById("coop-augments-bar");
    if (augBar && typeof AUGMENT_MAP !== "undefined") {
        const allAugIds = [...((G.teamAugments && G.teamAugments.p1) || []), ...((G.teamAugments && G.teamAugments.p2) || [])];
        if (allAugIds.length > 0) {
            augBar.classList.remove("hidden");
            augBar.innerHTML = allAugIds.map((aId, idx) => {
                const a = AUGMENT_MAP[aId];
                if (!a) return "";
                const ownerLabel = idx === 0 ? "P1" : "P2";
                return `<span title="[${ownerLabel} • ${a.tierLabel}] ${a.name}: ${a.desc}" class="border bg-amber-950/90 border-amber-400 text-amber-200 text-[9px] font-black px-2 py-0.5 rounded-full cursor-help">${a.icon} ${ownerLabel}: ${a.name}</span>`;
            }).join("");
        } else {
            augBar.classList.add("hidden");
            augBar.innerHTML = "";
        }
    }

    // PHASE 4: Tâm Linh Tương Thông (#coop-telepathy-strip)
    const telepathyEl = document.getElementById("coop-telepathy-strip");
    if (telepathyEl) {
        const ally = allies.find(h => h.id !== myPlayerId && h.alive);
        const hasTelepathy = (typeof teamHasAugment === "function" && teamHasAugment("AUG_1_TELEPATHY"));
        if (hasTelepathy && ally) {
            telepathyEl.classList.remove("hidden");
            const chips = ally.hand.map(k => {
                const c = CARD_INFO[k] || { icon: "🃏", vnName: k };
                return `<span class="bg-stone-800 border border-cyan-500/40 text-cyan-100 px-1.5 py-0.5 rounded text-[9px] font-bold">${c.icon} ${c.vnName}</span>`;
            }).join(" ");
            telepathyEl.innerHTML = `🧠 <b>Tâm Linh Tương Thông (${ally.name}):</b> ${chips || "<i>Hết bài</i>"}`;
        } else {
            telepathyEl.classList.add("hidden");
            telepathyEl.innerHTML = "";
        }
    }

    // PHASE 4: Modal Chọn Lõi Công Nghệ (#augment-select-modal)
    const augModal = document.getElementById("augment-select-modal");
    if (augModal) {
        if (G.waitingAugmentChoice && !G.winner) {
            augModal.classList.replace("hidden", "flex");
            const mutBanner = document.getElementById("augment-mutator-banner");
            if (mutBanner && typeof BOSS_MUTATOR_MAP !== "undefined") {
                const mutHtml = (G.bossMutators || []).map(mId => {
                    const m = BOSS_MUTATOR_MAP[mId];
                    return m ? `<div>${m.icon} <b>${m.name}</b>: ${m.desc}</div>` : "";
                }).join("");
                mutBanner.innerHTML = mutHtml
                    ? `<div class="text-purple-300 font-black uppercase text-[10px] mb-0.5">⛓️ ĐỘT BIẾN HẮC ÁM CỦA BOSS TRONG TRẬN NÀY:</div>${mutHtml}`
                    : "Boss không có Đột Biến Hắc Ám.";
            }
            const gridEl = document.getElementById("augment-cards-grid");
            const waitEl = document.getElementById("augment-wait-banner");
            const myNeedPick = G.waitingAugmentChoice.pendingIds.includes(myPlayerId);
            if (myNeedPick && gridEl && typeof AUGMENT_MAP !== "undefined") {
                gridEl.classList.remove("hidden");
                if (waitEl) waitEl.classList.add("hidden");
                const myOpts = (G.waitingAugmentChoice.optionsByPlayer && G.waitingAugmentChoice.optionsByPlayer[myPlayerId]) || [];
                gridEl.innerHTML = myOpts.map(augId => {
                    const aug = AUGMENT_MAP[augId];
                    if (!aug) return "";
                    const tierCls = aug.tier === "DIAMOND" ? "augment-tier-DIAMOND" : (aug.tier === "GOLD" ? "augment-tier-GOLD" : "augment-tier-SILVER");
                    return `
                        <div onclick="pickAugmentCard('${aug.id}')" class="augment-card ${tierCls} rounded-2xl p-4 flex flex-col justify-between gap-3 text-left">
                            <div>
                                <div class="flex items-center justify-between gap-2 mb-2">
                                    <span class="text-3xl">${aug.icon}</span>
                                    <span class="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-black/50 border border-white/25 text-amber-200">${aug.tierLabel}</span>
                                </div>
                                <div class="font-title text-lg font-extrabold text-white mb-1">${aug.name}</div>
                                <p class="text-xs text-gray-200 leading-relaxed">${aug.desc}</p>
                            </div>
                            <button type="button" class="w-full py-2 rounded-xl font-black text-xs uppercase bg-white/15 hover:bg-white/25 text-yellow-200 border border-white/30">
                                ⚡ KÍCH HOẠT LÕI NÀY
                            </button>
                        </div>
                    `;
                }).join("");
            } else {
                if (gridEl) gridEl.classList.add("hidden");
                if (waitEl) waitEl.classList.remove("hidden");
            }
        } else {
            augModal.classList.replace("flex", "hidden");
        }
    }

    // PHASE 4: Modal Kho Báu Đồng Đội (#team-armory-modal)
    const armoryModal = document.getElementById("team-armory-modal");
    if (armoryModal) {
        if (G.waitingTeamArmory && !G.winner) {
            armoryModal.classList.replace("hidden", "flex");
            const gridEl = document.getElementById("team-armory-grid");
            const waitEl = document.getElementById("team-armory-wait");
            const subEl = document.getElementById("team-armory-sub");
            const ally = allies.find(h => h.id !== myPlayerId);
            if (subEl && ally) {
                subEl.innerText = `Hãy chọn 1 Bảo Vật Thần Thoại để trao tặng trực tiếp cho đồng đội ${ally.name}!`;
            }
            const myNeedPick = G.waitingTeamArmory.pendingIds.includes(myPlayerId);
            if (myNeedPick && gridEl && typeof TEAM_ARMORY_CATALOG !== "undefined") {
                gridEl.classList.remove("hidden");
                if (waitEl) waitEl.classList.add("hidden");
                gridEl.innerHTML = TEAM_ARMORY_CATALOG.map(item => `
                    <div onclick="pickTeamArmoryGift('${item.id}')" class="armory-chest-card rounded-2xl p-4 flex flex-col justify-between gap-3 text-left">
                        <div>
                            <div class="text-3xl mb-2">${item.icon}</div>
                            <div class="font-title text-base font-extrabold text-amber-300 mb-1">${item.name}</div>
                            <p class="text-xs text-gray-200 leading-relaxed">${item.desc}</p>
                        </div>
                        <button type="button" class="w-full py-2 rounded-xl font-black text-xs uppercase bg-amber-500 hover:bg-amber-400 text-black border border-white">
                            🎁 TẶNG CHO ${ally ? ally.name.toUpperCase() : "ĐỒNG ĐỘI"}
                        </button>
                    </div>
                `).join("");
            } else {
                if (gridEl) gridEl.classList.add("hidden");
                if (waitEl) waitEl.classList.remove("hidden");
            }
        } else {
            armoryModal.classList.replace("flex", "hidden");
        }
    }

    const emModal = document.getElementById("coop-emergency-modal");
    if (emModal) {
        const es = G.coop.emergencySave;
        if (es) {
            emModal.classList.replace("hidden", "flex");
            updateEmergencyTimerOnly();
            const titleEl = document.getElementById("coop-emergency-title");
            const descEl = document.getElementById("coop-emergency-desc");
            const rescueBtn = document.getElementById("btn-coop-emergency-rescue");
            const waitMsg = document.getElementById("coop-emergency-wait-msg");
            if (titleEl) titleEl.innerText = `🚨 ${es.victimName.toUpperCase()} RÚT TRÚNG BOM!`;
            if (es.saverId === myPlayerId) {
                if (descEl) descEl.innerText = `${es.victimName} không còn lá Gỡ Bom! Bấm nút bên dưới trong 5 giây để bắn Defuse cứu đồng đội!`;
                if (rescueBtn) rescueBtn.classList.remove("hidden");
                if (waitMsg) waitMsg.classList.add("hidden");
            } else {
                if (descEl) descEl.innerText = `${es.victimName} đang gặp nguy! Đang chờ ${es.saverName} chi viện lá Gỡ Bom...`;
                if (rescueBtn) rescueBtn.classList.add("hidden");
                if (waitMsg) waitMsg.classList.remove("hidden");
            }
        } else {
            emModal.classList.replace("flex", "hidden");
        }
    }
}

function renderBossResultModal() {
    const resModal = document.getElementById("boss-result-modal");
    if (!resModal) return;
    if (!G.winner || G.gameMode !== "coop") {
        resModal.classList.replace("flex", "hidden");
        return;
    }
    if (resModal.classList.contains("hidden")) {
        fireWinnerConfetti();
    }
    resModal.classList.replace("hidden", "flex");

    const allies = G.players.filter(p => !p.isBoss).sort((a, b) => a.id - b.id);
    const p1 = allies[0] || { name: "Chiến Binh 1", avatar: "😎" };
    const p2 = allies[1] || { name: "Đồng Đội AI", avatar: "🐶" };
    const st = G.matchStats || { p1Damage: 0, p2Damage: 0, p1Saves: 0, p2Saves: 0, p1BombsBaited: 0, p2BombsBaited: 0, teamMisplays: 0, p1Misplays: 0, p2Misplays: 0, roundsPlayed: 1 };

    const isVictory = (G.coop && G.coop.bossHp <= 0);
    const iconEl = document.getElementById("boss-result-icon");
    const headEl = document.getElementById("boss-result-headline");
    const subEl = document.getElementById("boss-result-sub");
    if (iconEl) iconEl.innerText = isVictory ? "🏆" : "💀";
    if (headEl) {
        headEl.innerText = isVictory ? "CHIẾN THẮNG HUYỀN THOẠI!" : "THẤT BẠI TRƯỚC TRÙM CUỐI!";
        headEl.className = isVictory
            ? "font-title text-2xl md:text-3xl font-extrabold text-yellow-300 uppercase"
            : "font-title text-2xl md:text-3xl font-extrabold text-red-400 uppercase";
    }
    if (subEl) subEl.innerText = G.winner.customHeadline || "";

    const mvpPlayer = st.p1Damage >= st.p2Damage ? p1 : p2;
    const mvpDmg = Math.max(st.p1Damage || 0, st.p2Damage || 0);
    const angelPlayer = st.p1Saves >= st.p2Saves ? p1 : p2;
    const angelSaves = Math.max(st.p1Saves || 0, st.p2Saves || 0);
    const bombLord = st.p1BombsBaited >= st.p2BombsBaited ? p1 : p2;
    const bombCount = Math.max(st.p1BombsBaited || 0, st.p2BombsBaited || 0);

    const trophiesEl = document.getElementById("boss-result-trophies");
    if (trophiesEl) {
        trophiesEl.innerHTML = `
            <div class="bg-amber-950/75 border-2 border-amber-400 rounded-2xl p-3 text-left">
                <div class="text-[10px] font-black text-amber-300 uppercase">🏆 MVP Gánh Team Còng Lưng</div>
                <div class="text-sm font-black text-white mt-1">${escapeChatHtml(mvpPlayer.avatar)} ${escapeChatHtml(mvpPlayer.name)}</div>
                <div class="text-[11px] text-amber-200 font-bold mt-0.5">Gây tổng cộng <b>${mvpDmg} DMG</b> lên Boss</div>
            </div>
            <div class="bg-emerald-950/75 border-2 border-emerald-400 rounded-2xl p-3 text-left">
                <div class="text-[10px] font-black text-emerald-300 uppercase">🛡️ Thiên Thần Hộ Mệnh</div>
                <div class="text-sm font-black text-white mt-1">${escapeChatHtml(angelPlayer.avatar)} ${escapeChatHtml(angelPlayer.name)}</div>
                <div class="text-[11px] text-emerald-200 font-bold mt-0.5">Chi viện & cứu bồ <b>${angelSaves} lần</b></div>
            </div>
            <div class="bg-rose-950/75 border-2 border-rose-400 rounded-2xl p-3 text-left">
                <div class="text-[10px] font-black text-rose-300 uppercase">💣 Chúa Tể Dẫn Bom</div>
                <div class="text-sm font-black text-white mt-1">${escapeChatHtml(bombLord.avatar)} ${escapeChatHtml(bombLord.name)}</div>
                <div class="text-[11px] text-rose-200 font-bold mt-0.5">Bẫy Boss dẫm nổ <b>${bombCount} quả Bom</b></div>
            </div>
        `;
    }

    const shameEl = document.getElementById("boss-result-shame");
    if (shameEl) {
        const clownPlayer = (st.p2Misplays || 0) > (st.p1Misplays || 0) ? p2 : p1;
        const totalMis = st.teamMisplays || 0;
        shameEl.innerHTML = totalMis > 0
            ? `🤡 <b>GIẢI KẺ PHẢN BỘI BÓP TEAM:</b> <b>${escapeChatHtml(clownPlayer.avatar)} ${escapeChatHtml(clownPlayer.name)}</b> — Đã gây ra <b>${totalMis} pha bóp đồng đội</b> (Mất máu chung / phạm luật Đột Biến)!`
            : `🤡 <b>DANH HIỆU PHỐI HỢP HOÀN HẢO:</b> Cả đội có <b>0 pha bóp team</b> — Không ai phải đội mũ Chúa Hề trận này!`;
    }

    const statsTableEl = document.getElementById("boss-result-stats-table");
    if (statsTableEl) {
        statsTableEl.innerHTML = `
            <div class="flex justify-between items-center bg-stone-900/80 px-3 py-1.5 rounded-xl border border-stone-700">
                <span class="font-bold text-cyan-300">${escapeChatHtml(p1.avatar)} ${escapeChatHtml(p1.name)}:</span>
                <span class="text-white font-black">${st.p1Damage || 0} DMG • ${st.p1Saves || 0} Cứu bồ • ${st.p1BombsBaited || 0} Bẫy Bom</span>
            </div>
            <div class="flex justify-between items-center bg-stone-900/80 px-3 py-1.5 rounded-xl border border-stone-700">
                <span class="font-bold text-amber-300">${escapeChatHtml(p2.avatar)} ${escapeChatHtml(p2.name)}:</span>
                <span class="text-white font-black">${st.p2Damage || 0} DMG • ${st.p2Saves || 0} Cứu bồ • ${st.p2BombsBaited || 0} Bẫy Bom</span>
            </div>
        `;
    }
}

function renderUI() {
    if (!G.players || G.players.length === 0) return;
    const isSpectating = !!(G && G.tournamentSpectating);
    const meSafe = isSpectating ? null : (getPlayerById(myPlayerId) || G.players[0]);

    const roleBadge = document.getElementById("my-role-badge");
    if (roleBadge) {
        if (isSpectating) {
            roleBadge.innerText = "👁️ Khán giả";
        } else if (meSafe) {
            const modeTag = G.isSandboxMode ? " 🛠️" : (G.gameMode === "coop" ? " ⚔️" : (G.isSoloPractice ? " 🎯" : ""));
            roleBadge.innerText = `${meSafe.avatar} ${meSafe.name}${modeTag}`;
        }
    }

    // Ẩn / hiện bảng điều khiển Sandbox chỉ trong chế độ Test
    const sbPanel = document.getElementById("sandbox-panel");
    const sbToggle = document.getElementById("sandbox-toggle-btn");
    if (sbPanel && sbToggle) {
        if (G.isSandboxMode) {
            if (sandboxDrawerOpen) {
                sbPanel.classList.remove("hidden");
                sbToggle.classList.add("hidden");
            } else {
                sbPanel.classList.add("hidden");
                sbToggle.classList.remove("hidden");
            }
        } else {
            sbPanel.classList.add("hidden");
            sbToggle.classList.add("hidden");
        }
    }

    renderCoopHUD(meSafe);

    document.getElementById("deck-count").innerText = G.deckCount;
    document.getElementById("turns-count").innerText = G.turnsToTake;
    document.getElementById("center-log").innerHTML = G.centerLog;

    const discardCountLabel = document.getElementById("discard-count-label");
    if (discardCountLabel) {
        discardCountLabel.innerText = `${G.discardPile ? G.discardPile.length : 0} lá bỏ`;
    }

    const dirBadge = document.getElementById("direction-badge");
    if (dirBadge) dirBadge.innerText = G.direction === 1 ? "↻ Thuận" : "↺ Ngược";

    const warnEl = document.getElementById("faceup-bomb-warning");
    if (warnEl) {
        if (G.topIsFaceUpImploding) {
            const hasGodcatNow = !!(meSafe && meSafe.alive && countUnlockedCard(meSafe, "GODCAT") > 0);
            warnEl.innerText = hasGodcatNow
                ? "⚠️ BOM NGỬA (MÈO NỔ XÁM) Ở ĐẦU BỘ BÀI — KHÔNG THỂ TỰ GỠ! Hãy bấm lá ✨ Thần Mèo đổi sang Bỏ Lượt / Tấn Công / Rút Đáy!"
                : "⚠️ BOM NGỬA (MÈO NỔ XÁM) ĐANG Ở ĐẦU CHỒNG BÀI — KHÔNG THỂ GỠ!";
            warnEl.classList.remove("hidden");
        } else {
            warnEl.classList.add("hidden");
        }
    }

    const goModal = document.getElementById("gameover-modal");
    if (G.winner && !G.isTournament) {
        if (G.gameMode === "coop") {
            goModal.classList.replace("flex", "hidden");
            renderBossResultModal();
        } else {
            if (goModal.classList.contains("hidden")) fireWinnerConfetti();
            goModal.classList.replace("hidden", "flex");
            document.getElementById("winner-avatar").innerText = G.winner.avatar;
            document.getElementById("winner-name").innerText = G.winner.customHeadline || `${G.winner.name} chiến thắng tuyệt đối!`;
        }
    } else {
        goModal.classList.replace("flex", "hidden");
        renderBossResultModal();
    }

    const currentP = getPlayerById(G.currentTurn) || G.players[0];
    const banner = document.getElementById("turn-banner");
    const isMyReinforceTurn = (G.gameMode === "coop" && G.coop && meSafe && meSafe.alive && G.currentTurn !== myPlayerId && G.currentTurn !== 99 &&
        ((myPlayerId === 0 && G.coop.p1Reinforce) || (myPlayerId === 1 && G.coop.p2Reinforce)));

    const { aliveRing, turnDistMap } = getOrderedAliveTurnRing();
    const nextAlivePlayer = aliveRing.length > 1 ? aliveRing[1] : null;
    const isLargeRoom = !G.isTournament && G.players.length > 10;

    if (G.paused && G.paused.active && !G.winner) {
        banner.innerText = "⏸ Trận đấu đang tạm dừng · Chờ người chơi hoặc Chủ phòng";
        banner.className = "turn-status-bar is-amber w-full max-w-full truncate";
    } else if (G.coop && G.coop.emergencySave) {
        banner.innerText = `🚨 Chờ ${G.coop.emergencySave.saverName} bắn Defuse cứu ${G.coop.emergencySave.victimName}!`;
        banner.className = "turn-status-bar is-alert w-full max-w-full truncate";
    } else if (G.waitingMassContribute) {
        const names = G.waitingMassContribute.pendingPlayerIds.map(id => getPlayerById(id)?.name).join(", ");
        banner.innerText = `Chờ ${names} chọn 1 lá nộp (${G.waitingMassContribute.title})`;
        banner.className = "turn-status-bar is-amber w-full max-w-full truncate";
    } else if (G.waitingSpecialDecision) {
        banner.innerText = `Chờ ${G.waitingSpecialDecision.playerName} quyết định (${G.waitingSpecialDecision.title})`;
        banner.className = "turn-status-bar is-amber w-full max-w-full truncate";
    } else if (G.waitingDiscardPick) {
        banner.innerText = `${G.waitingDiscardPick.playerName} đang lục khay bài đã đánh...`;
        banner.className = "turn-status-bar is-amber w-full max-w-full truncate";
    } else if (G.waitingStealPick) {
        banner.innerText = `${G.waitingStealPick.stealerName} đang bốc bài của ${G.waitingStealPick.victimName}...`;
        banner.className = "turn-status-bar is-amber w-full max-w-full truncate";
    } else if (G.waitingFavor) {
        banner.innerText = `Chờ ${G.waitingFavor.victimName} chọn 1 lá đưa cho ${G.waitingFavor.requesterName}...`;
        banner.className = "turn-status-bar is-amber w-full max-w-full truncate";
    } else if (G.currentTurn === myPlayerId && meSafe && meSafe.alive) {
        banner.innerText = G.turnsToTake > 1
            ? `🎉 LƯỢT CỦA BẠN! (Còn ×${G.turnsToTake} lượt) Đánh bài hoặc rút bài ngay!`
            : "🎉 LƯỢT CỦA BẠN! Đánh bài hoặc rút bài ngay!";
        banner.className = "turn-status-bar is-mine w-full max-w-full truncate";
    } else if (isMyReinforceTurn) {
        banner.innerText = `⚡ Hỗ trợ đồng đội: Đánh hộ 1 lá cho ${currentP.name}!`;
        banner.className = "turn-status-bar is-amber w-full max-w-full truncate";
    } else if (isLargeRoom) {
        const stackTxt = G.turnsToTake > 1 ? ` (×${G.turnsToTake})` : "";
        const myDistBanner = turnDistMap.has(myPlayerId) ? turnDistMap.get(myPlayerId) : -1;
        const etaBannerTxt = myDistBanner === 1
            ? " · 🔥 Kế tiếp là bạn"
            : (myDistBanner > 1 ? ` · Còn ${myDistBanner} lượt tới bạn` : "");
        banner.innerText = `Lượt của ${currentP.avatar} ${currentP.name}${stackTxt}${etaBannerTxt}`;
        banner.className = "turn-status-bar w-full max-w-full truncate";
    } else {
        banner.innerText = `Lượt của ${currentP.avatar} ${currentP.name}...`;
        banner.className = "turn-status-bar w-full max-w-full truncate";
    }
    const edgeGlowEl = document.getElementById("arena-field-edge-glow");
    if (edgeGlowEl) {
        edgeGlowEl.classList.toggle("is-my-turn-glow", !!(G.currentTurn === myPlayerId && meSafe && meSafe.alive && !G.winner && !(G.paused && G.paused.active)));
    }

    const isCompactViewport = window.innerWidth < 1024;
    const isPhonePortrait = window.innerWidth < 768;
    const isXlDesktop = window.innerWidth >= 1280;

    const aliveCountTop = G.players.filter(x => x.alive).length;
    const topRosterBtn = document.getElementById("top-roster-btn");
    const topRosterCount = document.getElementById("top-roster-count");
    if (topRosterBtn && topRosterCount) {
        const showTopRoster = G.gameMode !== "coop" && (isLargeRoom || G.players.length >= 7);
        topRosterBtn.classList.toggle("hidden", !showTopRoster);
        topRosterBtn.classList.toggle("inline-flex", showTopRoster);
        if (showTopRoster) topRosterCount.innerText = `${aliveCountTop}/${G.players.length}`;
    }

    const povEligible = canSpectatePlayerPov();
    if (!povEligible && spectatePovPlayerId !== null) {
        spectatePovPlayerId = null;
    }
    const povPlayer = (povEligible && spectatePovPlayerId !== null) ? getPlayerById(spectatePovPlayerId) : null;
    if (spectatePovPlayerId !== null && !povPlayer) {
        spectatePovPlayerId = null;
    }

    const oppSig = (isPhonePortrait ? "P" : (isCompactViewport ? "M" : (isXlDesktop ? "XL" : "LG"))) + "|" + (G.tournamentTableId || "") + "|" + myPlayerId + "|" + (povPlayer ? povPlayer.id : "NONE") + "|" + (povEligible ? 1 : 0) + "|" + G.currentTurn + "|" + (Array.isArray(G.recentTurnIds) ? G.recentTurnIds.join(",") : "") + "|" + G.turnsToTake + "|" + G.direction + "|" + G.coneHolder + "|" + G.gameMode + "|" + !!G.sandboxXRay + "|" + (G.antiShuffleBanForPlayerId ?? "") + "|" + !!G.winner + "|" + !!(G.paused && G.paused.active) + "|" + !!G.turnTimerEnabled + "|" + !!G.turnDeadlineAt + "|" +
        G.players.map(p => `${p.id}:${p.alive}:${p.hand.length}:${G.sandboxXRay ? p.hand.join(',') : ''}:${p.thinking}:${p.hasCrown}:${p.crownStash.length}:${p.cursed}:${p.takeThatFrom}:${p.markedCard}:${p.barkingFaceUp}:${p.timebombTurnsLeft || 0}:${(p.annoyedLocks || []).length}:${p.personaTitle || ''}:${!!p.disconnected}:${!!p.tempBotTakeover}`).join(";");

    if (oppSig !== lastOppSignature) {
        lastOppSignature = oppSig;
        const oppArea = document.getElementById("opponents-area");

        const prevAnimTurnId = lastOppAnimTurnId;
        const currentAnimTableKey = `${G.tournamentTableId || ""}|${G.players.length}`;
        const prefersReducedMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const shouldRunTurnSlide = Boolean(
            !prefersReducedMotion &&
            prevAnimTurnId !== null &&
            prevAnimTurnId !== G.currentTurn &&
            lastOppAnimTableKey === currentAnimTableKey &&
            oppArea && oppArea.children.length > 0
        );
        const prevRingRects = new Map();
        let prevGhostCandidate = null;
        if (shouldRunTurnSlide) {
            oppArea.querySelectorAll(".opp-medallion[data-player-id]").forEach(el => {
                const pid = el.dataset.playerId;
                const ringEl = el.querySelector(".opp-ring-box") || el;
                const rect = ringEl.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                    prevRingRects.set(pid, rect);
                }
            });
            if (isLargeRoom) {
                const firstPast = oppArea.querySelector(".opp-medallion.is-rail.is-past-turn[data-player-id]");
                if (firstPast) {
                    const gRect = firstPast.getBoundingClientRect();
                    if (gRect.width > 0 && gRect.height > 0) {
                        prevGhostCandidate = {
                            playerId: firstPast.dataset.playerId,
                            html: firstPast.outerHTML,
                            rect: gRect
                        };
                    }
                }
            }
        }

        const OPP_RING_PALETTE = [
            { color: "#e08236", glow: "rgba(224, 130, 54, 0.80)" },
            { color: "#5cb84d", glow: "rgba(92, 184, 77, 0.80)" },
            { color: "#d9443c", glow: "rgba(217, 68, 60, 0.82)" },
            { color: "#38a1e8", glow: "rgba(56, 161, 232, 0.80)" },
            { color: "#e6b32e", glow: "rgba(230, 179, 46, 0.82)" },
            { color: "#a855f7", glow: "rgba(168, 85, 247, 0.80)" },
            { color: "#14b8a6", glow: "rgba(20, 184, 166, 0.80)" },
            { color: "#ec4899", glow: "rgba(236, 72, 153, 0.80)" }
        ];
        const MUTED_RING = { color: "#64748b", glow: "rgba(100, 116, 139, 0.45)" };
        const SELF_RING = { color: "#4ade80", glow: "rgba(74, 222, 128, 0.78)" };

        const buildPlayerBadgesHtml = (p) => {
            const items = [];
            if (p.disconnected && !p.tempBotTakeover && p.alive) items.push(`<span class="opp-status-item text-[#fca5a5]" title="Đã mất kết nối">🔌</span>`);
            if (p.tempBotTakeover && p.alive) items.push(`<span class="opp-status-item text-[#c4b5fd]" title="Bot đang đánh hộ">🤖</span>`);
            if (G.coneHolder === p.id) items.push(`<span class="opp-status-item" title="Vòng cổ xấu hổ">📡</span>`);
            if (p.hasCrown) items.push(`<span class="opp-status-item text-[#fde047]" title="Tháp Quyền Lực">👑${p.crownStash.length}</span>`);
            if (p.cursed) items.push(`<span class="opp-status-item" title="Mù Bài">🍑</span>`);
            if (p.takeThatFrom !== null) items.push(`<span class="opp-status-item" title="Bẫy Của Tao Nhé">🧲</span>`);
            if (p.barkingFaceUp) items.push(`<span class="opp-status-item" title="Đang lộ Mèo Sủa">🐶</span>`);
            if ((p.timebombTurnsLeft || 0) > 0) items.push(`<span class="opp-status-item font-mono text-[#fca5a5] font-extrabold" title="Bom Hẹn Giờ">⏱️ ${p.timebombTurnsLeft}</span>`);
            if (Array.isArray(p.annoyedLocks) && p.annoyedLocks.length > 0) items.push(`<span class="opp-status-item font-mono text-[#f9a8d4] font-extrabold" title="Bài bị khóa">🔒 ${p.annoyedLocks.length}</span>`);
            if (G.antiShuffleBanForPlayerId === p.id) items.push(`<span class="opp-status-item" title="Cấm Xào Bài lượt này">🚫🔀</span>`);
            return items.join("");
        };

        const buildXrayStripHtml = (p, isMe) => {
            if (!(G.isSandboxMode && G.sandboxXRay && !isMe && p.hand.length > 0)) return "";
            const chips = p.hand.map(k => {
                const cleanK = k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k;
                const info = CARD_INFO[cleanK] || { icon: "🃏", vnName: k };
                let chipColor = "bg-[#f3ead8] text-[#1b1714]";
                if (k.includes("BOMB") || k === "DEVILCAT") chipColor = "bg-[#e8462a] text-[#fbf7ef]";
                else if (k === "DEFUSE" || k === "ZOMBIE_KITTEN") chipColor = "bg-[#5ca35d] text-[#fbf7ef]";
                else if (k === "GODCAT") chipColor = "bg-[#f4be55] text-[#1b1714]";
                else if (k === "NOPE") chipColor = "bg-[#f07c29] text-[#fbf7ef]";
                return `<span class="xray-card-chip ${chipColor}" title="${info.vnName}">${info.icon} ${info.vnName}</span>`;
            }).join("");
            return `<div class="xray-hand-strip casino-scroll">${chips}</div>`;
        };

        const renderOpponentMedallionHtml = (p, opts = {}) => {
            const isMe = p.id === myPlayerId;
            const isCurrent = !!opts.isCurrent;
            const isNext = !!opts.isNext;
            const isPast = !!opts.isPast;
            const isUpcoming = !!opts.isUpcoming;
            const isCompact = !!opts.compact;
            const isRail = !!opts.isRail;
            const isSubdued = !!opts.subdued;
            const isPovSelected = povEligible && p.id === spectatePovPlayerId;
            const seatIdx = Math.max(0, G.players.findIndex(x => x.id === p.id));
            const palette = !p.alive
                ? MUTED_RING
                : (isMe ? SELF_RING : OPP_RING_PALETTE[seatIdx % OPP_RING_PALETTE.length]);

            const badges = isPast ? "" : buildPlayerBadgesHtml(p);
            const xrayStrip = isPast ? "" : buildXrayStripHtml(p, isMe);
            const markedHtml = (!isPast && p.markedCard)
                ? `<span class="opp-status-item text-[#fca5a5] font-extrabold">👁️ ${CARD_INFO[p.markedCard]?.vnName || p.markedCard}</span>`
                : "";

            const rawName = isMe ? "Bạn" : escapeChatHtml(p.name);
            const titleTooltip = povEligible
                ? `${rawName} · Bấm để xem hiệu ứng & bài trên tay (POV)`
                : `${rawName} · Bấm để xem chi tiết hiệu ứng trạng thái`;
            const countDisplay = p.alive ? p.hand.length : "💀";
            const voiceBadgeHtml = (typeof VoiceChat !== "undefined" && typeof VoiceChat.getBadgeHtml === "function")
                ? VoiceChat.getBadgeHtml(p)
                : "";
            const multBadgeHtml = (isCurrent && G.turnsToTake > 1)
                ? `<span class="opp-turn-mult-badge ${voiceBadgeHtml ? 'has-voice-badge' : ''} tabular-nums" title="Phải gánh ${G.turnsToTake} lượt">×${G.turnsToTake}</span>`
                : "";
            const thinkingBadgeHtml = (!isPast)
                ? `<span class="opp-think-slot ${p.thinking ? '' : 'hidden'}" title="Đang tính bài">💭</span>`
                : "";
            const povEyeBadgeHtml = isPovSelected
                ? `<span class="opp-pov-eye-badge" title="Đang xem bài">👁️</span>`
                : "";
            const statusMicroHtml = (badges || markedHtml)
                ? `<div class="opp-status-micro">${badges}${markedHtml}</div>`
                : "";

            const domId = isPast ? `rail-past-node-${p.id}` : `player-node-${p.id}`;

            const arcStyle = opts.arcY ? `--arc-y: ${opts.arcY}px;` : "";
            const styleAttr = `--opp-ring-color: ${palette.color}; --opp-ring-glow: ${palette.glow}; ${arcStyle}`;
            const isSpeakingNow = Boolean(typeof VoiceChat !== "undefined" && typeof VoiceChat.isSpeaking === "function" && VoiceChat.isSpeaking(p));
            const cls = [
                "opp-medallion",
                isCompact ? "is-compact" : "",
                isRail ? "is-rail" : "",
                isPast ? "is-past-turn" : "",
                isCurrent ? "is-active-turn" : "",
                isNext ? "is-next-turn" : "",
                isUpcoming ? "is-upcoming" : "",
                isSubdued ? "is-subdued" : "",
                isMe ? "is-self-rail" : "",
                povEligible ? "is-pov-clickable" : "",
                isPovSelected ? "is-pov-selected" : "",
                isSpeakingNow ? "is-voice-speaking" : "",
                p.thinking && !isPast ? "is-thinking" : "",
                !p.alive ? "is-dead" : ""
            ].filter(Boolean).join(" ");

            const showLiveTimer = Boolean(isCurrent && !isPast && G.turnTimerEnabled && G.turnDeadlineAt && !G.winner && !(G.paused && G.paused.active));
            const totalMs = Math.max(1000, Number(G.turnDurationMs) || 20000);
            const remainMs = showLiveTimer ? Math.max(0, Number(G.turnDeadlineAt) - Date.now()) : totalMs;
            const remainSec = showLiveTimer ? Math.max(0, Math.ceil(remainMs / 1000)) : 0;
            const ringOffset = showLiveTimer ? (((1 - Math.max(0, Math.min(1, remainMs / totalMs))) * 100).toFixed(2)) : "0";
            const ringStroke = showLiveTimer
                ? (remainSec <= 5 ? "#ef4444" : (remainSec <= 8 ? "#f59e0b" : palette.color))
                : palette.color;
            const timerPillCls = remainSec <= 5 ? "is-urgent" : (remainSec <= 8 ? "is-warn" : "");
            const timerPillHtml = showLiveTimer
                ? `<span id="active-opp-timer-sec" class="opp-timer-sec-pill ${timerPillCls}">${remainSec}s</span>`
                : "";

            const railRole = isPast ? "past" : (isCurrent ? "current" : (isNext ? "next" : (isUpcoming ? "upcoming" : "pinned")));

            return `
                <div id="${domId}" data-player-id="${p.id}" data-rail-role="${railRole}" style="${styleAttr}" class="${cls}" title="${titleTooltip}">
                    <div class="opp-medallion-name">${rawName}</div>
                    <div class="opp-ring-box">
                        <svg class="opp-ring-svg" viewBox="0 0 100 100" aria-hidden="true">
                            <circle cx="50" cy="50" r="44" fill="none" stroke="#111015" stroke-width="8.5"/>
                            <circle ${isCurrent && !isPast ? 'id="active-opp-timer-ring"' : ''}
                                    data-base-color="${palette.color}"
                                    cx="50" cy="50" r="44" fill="none"
                                    stroke="${ringStroke}"
                                    stroke-width="${isCurrent && !isPast ? '6.5' : '5.5'}"
                                    stroke-linecap="round"
                                    pathLength="100"
                                    stroke-dasharray="100"
                                    stroke-dashoffset="${ringOffset}"
                                    transform="rotate(-90 50 50)"
                                    class="${showLiveTimer ? 'opp-timer-arc is-live-timer' : ''}"/>
                        </svg>
                        <div class="opp-avatar-disc">
                            <span class="opp-avatar-glyph">${p.avatar}</span>
                        </div>
                        ${povEyeBadgeHtml}
                        ${thinkingBadgeHtml}
                        ${voiceBadgeHtml}
                        ${multBadgeHtml}
                        ${timerPillHtml}
                        <span class="opp-count-orb ${!p.alive ? 'is-dead' : ''}">${countDisplay}</span>
                    </div>
                    ${statusMicroHtml}
                    ${xrayStrip}
                </div>
            `;
        };

        const scrollHorizToActiveNode = (scrollContainer) => {
            if (!scrollContainer || lastRailTurnId === G.currentTurn) return;
            lastRailTurnId = G.currentTurn;
            requestAnimationFrame(() => {
                const activeEl = document.getElementById(`player-node-${G.currentTurn}`);
                if (!activeEl || !scrollContainer.contains(activeEl)) return;
                if (scrollContainer.scrollWidth <= scrollContainer.clientWidth + 4) return;
                const targetLeft = Math.max(0, activeEl.offsetLeft - (scrollContainer.clientWidth - activeEl.offsetWidth) / 2);
                scrollContainer.scrollTo({ left: targetLeft, behavior: "smooth" });
            });
        };

        if (isLargeRoom) {
            oppArea.className = "opp-turn-tracker-wrap shrink-0";

            const renderRailArrowSvg = (variant = "is-queue-arrow") => `
                <span class="turn-rail-arrow ${variant}" aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none">
                        <path d="M3.5 10h12m-4.2-4.2L15.8 10l-4.5 4.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </span>
            `;

            const pastTurnIds = (Array.isArray(G.recentTurnIds) ? G.recentTurnIds : [])
                .filter(id => id !== G.currentTurn)
                .slice(-2);
            const pastPlayers = pastTurnIds
                .map(id => getPlayerById(id))
                .filter(Boolean);

            const activeNode = aliveRing[0] || currentP;
            const upcomingPool = aliveRing.slice(1);
            const maxUpcoming = isPhonePortrait ? 1 : (isXlDesktop ? 3 : 2);
            const shownUpcoming = upcomingPool.slice(0, maxUpcoming);
            const hiddenCount = Math.max(0, upcomingPool.length - shownUpcoming.length);

            const shownIds = new Set();
            pastPlayers.forEach(pp => shownIds.add(pp.id));
            if (activeNode) shownIds.add(activeNode.id);
            shownUpcoming.forEach(up => shownIds.add(up.id));

            const railItems = [];
            const mePlayer = getPlayerById(myPlayerId);
            if (mePlayer && !shownIds.has(mePlayer.id)) {
                railItems.push(renderOpponentMedallionHtml(mePlayer, {
                    isRail: true,
                    compact: true,
                    subdued: !mePlayer.alive
                }));
                railItems.push(`<span class="text-[#fff8ea]/30 px-1 text-xs font-extrabold select-none">|</span>`);
            }

            pastPlayers.forEach((pp, idx) => {
                const pastAgo = pastPlayers.length - idx;
                railItems.push(renderOpponentMedallionHtml(pp, {
                    isPast: true,
                    pastAgo,
                    isRail: true,
                    compact: true
                }));
                railItems.push(renderRailArrowSvg("is-past-arrow"));
            });

            if (activeNode) {
                railItems.push(renderOpponentMedallionHtml(activeNode, {
                    isCurrent: true,
                    isRail: true,
                    compact: true
                }));
            }

            shownUpcoming.forEach((up, idx) => {
                railItems.push(renderRailArrowSvg(idx === 0 ? "is-active-arrow" : "is-queue-arrow"));
                const isNxt = idx === 0;
                railItems.push(renderOpponentMedallionHtml(up, {
                    isNext: isNxt,
                    isUpcoming: !isNxt,
                    subdued: !isNxt,
                    isRail: true,
                    compact: true
                }));
            });

            if (hiddenCount > 0) {
                railItems.push(renderRailArrowSvg("is-queue-arrow"));
                railItems.push(`
                    <button type="button" onclick="openPlayersRosterModal()" class="turn-rail-more-btn" title="Xem toàn bộ ${aliveCountTop} người còn sống trong vòng lượt">
                        <span>+${hiddenCount}</span>
                    </button>
                `);
            }

            oppArea.innerHTML = `
                <div class="turn-rail-dock">
                    <div id="turn-track-rail" class="turn-track-rail">
                        ${railItems.join("")}
                    </div>
                </div>
            `;
        } else {
            const totalP = G.players.length;
            const mySeatIdx = G.players.findIndex(p => p.id === myPlayerId);
            const orderedOpponents = [];
            if (mySeatIdx >= 0) {
                for (let offset = 0; offset < totalP; offset++) {
                    const p = G.players[(mySeatIdx + offset) % totalP];
                    if (p) orderedOpponents.push(p);
                }
            } else {
                orderedOpponents.push(...G.players);
            }

            const oppCount = orderedOpponents.length;
            const isDenseDesktop = !isCompactViewport && oppCount >= 7;
            const useCompactMedallion = isPhonePortrait || isDenseDesktop || (isCompactViewport && oppCount >= 5);
            const useScrollStrip = (isPhonePortrait && oppCount >= 4) || (isCompactViewport && oppCount >= 5);
            const nextAliveId = nextAlivePlayer ? nextAlivePlayer.id : null;
            const isCcw = G.direction === -1;

            const getArcY = (idx) => {
                if (!isCompactViewport && oppCount >= 3 && oppCount <= 6) {
                    const mid = (oppCount - 1) / 2;
                    const norm = Math.abs(idx - mid) / Math.max(1, mid);
                    return Math.round(norm * norm * 12);
                }
                return 0;
            };

            const oppParts = [];
            orderedOpponents.forEach((p, idx) => {
                const arcY = getArcY(idx);
                const isCur = p.id === G.currentTurn;
                const isNxt = nextAliveId !== null && p.id === nextAliveId;
                oppParts.push(renderOpponentMedallionHtml(p, {
                    isCurrent: isCur,
                    isNext: isNxt,
                    subdued: oppCount >= 7 && !isCur && !isNxt,
                    compact: useCompactMedallion,
                    arcY
                }));

                if (idx < oppCount - 1) {
                    const rightP = orderedOpponents[idx + 1];
                    const avgArcY = Math.round((arcY + getArcY(idx + 1)) / 2);
                    const isPathToNext = nextAliveId !== null && (
                        isCcw ? rightP.id === G.currentTurn : p.id === G.currentTurn
                    );
                    const hasDeadAdjacent = !p.alive || !rightP.alive;
                    const arrowCls = [
                        "opp-arc-arrow",
                        useCompactMedallion ? "is-compact" : "",
                        isCcw ? "is-ccw" : "",
                        isPathToNext ? "is-active-arrow" : (hasDeadAdjacent ? "is-dead-arrow" : "is-queue-arrow")
                    ].filter(Boolean).join(" ");
                    const arrowStyle = avgArcY ? `style="--arrow-arc-y: ${avgArcY}px;"` : "";
                    oppParts.push(`
                        <span class="${arrowCls}" ${arrowStyle} aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                                <path d="M3.5 10h12m-4.2-4.2L15.8 10l-4.5 4.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                        </span>
                    `);
                }
            });

            oppArea.className = useScrollStrip
                ? "opp-strip-mobile shrink-0"
                : `opp-arc-container shrink-0 ${isDenseDesktop ? "is-dense-row" : ""}`;
            oppArea.innerHTML = oppParts.join("");
            if (useScrollStrip) {
                scrollHorizToActiveNode(oppArea);
            }
        }

        lastOppAnimTurnId = G.currentTurn;
        lastOppAnimTableKey = currentAnimTableKey;

        if (shouldRunTurnSlide) {
            if (oppAnimCleanupTimer) {
                clearTimeout(oppAnimCleanupTimer);
                oppAnimCleanupTimer = null;
            }
            const animResetEls = [];
            if (isLargeRoom) {
                const railEl = oppArea.querySelector("#turn-track-rail");
                const newDock = oppArea.querySelector(".turn-rail-dock");
                const visibleAfterIds = new Set();
                oppArea.querySelectorAll(".opp-medallion[data-player-id]").forEach(el => {
                    const pid = el.dataset.playerId;
                    visibleAfterIds.add(pid);
                    const nextRingEl = el.querySelector(".opp-ring-box") || el;
                    const nextRect = nextRingEl.getBoundingClientRect();
                    const prevRect = prevRingRects.get(pid);
                    if (prevRect && nextRect.width > 0) {
                        const dx = (prevRect.left + prevRect.width / 2) - (nextRect.left + nextRect.width / 2);
                        const dy = (prevRect.top + prevRect.height / 2) - (nextRect.top + nextRect.height / 2);
                        const sc = Math.max(0.68, Math.min(1.42, prevRect.width / Math.max(1, nextRect.width)));
                        if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5 || Math.abs(sc - 1) > 0.04) {
                            el.style.transition = "none";
                            el.style.transformOrigin = "center center";
                            el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
                            animResetEls.push(el);
                        }
                    } else {
                        const enterX = el.classList.contains("is-past-turn") ? -36 : 44;
                        el.style.transition = "none";
                        el.style.opacity = "0";
                        el.style.transform = `translate3d(${enterX}px, 0, 0) scale(0.88)`;
                        animResetEls.push(el);
                    }
                    if (el.classList.contains("is-active-turn")) {
                        el.classList.add("is-turn-entering");
                        animResetEls.push(el);
                    }
                });
                if (railEl) {
                    railEl.querySelectorAll(".turn-rail-arrow, .turn-rail-more-btn").forEach(el => {
                        el.style.transition = "none";
                        el.style.opacity = "0.45";
                        el.style.transform = "translate3d(24px, 0, 0)";
                        animResetEls.push(el);
                    });
                }
                let ghostEl = null;
                if (prevGhostCandidate && !visibleAfterIds.has(prevGhostCandidate.playerId) && newDock) {
                    const newDockRect = newDock.getBoundingClientRect();
                    const wrap = document.createElement("div");
                    wrap.innerHTML = prevGhostCandidate.html.trim();
                    ghostEl = wrap.firstElementChild;
                    if (ghostEl) {
                        ghostEl.removeAttribute("id");
                        ghostEl.classList.add("opp-rail-ghost-exit");
                        ghostEl.style.left = `${(prevGhostCandidate.rect.left - newDockRect.left).toFixed(1)}px`;
                        ghostEl.style.top = `${(prevGhostCandidate.rect.top - newDockRect.top).toFixed(1)}px`;
                        ghostEl.style.width = `${prevGhostCandidate.rect.width.toFixed(1)}px`;
                        ghostEl.style.transition = "none";
                        ghostEl.style.transform = "translate3d(0, 0, 0) scale(1)";
                        ghostEl.style.opacity = "0.48";
                        newDock.appendChild(ghostEl);
                    }
                }
                void oppArea.offsetWidth;
                requestAnimationFrame(() => {
                    animResetEls.forEach(el => {
                        if (!el.isConnected) return;
                        el.style.transition = "transform 390ms cubic-bezier(0.22, 1, 0.36, 1), opacity 310ms ease";
                        el.style.transform = "translate3d(0, 0, 0) scale(1)";
                        el.style.opacity = "";
                    });
                    if (ghostEl && ghostEl.isConnected) {
                        ghostEl.style.transition = "transform 290ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms ease";
                        ghostEl.style.transform = "translate3d(-46px, 0, 0) scale(0.86)";
                        ghostEl.style.opacity = "0";
                    }
                });
                oppAnimCleanupTimer = setTimeout(() => {
                    animResetEls.forEach(el => {
                        if (!el.isConnected) return;
                        el.style.transition = "";
                        el.style.transform = "";
                        el.style.transformOrigin = "";
                        el.style.opacity = "";
                        el.classList.remove("is-turn-entering");
                    });
                    if (ghostEl && ghostEl.isConnected) ghostEl.remove();
                }, 440);
            } else {
                const prevActiveRect = prevRingRects.get(String(prevAnimTurnId));
                const prevNodeAfter = oppArea.querySelector(`.opp-medallion[data-player-id="${prevAnimTurnId}"]`);
                const nextNodeAfter = oppArea.querySelector(`.opp-medallion[data-player-id="${G.currentTurn}"]`);
                const prevRingAfter = prevNodeAfter ? prevNodeAfter.querySelector(".opp-ring-box") : null;
                const nextRingAfter = nextNodeAfter ? nextNodeAfter.querySelector(".opp-ring-box") : null;
                const oppRect = oppArea.getBoundingClientRect();

                if (prevRingAfter) {
                    prevRingAfter.style.transition = "none";
                    prevRingAfter.style.transform = "scale(1.16)";
                    animResetEls.push(prevRingAfter);
                }
                if (nextRingAfter) {
                    nextRingAfter.style.transition = "none";
                    nextRingAfter.style.transform = "scale(0.88)";
                    animResetEls.push(nextRingAfter);
                    if (nextNodeAfter) {
                        nextNodeAfter.classList.add("is-turn-entering");
                        animResetEls.push(nextNodeAfter);
                    }
                }

                let cometEl = null;
                if (prevActiveRect && nextRingAfter && oppRect.width > 0) {
                    const nextActiveRect = nextRingAfter.getBoundingClientRect();
                    const startX = (prevActiveRect.left + prevActiveRect.width / 2) - oppRect.left + oppArea.scrollLeft;
                    const startY = (prevActiveRect.top + prevActiveRect.height / 2) - oppRect.top;
                    const endX = (nextActiveRect.left + nextActiveRect.width / 2) - oppRect.left + oppArea.scrollLeft;
                    const endY = (nextActiveRect.top + nextActiveRect.height / 2) - oppRect.top;
                    const dx = endX - startX;
                    const dy = endY - startY;
                    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
                        cometEl = document.createElement("div");
                        cometEl.className = `opp-turn-slide-comet ${dx < 0 ? "is-moving-left" : ""}`;
                        cometEl.style.left = `${startX.toFixed(1)}px`;
                        cometEl.style.top = `${startY.toFixed(1)}px`;
                        cometEl.style.transform = "translate3d(0, 0, 0) scale(0.9)";
                        cometEl.style.opacity = "0.95";
                        oppArea.appendChild(cometEl);
                        void cometEl.offsetWidth;
                        requestAnimationFrame(() => {
                            if (!cometEl || !cometEl.isConnected) return;
                            cometEl.style.transition = "transform 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 360ms ease";
                            cometEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(1.25)`;
                            cometEl.style.opacity = "0";
                        });
                    }
                }

                void oppArea.offsetWidth;
                requestAnimationFrame(() => {
                    if (prevRingAfter && prevRingAfter.isConnected) {
                        prevRingAfter.style.transition = "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)";
                        prevRingAfter.style.transform = "";
                    }
                    if (nextRingAfter && nextRingAfter.isConnected) {
                        nextRingAfter.style.transition = "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)";
                        nextRingAfter.style.transform = "";
                    }
                });
                oppAnimCleanupTimer = setTimeout(() => {
                    animResetEls.forEach(el => {
                        if (!el.isConnected) return;
                        el.style.transition = "";
                        el.style.transform = "";
                        el.classList.remove("is-turn-entering");
                    });
                    if (cometEl && cometEl.isConnected) cometEl.remove();
                }, 420);
            }
        }

        const openRosterModal = document.getElementById("players-roster-modal");
        if (openRosterModal && !openRosterModal.classList.contains("hidden")) {
            renderPlayersRosterList();
        }
    }
    updateActiveAvatarTimerRing();
    ensureOppTimerTicker();

    if (Array.isArray(G.victimAlerts) && G.victimAlerts.length > 0) {
        G.victimAlerts.forEach(a => {
            if (a && a.id > lastVictimAlertIdSeen) {
                lastVictimAlertIdSeen = a.id;
                if (Number(a.victimId) === Number(myPlayerId)) {
                    const cMeta = CARD_INFO[a.cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : a.cardKey];
                    const cLabel = cMeta ? `${cMeta.icon || "🃏"} ${cMeta.vnName}` : a.cardKey;
                    const msg = `🚨 Bạn vừa mất lá [${cLabel}] cho ${a.thiefName} (${a.methodLabel})!`;
                    showGameNotice(msg, 4800);
                    appendChatMessage({ isSystem: true, text: msg });
                }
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
    if (G.coop && G.coop.supportFxTrigger && G.coop.supportFxTrigger.id > lastSupportFxIdSeen) {
        lastSupportFxIdSeen = G.coop.supportFxTrigger.id;
        if (typeof animateCoopSupportFlight === "function") {
            animateCoopSupportFlight(G.coop.supportFxTrigger.fromId, G.coop.supportFxTrigger.toId, G.coop.supportFxTrigger.cardKey);
        }
    }
    if (G.coop && G.coop.pingTrigger && G.coop.pingTrigger.id > lastPingIdSeen) {
        lastPingIdSeen = G.coop.pingTrigger.id;
        if (typeof spawnTeamPingEffect === "function") {
            spawnTeamPingEffect(G.coop.pingTrigger.pingType, G.coop.pingTrigger.senderName);
        }
    }
    if (G.roguelikeFxTrigger && G.roguelikeFxTrigger.id > lastRoguelikeFxIdSeen) {
        lastRoguelikeFxIdSeen = G.roguelikeFxTrigger.id;
        if (typeof spawnRoguelikeBannerFX === "function") {
            spawnRoguelikeBannerFX(G.roguelikeFxTrigger.icon, G.roguelikeFxTrigger.title, G.roguelikeFxTrigger.subtitle, G.roguelikeFxTrigger.theme);
        }
    }

    const turnCounterEl = document.getElementById("table-turn-counter");
    if (turnCounterEl) {
        turnCounterEl.innerText = `Lượt: ${G.turnCount || 1}`;
    }
    const cardSpacingValEl = document.getElementById("card-spacing-val");
    if (cardSpacingValEl && !cardSpacingValEl.dataset.init) {
        cardSpacingValEl.dataset.init = "1";
        cardSpacingValEl.innerText = cardSpacingLevel.toFixed(2) + "x";
    }

    const me = meSafe;
    const showPovHand = Boolean(povEligible && povPlayer);
    const showHandDock = Boolean((!isSpectating && me) || showPovHand);
    const arenaRootEl = document.getElementById("pixi-arena");
    if (arenaRootEl) arenaRootEl.classList.toggle("is-spectating", !showHandDock);
    const handDockEl = document.querySelector(".hand-dock");
    if (!showHandDock) {
        if (handDockEl) handDockEl.classList.add("hidden");
        const handArea = document.getElementById("hand-area");
        if (handArea) {
            handArea.classList.remove("is-pov-readonly");
            handArea.innerHTML = "";
        }
        lastRenderedHandSignature = "__SPECTATING__";
        const badgesEl = document.getElementById("my-status-badges");
        if (badgesEl) badgesEl.innerHTML = "";
        const disarmBtn = document.getElementById("disarm-timebomb-btn");
        if (disarmBtn) disarmBtn.classList.add("hidden");
    } else if (showPovHand) {
        if (handDockEl) handDockEl.classList.remove("hidden");
        const povBadges = [
            `<span class="bg-[#0284c7] text-[#fffaf0] px-2.5 py-1 rounded-sm border-2 border-[#1b1714] shadow-[2px_2px_0_#1b1714]">👁️ POV: ${povPlayer.avatar || "😺"} ${escapeChatHtml(povPlayer.name)}${!povPlayer.alive ? " (💀)" : ""} · ${povPlayer.hand.length} lá</span>`
        ];
        if (G.coneHolder === povPlayer.id) povBadges.push(`<span class="bg-[#f9e4ad] px-2 py-1 rounded-sm border-2 border-[#1b1714] text-[#1b1714]">📡 Vòng Cổ</span>`);
        if (povPlayer.hasCrown) povBadges.push(`<span class="bg-[#f9e4ad] px-2 py-1 rounded-sm border-2 border-[#1b1714] text-[#1b1714]">👑 ${povPlayer.crownStash.length}</span>`);
        if ((povPlayer.timebombTurnsLeft || 0) > 0) povBadges.push(`<span class="bg-[#fde2dc] px-2 py-1 rounded-sm border-2 border-[#1b1714] text-[#9e2514]">⏱️💣 ${povPlayer.timebombTurnsLeft} lượt</span>`);
        povBadges.push(`<button type="button" onclick="exitSpectatePov()" class="bg-[#d14031] text-[#fffaf0] px-2.5 py-1 rounded-sm border-2 border-[#1b1714] shadow-[2px_2px_0_#1b1714] cursor-pointer hover:brightness-110">✕ Đóng POV</button>`);
        document.getElementById("my-status-badges").innerHTML = povBadges.join("");
        const disarmBtn = document.getElementById("disarm-timebomb-btn");
        if (disarmBtn) disarmBtn.classList.add("hidden");
    } else {
        if (handDockEl) handDockEl.classList.remove("hidden");
        const myBadges = [];
        if (G.coneHolder === me.id) myBadges.push("📡 Đang đeo Vòng Cổ Xấu Hổ");
        if (me.hasCrown) myBadges.push(`👑 Vương Miện Bảo Vệ (${me.crownStash.length} lá)`);
        if (me.cursed) myBadges.push("🍑 Đang bị Mù Bài");
        if ((me.blindCardsCount || 0) > 0 && !me.cursed) myBadges.push(`🌫️ Ám Khí Đỉnh Bài (Mù ${me.blindCardsCount} lá cuối)`);
        if (me.takeThatFrom !== null) myBadges.push("🧲 Đang dính bẫy Của Tao Nhé");
        if (me.barkingFaceUp) myBadges.push("🐶 Đang có Mèo Sủa lật ngửa trước mặt");
        const hasTbDefuseNow = me.alive && countUnlockedCard(me, "TIMEBOMB_DEFUSE") > 0;
        const hasGodcatDefuseNow = me.alive && countUnlockedCard(me, "GODCAT") > 0;
        const myTbTurns = me.timebombTurnsLeft || 0;
        if (myTbTurns > 0) {
            if (hasTbDefuseNow) {
                myBadges.push(`⏱️💣 Dính Bom Hẹn Giờ (còn ${myTbTurns} lượt) — Bấm nút Gỡ hoặc lá Gỡ Bom Hẹn Giờ!`);
            } else if (hasGodcatDefuseNow) {
                myBadges.push(`⏱️💣 Dính Bom Hẹn Giờ (còn ${myTbTurns} lượt) — Bấm nút Gỡ hoặc bấm lá ✨ Thần Mèo để hóa Gỡ Bom!`);
            } else {
                myBadges.push(`⏱️💣 Dính Timebomb Kitten (Nổ sau ${myTbTurns} lượt!)`);
            }
        }
        if (myTbTurns > 0 && window._lastNotifiedTimebombTurns !== myTbTurns) {
            window._lastNotifiedTimebombTurns = myTbTurns;
            if (hasGodcatDefuseNow && !hasTbDefuseNow && !G.winner) {
                showGameNotice("✨ Bạn đang giữ Thần Mèo khi dính Bom Hẹn Giờ! Bấm nút [Dùng Thần Mèo Gỡ Bom Hẹn Giờ] hoặc bấm thẳng vào lá Thần Mèo để đổi chức năng gỡ ngay (hoặc Thần Mèo sẽ tự hóa Gỡ Bom ở lượt cuối)!", 5800);
            }
        } else if (myTbTurns === 0) {
            window._lastNotifiedTimebombTurns = 0;
        }
        if (Array.isArray(me.annoyedLocks) && me.annoyedLocks.length > 0) myBadges.push(`🔒 Đang bị khóa ${me.annoyedLocks.length} lá bài`);
        if (G.antiShuffleBanForPlayerId === me.id) myBadges.push("🚫🔀 Bị cấm dùng Xào Bài lượt này");
        if (G.coop && G.coop.noEscapeLockRounds > 0) myBadges.push("☢️🔒 Đang khóa bài Né Lượt (1 vòng)");
        if (G.coop && Array.isArray(G.coop.decoyProtectedIds) && G.coop.decoyProtectedIds.includes(me.id)) myBadges.push("🎭 Đang Tàng Hình (Nghi Binh)");
        if (isMyReinforceTurn) myBadges.push("⚡ Đang được Đánh Hộ 1 lá cho đồng đội");
        document.getElementById("my-status-badges").innerHTML = myBadges.map(b => `<span class="bg-[#f9e4ad] px-2.5 py-1 rounded-sm border-2 border-[#1b1714] shadow-[2px_2px_0_#1b1714] text-[#1b1714]">${b}</span>`).join("");

        const disarmBtn = document.getElementById("disarm-timebomb-btn");
        if (disarmBtn) {
            const canDisarmNow = me.alive && myTbTurns > 0 && (hasTbDefuseNow || hasGodcatDefuseNow) && !G.winner;
            if (canDisarmNow) {
                disarmBtn.innerText = hasTbDefuseNow
                    ? "⏱️✂️ Gỡ Bom Hẹn Giờ!"
                    : "✨✂️ Dùng Thần Mèo Gỡ Bom Hẹn Giờ!";
            }
            disarmBtn.classList.toggle("hidden", !canDisarmNow);
        }
    }

    const discardSig = (G.lastPlayedCard || "NONE") + "|" + (G.discardPile ? G.discardPile.length : 0);
    if (discardSig !== lastDiscardSignature) {
        lastDiscardSignature = discardSig;
        const discardSlot = document.getElementById("discard-slot");
        if (G.lastPlayedCard) {
            const key = G.lastPlayedCard === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : G.lastPlayedCard;
            const rot = ((G.deckCount * 7) % 14) - 7;
            discardSlot.className = "flex items-center justify-center discard-anim";
            discardSlot.style.setProperty("--rot", rot + "deg");
            discardSlot.innerHTML = createCardHTML(key, "", 0, true, false, `transform: rotate(${rot}deg);`, 0, false, `data-card-key="${key}"`);
        } else {
            discardSlot.className = "discard-slot-empty flex items-center justify-center font-display text-sm sm:text-base font-extrabold text-[#f0dec0]/85 p-3 text-center shrink-0";
            discardSlot.innerHTML = "Bài đã đánh";
        }
    }

    const drawBtn = document.getElementById("draw-btn");
    const hasCoopEmergency = !!(G.coop && G.coop.emergencySave);
    const isMatchPaused = !!(G.paused && G.paused.active);
    if (!isSpectating && me && !isMatchPaused && G.currentTurn === myPlayerId && me.alive && !G.pendingNope && !G.waitingInsert && !G.waitingAlter && !G.waitingFavor && !G.waitingStealPick && !G.waitingDiscardPick && !G.waitingSpecialDecision && !G.waitingMassContribute && !G.waitingSearch && !G.waitingCharityDraws && !G.waitingAugmentChoice && !G.waitingTeamArmory && !hasCoopEmergency && !G.winner) {
        drawBtn.classList.remove("opacity-60", "pointer-events-none");
        drawBtn.classList.add("is-my-turn-deck");
        if (G.gameMode === "coop" && G.coop && G.coop.sixthSenseTopBomb) {
            drawBtn.classList.add("sixth-sense-pulse");
            if (lastSixthSenseAlertSeq !== G.stateSeq) {
                lastSixthSenseAlertSeq = G.stateSeq;
                if (typeof SoundFX !== "undefined" && typeof SoundFX.heartbeatPulse === "function") {
                    SoundFX.heartbeatPulse();
                }
            }
        } else {
            drawBtn.classList.remove("sixth-sense-pulse");
        }
    } else {
        drawBtn.classList.add("opacity-60", "pointer-events-none");
        drawBtn.classList.remove("is-my-turn-deck", "sixth-sense-pulse");
    }

    if (showPovHand) {
        const povSig = `POV|${povPlayer.id}|${povPlayer.alive}|${povPlayer.hand.join(",")}`;
        if (povSig !== lastRenderedHandSignature) {
            lastRenderedHandSignature = povSig;
            if (typeof preloadCardKeysNow === "function") preloadCardKeysNow(povPlayer.hand);
            const handArea = document.getElementById("hand-area");
            handArea.classList.add("is-pov-readonly");
            const total = povPlayer.hand.length;
            if (total === 0) {
                handArea.classList.remove("is-scrollable");
                handArea.innerHTML = `<div class="flat-card-2d px-4 py-2 text-xs font-extrabold text-[#5a422b]">${escapeChatHtml(povPlayer.name)} không còn lá bài nào trên tay.</div>`;
            } else {
                const handParts = [];
                const mid = (total - 1) / 2;
                const { overlapPx, needsScroll } = calcHandLayoutMetrics(total, handArea);
                handArea.classList.toggle("is-scrollable", needsScroll);
                povPlayer.hand.forEach((cardKey, cIdx) => {
                    const cleanKey = cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cardKey;
                    const deg = needsScroll ? 0 : (cIdx - mid) * Math.min(2.2, 12 / Math.max(1, total));
                    const yOff = needsScroll ? 0 : Math.abs(cIdx - mid) * Math.min(1.6, 10 / Math.max(1, total));
                    const style = `--overlap: ${overlapPx}px; --rot: ${deg}deg; --y-off: ${yOff}px; z-index: ${cIdx + 10};`;
                    const dataAttrs = `data-hand-index="${cIdx}" data-card-key="${cleanKey}" data-blind="0" data-locked="0" data-pov="1"`;
                    handParts.push(createCardHTML(cleanKey, "", 0, false, false, style, cIdx, false, dataAttrs));
                });
                handArea.innerHTML = handParts.join("");
            }
        }
        if (typeof ArenaRenderer !== "undefined") {
            ArenaRenderer.syncBoard(G);
            ArenaRenderer.syncHand([], null);
        }
    } else if (!isSpectating && me) {
        const hasDiscardFlag = ((G.discardPile && G.discardPile.length > 0) || G.gameMode === "coop") ? 1 : 0;
        const lockSig = (me.annoyedLocks || []).map(l => `${l.cardKey}:${l.turnsLeft}`).join(",");
        const handSig = me.hand.join(",") + "|" + me.cursed + "|" + (me.blindCardsCount || 0) + "|" + hasDiscardFlag + "|" + lockSig;
        if (handSig !== lastRenderedHandSignature) {
            lastRenderedHandSignature = handSig;
            if (typeof preloadCardKeysNow === "function") preloadCardKeysNow(me.hand);
            const handArea = document.getElementById("hand-area");
            handArea.classList.remove("is-pov-readonly");
            const handParts = [];
            const total = me.hand.length;
            const mid = (total - 1) / 2;
            const { overlapPx, needsScroll } = calcHandLayoutMetrics(total, handArea);
            handArea.classList.toggle("is-scrollable", needsScroll);
            const unlockedHand = getUnlockedHand(me);
            const hasFiveDiffCats = canPlayFiveDifferentCats(unlockedHand) && hasDiscardFlag === 1;

            me.hand.forEach((cardKey, cIdx) => {
                const c = CARD_INFO[cardKey] || CARD_INFO.DEFUSE;
                const locked = isHandIndexLocked(me, cIdx);
                const comboMax = locked ? 0 : getCatComboMaxCount(unlockedHand, cardKey);
                let comboLevel = comboMax >= 3 ? 3 : (comboMax === 2 ? 2 : 0);
                if (!locked && c.isCat && hasFiveDiffCats && comboLevel === 0) comboLevel = 5;

                const deg = needsScroll ? 0 : (cIdx - mid) * Math.min(2.2, 12 / Math.max(1, total));
                const yOff = needsScroll ? 0 : Math.abs(cIdx - mid) * Math.min(1.6, 10 / Math.max(1, total));
                const style = `--overlap: ${overlapPx}px; --rot: ${deg}deg; --y-off: ${yOff}px; z-index: ${cIdx + 10};`;
                const isCardBlind = me.cursed || ((me.blindCardsCount || 0) > 0 && cIdx >= total - (me.blindCardsCount || 0));
                const dataAttrs = `data-hand-index="${cIdx}" data-card-key="${cardKey}" data-blind="${isCardBlind ? 1 : 0}" data-locked="${locked ? 1 : 0}"`;
                handParts.push(createCardHTML(cardKey, "", comboLevel, false, isCardBlind, style, cIdx, locked, dataAttrs));
            });
            handArea.innerHTML = handParts.join("");
        }

        if (typeof ArenaRenderer !== "undefined") {
            ArenaRenderer.syncBoard(G);
            ArenaRenderer.syncHand(me.hand, me);
        }
    } else if (typeof ArenaRenderer !== "undefined") {
        ArenaRenderer.syncBoard(G);
        ArenaRenderer.syncHand([], null);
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

        let desc = `<span class="text-[#d9480f]">${escapeChatHtml(G.pendingNope.playerName)}</span> tung chiêu <span class="text-[#db2777] underline decoration-2">${escapeChatHtml(G.pendingNope.cardName)}</span>`;
        if (G.pendingNope.targetName) desc += ` nhắm vào <span class="text-[#0284c7]">${escapeChatHtml(G.pendingNope.targetName)}</span>`;
        if (G.pendingNope.demandedCardKey) {
            const dName = CARD_INFO[G.pendingNope.demandedCardKey]?.vnName || G.pendingNope.demandedCardKey;
            desc += `<br/><span class="text-[#b45309] text-sm">👑 Đòi đích danh lá: <b>${escapeChatHtml(dName)}</b>!</span>`;
        }
        document.getElementById("nope-desc").innerHTML = desc;

        const hasRuneShield = (G.gameMode === "coop" && G.bossState && (G.bossState.type === 2 || (typeof bossHasMutator === "function" && bossHasMutator("MUT_4_RUNE_SHIELD"))));
        const isBossImmunityActive = (hasRuneShield && !G.bossState.nopeImmunityUsedThisRound && G.pendingNope.actorId === 99);
        const isCanceled = G.pendingNope.nopeCount % 2 === 1;
        const st = document.getElementById("nope-status");
        if (isBossImmunityActive && G.pendingNope.nopeCount === 0) {
            st.innerHTML = "🔮🛡️ KHIÊN CỔ NGỮ MIỄN NHIỄM NOPE #1 — Cần 2 lá NOPE liên tiếp!";
            st.className = "text-xs sm:text-sm font-extrabold text-[#5a422b] py-1.5 px-4 bg-[#ede0cb] border-2 border-[#1a120d] rounded-full text-center";
        } else if (G.pendingNope.nopeCount === 0) {
            st.innerHTML = "✅ CHIÊU THỨC ĐANG CÓ HIỆU LỰC";
            st.className = "text-xs sm:text-sm font-extrabold text-[#2f6e30] py-1.5 px-4 bg-[#e2f5dc] border-2 border-[#1a120d] rounded-full text-center";
        } else if (isCanceled) {
            st.innerHTML = `🛑 ĐÃ BỊ CHẶN BỞI NOPE! (${G.pendingNope.nopeCount} lần)`;
            st.className = "text-xs sm:text-sm font-extrabold text-[#9e2514] py-1.5 px-4 bg-[#fde2dc] border-2 border-[#1a120d] rounded-full text-center";
        } else {
            st.innerHTML = `🔥 YUP! NOPE CHỒNG NOPE (${G.pendingNope.nopeCount} lần) → CÓ HIỆU LỰC LẠI!`;
            st.className = "text-xs sm:text-sm font-extrabold text-[#7d4206] py-1.5 px-4 bg-[#fff0be] border-2 border-[#1a120d] rounded-full text-center";
        }

        const myNopeBtn = document.getElementById("my-nope-btn");
        if (!isSpectating && me && me.alive && countUnlockedCard(me, "NOPE") > 0) myNopeBtn.classList.remove("hidden");
        else myNopeBtn.classList.add("hidden");

        const myAntiShuffleBtn = document.getElementById("my-anti-shuffle-btn");
        if (myAntiShuffleBtn) {
            const canAntiShuffle = !isSpectating && me && me.alive && countUnlockedCard(me, "ANTI_SHUFFLE_NOW") > 0 && G.pendingNope.actionType === "SHUFFLE" && G.pendingNope.nopeCount % 2 === 0;
            myAntiShuffleBtn.classList.toggle("hidden", !canAntiShuffle);
        }

        const skipBtn = document.getElementById("my-skip-nope-btn");
        const skipLabel = document.getElementById("skip-nope-label");
        if (skipBtn && skipLabel) {
            if (isSpectating || !me || !me.alive) {
                skipBtn.classList.add("hidden");
            } else {
                skipBtn.classList.remove("hidden");
                const skipVoters = Array.isArray(G.pendingNope.skipVoters) ? G.pendingNope.skipVoters : [];
                const eligibleIds = Array.isArray(G.pendingNope.eligibleSkipIds) ? G.pendingNope.eligibleSkipIds : [];
                const totalEligible = eligibleIds.length;
                const votedCount = eligibleIds.filter(id => skipVoters.includes(id)).length;
                const isEligible = totalEligible === 0 || eligibleIds.includes(myPlayerId);
                const hasVoted = skipVoters.includes(myPlayerId);

            if (!isEligible) {
                skipBtn.disabled = true;
                skipBtn.className = "tavern-btn tavern-btn-parchment flex-1 opacity-70 cursor-default py-3 px-5 text-sm sm:text-base whitespace-nowrap";
                skipLabel.innerText = totalEligible > 0 ? `⏳ Chờ đối thủ (${votedCount}/${totalEligible})` : "⏳ Đang chờ";
            } else if (hasVoted) {
                skipBtn.disabled = true;
                skipBtn.className = "tavern-btn tavern-btn-green flex-1 opacity-90 cursor-default py-3 px-5 text-sm sm:text-base whitespace-nowrap";
                skipLabel.innerText = totalEligible > 1 ? `✅ Đã bỏ qua (${votedCount}/${totalEligible})` : "✅ Đã bỏ qua";
            } else {
                skipBtn.disabled = false;
                skipBtn.className = "tavern-btn tavern-btn-parchment flex-1 py-3 px-5 text-sm sm:text-base whitespace-nowrap";
                skipLabel.innerText = totalEligible > 1 ? `⏩ Bỏ qua (${votedCount}/${totalEligible})` : "⏩ Bỏ qua";
            }
            }
        }
    } else {
        lastNopeCardRendered = "";
        nopeZeroStuckSinceMs = 0;
        const unstickBtn = document.getElementById("nope-force-unstick-btn");
        if (unstickBtn) unstickBtn.classList.add("hidden");
        nopeModal.classList.replace("flex", "hidden");
    }

    const bombModal = document.getElementById("bomb-modal");
    if (G.waitingInsert && G.waitingInsert.playerId === myPlayerId) {
        bombModal.classList.replace("hidden", "flex");
        document.getElementById("insert-modal-title").innerText = G.waitingInsert.title;
        document.getElementById("insert-modal-desc").innerText = G.waitingInsert.desc;
        const hasDeepTrap = (G.gameMode === "coop" && typeof teamHasAugment === "function" && teamHasAugment("AUG_7_DEEP_BOMB_TRAP"));
        const pos3Btn = document.getElementById("btn-insert-pos-3");
        const pos4Btn = document.getElementById("btn-insert-pos-4");
        if (pos3Btn) pos3Btn.classList.toggle("hidden", !hasDeepTrap);
        if (pos4Btn) pos4Btn.classList.toggle("hidden", !hasDeepTrap);
    } else {
        bombModal.classList.replace("flex", "hidden");
    }

    const alterModal = document.getElementById("alter-modal");
    if (G.waitingAlter && G.waitingAlter.playerId === myPlayerId) {
        const alterTitleEl = document.getElementById("alter-title");
        if (alterTitleEl) {
            alterTitleEl.innerText = G.waitingAlter.shareWithNext
                ? "👀 CHIA SẺ TƯƠNG LAI (XẾP 3 LÁ ĐẦU)"
                : `🔮 SỬA TƯƠNG LAI (${G.waitingAlter.cards.length} LÁ)`;
        }
        if (alterModal.classList.contains("hidden")) {
            alterSelectedOrder = [];
            renderAlterModalCards();
            alterModal.classList.replace("hidden", "flex");
        }
    } else {
        alterModal.classList.replace("flex", "hidden");
    }

    const sfModal = document.getElementById("shared-future-modal");
    if (sfModal) {
        const incomingSf = G.sharedFutureView &&
            (G.sharedFutureView.broadcastAll === true || G.sharedFutureView.targetId === myPlayerId) &&
            G.sharedFutureView.id !== lastDismissedShareFutureId &&
            !G.winner
            ? G.sharedFutureView
            : null;
        if (incomingSf && (!activeLocalShareFutureSnapshot || activeLocalShareFutureSnapshot.id !== incomingSf.id)) {
            activeLocalShareFutureSnapshot = {
                ...incomingSf,
                cards: Array.isArray(incomingSf.cards) ? incomingSf.cards.slice() : []
            };
        }
        if (G.winner) activeLocalShareFutureSnapshot = null;

        const sfData = activeLocalShareFutureSnapshot;
        if (sfData && sfData.id !== lastDismissedShareFutureId && !G.winner) {
            const sfTitle = document.getElementById("shared-future-title");
            const sfDesc = document.getElementById("shared-future-desc");
            const sfCards = document.getElementById("shared-future-cards");
            if (sfTitle) {
                sfTitle.innerText = sfData.title || `${sfData.fromName} vừa Chia Sẻ Tương Lai ${sfData.cards.length} lá đầu cho bạn!`;
            }
            if (sfDesc) {
                sfDesc.innerText = sfData.desc || "Thứ tự từ #1 (Trên cùng — rút đầu tiên). Bấm 'Đã xem xong' khi bạn đã ghi nhớ:";
            }
            if (sfCards) {
                sfCards.innerHTML = (sfData.cards || []).map((cKey, idx) => {
                    const cleanKey = cKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cKey;
                    const badge = idx === 0
                        ? `<span class="bg-[#d14031] text-white text-[10px] font-black px-2.5 py-0.5 rounded-full border-2 border-[#1b140f]">#1 ĐỈNH (Rút đầu)</span>`
                        : `<span class="bg-[#5b4191] text-white text-[10px] font-black px-2.5 py-0.5 rounded-full border-2 border-[#1b140f]">#${idx + 1}</span>`;
                    const faceUpTag = cKey === "IMPLODING_BOMB_FACEUP"
                        ? `<span class="bg-red-700 text-white text-[10px] font-black px-2 py-0.5 rounded-full border border-yellow-300 animate-pulse">⚠️ ĐANG LẬT NGỬA!</span>`
                        : "";
                    return `
                        <div class="flex flex-col items-center gap-1.5">
                            ${badge}
                            ${faceUpTag}
                            ${createCardHTML(cleanKey, "", 0, true)}
                        </div>
                    `;
                }).join("");
            }
            sfModal.classList.replace("hidden", "flex");
        } else {
            sfModal.classList.replace("flex", "hidden");
        }
    }

    const favorModal = document.getElementById("favor-give-modal");
    if (favorModal) {
        if (G.waitingFavor && G.waitingFavor.victimId === myPlayerId) {
            favorModal.classList.replace("hidden", "flex");
            document.getElementById("favor-give-title").innerText = `🥺 ${G.waitingFavor.requesterName.toUpperCase()} ĐANG XIN XỎ BẠN!`;
            document.getElementById("favor-give-desc").innerText = `Hãy bấm vào 1 lá bài trên tay bạn để đưa cho ${G.waitingFavor.requesterName} (giữ ngón tay để soi chi tiết):`;
            const fArea = document.getElementById("favor-give-cards");
            const fCardW = getRenderedCardWidthPx();
            const fOverlap = calcDynamicScreenFitOverlap(me.hand.length, fCardW, Math.min(window.innerWidth - 96, 800));
            fArea.innerHTML = me.hand.map((cKey, idx) => {
                const style = `--overlap: ${fOverlap}px; z-index: ${idx + 10};`;
                return createCardHTML(cKey, `confirmGiveFavorCard(${idx})`, 0, false, me.cursed, style, idx, false, `data-card-key="${cKey}" data-blind="${me.cursed ? 1 : 0}"`);
            }).join("");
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
            const mCardW = getRenderedCardWidthPx();
            const mOverlap = calcDynamicScreenFitOverlap(me.hand.length, mCardW, Math.min(window.innerWidth - 96, 800));
            mArea.innerHTML = me.hand.map((cKey, idx) => {
                const style = `--overlap: ${mOverlap}px; z-index: ${idx + 10};`;
                return createCardHTML(cKey, `confirmMassContributeCard(${idx})`, 0, false, me.cursed, style, idx, false, `data-card-key="${cKey}" data-blind="${me.cursed ? 1 : 0}"`);
            }).join("");
        } else {
            massModal.classList.replace("flex", "hidden");
        }
    }

    const stealModal = document.getElementById("steal-pick-modal");
    if (stealModal) {
        if (G.waitingStealPick && G.waitingStealPick.stealerId === myPlayerId && !isAnimatingStealFlip && !stealPickSubmitted) {
            const victim = getPlayerById(G.waitingStealPick.victimId);
            if (victim && stealModal.classList.contains("hidden")) {
                stealModal.classList.replace("hidden", "flex");
                document.getElementById("steal-pick-title").innerText = `🐾 BỐC 1 LÁ BÀI CỦA ${victim.name.toUpperCase()}!`;
                document.getElementById("steal-pick-desc").innerText = `${victim.avatar} ${victim.name} đang xòe ${victim.hand.length} lá bài úp trước mặt bạn. Hãy chọn 1 lá để lật mở!`;
                document.getElementById("steal-reveal-banner").classList.add("hidden");

                const fanArea = document.getElementById("steal-pick-fan");
                const vTotal = victim.hand.length;
                const vMid = (vTotal - 1) / 2;
                const sCardW = window.innerHeight <= 560 && window.innerWidth > window.innerHeight ? 78 : (window.innerWidth < 1024 ? 90 : 112);
                const sOverlap = calcDynamicScreenFitOverlap(vTotal, sCardW, Math.min(window.innerWidth - 96, 860));

                fanArea.innerHTML = victim.hand.map((cKey, idx) => {
                    const deg = (idx - vMid) * Math.min(3.5, 22 / Math.max(1, vTotal));
                    const yOff = Math.abs(idx - vMid) * Math.min(2.5, 16 / Math.max(1, vTotal));
                    const isHiddenWireCard = (cKey === "__HIDDEN__" || cKey === "__HIDDEN_GODCAT__");
                    const c = isHiddenWireCard ? null : (CARD_INFO[cKey] || CARD_INFO.DEFUSE);
                    const imgSrc = isHiddenWireCard ? "" : getCardImageSrc(cKey, idx);
                    const marginStyle = idx === 0 ? "0px" : `${sOverlap}px`;
                    const safeKey = escapeChatHtml(cKey);

                    return `
                        <div onclick="onPickVictimFaceDownCard(${idx}, '${safeKey}')" id="steal-card-slot-${idx}" style="margin-left: ${marginStyle}; transform: translateY(${yOff}px) rotate(${deg}deg); z-index: ${idx + 10};" class="steal-pick-card shrink-0">
                            <div id="steal-box-3d-${idx}" class="w-full h-full rounded-xl relative shadow-2xl">
                                <div id="steal-back-${idx}" class="w-full h-full rounded-xl bg-gradient-to-b from-red-600 via-red-800 to-red-950 border-2 border-white flex flex-col items-center justify-between p-2.5 text-center">
                                    <span class="text-[8px] font-black text-yellow-200 bg-black/50 px-2 py-0.5 rounded-full uppercase">Bấm để rút</span>
                                    <div class="w-12 h-12 rounded-full bg-black/45 border-2 border-yellow-400 flex items-center justify-center text-2xl">💣</div>
                                    <span class="text-[9px] font-black text-white uppercase">LÁ SỐ ${idx + 1}</span>
                                </div>
                                ${!isHiddenWireCard && c ? `
                                <div id="steal-front-${idx}" style="display: none;" class="w-full h-full rounded-xl overflow-hidden border-4 border-yellow-300 bg-stone-900 shadow-[0_0_40px_#facc15] relative flex-col justify-between">
                                    ${imgSrc
                                        ? `<img src="${imgSrc}" class="w-full h-full object-fill bg-white" />`
                                        : createCardHTML(cKey, "", 0, true)}
                                    <div class="absolute bottom-0 inset-x-0 bg-black/85 text-white text-[9px] font-black py-1 text-center truncate">
                                        ${c.icon} ${c.vnName}
                                    </div>
                                </div>` : ""}
                            </div>
                        </div>
                    `;
                }).join("");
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
            const isArch = G.waitingDiscardPick.mode === "ARCHAEOLOGY";
            const dpBadge = document.getElementById("discard-pick-badge");
            const dpTitle = document.getElementById("discard-pick-title");
            const dpDesc = document.getElementById("discard-pick-desc");
            if (dpBadge) dpBadge.innerText = isArch ? "🏺 KHẢO CỔ NGHIỆP DƯ" : "ĐÁNH BỘ 5 LÁ KHÁC NHAU";
            if (dpTitle) dpTitle.innerText = isArch ? "CHỌN 1 LÁ NHÉT NGẪU NHIÊN VÀO CHỒNG BÀI RÚT!" : "CHỌN LẤY 1 LÁ TỪ KHAY BÀI ĐÃ ĐÁNH!";
            if (dpDesc) dpDesc.innerText = isArch ? "Bấm vào 1 lá bài cũ bên dưới để đưa vào một vị trí ngẫu nhiên trong chồng bài rút:" : "Bấm vào bất kỳ lá bài nào bên dưới để thu hồi ngay về tay bạn:";
            const grid = document.getElementById("discard-pick-grid");
            const excl = isArch ? G.waitingDiscardPick.excludeIdx : -1;
            const dParts = [];
            G.discardPile.forEach((cKey, idx) => {
                if (isArch && idx === excl && G.discardPile.length > 1) return;
                dParts.push(createCardHTML(cKey, `confirmPickFromDiscard(${idx})`, 0, true, false, "", idx, false, `data-card-key="${cKey}"`));
            });
            grid.innerHTML = dParts.join("");
        } else {
            discardModal.classList.replace("flex", "hidden");
        }
    }

    const ppModal = document.getElementById("private-peek-modal");
    if (ppModal) {
        const pv = G.privatePeekView;
        const canSeePv = !!(pv && !G.winner && pv.id !== lastDismissedPrivatePeekId &&
            (pv.viewerId === myPlayerId || (Array.isArray(pv.viewerIds) && pv.viewerIds.includes(myPlayerId))));
        if (canSeePv && (!activeLocalPrivatePeekSnapshot || activeLocalPrivatePeekSnapshot.id !== pv.id)) {
            activeLocalPrivatePeekSnapshot = {
                ...pv,
                cards: Array.isArray(pv.cards) ? pv.cards.slice() : []
            };
        }
        if (G.winner) activeLocalPrivatePeekSnapshot = null;

        const ppData = activeLocalPrivatePeekSnapshot;
        if (ppData && ppData.id !== lastDismissedPrivatePeekId && !G.winner) {
            const ppTitle = document.getElementById("private-peek-title");
            const ppDesc = document.getElementById("private-peek-desc");
            const ppCards = document.getElementById("private-peek-cards");
            if (ppTitle) ppTitle.innerText = ppData.title || "Nhìn Trộm Bài";
            if (ppDesc) ppDesc.innerText = ppData.desc || "";
            if (ppCards) {
                let bodyHtml = "";
                if (ppData.highlightBox) {
                    const hb = ppData.highlightBox;
                    const toneCls = hb.tone === "danger"
                        ? "bg-[#ffe2dc] border-[#d14031] text-[#9b1c1c]"
                        : (hb.tone === "warn"
                            ? "bg-[#fff2be] border-[#b45309] text-[#78350f]"
                            : "bg-[#e2f5dc] border-[#2f6e30] text-[#14532d]");
                    bodyHtml += `
                        <div class="w-full max-w-md rounded-2xl border-[3px] ${toneCls} px-5 py-4 flex flex-col items-center gap-2 text-center shadow-[0_4px_0_#1b140f]">
                            <div class="text-4xl leading-none">${hb.icon || "📡"}</div>
                            <div class="font-display text-lg sm:text-xl font-extrabold leading-snug">${escapeChatHtml(hb.headline || "")}</div>
                            ${hb.sub ? `<div class="text-xs sm:text-sm font-bold opacity-90">${escapeChatHtml(hb.sub)}</div>` : ""}
                        </div>
                    `;
                }
                if (Array.isArray(ppData.cards) && ppData.cards.length > 0) {
                    bodyHtml += ppData.cards.map((cKey, idx) => {
                        const cleanKey = cKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cKey;
                        const orderBadge = ppData.orderedNumbers
                            ? (idx === 0
                                ? `<span class="bg-[#d14031] text-white text-[10px] font-black px-2.5 py-0.5 rounded-full border-2 border-[#1b140f]">#1 ĐỈNH (Rút đầu)</span>`
                                : `<span class="bg-[#5b4191] text-white text-[10px] font-black px-2.5 py-0.5 rounded-full border-2 border-[#1b140f]">#${idx + 1}</span>`)
                            : "";
                        const faceUpTag = cKey === "IMPLODING_BOMB_FACEUP"
                            ? `<span class="bg-red-700 text-white text-[10px] font-black px-2 py-0.5 rounded-full border border-yellow-300 animate-pulse">⚠️ ĐANG LẬT NGỬA!</span>`
                            : "";
                        return `
                            <div class="flex flex-col items-center gap-1.5">
                                ${orderBadge}
                                ${faceUpTag}
                                ${createCardHTML(cleanKey, "", 0, true, false, "", idx)}
                            </div>
                        `;
                    }).join("");
                }
                ppCards.innerHTML = bodyHtml;
            }
            ppModal.classList.replace("hidden", "flex");
        } else {
            ppModal.classList.replace("flex", "hidden");
        }
    }

    const searchModal = document.getElementById("search-modal");
    if (searchModal) {
        if (G.waitingSearch && G.waitingSearch.playerId === myPlayerId && !G.winner) {
            const sDesc = document.getElementById("search-modal-desc");
            if (sDesc) {
                const trapOwner = (me && me.takeThatFrom !== null) ? getPlayerById(me.takeThatFrom) : null;
                if (trapOwner && trapOwner.alive) {
                    sDesc.innerText = `🧲 DÍNH BẪY CỦA ${trapOwner.name}: Lá bạn chọn sẽ chuyển thẳng sang ${trapOwner.name}!`;
                    sDesc.className = "text-xs sm:text-sm font-extrabold text-[#b91c1c] bg-[#ffe2dc] border-2 border-[#1b140f] rounded-xl px-3 py-2 text-center";
                } else {
                    sDesc.innerText = "";
                    sDesc.className = "hidden";
                }
            }
            const sGrid = document.getElementById("search-cards-grid");
            if (sGrid) {
                sGrid.innerHTML = (G.waitingSearch.cards || []).map((cKey, idx) => {
                    const cleanKey = cKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cKey;
                    const faceUpTag = cKey === "IMPLODING_BOMB_FACEUP"
                        ? `<span class="bg-red-700 text-white text-[10px] font-black px-2 py-0.5 rounded-full border border-yellow-300 animate-pulse">⚠️ ĐANG LẬT NGỬA!</span>`
                        : "";
                    return `<div class="flex flex-col items-center gap-1">${faceUpTag}${createCardHTML(cleanKey, `confirmSearchPick(${idx})`, 0, false, false, "margin-left: 0px;", idx)}</div>`;
                }).join("");
            }
            searchModal.classList.replace("hidden", "flex");
        } else {
            searchModal.classList.replace("flex", "hidden");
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
                const faceUpTag = sd.previewCardKey === "IMPLODING_BOMB_FACEUP"
                    ? `<div class="mb-1.5 bg-red-700 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full border-2 border-[#1b140f] animate-pulse">⚠️ MÈO NỔ XÁM ĐANG LẬT NGỬA!</div>`
                    : "";
                cardWrap.innerHTML = `<div class="flex flex-col items-center">${faceUpTag}${createCardHTML(cleanKey, "", 0, true)}</div>`;
            } else {
                cardWrap.innerHTML = "";
            }

            const btnsWrap = document.getElementById("sp-decision-btns");
            btnsWrap.className = (sd.options && sd.options.length > 6)
                ? "grid grid-cols-2 sm:grid-cols-3 gap-2 w-full mt-4 max-h-[48vh] overflow-y-auto casino-scroll pr-1"
                : "flex flex-col gap-2.5 w-full mt-4";
            btnsWrap.innerHTML = sd.options.map(opt => `
                <button onclick="sendSpecialDecision('${opt.choice}')" class="${opt.btnClass} py-3 px-4 rounded-md font-black text-xs text-white border-2 border-[#1b1714] shadow-[3px_3px_0_#1b1714] active:translate-y-0.5 transition">
                    ${opt.label}
                </button>
            `).join("");
        } else {
            spModal.classList.replace("flex", "hidden");
        }
    }

    renderPauseModal();
    updateTournamentMenuVisibility();
    if (typeof VoiceChat !== "undefined") {
        VoiceChat.syncDom();
    }
}

function getLockedCardCountsMap(playerObj) {
    const counts = {};
    if (!playerObj || !Array.isArray(playerObj.annoyedLocks)) return counts;
    playerObj.annoyedLocks.forEach(l => {
        if (l && l.cardKey && (l.turnsLeft || 0) > 0) {
            counts[l.cardKey] = (counts[l.cardKey] || 0) + 1;
        }
    });
    return counts;
}

function isHandIndexLocked(playerObj, cardIdx) {
    if (!playerObj || !Array.isArray(playerObj.hand) || !Array.isArray(playerObj.annoyedLocks) || playerObj.annoyedLocks.length === 0) return false;
    const key = playerObj.hand[cardIdx];
    const limit = getLockedCardCountsMap(playerObj)[key] || 0;
    if (limit <= 0) return false;
    let priorCount = 0;
    for (let i = 0; i < cardIdx; i++) {
        if (playerObj.hand[i] === key) priorCount++;
    }
    return priorCount < limit;
}

function countUnlockedCard(playerObj, cardKey) {
    if (!playerObj || !Array.isArray(playerObj.hand)) return 0;
    let count = 0;
    for (let i = 0; i < playerObj.hand.length; i++) {
        if (playerObj.hand[i] === cardKey && !isHandIndexLocked(playerObj, i)) count++;
    }
    return count;
}

function getUnlockedHand(playerObj) {
    if (!playerObj || !Array.isArray(playerObj.hand)) return [];
    const res = [];
    for (let i = 0; i < playerObj.hand.length; i++) {
        if (!isHandIndexLocked(playerObj, i)) res.push(playerObj.hand[i]);
    }
    return res;
}

function pruneAnnoyLocksForPlayer(playerObj) {
    if (!playerObj || !Array.isArray(playerObj.annoyedLocks) || playerObj.annoyedLocks.length === 0) return;
    const handCounts = {};
    (playerObj.hand || []).forEach(k => { handCounts[k] = (handCounts[k] || 0) + 1; });
    const kept = [];
    const used = {};
    for (const l of playerObj.annoyedLocks) {
        if (!l || !l.cardKey || (l.turnsLeft || 0) <= 0) continue;
        const curUsed = used[l.cardKey] || 0;
        if (curUsed < (handCounts[l.cardKey] || 0)) {
            kept.push(l);
            used[l.cardKey] = curUsed + 1;
        }
    }
    playerObj.annoyedLocks = kept;
}

function consumeSingleUnlockedCard(playerObj, cardKey) {
    if (!playerObj || !Array.isArray(playerObj.hand)) return false;
    for (let i = playerObj.hand.length - 1; i >= 0; i--) {
        if (playerObj.hand[i] === cardKey && !isHandIndexLocked(playerObj, i)) {
            playerObj.hand.splice(i, 1);
            if (playerObj.markedCard === cardKey && !playerObj.hand.includes(cardKey)) playerObj.markedCard = null;
            if (typeof notifyBotMemoryTargetCardRemoved === "function") {
                notifyBotMemoryTargetCardRemoved(playerObj.id, cardKey, false);
            }
            return true;
        }
    }
    return false;
}

function validateSelectedCatComboKeys(selectedKeys, comboCount) {
    if (!Array.isArray(selectedKeys) || selectedKeys.length !== comboCount) return false;
    if (![2, 3, 5].includes(comboCount)) return false;
    const regularKeys = [];
    for (const k of selectedKeys) {
        const info = CARD_INFO[k];
        if (!info || !info.isCat) return false;
        if (!info.isWildCat) regularKeys.push(k);
    }
    if (comboCount === 2 || comboCount === 3) {
        return new Set(regularKeys).size <= 1;
    }
    if (comboCount === 5) {
        return new Set(regularKeys).size === regularKeys.length;
    }
    return false;
}

function removeExplicitUnlockedCatCards(playerObj, selectedCardKeys, comboCount) {
    if (!playerObj || !Array.isArray(playerObj.hand)) return null;
    if (!validateSelectedCatComboKeys(selectedCardKeys, comboCount)) return null;

    // Kiểm tra người chơi có đủ số lá không bị khóa theo đúng danh sách đã chọn hay không
    const neededCounts = {};
    selectedCardKeys.forEach(k => { neededCounts[k] = (neededCounts[k] || 0) + 1; });
    for (const k of Object.keys(neededCounts)) {
        if (countUnlockedCard(playerObj, k) < neededCounts[k]) return null;
    }

    const removed = [];
    for (const k of selectedCardKeys) {
        if (!consumeSingleUnlockedCard(playerObj, k)) {
            // Rollback an toàn nếu xảy ra bất thường
            removed.forEach(r => playerObj.hand.push(r));
            return null;
        }
        removed.push(k);
    }
    return removed;
}

function removeUnlockedFiveCatsFromPlayer(playerObj) {
    const usedRegTypes = new Set();
    const removedCards = [];
    for (let i = playerObj.hand.length - 1; i >= 0 && removedCards.length < 5; i--) {
        if (isHandIndexLocked(playerObj, i)) continue;
        const k = playerObj.hand[i];
        const c = CARD_INFO[k];
        if (c && c.isCat && !c.isWildCat && !usedRegTypes.has(k)) {
            usedRegTypes.add(k);
            removedCards.push(playerObj.hand.splice(i, 1)[0]);
        }
    }
    // Ưu tiên tiêu thụ Mèo Hoang trước, giữ Thần Mèo (GODCAT) làm phương án cuối
    for (const wildPref of ["FERAL_CAT", "GODCAT"]) {
        for (let i = playerObj.hand.length - 1; i >= 0 && removedCards.length < 5; i--) {
            if (isHandIndexLocked(playerObj, i)) continue;
            if (playerObj.hand[i] === wildPref) {
                removedCards.push(playerObj.hand.splice(i, 1)[0]);
            }
        }
    }
    return removedCards;
}

function removeUnlockedCatComboFromPlayer(playerObj, clickedKey, neededCount) {
    const c = CARD_INFO[clickedKey];
    const removedCards = [];
    const popLastUnlocked = (matchFn) => {
        for (let i = playerObj.hand.length - 1; i >= 0; i--) {
            if (!isHandIndexLocked(playerObj, i) && matchFn(playerObj.hand[i])) {
                return playerObj.hand.splice(i, 1)[0];
            }
        }
        return null;
    };
    if (!c.isWildCat) {
        while (removedCards.length < neededCount) {
            const popped = popLastUnlocked(k => k === clickedKey);
            if (!popped) break;
            removedCards.push(popped);
        }
        while (removedCards.length < neededCount) {
            const popped = popLastUnlocked(k => k === "FERAL_CAT");
            if (!popped) break;
            removedCards.push(popped);
        }
        while (removedCards.length < neededCount) {
            const popped = popLastUnlocked(k => k === "GODCAT");
            if (!popped) break;
            removedCards.push(popped);
        }
    } else {
        const unlocked = getUnlockedHand(playerObj);
        const regCounts = {};
        let bestRegKey = null, maxReg = 0;
        unlocked.forEach(k => {
            if (CARD_INFO[k] && CARD_INFO[k].isCat && !CARD_INFO[k].isWildCat) {
                regCounts[k] = (regCounts[k] || 0) + 1;
                if (regCounts[k] > maxReg) { maxReg = regCounts[k]; bestRegKey = k; }
            }
        });
        const firstPop = popLastUnlocked(k => k === clickedKey);
        if (firstPop) removedCards.push(firstPop);
        while (removedCards.length < neededCount && bestRegKey) {
            const popped = popLastUnlocked(k => k === bestRegKey);
            if (!popped) break;
            removedCards.push(popped);
        }
        while (removedCards.length < neededCount) {
            const popped = popLastUnlocked(k => k === "FERAL_CAT");
            if (!popped) break;
            removedCards.push(popped);
        }
        while (removedCards.length < neededCount) {
            const popped = popLastUnlocked(k => k === "GODCAT");
            if (!popped) break;
            removedCards.push(popped);
        }
    }
    return removedCards;
}

function confirmSearchPick(pickIdx) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 800;
    const sm = document.getElementById("search-modal");
    if (sm) sm.classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardFlipReveal(false);
    sendCommand({ cmd: "SEARCH_PICK", playerId: myPlayerId, pickIdx });
}

function acknowledgePrivatePeek() {
    const dismissId = (activeLocalPrivatePeekSnapshot && activeLocalPrivatePeekSnapshot.id) ||
        (G.privatePeekView && G.privatePeekView.id) || 0;
    if (dismissId) {
        lastDismissedPrivatePeekId = dismissId;
    }
    activeLocalPrivatePeekSnapshot = null;
    const pp = document.getElementById("private-peek-modal");
    if (pp) pp.classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    if (G.privatePeekView && (!dismissId || G.privatePeekView.id === dismissId)) {
        sendCommand({ cmd: "ACK_PRIVATE_PEEK", playerId: myPlayerId, peekId: dismissId });
    }
}

function clickAntiShuffleCounter() {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 280;
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "ANTI_SHUFFLE_COUNTER", playerId: myPlayerId });
}

function clickDisarmTimebomb() {
    if (Date.now() < localActionLockUntil) return;
    const me = getPlayerById(myPlayerId);
    if (!me || !me.alive || (me.timebombTurnsLeft || 0) <= 0 || G.winner) return;
    const hasTb = countUnlockedCard(me, "TIMEBOMB_DEFUSE") > 0;
    const hasGod = countUnlockedCard(me, "GODCAT") > 0;
    if (!hasTb && !hasGod) {
        showGameNotice("⏱️ Bạn không có lá Gỡ Bom Hẹn Giờ hoặc Thần Mèo (không bị khóa) để gỡ quả bom này!");
        return;
    }
    localActionLockUntil = Date.now() + 300;
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(3);
    if (hasTb) {
        sendCommand({ cmd: "NOW_PLAY", playerId: myPlayerId, cardKey: "TIMEBOMB_DEFUSE" });
    } else {
        sendCommand({ cmd: "NOW_PLAY", playerId: myPlayerId, cardKey: "GODCAT", morphKey: "TIMEBOMB_DEFUSE" });
    }
}

function confirmMassContributeCard(cardIndex) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 320;
    document.getElementById("mass-contribute-modal").classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "MASS_CONTRIBUTE_PICK", playerId: myPlayerId, cardIndex });
}

function sendSpecialDecision(choice) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 320;
    document.getElementById("special-decision-modal").classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "SPECIAL_DECISION", playerId: myPlayerId, choice });
}

function confirmPickFromDiscard(discardIdx) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 320;
    document.getElementById("discard-pick-modal").classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardFlipReveal(false);
    sendCommand({ cmd: "DISCARD_PICK", playerId: myPlayerId, discardIdx });
}

function acknowledgeSharedFuture() {
    const dismissId = (activeLocalShareFutureSnapshot && activeLocalShareFutureSnapshot.id) ||
        (G.sharedFutureView && G.sharedFutureView.id) || 0;
    if (dismissId) {
        lastDismissedShareFutureId = dismissId;
    }
    activeLocalShareFutureSnapshot = null;
    const sfModal = document.getElementById("shared-future-modal");
    if (sfModal) sfModal.classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    if (G.sharedFutureView && (!dismissId || G.sharedFutureView.id === dismissId)) {
        sendCommand({ cmd: "ACK_SHARE_FUTURE", playerId: myPlayerId, shareId: dismissId });
    }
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

    const isHiddenWireCard = (revealedCardKey === "__HIDDEN__" || revealedCardKey === "__HIDDEN_GODCAT__");
    const banner = document.getElementById("steal-reveal-banner");

    if (isHiddenWireCard) {
        if (banner) {
            banner.innerText = "🎴 Đang rút lá bài bí mật về tay bạn...";
            banner.classList.remove("hidden");
        }
        await new Promise(r => setTimeout(r, 340));
        isAnimatingStealFlip = false;
        document.getElementById("steal-pick-modal").classList.replace("flex", "hidden");
        sendCommand({ cmd: "STEAL_PICK", stealerId: myPlayerId, cardIndex: pickedIdx });
        return;
    }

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
    localActionLockUntil = Date.now() + 320;
    document.getElementById("favor-give-modal").classList.replace("flex", "hidden");
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "FAVOR_GIVE", victimId: myPlayerId, cardIndex });
}

// ==================== SỬA TƯƠNG LAI (SỐ 1 = LÁ TRÊN CÙNG RÚT ĐẦU TIÊN!) ====================
function renderAlterModalCards() {
    if (!G.waitingAlter) return;
    const cards = G.waitingAlter.cards;
    const area = document.getElementById("alter-cards-area");
    area.innerHTML = "";

    cards.forEach((cKey, idx) => {
        const cleanKey = cKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cKey;
        const pickOrder = alterSelectedOrder.indexOf(idx);
        const isPicked = pickOrder !== -1;

        const posFromTop = pickOrder + 1;
        let orderBadge = "";
        if (isPicked) {
            const label = posFromTop === 1
                ? "🔥 #1 TRÊN CÙNG (Rút đầu)"
                : `📍 Vị trí #${posFromTop} từ đỉnh`;
            orderBadge = `
                <div class="absolute inset-0 bg-black/60 rounded-2xl z-30 flex flex-col items-center justify-center p-2 pointer-events-none">
                    <div class="w-9 h-9 rounded-full bg-yellow-400 text-black font-black text-base flex items-center justify-center border-2 border-white shadow-lg mb-1">
                        ${posFromTop}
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
        wrapper.innerHTML = createCardHTML(cleanKey, "", 0, true, false, "", idx, false, `data-card-key="${cleanKey}"`) + orderBadge;
        area.appendChild(wrapper);
    });

    const infoEl = document.getElementById("alter-picked-info");
    if (infoEl) {
        infoEl.innerHTML = `Đã xếp: <b class="text-white">${alterSelectedOrder.length} / ${cards.length}</b> lá <span class="text-emerald-300 font-bold">(Số 1 = Rút đầu tiên)</span>`;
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
    localActionLockUntil = Date.now() + 320;
    document.getElementById("alter-modal").classList.replace("flex", "hidden");
    // alterSelectedOrder lưu từ #1 (TRÊN CÙNG) -> #N (DƯỚI CÙNG); đảo ngược để hostDeck.push đặt #1 lên ĐỈNH!
    const topToBottom = alterSelectedOrder.map(i => G.waitingAlter.cards[i]);
    const newCards = topToBottom.slice().reverse();
    sendCommand({ cmd: "ALTER_DONE", playerId: myPlayerId, newCards });
}

// ==================== TƯƠNG TÁC NGƯỜI CHƠI ====================
function sendLockedPlay(payload) {
    localActionLockUntil = Date.now() + 300;
    sendCommand(payload);
}

function onMyCardClick(cardIndex) {
    if ((G && G.tournamentSpectating) || spectatePovPlayerId !== null) return;
    if (G && G.paused && G.paused.active) {
        showGameNotice("⏸️ Trận đấu đang tạm dừng!", 2200);
        return;
    }
    if (Date.now() < localActionLockUntil) return;
    const me = getPlayerById(myPlayerId);
    if (!me || !me.alive) return;

    const cardKey = me.hand[cardIndex];
    const cInfo = CARD_INFO[cardKey];
    if (!cInfo) return;

    if (isHandIndexLocked(me, cardIndex)) {
        showGameNotice("🔒 Lá bài này đang bị Quấy Rối (Annoy) KHÓA VÔ HIỆU HÓA cho tới khi hết lượt khóa!");
        return;
    }

    if (cardKey === "ANTI_SHUFFLE_NOW") {
        if (G.pendingNope && G.pendingNope.actionType === "SHUFFLE" && G.pendingNope.nopeCount % 2 === 0) {
            clickAntiShuffleCounter();
        } else {
            showGameNotice("🌽 Lá Ngô Pha Lê (Anti-Shuffle NOW) dùng để bấm chặn ngay khi người khác vừa đánh lá Xào Bài (Shuffle)!");
        }
        return;
    }

    if (cardKey === "TIMEBOMB_DEFUSE") {
        if ((me.timebombTurnsLeft || 0) <= 0) {
            showGameNotice("✂️ Lá Gỡ Bom Hẹn Giờ dùng ngay khi dính Bom Hẹn Giờ, và cũng TỰ ĐỘNG gỡ được Mèo Nổ thường khi bạn rút trúng!");
            return;
        }
        if (G.winner) return;
        localActionLockUntil = Date.now() + 300;
        sendCommand({ cmd: "NOW_PLAY", playerId: myPlayerId, cardKey: "TIMEBOMB_DEFUSE" });
        return;
    }

    if (cardKey === "ALTER_2X_NOW") {
        if (G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingSearch || G.waitingCharityDraws || G.winner) {
            showGameNotice("⏳ Hãy đợi xử lý xong bảng tương tác hiện tại rồi kích hoạt lá NOW!");
            return;
        }
        localActionLockUntil = Date.now() + 300;
        sendCommand({ cmd: "NOW_PLAY", playerId: myPlayerId, cardKey: "ALTER_2X_NOW" });
        return;
    }

    const isMyNormalTurn = (G.currentTurn === myPlayerId);
    const isMyReinforceTurn = (G.gameMode === "coop" && G.coop && !isMyNormalTurn && G.currentTurn !== 99 &&
        ((myPlayerId === 0 && G.coop.p1Reinforce) || (myPlayerId === 1 && G.coop.p2Reinforce)));
    const hasCoopEmergency = !!(G.coop && G.coop.emergencySave);

    // Cho phép bấm Thần Mèo (GODCAT) bất kỳ lúc nào (kể cả ngoài lượt) nếu đang dính Bom Hẹn Giờ để hóa Gỡ Bom ngay!
    if (cardKey === "GODCAT" && (me.timebombTurnsLeft || 0) > 0 && !G.winner && (!isMyNormalTurn && !isMyReinforceTurn)) {
        openGodcatMenuModal(cardIndex, true);
        return;
    }

    if ((!isMyNormalTurn && !isMyReinforceTurn) || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingSearch || G.waitingCharityDraws || G.waitingAugmentChoice || G.waitingTeamArmory || hasCoopEmergency || G.winner) {
        if (!isMyNormalTurn && !isMyReinforceTurn) showGameNotice("Chưa đến lượt của bạn!");
        return;
    }

    if (me.cursed) {
        if (["DEFUSE", "ZOMBIE_KITTEN", "NOPE", "STREAKING_KITTEN", "BOMB", "DEVILCAT", "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "TIMEBOMB_KITTEN"].includes(cardKey) || (cInfo.isCat && cardKey !== "GODCAT") || cardKey === "CLONE") {
            showGameNotice("🍑 Bạn đang bị Mù Bài! Lá bạn vừa bấm mò không thể đánh trực tiếp một mình — hãy thử lá khác hoặc bấm Rút Bài!");
            return;
        }
    }

    if (cardKey === "DEFUSE" || cardKey === "ZOMBIE_KITTEN") { showGameNotice("🛡️ Lá Gỡ Bom / Mèo Zombie tự động kích hoạt khi bạn rút trúng Mèo Nổ!"); return; }
    if (cardKey === "STREAKING_KITTEN") { showGameNotice("🏃 Lá Mèo Chạy Rông dùng để giữ nguyên trên tay giúp bạn ôm 1 quả Mèo Nổ mà không chết!"); return; }
    if (cardKey === "BOMB" || cardKey === "DEVILCAT" || cardKey === "IMPLODING_BOMB" || cardKey === "IMPLODING_BOMB_FACEUP" || cardKey === "TIMEBOMB_KITTEN") { showGameNotice("💣 Không thể chủ động đánh lá Mèo Nổ này ra!"); return; }
    if (cardKey === "NOPE") { showGameNotice("🛑 Lá KHÔNG! (Nope) chỉ dùng để bấm chặn khi người khác tung chiêu!"); return; }

    if (cardKey === "SHUFFLE" && G.antiShuffleBanForPlayerId === me.id) {
        showGameNotice("🚫🔀 Bạn đang bị hiệu ứng Điểm Danh Mèo Nổ (Kitten Roll Call) CẤM dùng Xào Bài trong lượt này! Hãy dùng Skip, Attack hoặc Rút bài!");
        return;
    }

    if (G.gameMode === "coop" && G.coop && G.coop.noEscapeLockRounds > 0) {
        if (["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "REVERSE", "TRIPLE_SLAP", "SLAP_1X"].includes(cardKey)) {
            showGameNotice("☢️🔒 Hiệu ứng [Bẫy Hạt Nhân Cưỡng Chế] đang hoạt động: Mọi bài né lượt đều bị khóa trong vòng này!");
            return;
        }
    }

    if (G.gameMode === "coop" && me.id === 1 && typeof bossHasMutator === "function" && bossHasMutator("MUT_3_RHYTHM_LOCK")) {
        if (G.coop && G.coop.p1LastCategoryInRound && typeof getCardFuncGroup === "function" && getCardFuncGroup(cardKey) === G.coop.p1LastCategoryInRound) {
            showGameNotice(`🔒 Đột Biến [Khóa Nhịp Đồng Đội]: P1 vừa đánh bài nhóm [${G.coop.p1LastCategoryInRound}] nên P2 không được đánh bài trùng nhóm công năng trong cùng 1 vòng!`);
            return;
        }
    }

    if (G.gameMode === "coop" && typeof bossHasMutator === "function" && bossHasMutator("MUT_6_FORBIDDEN_ZONE") && cardKey === "SKIP") {
        if (me.hand.length <= 1) {
            showGameNotice("🚫 Đột Biến [Vùng Cấm Địa]: Đánh lá Bỏ Lượt (Skip) bắt buộc phải hiến tế thêm 1 lá khác trên tay, nhưng bạn chỉ còn 1 lá!");
            return;
        }
    }

    // Khi đang dính bẫy Của Tao Nhé (takeThatFrom), đánh BURY sẽ bốc lá trên cùng và chuyển thẳng sang chủ bẫy!

    const deadPlayers = G.players.filter(x => !x.alive);
    if (["ATTACK_DEAD", "GRAVE_ROBBER", "FEED_DEAD"].includes(cardKey) && deadPlayers.length === 0) {
        showGameNotice(`🪦 Luật Zombie Kittens: Lá ${cInfo.vnName} chỉ có thể đánh khi trên bàn đã có ít nhất 1 người chơi ĐÃ CHẾT!`);
        return;
    }

    if (cardKey === "AMATEUR_ARCHAEOLOGY" && (!G.discardPile || G.discardPile.length === 0)) {
        showGameNotice("🏺 Khay Bài Đã Đánh hiện đang trống (0 lá), chưa có lá nào để Khảo Cổ!");
        return;
    }

    if (cardKey === "GODCAT") {
        openGodcatMenuModal(cardIndex, false);
        return;
    }

    if (cardKey === "CLONE") {
        const clonedKey = G.lastActionCard;
        if (!clonedKey) {
            showGameNotice("🧬 Chưa có lá bài chức năng nào được đánh ra trước đó để Nhân Bản!");
            return;
        }
        if (["FAVOR", "TARGET_ATTACK", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "ARMAGEDDON", "CREEPY_PEEKY", "TRIPLE_SLAP", "STEAL_A_CARD", "ANNOY", "DISCARD_FORCE"].includes(clonedKey) || (clonedKey === "SLAP_1X" && G.lastSlapActive)) {
            const needNonEmpty = ["FAVOR", "MARK", "CREEPY_PEEKY", "STEAL_A_CARD", "ANNOY", "DISCARD_FORCE"].includes(clonedKey);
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
        const unlockedHand = getUnlockedHand(me);
        const comboMax = getCatComboMaxCount(unlockedHand, cardKey);
        const canFive = canPlayFiveDifferentCats(unlockedHand);

        if (comboMax < 2 && !canFive) {
            showGameNotice(`🐱 Bạn cần ít nhất 2 lá ${cInfo.vnName} không bị khóa giống nhau (Đánh Đôi), 3 lá giống nhau (Bộ Ba), hoặc 5 lá Mèo khác loại nhau (Bộ 5)!`);
            return;
        }
        openCatComboChoiceModal(cardKey, comboMax, canFive, cardIndex);
        return;
    }

    if (cardKey === "SLAP_1X") {
        if (G.lastSlapActive) {
            openTargetUI("👋💥 TÁT CHỒNG TÁT! Chọn BẤT KỲ AI gánh toàn bộ số lượt đang bị dồn:", (targetId) => {
                sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 1, targetId, demandedCardKey: null });
            }, false);
        } else {
            sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 1, targetId: null, demandedCardKey: null });
        }
        return;
    }

    if (["FAVOR", "TARGET_ATTACK", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "CREEPY_PEEKY", "TRIPLE_SLAP", "STEAL_A_CARD", "ANNOY", "DISCARD_FORCE"].includes(cardKey)) {
        const needNonEmpty = ["FAVOR", "MARK", "CREEPY_PEEKY", "STEAL_A_CARD", "ANNOY", "DISCARD_FORCE"].includes(cardKey);
        openTargetUI(`Chọn mục tiêu cho lá ${cInfo.vnName}:`, (targetId) => {
            sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 1, targetId, demandedCardKey: null });
        }, needNonEmpty);
        return;
    }

    sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 1, targetId: null, demandedCardKey: null });
}

function openGodcatMenuModal(cardIndex = -1, onlyTimebombNow = false) {
    const me = getPlayerById(myPlayerId);
    if (!me) return;
    const unlockedHand = getUnlockedHand(me);
    const comboMax = getCatComboMaxCount(unlockedHand, "GODCAT");
    const canFive = canPlayFiveDifferentCats(unlockedHand);
    const tbTurns = me.timebombTurnsLeft || 0;

    const modal = document.getElementById("combo-modal");
    document.getElementById("combo-modal-title").innerText = "✨ QUYỀN NĂNG THẦN MÈO (GODCAT)";
    document.getElementById("combo-modal-sub").innerText = onlyTimebombNow
        ? "Đang ngoài lượt của bạn — bạn có thể dùng Thần Mèo hóa Gỡ Bom Hẹn Giờ (NOW) ngay lập tức!"
        : "Chọn chức năng bạn muốn Thần Mèo biến hình (trừ Nope) hoặc ghép Combo Mèo:";

    let html = `
        <div class="bg-[#fff2be] border-2 border-[#1b140f] rounded-lg px-3 py-2 text-left text-[11.5px] sm:text-xs font-bold text-[#3a291d] leading-snug">
            🛡️ <b>Mẹo gỡ bom:</b> Thần Mèo <b>TỰ ĐỘNG</b> biến thành Gỡ Bom khi rút trúng Mèo Nổ thường, Quỷ Mèo, Mèo Sủa & tự cứu Bom Hẹn Giờ ở lượt cuối. Riêng <b>Mèo Nổ Xám lật ngửa</b> không thể tự gỡ — hãy bấm đổi sang Bỏ Lượt / Tấn Công / Rút Đáy!
        </div>
    `;

    if (tbTurns > 0) {
        html += `
            <button type="button" onclick="triggerGodcatDisarmTimebomb()" class="w-full btn-2d btn-2d-green py-3 px-4 text-sm justify-between">
                <span>✨✂️ HÓA GỠ BOM HẸN GIỜ NGAY (NOW)</span>
                <span class="font-mono text-xs bg-[#1b140f] text-[#ffd266] px-2 py-0.5 rounded-md">Còn ${tbTurns} lượt</span>
            </button>
        `;
    }

    if (!onlyTimebombNow) {
        const morphChoices = [
            "SUPER_SKIP", "TRIPLE_SLAP", "TARGET_ATTACK", "ATTACK", "SLAP_1X",
            "SEARCH", "SEE_5X", "ALTER_5X", "CREEPY_PEEKY", "STEAL_A_CARD",
            "ANNOY", "FLIP_FLOP", "FAVOR", "SHUFFLE", "DRAW_BOTTOM", "REVERSE", "DIG_DEEPER", "CATOMIC_BOMB"
        ];

        html += `<div class="grid grid-cols-2 md:grid-cols-3 gap-2">`;
        morphChoices.forEach(mKey => {
            const info = CARD_INFO[mKey];
            html += `
                <button type="button" onclick="triggerGodcatMorph('${mKey}')" class="${info.bg} hover:brightness-110 py-2.5 px-3 rounded-lg font-black text-xs text-white border-2 border-[#1b140f] shadow-[0_3px_0_#1b140f] flex items-center gap-2 text-left transition active:translate-y-0.5">
                    <span class="text-lg shrink-0">${info.icon}</span>
                    <span class="truncate">${info.vnName}</span>
                </button>
            `;
        });
        html += `</div>`;

        if (comboMax >= 2 || canFive) {
            html += `<div class="border-t-2 border-dashed border-[#c7b69c] pt-2.5 mt-1 text-xs text-[#c23b22] font-black">Hoặc dùng làm Mèo Đa Năng ghép bộ:</div>`;
            html += `<button type="button" onclick="openCatComboChoiceModal('GODCAT', ${comboMax}, ${canFive}, ${cardIndex})" class="btn-2d btn-2d-gold w-full font-extrabold text-sm py-2.5">🐾 Dùng ghép Đôi / Bộ Ba / Bộ 5 Mèo</button>`;
        }
    }

    document.getElementById("combo-modal-content").innerHTML = html;
    modal.classList.replace("hidden", "flex");
}

function triggerGodcatDisarmTimebomb() {
    document.getElementById("combo-modal").classList.replace("flex", "hidden");
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 300;
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(3);
    sendCommand({ cmd: "NOW_PLAY", playerId: myPlayerId, cardKey: "GODCAT", morphKey: "TIMEBOMB_DEFUSE" });
}

function triggerGodcatMorph(morphKey) {
    document.getElementById("combo-modal").classList.replace("flex", "hidden");
    if (["FAVOR", "TARGET_ATTACK", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "CREEPY_PEEKY", "TRIPLE_SLAP", "STEAL_A_CARD", "ANNOY", "DISCARD_FORCE"].includes(morphKey) || (morphKey === "SLAP_1X" && G.lastSlapActive)) {
        const needNonEmpty = ["FAVOR", "MARK", "CREEPY_PEEKY", "STEAL_A_CARD", "ANNOY", "DISCARD_FORCE"].includes(morphKey);
        openTargetUI(`✨ Thần Mèo hóa ${CARD_INFO[morphKey].vnName} - Chọn mục tiêu:`, (targetId) => {
            sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey: "GODCAT", morphKey, comboCount: 1, targetId, demandedCardKey: null });
        }, needNonEmpty);
        return;
    }
    sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey: "GODCAT", morphKey, comboCount: 1, targetId: null, demandedCardKey: null });
}

function openArmageddonSetupModal(cardKey, targetId) {
    const targetP = getPlayerById(targetId);
    if (!targetP) return;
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

let activeCatPickerState = null;

function closeCatComboCardPickerModal() {
    const pickerModal = document.getElementById("cat-combo-picker-modal");
    if (pickerModal) pickerModal.classList.replace("flex", "hidden");
    activeCatPickerState = null;
}

function openCatComboChoiceModal(cardKey, comboMax, canFive, clickedCardIndex = -1) {
    const cInfo = CARD_INFO[cardKey];
    const modal = document.getElementById("combo-modal");
    const title = document.getElementById("combo-modal-title");
    const sub = document.getElementById("combo-modal-sub");
    const content = document.getElementById("combo-modal-content");

    title.innerText = `🐾 KẾT HỢP ${cInfo.vnName.toUpperCase()}`;
    sub.innerText = "Chọn kiểu Combo Mèo — bước tiếp theo bạn sẽ tự chọn chính xác từng lá Mèo muốn sử dụng:";

    let html = "";
    if (comboMax >= 2) {
        html += `
            <button id="btn-choose-pair" class="w-full bg-[#f4be55] hover:bg-[#e9b145] py-3.5 px-4 rounded-xl font-black text-sm text-[#1b1714] border-2 border-[#1b140f] shadow-[0_3px_0_#1b140f] flex items-center justify-between gap-2 transition active:translate-y-0.5">
                <span>🔥 ĐÁNH ĐÔI (Chọn 2 lá cùng loại)</span>
                <span class="text-[11px] bg-[#fbf7ef] text-[#1b1714] border-2 border-[#1b140f] px-2.5 py-1 rounded-md font-extrabold">Bốc bài úp đối thủ!</span>
            </button>
        `;
    }
    if (comboMax >= 3) {
        html += `
            <button id="btn-choose-triple" class="w-full bg-[#e8462a] hover:bg-[#d63c22] py-3.5 px-4 rounded-xl font-black text-sm text-[#fbf7ef] border-2 border-[#1b140f] shadow-[0_3px_0_#1b140f] flex items-center justify-between gap-2 transition active:translate-y-0.5">
                <span>👑 ĐÁNH BỘ BA (Chọn 3 lá cùng loại)</span>
                <span class="text-[11px] bg-[#1b140f] text-[#f4be55] px-2.5 py-1 rounded-md font-extrabold">Chỉ định tên lá muốn đòi!</span>
            </button>
        `;
    }
    if (canFive) {
        const discardCount = G.discardPile ? G.discardPile.length : 0;
        const fiveDesc = G.gameMode === "coop"
            ? `Gây 100 Sát Thương XUYÊN GIÁP Boss${discardCount > 0 ? ` + Lấy 1 lá Khay Đã Đánh (${discardCount})` : ""}!`
            : `Lấy 1 lá Khay Đã Đánh (${discardCount} lá)!`;
        html += `
            <button id="btn-choose-five" class="w-full bg-[#5ca35d] hover:bg-[#4e8f4f] py-3.5 px-4 rounded-xl font-black text-sm text-[#fbf7ef] border-2 border-[#1b140f] shadow-[0_3px_0_#1b140f] flex items-center justify-between gap-2 transition active:translate-y-0.5">
                <span>★ ĐÁNH BỘ 5 LÁ KHÁC NHAU</span>
                <span class="text-[11px] bg-[#1b140f] text-[#f4be55] px-2.5 py-1 rounded-md font-extrabold">${fiveDesc}</span>
            </button>
        `;
    }

    content.innerHTML = html;

    const btnPair = document.getElementById("btn-choose-pair");
    if (btnPair) {
        btnPair.onclick = () => {
            modal.classList.replace("flex", "hidden");
            openCatComboCardPickerModal(2, cardKey, clickedCardIndex, comboMax, canFive);
        };
    }

    const btnTriple = document.getElementById("btn-choose-triple");
    if (btnTriple) {
        btnTriple.onclick = () => {
            modal.classList.replace("flex", "hidden");
            openCatComboCardPickerModal(3, cardKey, clickedCardIndex, comboMax, canFive);
        };
    }

    const btnFive = document.getElementById("btn-choose-five");
    if (btnFive) {
        btnFive.onclick = () => {
            if (G.gameMode !== "coop" && (!G.discardPile || G.discardPile.length === 0)) {
                showGameNotice("Hiện tại Khay Bài Đã Đánh đang trống (0 lá), chưa có bài để lấy!");
                return;
            }
            modal.classList.replace("flex", "hidden");
            openCatComboCardPickerModal(5, cardKey, clickedCardIndex, comboMax, canFive);
        };
    }

    modal.classList.replace("hidden", "flex");
}

function canAddCatCardToPickerSelection(candidateKey, selectedKeys, comboCount) {
    if (selectedKeys.length >= comboCount) return false;
    const info = CARD_INFO[candidateKey];
    if (!info || !info.isCat) return false;
    if (info.isWildCat) return true;

    const selectedRegular = selectedKeys.filter(k => CARD_INFO[k] && !CARD_INFO[k].isWildCat);
    if (comboCount === 2 || comboCount === 3) {
        if (selectedRegular.length === 0) return true;
        return selectedRegular[0] === candidateKey;
    }
    if (comboCount === 5) {
        return !selectedRegular.includes(candidateKey);
    }
    return false;
}

function openCatComboCardPickerModal(comboCount, originCardKey, clickedCardIndex = -1, comboMax = 2, canFive = false) {
    const me = getPlayerById(myPlayerId);
    if (!me || !me.alive) return;

    const catEntries = [];
    (me.hand || []).forEach((k, idx) => {
        const info = CARD_INFO[k];
        if (info && info.isCat && !isHandIndexLocked(me, idx)) {
            catEntries.push({ handIndex: idx, cardKey: k, info });
        }
    });

    if (catEntries.length < comboCount) {
        showGameNotice(`🐱 Bạn không có đủ ${comboCount} lá Mèo không bị khóa trên tay!`);
        return;
    }

    const initialSelected = [];
    if (clickedCardIndex >= 0 && catEntries.some(e => e.handIndex === clickedCardIndex)) {
        initialSelected.push(clickedCardIndex);
    }

    activeCatPickerState = {
        comboCount,
        originCardKey,
        clickedCardIndex,
        comboMax,
        canFive,
        catEntries,
        selectedHandIndices: initialSelected
    };

    const pickerModal = document.getElementById("cat-combo-picker-modal");
    const titleEl = document.getElementById("cat-picker-title");
    const subEl = document.getElementById("cat-picker-sub");
    const backBtn = document.getElementById("cat-picker-back-btn");
    const confirmBtn = document.getElementById("cat-picker-confirm-btn");

    if (comboCount === 2) {
        titleEl.innerText = "🔥 CHỌN 2 LÁ MÈO ĐỂ ĐÁNH ĐÔI";
        subEl.innerText = "Chỉ hiển thị các lá Mèo bạn đang có. Chạm chọn đúng 2 lá cùng loại (có thể ghép Mèo Hoang / Thần Mèo):";
    } else if (comboCount === 3) {
        titleEl.innerText = "👑 CHỌN 3 LÁ MÈO ĐỂ ĐÁNH BỘ BA";
        subEl.innerText = "Chỉ hiển thị các lá Mèo bạn đang có. Chạm chọn đúng 3 lá cùng loại (có thể ghép Mèo Hoang / Thần Mèo):";
    } else {
        titleEl.innerText = "★ CHỌN 5 LÁ MÈO KHÁC LOẠI (BỘ 5)";
        subEl.innerText = "Chỉ hiển thị các lá Mèo bạn đang có. Chạm chọn đúng 5 lá Mèo khác loại nhau (Mèo Hoang / Thần Mèo tính là loại riêng):";
    }

    if (backBtn) {
        backBtn.onclick = () => {
            const st = activeCatPickerState;
            closeCatComboCardPickerModal();
            if (st) openCatComboChoiceModal(st.originCardKey, st.comboMax, st.canFive, st.clickedCardIndex);
        };
    }

    if (confirmBtn) {
        confirmBtn.onclick = () => confirmCatComboCardSelection();
    }

    renderCatComboCardPickerGrid();
    pickerModal.classList.replace("hidden", "flex");
}

function renderCatComboCardPickerGrid() {
    const st = activeCatPickerState;
    if (!st) return;

    const grid = document.getElementById("cat-picker-grid");
    const counterEl = document.getElementById("cat-picker-counter");
    const confirmBtn = document.getElementById("cat-picker-confirm-btn");
    if (!grid) return;

    const selectedKeys = st.selectedHandIndices
        .map(hIdx => st.catEntries.find(e => e.handIndex === hIdx)?.cardKey)
        .filter(Boolean);

    if (counterEl) {
        counterEl.innerText = `${selectedKeys.length}/${st.comboCount}`;
    }

    grid.innerHTML = "";
    st.catEntries.forEach(entry => {
        const orderIdx = st.selectedHandIndices.indexOf(entry.handIndex);
        const isSelected = orderIdx !== -1;
        const canAdd = isSelected || canAddCatCardToPickerSelection(entry.cardKey, selectedKeys, st.comboCount);

        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = `cat-picker-tile${isSelected ? " is-selected" : ""}${!canAdd ? " is-incompatible" : ""}`;

        const badgeTag = entry.cardKey === "GODCAT"
            ? `<span class="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[#f2b93b] border border-[#1b140f] text-[#1b140f]">✨ THẦN MÈO</span>`
            : (entry.info.isWildCat
                ? `<span class="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[#fde08d] border border-[#1b140f] text-[#1b140f]">ĐA NĂNG</span>`
                : `<span class="text-[9.5px] font-bold text-[#6b4f35]">Lá Mèo</span>`);

        tile.innerHTML = `
            ${isSelected ? `<span class="cat-picker-order-badge">#${orderIdx + 1}</span>` : ""}
            <div class="cat-picker-art-wrap">
                ${createCardHTML(entry.cardKey, "", 0, true, false, "", entry.handIndex, false)}
            </div>
            <div class="font-display text-[11px] font-extrabold text-[#1b140f] leading-tight line-clamp-1 w-full">${escapeChatHtml(entry.info.vnName)}</div>
            ${badgeTag}
        `;

        tile.onclick = () => {
            if (!activeCatPickerState) return;
            const curPos = activeCatPickerState.selectedHandIndices.indexOf(entry.handIndex);
            if (curPos !== -1) {
                activeCatPickerState.selectedHandIndices.splice(curPos, 1);
                if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
                renderCatComboCardPickerGrid();
                return;
            }
            const curKeys = activeCatPickerState.selectedHandIndices
                .map(hIdx => activeCatPickerState.catEntries.find(e => e.handIndex === hIdx)?.cardKey)
                .filter(Boolean);
            if (curKeys.length >= activeCatPickerState.comboCount) {
                showGameNotice(`Đã chọn đủ ${activeCatPickerState.comboCount} lá! Hãy bỏ chọn 1 lá trước nếu muốn đổi lá khác.`, 2400);
                return;
            }
            if (!canAddCatCardToPickerSelection(entry.cardKey, curKeys, activeCatPickerState.comboCount)) {
                showGameNotice(
                    activeCatPickerState.comboCount === 5
                        ? "Bộ 5 yêu cầu 5 lá Mèo KHÁC LOẠI nhau (không được chọn trùng loại Mèo thường)!"
                        : "Đánh Đôi / Bộ Ba yêu cầu các lá Mèo CÙNG LOẠI (hoặc ghép với Mèo Hoang / Thần Mèo)!",
                    2800
                );
                return;
            }
            activeCatPickerState.selectedHandIndices.push(entry.handIndex);
            if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
            renderCatComboCardPickerGrid();
        };

        grid.appendChild(tile);
    });

    const isValidNow = validateSelectedCatComboKeys(selectedKeys, st.comboCount);
    if (confirmBtn) {
        confirmBtn.disabled = !isValidNow;
        confirmBtn.classList.toggle("opacity-50", !isValidNow);
        confirmBtn.classList.toggle("pointer-events-none", !isValidNow);
        confirmBtn.innerText = isValidNow
            ? `✔ Xác nhận dùng ${st.comboCount} lá này`
            : `Chọn đủ ${st.comboCount} lá (${selectedKeys.length}/${st.comboCount})`;
    }
}

function confirmCatComboCardSelection() {
    const st = activeCatPickerState;
    if (!st) return;

    const selectedCardKeys = st.selectedHandIndices
        .map(hIdx => st.catEntries.find(e => e.handIndex === hIdx)?.cardKey)
        .filter(Boolean);

    if (!validateSelectedCatComboKeys(selectedCardKeys, st.comboCount)) {
        showGameNotice("Tổ hợp lá Mèo bạn chọn chưa hợp lệ!");
        return;
    }

    const comboCount = st.comboCount;
    const primaryRegular = selectedCardKeys.find(k => CARD_INFO[k] && !CARD_INFO[k].isWildCat);
    const displayCardKey = primaryRegular || selectedCardKeys[0] || st.originCardKey;
    const displayName = (CARD_INFO[displayCardKey]?.vnName || displayCardKey);

    closeCatComboCardPickerModal();

    if (comboCount === 2) {
        openTargetUI(`🔥 Đánh Đôi ${displayName} (Chọn mục tiêu):`, (targetId) => {
            sendLockedPlay({
                cmd: "PLAY",
                playerId: myPlayerId,
                cardKey: displayCardKey,
                comboCount: 2,
                selectedCardKeys,
                targetId,
                demandedCardKey: null
            });
        }, true);
    } else if (comboCount === 3) {
        openTargetUI(`👑 Đánh Bộ Ba ${displayName} (Chọn mục tiêu):`, (targetId) => {
            openDemandCardPickerModal(displayCardKey, targetId, selectedCardKeys);
        }, true);
    } else if (comboCount === 5) {
        sendLockedPlay({
            cmd: "PLAY",
            playerId: myPlayerId,
            cardKey: displayCardKey,
            comboCount: 5,
            selectedCardKeys,
            targetId: null,
            demandedCardKey: null
        });
    }
}

let pendingTripleSelectedKeys = null;

function openDemandCardPickerModal(cardKey, targetId, selectedCardKeys = null) {
    const targetPlayer = getPlayerById(targetId);
    if (!targetPlayer) return;
    pendingTripleSelectedKeys = Array.isArray(selectedCardKeys) ? selectedCardKeys.slice() : null;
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
            <button type="button" onclick="confirmTripleDemand('${cardKey}', ${targetId}, '${dKey}')" class="${info.bg} hover:brightness-110 py-2.5 px-3 rounded-lg font-black text-xs text-white border-2 border-[#1b140f] shadow-[0_3px_0_#1b140f] flex items-center gap-2 text-left transition active:translate-y-0.5">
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
    const chosenKeys = Array.isArray(pendingTripleSelectedKeys) ? pendingTripleSelectedKeys.slice() : null;
    pendingTripleSelectedKeys = null;
    sendLockedPlay({
        cmd: "PLAY",
        playerId: myPlayerId,
        cardKey,
        comboCount: 3,
        selectedCardKeys: chosenKeys,
        targetId,
        demandedCardKey
    });
}

function closeComboModal() {
    const modal = document.getElementById("combo-modal");
    if (modal) modal.classList.replace("flex", "hidden");
    pendingTripleSelectedKeys = null;
}

function closeTargetModal() {
    const modal = document.getElementById("target-modal");
    if (modal) modal.classList.replace("flex", "hidden");
    pendingTripleSelectedKeys = null;
}

function getOrderedAliveTurnRing() {
    const aliveRing = [];
    const turnDistMap = new Map();
    if (!G || !Array.isArray(G.players) || G.players.length === 0) {
        return { aliveRing, turnDistMap };
    }
    const total = G.players.length;
    const stepDir = G.direction === -1 ? -1 : 1;
    let curIdx = G.players.findIndex(p => p.id === G.currentTurn);
    if (curIdx < 0) curIdx = 0;
    for (let k = 0; k < total; k++) {
        const candidate = G.players[(curIdx + k * stepDir + total) % total];
        if (candidate && (candidate.alive || candidate.id === G.currentTurn)) {
            if (!turnDistMap.has(candidate.id)) {
                turnDistMap.set(candidate.id, aliveRing.length);
                aliveRing.push(candidate);
            }
        }
    }
    return { aliveRing, turnDistMap };
}

function setRosterFilter(filterKey) {
    currentRosterFilter = filterKey || "order";
    document.querySelectorAll("#roster-filter-bar .roster-filter-btn").forEach(btn => {
        btn.classList.toggle("is-active", btn.dataset.rosterFilter === currentRosterFilter);
    });
    renderPlayersRosterList();
}

function canSpectatePlayerPov() {
    return Boolean(G && G.isTournament && G.tournamentSpectating && G.tournamentTable && G.tournamentTable.spectatorsSeeHands);
}

function toggleSpectatePov(playerId) {
    if (!canSpectatePlayerPov()) return;
    const pid = Number(playerId);
    if (Number.isNaN(pid)) return;
    spectatePovPlayerId = (spectatePovPlayerId === pid) ? null : pid;
    renderUI();
    const rosterModal = document.getElementById("players-roster-modal");
    if (rosterModal && !rosterModal.classList.contains("hidden")) {
        renderPlayersRosterList();
    }
}

function exitSpectatePov() {
    if (spectatePovPlayerId === null) return;
    spectatePovPlayerId = null;
    renderUI();
    const rosterModal = document.getElementById("players-roster-modal");
    if (rosterModal && !rosterModal.classList.contains("hidden")) {
        renderPlayersRosterList();
    }
}

function applyRosterWindowGeometry(geo) {
    const win = document.getElementById("roster-modal-window");
    if (!win || !geo) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const minW = Math.min(280, vw - 12);
    const minH = Math.min(220, vh - 12);
    const w = Math.max(minW, Math.min(vw - 12, geo.w));
    const h = Math.max(minH, Math.min(vh - 12, geo.h));
    const left = Math.max(6, Math.min(vw - w - 6, geo.left));
    const top = Math.max(6, Math.min(vh - h - 6, geo.top));
    rosterWindowGeo = { left, top, w, h };
    win.style.left = `${Math.round(left)}px`;
    win.style.top = `${Math.round(top)}px`;
    win.style.width = `${Math.round(w)}px`;
    win.style.height = `${Math.round(h)}px`;
}

function clampRosterWindowToViewport() {
    const modal = document.getElementById("players-roster-modal");
    if (!modal || modal.classList.contains("hidden") || !rosterWindowGeo) return;
    applyRosterWindowGeometry(rosterWindowGeo);
}

function initRosterWindowController() {
    const win = document.getElementById("roster-modal-window");
    const header = document.getElementById("roster-modal-header");
    const handle = document.getElementById("roster-resize-handle");
    if (!win || !header || !handle || win.dataset.bound) return;
    win.dataset.bound = "1";

    let dragState = null;

    header.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if (e.target.closest("button")) return;
        const rect = win.getBoundingClientRect();
        dragState = {
            mode: "move",
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            origLeft: rect.left,
            origTop: rect.top,
            origW: rect.width,
            origH: rect.height
        };
        win.classList.add("is-dragging");
        try { header.setPointerCapture(e.pointerId); } catch (_) {}
        e.preventDefault();
    });

    handle.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const rect = win.getBoundingClientRect();
        dragState = {
            mode: "resize",
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            origLeft: rect.left,
            origTop: rect.top,
            origW: rect.width,
            origH: rect.height
        };
        try { handle.setPointerCapture(e.pointerId); } catch (_) {}
        e.preventDefault();
        e.stopPropagation();
    });

    const onPointerMove = (e) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (dragState.mode === "move") {
            applyRosterWindowGeometry({
                left: dragState.origLeft + dx,
                top: dragState.origTop + dy,
                w: dragState.origW,
                h: dragState.origH
            });
        } else {
            const minW = Math.min(280, vw - 12);
            const minH = Math.min(220, vh - 12);
            const maxW = vw - dragState.origLeft - 6;
            const maxH = vh - dragState.origTop - 6;
            const nextW = Math.max(minW, Math.min(maxW, dragState.origW + dx));
            const nextH = Math.max(minH, Math.min(maxH, dragState.origH + dy));
            applyRosterWindowGeometry({
                left: dragState.origLeft,
                top: dragState.origTop,
                w: nextW,
                h: nextH
            });
        }
    };

    const onPointerEnd = (e) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        win.classList.remove("is-dragging");
        try {
            if (header.hasPointerCapture?.(e.pointerId)) header.releasePointerCapture(e.pointerId);
            if (handle.hasPointerCapture?.(e.pointerId)) handle.releasePointerCapture(e.pointerId);
        } catch (_) {}
        dragState = null;
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
}

function getPlayerStatusDetailsList(p) {
    if (!p) return [];
    const details = [];
    if (p.id === G.currentTurn && p.alive && !G.winner) {
        details.push({
            icon: "⚡",
            title: `Đang Đi Lượt${G.turnsToTake > 1 ? ` (×${G.turnsToTake} lượt liên tiếp)` : ""}`,
            desc: G.turnsToTake > 1
                ? `Người chơi này đang phải thực hiện ${G.turnsToTake} lượt liên tiếp.`
                : "Đang tới lượt hành động của người chơi này.",
            badgeColor: "bg-[#fff2be] text-[#1b140f] border-[#1b140f]"
        });
    }
    if (p.markedCard) {
        const cardName = CARD_INFO[p.markedCard]?.vnName || p.markedCard;
        const cardIcon = CARD_INFO[p.markedCard]?.icon || "🃏";
        details.push({
            icon: "👁️",
            title: `Bị Đánh Dấu Bài: ${cardIcon} ${cardName}`,
            desc: `Lá bài "${cardName}" trên tay người chơi này đang bị lộ mặt cho toàn bộ bàn đấu nhìn thấy!`,
            badgeColor: "bg-[#fde2dc] text-[#9e2514] border-[#9e2514]"
        });
    }
    if ((p.timebombTurnsLeft || 0) > 0) {
        details.push({
            icon: "⏱️",
            title: `Bom Hẹn Giờ: Còn ${p.timebombTurnsLeft} lượt`,
            desc: `Đang giữ Bom Hẹn Giờ đếm ngược (${p.timebombTurnsLeft} lượt còn lại trước khi phát nổ).`,
            badgeColor: "bg-[#fde2dc] text-[#9e2514] border-[#9e2514]"
        });
    }
    if (G.coneHolder === p.id) {
        details.push({
            icon: "📡",
            title: "Vòng Cổ Xấu Hổ (Cone of Shame)",
            desc: `Đang đeo Vòng Cổ Xấu Hổ báo hiệu chiều vòng lượt hiện tại (${G.direction === 1 ? "Thuận chiều ↻" : "Ngược chiều ↺"}).`,
            badgeColor: "bg-[#e0f2fe] text-[#075985] border-[#075985]"
        });
    }
    if (p.hasCrown) {
        details.push({
            icon: "👑",
            title: `Tháp Quyền Lực (${p.crownStash.length} lá dự trữ)`,
            desc: `Đang đội Tháp Quyền Lực với ${p.crownStash.length} lá bài cất giấu trên đỉnh tháp để chống bị cướp bài.`,
            badgeColor: "bg-[#fff2be] text-[#92400e] border-[#92400e]"
        });
    }
    if (p.cursed) {
        details.push({
            icon: "🍑",
            title: "Mù Bài (Nguyền Rủa)",
            desc: "Toàn bộ bài trên tay đang bị úp mù! Khi đánh bài sẽ phải bốc chọn ngẫu nhiên cho đến khi rút bài hoặc giải nguyền.",
            badgeColor: "bg-[#f3e8ff] text-[#6b21a8] border-[#6b21a8]"
        });
    }
    if (p.takeThatFrom !== null && p.takeThatFrom !== undefined) {
        const sender = getPlayerById(p.takeThatFrom);
        details.push({
            icon: "🧲",
            title: "Bẫy Của Tao Nhé (Take That)",
            desc: `Đang bị gắn bẫy${sender ? ` từ ${sender.name}` : ""} — phải gánh chịu tác động tiếp theo.`,
            badgeColor: "bg-[#ffedd5] text-[#9a3412] border-[#9a3412]"
        });
    }
    if (p.barkingFaceUp) {
        details.push({
            icon: "🐶",
            title: "Đang Lộ Mèo Sủa (Barking Kitten)",
            desc: "Đang có lá Mèo Sủa đặt ngửa mặt trước mặt, có thể bị kích hoạt bất cứ lúc nào.",
            badgeColor: "bg-[#fef3c7] text-[#92400e] border-[#92400e]"
        });
    }
    if (Array.isArray(p.annoyedLocks) && p.annoyedLocks.length > 0) {
        details.push({
            icon: "🔒",
            title: `Bài Bị Khóa (${p.annoyedLocks.length} lá)`,
            desc: `Đang có ${p.annoyedLocks.length} lá bài trên tay bị khóa tạm thời không thể sử dụng.`,
            badgeColor: "bg-[#fce7f3] text-[#9d174d] border-[#9d174d]"
        });
    }
    if (G.antiShuffleBanForPlayerId === p.id) {
        details.push({
            icon: "🚫🔀",
            title: "Cấm Xào Bài Lượt Này",
            desc: "Không được phép sử dụng các lá bài có hiệu ứng Xào Bài trong lượt hiện tại.",
            badgeColor: "bg-[#fde2dc] text-[#9e2514] border-[#9e2514]"
        });
    }
    if (p.disconnected && !p.tempBotTakeover && p.alive) {
        details.push({
            icon: "🔌",
            title: "Đang Mất Kết Nối",
            desc: "Người chơi này tạm thời mất kết nối mạng.",
            badgeColor: "bg-[#e5e7eb] text-[#374151] border-[#374151]"
        });
    }
    if (p.tempBotTakeover && p.alive) {
        details.push({
            icon: "🤖",
            title: "Bot AI Đang Đánh Thay",
            desc: "Bot AI đang tạm thời điều khiển lượt đi trong lúc người chơi kết nối lại.",
            badgeColor: "bg-[#ede9fe] text-[#5b21b6] border-[#5b21b6]"
        });
    }
    return details;
}

function closePlayerStatusInspectPopover() {
    const pop = document.getElementById("player-status-inspect-popover");
    if (pop) pop.remove();
}
window.closePlayerStatusInspectPopover = closePlayerStatusInspectPopover;

function showPlayerStatusInspectPopover(pid, anchorEl) {
    const p = getPlayerById(pid);
    if (!p) return;

    const existing = document.getElementById("player-status-inspect-popover");
    if (existing && Number(existing.dataset.playerId) === pid) {
        existing.remove();
        return;
    }
    if (existing) existing.remove();

    const details = getPlayerStatusDetailsList(p);
    const povAllowed = canSpectatePlayerPov();
    const isPovSel = povAllowed && spectatePovPlayerId === pid;
    const isMe = p.id === myPlayerId;
    const seatNum = Math.max(1, G.players.findIndex(x => x.id === p.id) + 1);

    const pop = document.createElement("div");
    pop.id = "player-status-inspect-popover";
    pop.dataset.playerId = String(pid);
    pop.className = "fixed z-[240] w-[320px] max-w-[92vw] flat-modal-2d p-3 flex flex-col gap-2.5 shadow-[0_6px_0_#1b140f] pointer-events-auto";

    const statusRowsHtml = details.length > 0
        ? details.map(d => `
            <div class="rounded-lg border-2 ${d.badgeColor} p-2 flex items-start gap-2">
                <span class="text-lg leading-none shrink-0 mt-0.5">${d.icon}</span>
                <div class="min-w-0 flex-1">
                    <div class="font-display text-xs font-extrabold leading-snug">${escapeChatHtml(d.title)}</div>
                    <div class="text-[11px] font-semibold opacity-90 leading-snug mt-0.5">${escapeChatHtml(d.desc)}</div>
                </div>
            </div>
        `).join("")
        : `<div class="rounded-lg border-2 border-[#1b140f]/20 bg-[#fffaf0] p-2.5 text-xs font-bold text-[#5a422b] text-center">✨ Hiện không có hiệu ứng bất lợi hay bùa chú nào.</div>`;

    pop.innerHTML = `
        <div class="flex items-center justify-between gap-2 border-b-2 border-[#1b140f]/15 pb-1.5">
            <div class="flex items-center gap-2 min-w-0">
                <span class="text-2xl leading-none shrink-0">${p.avatar || "😺"}</span>
                <div class="min-w-0">
                    <div class="font-display text-sm font-extrabold text-[#1b140f] truncate">
                        ${isMe ? "Bạn" : escapeChatHtml(p.name)} <span class="font-mono text-xs text-[#6b4f35]">#${seatNum}</span>
                    </div>
                    <div class="text-[11px] font-bold ${p.alive ? 'text-[#2f6e30]' : 'text-[#9e2514]'}">
                        ${p.alive ? `🃏 Đang cầm ${p.hand.length} lá bài` : "💀 Đã bị loại"}
                    </div>
                </div>
            </div>
            <button type="button" onclick="closePlayerStatusInspectPopover()" class="btn-2d-mini shrink-0">✕</button>
        </div>
        <div class="flex flex-col gap-1.5 max-h-[48dvh] overflow-y-auto casino-scroll pr-0.5">
            ${statusRowsHtml}
        </div>
        ${povAllowed ? `
            <button type="button" onclick="toggleSpectatePov(${p.id}); closePlayerStatusInspectPopover();" class="btn-2d ${isPovSel ? 'btn-2d-crimson' : 'btn-2d-gold'} w-full py-1.5 text-xs font-extrabold">
                ${isPovSel ? '👁️ Tắt xem bài người này (POV)' : '👁️ Xem bài trên tay người này (POV)'}
            </button>
        ` : ""}
    `;

    document.body.appendChild(pop);

    // Position right below the clicked avatar medallion, clamped inside viewport
    const rect = anchorEl ? anchorEl.getBoundingClientRect() : { left: window.innerWidth / 2 - 40, bottom: 110, width: 80 };
    const popRect = pop.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = rect.left + rect.width / 2 - popRect.width / 2;
    left = Math.max(8, Math.min(vw - popRect.width - 8, left));
    let top = rect.bottom + 8;
    if (top + popRect.height > vh - 10) {
        top = Math.max(54, vh - popRect.height - 10);
    }
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
}

function initSpectatorPovController() {
    const oppArea = document.getElementById("opponents-area");
    if (!oppArea || oppArea.dataset.povBound) return;
    oppArea.dataset.povBound = "1";
    oppArea.addEventListener("click", (e) => {
        if (e.target.closest(".turn-rail-more-btn")) return;
        const cardEl = e.target.closest(".opp-medallion[data-player-id]");
        if (!cardEl) return;
        const pid = Number(cardEl.dataset.playerId);
        if (Number.isNaN(pid)) return;
        const p = getPlayerById(pid);
        const hasStatuses = p && getPlayerStatusDetailsList(p).length > 0;
        if (canSpectatePlayerPov() && !hasStatuses) {
            toggleSpectatePov(pid);
            return;
        }
        if (canSpectatePlayerPov()) {
            toggleSpectatePov(pid);
        }
        showPlayerStatusInspectPopover(pid, cardEl);
    });

    document.addEventListener("pointerdown", (e) => {
        const pop = document.getElementById("player-status-inspect-popover");
        if (!pop) return;
        if (pop.contains(e.target)) return;
        if (e.target.closest && e.target.closest(".opp-medallion[data-player-id]")) return;
        pop.remove();
    });
}

function openPlayersRosterModal() {
    const modal = document.getElementById("players-roster-modal");
    const search = document.getElementById("roster-search-input");
    if (search) search.value = "";
    setRosterFilter("order");
    if (modal) modal.classList.remove("hidden");
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!rosterWindowGeo) {
        const w = Math.min(700, vw - 24);
        const h = Math.min(480, vh - 48);
        rosterWindowGeo = {
            left: Math.max(6, (vw - w) / 2),
            top: Math.max(6, (vh - h) / 2),
            w,
            h
        };
    }
    applyRosterWindowGeometry(rosterWindowGeo);
}

function closePlayersRosterModal() {
    const modal = document.getElementById("players-roster-modal");
    if (modal) modal.classList.add("hidden");
}

function renderPlayersRosterList() {
    const grid = document.getElementById("roster-modal-grid");
    const titleEl = document.getElementById("roster-modal-title");
    const subtitleEl = document.getElementById("roster-modal-subtitle");
    if (!grid || !G || !Array.isArray(G.players)) return;

    const { turnDistMap } = getOrderedAliveTurnRing();
    const aliveCount = G.players.filter(p => p.alive).length;
    const povAllowed = canSpectatePlayerPov();

    if (titleEl) titleEl.innerText = `👥 Vòng lượt (${aliveCount}/${G.players.length})`;
    if (subtitleEl) {
        const dirText = G.direction === 1 ? "↻ Thuận chiều" : "↺ Ngược chiều";
        subtitleEl.innerText = dirText;
    }

    const q = (document.getElementById("roster-search-input")?.value || "").trim().toLowerCase();
    let list = G.players.slice();
    if (currentRosterFilter === "alive") {
        list = list.filter(p => p.alive);
    } else if (currentRosterFilter === "alerts") {
        list = list.filter(p => p.alive && (
            (p.timebombTurnsLeft || 0) > 0 ||
            p.takeThatFrom !== null ||
            p.hasCrown ||
            p.cursed ||
            p.barkingFaceUp ||
            (Array.isArray(p.annoyedLocks) && p.annoyedLocks.length > 0) ||
            p.disconnected ||
            p.tempBotTakeover ||
            G.coneHolder === p.id ||
            G.antiShuffleBanForPlayerId === p.id
        ));
    }
    if (q) {
        list = list.filter(p => String(p.name || "").toLowerCase().includes(q));
    }

    // Sort in exact upcoming turn order: ĐANG ĐI -> Kế tiếp -> +2 -> +3... then eliminated players
    const sorted = list.sort((a, b) => {
        const da = turnDistMap.has(a.id) ? turnDistMap.get(a.id) : 999999;
        const db = turnDistMap.has(b.id) ? turnDistMap.get(b.id) : 999999;
        if (da !== db) return da - db;
        return a.id - b.id;
    });

    if (sorted.length === 0) {
        grid.innerHTML = `<div class="col-span-full text-center text-sm font-bold text-[#6b4f35] py-6">Không tìm thấy người chơi!</div>`;
        return;
    }

    grid.innerHTML = sorted.map(p => {
        const isCurrent = p.id === G.currentTurn;
        const isMe = p.id === myPlayerId;
        const isPovSel = povAllowed && p.id === spectatePovPlayerId;
        const dist = turnDistMap.has(p.id) ? turnDistMap.get(p.id) : -1;
        const seatNum = G.players.findIndex(x => x.id === p.id) + 1;
        const flags = [];
        if (p.disconnected && !p.tempBotTakeover && p.alive) flags.push("🔌 Mất mạng");
        if (p.tempBotTakeover && p.alive) flags.push("🤖 Bot hộ");
        if (G.coneHolder === p.id) flags.push("📡 Vòng cổ");
        if (p.hasCrown) flags.push(`👑${p.crownStash.length}`);
        if (p.cursed) flags.push("🍑 Mù");
        if (p.takeThatFrom !== null) flags.push("🧲 Bẫy");
        if (p.barkingFaceUp) flags.push("🐶 Sủa");
        if ((p.timebombTurnsLeft || 0) > 0) flags.push(`⏱️${p.timebombTurnsLeft}`);
        if (Array.isArray(p.annoyedLocks) && p.annoyedLocks.length > 0) flags.push(`🔒${p.annoyedLocks.length}`);

        let turnLabel = "💀 Đã nổ";
        let turnTagColor = "text-[#9ca3af]";
        if (isCurrent) {
            turnLabel = `⚡ ĐANG ĐI${G.turnsToTake > 1 ? ` ×${G.turnsToTake}` : ""}`;
            turnTagColor = "text-[#c93e31]";
        } else if (dist === 1) {
            turnLabel = "Kế tiếp (+1)";
            turnTagColor = "text-[#9a4d00]";
        } else if (dist > 1) {
            turnLabel = `+${dist} lượt`;
            turnTagColor = isMe ? "text-[#216625]" : "text-[#6b4f35]";
        }

        const rowHighlight = isCurrent
            ? "is-self"
            : (isMe && p.alive ? "border-[#2f6e30] bg-[#ecfae9]" : "");

        const isRowSpeaking = Boolean(typeof VoiceChat !== "undefined" && typeof VoiceChat.isSpeaking === "function" && VoiceChat.isSpeaking(p));

        return `
            <div data-roster-player-id="${p.id}" ${povAllowed ? `onclick="toggleSpectatePov(${p.id})"` : ""} class="lobby-seat-compact-row ${rowHighlight} ${povAllowed ? 'is-pov-clickable' : ''} ${isPovSel ? 'is-pov-selected' : ''} ${isRowSpeaking ? 'is-voice-speaking' : ''} ${!p.alive ? 'opacity-55 grayscale' : ''}">
                <div class="flex items-center gap-2 min-w-0 flex-1">
                    <span class="text-lg leading-none shrink-0">${p.avatar || "😺"}</span>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-1.5 min-w-0">
                            <span class="roster-turn-tag ${turnTagColor} shrink-0 tabular-nums">${turnLabel}</span>
                            <span class="text-[10px] font-mono text-[#6b4f35]/70 shrink-0 tabular-nums">#${seatNum}</span>
                            <span class="roster-voice-dot" title="Đang nói">🎙️</span>
                        </div>
                        <div class="text-xs font-extrabold text-[#1b140f] truncate">${escapeChatHtml(p.name)}${isMe ? ' <span class="text-[#216625]">(Bạn)</span>' : ''}${isPovSel ? ' <span class="text-[#0284c7]">👁️</span>' : ''}</div>
                        ${flags.length > 0 ? `<div class="text-[10px] font-bold text-[#6b4f35] truncate">${flags.join(' · ')}</div>` : ''}
                    </div>
                </div>
                <span class="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md border-2 border-[#1b140f] shrink-0 tabular-nums ${p.alive ? 'bg-[#f7d88b] text-[#1b140f]' : 'bg-[#c93e31] text-[#fffaf0]'}">
                    ${p.alive ? `${p.hand.length} lá` : 'NỔ'}
                </span>
            </div>
        `;
    }).join("");
}

function renderFilteredTargetButtons(list, cb, isDeadList = false) {
    const area = document.getElementById("target-buttons");
    if (!area) return;
    const searchEl = document.getElementById("target-search-input");
    const q = (searchEl && !searchEl.classList.contains("hidden") ? searchEl.value : "").trim().toLowerCase();
    const filtered = q
        ? list.filter(t => String(t.name || "").toLowerCase().includes(q))
        : list;

    area.innerHTML = "";
    if (filtered.length === 0) {
        area.innerHTML = `<div class="text-xs font-bold text-[#6b4f35] py-4">Không tìm thấy mục tiêu khớp "${escapeChatHtml(q)}"</div>`;
        return;
    }
    const maxShow = 60;
    const slice = filtered.slice(0, maxShow);
    slice.forEach(t => {
        const btn = document.createElement("button");
        btn.className = isDeadList
            ? "tavern-btn tavern-btn-green py-2 px-3.5 text-sm justify-between gap-2.5"
            : "tavern-btn tavern-btn-parchment py-2 px-3.5 text-sm justify-between gap-2.5";
        btn.innerHTML = isDeadList
            ? `<span class="truncate">💀 ${escapeChatHtml(t.name)}</span> <span class="font-mono bg-[#fbf7ef] text-[#1a120d] px-2.5 py-0.5 rounded-full border-2 border-[#1a120d] text-xs shrink-0">${t.hand.length} lá</span>`
            : `<span class="truncate">${t.avatar} ${escapeChatHtml(t.name)}</span> <span class="font-mono bg-[#f2b838] text-[#1a120d] px-2.5 py-0.5 rounded-full border-2 border-[#1a120d] text-xs shrink-0">${t.hand.length} lá</span>`;
        btn.onclick = () => {
            document.getElementById("target-modal").classList.replace("flex", "hidden");
            cb(t.id);
        };
        area.appendChild(btn);
    });
    if (filtered.length > maxShow) {
        const note = document.createElement("div");
        note.className = "w-full text-center text-xs font-bold text-[#6b4f35] pt-1";
        note.innerText = `Đang hiện ${maxShow}/${filtered.length} người — gõ tên vào ô tìm kiếm phía trên để lọc nhanh!`;
        area.appendChild(note);
    }
}

function openTargetUI(title, cb, requireNonEmptyHand = false) {
    const targets = G.players.filter(x => {
        if (!x.alive || x.id === myPlayerId) return false;
        if (!requireNonEmptyHand || (G.gameMode === "coop" && x.isBoss)) return true;
        return x.hand.length > 0 || (x.hasCrown && x.crownStash.length > 0);
    });
    if (targets.length === 0) {
        showGameNotice("Các đối thủ còn sống hiện đều đã hết bài trên tay!");
        return;
    }
    document.getElementById("target-title").innerText = title;
    const searchEl = document.getElementById("target-search-input");
    if (searchEl) {
        searchEl.value = "";
        searchEl.classList.toggle("hidden", targets.length <= 10);
        searchEl.oninput = () => renderFilteredTargetButtons(targets, cb, false);
    }
    renderFilteredTargetButtons(targets, cb, false);
    document.getElementById("target-modal").classList.replace("hidden", "flex");
}

function openDeadTargetUI(title, cb) {
    const deadTargets = G.players.filter(x => !x.alive);
    if (deadTargets.length === 0) return;
    document.getElementById("target-title").innerText = title;
    const searchEl = document.getElementById("target-search-input");
    if (searchEl) {
        searchEl.value = "";
        searchEl.classList.toggle("hidden", deadTargets.length <= 10);
        searchEl.oninput = () => renderFilteredTargetButtons(deadTargets, cb, true);
    }
    renderFilteredTargetButtons(deadTargets, cb, true);
    document.getElementById("target-modal").classList.replace("hidden", "flex");
}

function sendDrawCard() {
    if (G && G.paused && G.paused.active) {
        showGameNotice("⏸️ Trận đấu đang tạm dừng!", 2200);
        return;
    }
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 300;
    if (typeof SoundFX !== "undefined" && typeof SoundFX.cardSnap === "function") SoundFX.cardSnap();
    sendCommand({ cmd: "DRAW", playerId: myPlayerId, fromBottom: false });
}
function clickNope() {
    if (G && G.paused && G.paused.active) {
        showGameNotice("⏸️ Trận đấu đang tạm dừng!", 2200);
        return;
    }
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 260;
    if (typeof SoundFX !== "undefined" && typeof SoundFX.cardSnap === "function") SoundFX.cardSnap();
    sendCommand({ cmd: "NOPE", playerId: myPlayerId });
}
function skipNopeWait() {
    if (G && G.paused && G.paused.active) return;
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 240;
    sendCommand({ cmd: "SKIP_NOPE_WAIT", playerId: myPlayerId });
}
function sendInsertCard(pos) {
    if (G && G.paused && G.paused.active) return;
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 320;
    document.getElementById("bomb-modal").classList.replace("flex", "hidden");
    sendCommand({ cmd: "INSERT_CARD", playerId: myPlayerId, pos });
}

function openCoopSupportModal() {
    if (G.gameMode !== "coop" || !G.coop || G.coop.supportCooldown > 0 || G.currentTurn === 99) return;
    const me = getPlayerById(myPlayerId);
    const ally = G.players.find(x => !x.isBoss && x.alive && x.id !== myPlayerId);
    if (!me || !me.alive || !ally || me.hand.length === 0) return;

    const modal = document.getElementById("coop-support-modal");
    const desc = document.getElementById("coop-support-desc");
    const cardsArea = document.getElementById("coop-support-cards");
    if (!modal || !cardsArea) return;

    if (desc) {
        const hasFastPass = (typeof teamHasAugment === "function" && teamHasAugment("AUG_2_FAST_PASS"));
        desc.innerText = `Chọn 1 lá bài trên tay bạn để bắn thẳng sang hỗ trợ ${ally.name} (Hồi chiêu ${hasFastPass ? 1 : 2} lượt):`;
    }
    const overlap = calcDynamicScreenFitOverlap(me.hand.length, 130, Math.min(window.innerWidth - 120, 820));
    cardsArea.innerHTML = me.hand.map((cKey, idx) => {
        const style = `--overlap: ${overlap}px; z-index: ${idx + 10};`;
        return createCardHTML(cKey, `sendCoopSupportCard(${idx})`, 0, false, me.cursed, style, idx, false, `data-card-key="${cKey}" data-blind="${me.cursed ? 1 : 0}"`);
    }).join("");
    modal.classList.replace("hidden", "flex");
}

function closeCoopSupportModal() {
    const modal = document.getElementById("coop-support-modal");
    if (modal) modal.classList.replace("flex", "hidden");
}

function sendCoopSupportCard(cardIndex) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 320;
    closeCoopSupportModal();
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "SUPPORT_TRANSFER", senderId: myPlayerId, cardIndex });
}

function sendCoopEmergencyRescue() {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 320;
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "COOP_RESCUE_DEFUSE", saverId: myPlayerId });
}

function sendTeamPing(pingType) {
    if (G.gameMode !== "coop" || !G.coop || G.winner) return;
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 260;
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(2);
    sendCommand({ cmd: "TEAM_PING", senderId: myPlayerId, pingType });
}

function pickAugmentCard(augId) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 300;
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(3);
    sendCommand({ cmd: "PICK_AUGMENT", playerId: myPlayerId, augId });
}

function pickTeamArmoryGift(giftId) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 300;
    if (typeof SoundFX !== "undefined" && typeof SoundFX.chestFanfare === "function") SoundFX.chestFanfare();
    sendCommand({ cmd: "PICK_ARMORY_GIFT", playerId: myPlayerId, giftId });
}

function sendCoopTwinStrike() {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 300;
    if (typeof SoundFX !== "undefined" && typeof SoundFX.lightningStrike === "function") SoundFX.lightningStrike();
    sendCommand({ cmd: "COOP_TWIN_STRIKE", playerId: myPlayerId });
}

function sendCoopCosmicReversal() {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 300;
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(4);
    sendCommand({ cmd: "COOP_COSMIC_REVERSAL", playerId: myPlayerId });
}

function sendCommand(cmdObj) {
    if (window.TournamentClient && window.TournamentClient.isActive() && !window.TournamentClient.isInWarmup()) {
        window.TournamentClient.sendTableCommand(cmdObj);
        return;
    }
    if (isHost) {
        handleClientCommand(cmdObj);
    } else {
        const tagged = Object.assign({}, cmdObj, {
            _cmdId: `${myClientToken}-${++outboundCmdSeq}`
        });
        conn.send(tagged);
    }
}

// ==================== XỬ LÝ KHI NGƯỜI CHƠI CHỌN XONG BÀI NỘP (DỌN RÁC / GÓP GẠO / CÚNG CÔ HỒN / ĐÀO MỘ) ====================
function finalizeMassContributeIfComplete() {
    const mc = G.waitingMassContribute;
    if (!mc || mc.pendingPlayerIds.length > 0) {
        syncState();
        return;
    }

    G.waitingMassContribute = null;
    const actor = getPlayerById(mc.actorId);
    const hasScrapRecycle = (G.gameMode === "coop" && typeof teamHasAugment === "function" && teamHasAugment("AUG_3_TEAM_RECYCLE"));

    if (mc.mode === "GARBAGE_COLLECTION") {
        mc.collectedCards.forEach(item => {
            if (hasScrapRecycle && (item.playerId === 0 || item.playerId === 1)) {
                const otherAlly = G.players.find(x => !x.isBoss && x.alive && x.id !== item.playerId);
                if (otherAlly) {
                    otherAlly.hand.push(item.card);
                    handleStolenBombIntoHand(otherAlly, item.card, false);
                    return;
                }
            }
            hostDeck.push(item.card);
        });
        shuffleDrawDeck();
        G.centerLog = hasScrapRecycle
            ? `♻️🗑️ <b>TÁI CHẾ ĐỒNG ĐỘI!</b> <b>${actor.name}</b> dùng <b>Thu Gom Rác</b>: Bài của P1 & P2 bay thẳng sang tay nhau thay vì vào bộ bài!`
            : `🗑️ <b>${actor.name}</b> dùng <b>Thu Gom Rác</b>: Tất cả mọi người đã tự chọn 1 lá bài bỏ vào chồng bài và xào tung lên!`;
    } else if (mc.mode === "GRAVE_ROBBER") {
        mc.collectedCards.forEach(item => hostDeck.push(item.card));
        shuffleDrawDeck();
        G.centerLog = `🪦 <b>${actor.name}</b> dùng <b>Kẻ Đào Mộ</b>: Những người đã chết đã nộp bài vào chồng bài và xào tung lên!`;
    } else if (mc.mode === "POTLUCK") {
        // Sắp xếp các lá bài theo đúng thứ tự vòng đánh từ người đánh trở đi rồi đặt úp lên đỉnh bộ bài!
        let lastDeckPlacerId = null;
        let lastDeckPlacedCard = null;
        mc.orderPlayerIds.forEach(pid => {
            const found = mc.collectedCards.find(x => x.playerId === pid);
            if (!found) return;
            if (hasScrapRecycle && (pid === 0 || pid === 1)) {
                const otherAlly = G.players.find(x => !x.isBoss && x.alive && x.id !== pid);
                if (otherAlly) {
                    otherAlly.hand.push(found.card);
                    handleStolenBombIntoHand(otherAlly, found.card, false);
                    return;
                }
            }
            hostDeck.push(found.card);
            lastDeckPlacerId = pid;
            lastDeckPlacedCard = found.card;
        });
        // Các lá Góp Gạo đặt ÚP bí mật -> xóa trí nhớ đỉnh bài của mọi bot, CHỈ người đặt lá trên cùng biết lá của chính mình!
        if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
        const lastPlacer = (lastDeckPlacerId !== null) ? getPlayerById(lastDeckPlacerId) : null;
        if (lastPlacer && lastPlacer.isBot && lastDeckPlacedCard && typeof setBotPrivateTopMemory === "function") {
            const topIsBomb = isBombLikeKey(lastDeckPlacedCard);
            setBotPrivateTopMemory(lastPlacer.id, [lastDeckPlacedCard], topIsBomb, topIsBomb ? 0 : 1);
        }
        G.centerLog = hasScrapRecycle
            ? `♻️🍲 <b>TÁI CHẾ ĐỒNG ĐỘI!</b> <b>${actor.name}</b> dùng <b>Góp Gạo</b>: Bài của đồng đội bay sang tay nhau, chỉ bài của Boss bị đặt lên ĐỈNH!`
            : `🍲 <b>${actor.name}</b> dùng <b>Góp Gạo</b>: Mỗi người đã tự chọn 1 lá bài đặt lên thẳng ĐỈNH bộ bài!`;
    } else if (mc.mode === "FEED_DEAD") {
        const deadReceiver = getPlayerById(mc.targetId);
        if (deadReceiver) {
            mc.collectedCards.forEach(item => deadReceiver.hand.push(item.card));
            G.centerLog = `✋ <b>${actor.name}</b> dùng <b>Cúng Cô Hồn</b>: Tất cả người đang sống đã chọn 1 lá bài cống nạp cho <b>${deadReceiver.name}</b>!`;
        }
    }

    syncState();
    const curP = getPlayerById(G.currentTurn);
    if (curP && curP.isBot && !G.waitingInsert) {
        scheduleBotTurn(2800);
    }
}

function recordVictimCardLossAlert(victim, thief, cardKey, methodLabel = "Bị cướp bài") {
    if (!victim || victim.isBot || !cardKey) return;
    if (!Array.isArray(G.victimAlerts)) G.victimAlerts = [];
    G.victimAlerts.push({
        id: nextId(),
        victimId: victim.id,
        thiefId: thief ? thief.id : null,
        thiefName: thief ? thief.name : "Đối thủ",
        cardKey: cardKey,
        methodLabel: methodLabel
    });
    if (G.victimAlerts.length > 20) {
        G.victimAlerts.shift();
    }
}

function applySharedFutureToNextPlayer(actor, topToBottomCards) {
    const cards = Array.isArray(topToBottomCards) ? topToBottomCards.slice(0, 3) : [];
    const nextIdVal = getNextAlivePlayerId(G.currentTurn);
    const nextP = getPlayerById(nextIdVal);
    G.sharedFutureView = {
        id: nextId(),
        fromId: actor ? actor.id : 0,
        fromName: actor ? actor.name : "Người chơi",
        targetId: nextIdVal,
        targetName: nextP ? nextP.name : "Người kế tiếp",
        cards: cards
    };

    if (nextP && nextP.isBot && typeof setBotPrivateTopMemory === "function") {
        const firstCard = cards[0];
        const firstIsBomb = !!(firstCard && (firstCard.includes("BOMB") || firstCard === "DEVILCAT" || firstCard.includes("IMPLODING_BOMB") || firstCard === "TIMEBOMB_KITTEN"));
        setBotPrivateTopMemory(nextP.id, cards, firstIsBomb, firstIsBomb ? 0 : cards.length);
    }

    G.centerLog = `👀 <b>${actor ? actor.name : "Người chơi"}</b> đã dùng <b>Chia Sẻ Tương Lai</b> sắp xếp 3 lá đầu và chia sẻ bí mật cho <b>${nextP ? nextP.name : "người kế tiếp"}</b> xem!`;
}

// ==================== XỬ LÝ LỆNH TRÊN HOST ====================
const ALLOWED_GODCAT_MORPH_KEYS = new Set([
    "SUPER_SKIP", "TRIPLE_SLAP", "TARGET_ATTACK", "ATTACK", "SLAP_1X",
    "SEARCH", "SEE_5X", "ALTER_5X", "CREEPY_PEEKY", "STEAL_A_CARD",
    "ANNOY", "FLIP_FLOP", "FAVOR", "SHUFFLE", "DRAW_BOTTOM", "REVERSE", "DIG_DEEPER", "CATOMIC_BOMB"
]);

function handleClientCommand(data) {
    if (!data || !data.cmd) return;

    // Defense-in-depth identity verification for remote online commands stamped by server
    if (data._verifiedToken && data._verifiedToken !== myClientToken && Array.isArray(G.players) && G.players.length > 0) {
        const verifiedOwner = G.players.find(p => p && p.clientToken === data._verifiedToken);
        if (!verifiedOwner) return;
        const ownerId = Number(verifiedOwner.id);
        const actorFields = ["playerId", "senderId", "stealerId", "saverId"];
        for (let i = 0; i < actorFields.length; i++) {
            const f = actorFields[i];
            if (data[f] !== undefined && data[f] !== null && Number(data[f]) !== ownerId) return;
        }
        if (data.cmd === "FAVOR_GIVE") {
            if (data.victimId !== undefined && data.victimId !== null && Number(data.victimId) !== ownerId) return;
            data.victimId = ownerId;
        } else if (data.cmd === "STEAL_PICK") {
            data.stealerId = ownerId;
        } else if (data.cmd === "COOP_RESCUE_DEFUSE") {
            data.saverId = ownerId;
        } else if (data.cmd === "TEAM_PING" || data.cmd === "SUPPORT_TRANSFER") {
            data.senderId = ownerId;
        } else {
            data.playerId = ownerId;
        }
        if (data.cmd === "RESTART") return;
    }

    if (data.cmd === "RESTART") {
        G.centerLog = "🔄 Đã xào lại bộ bài và chia ván mới! Chiến thôi!";
        initGameHost();
        return;
    }

    if (data.cmd === "ACK_SHARE_FUTURE") {
        if (G.sharedFutureView && !G.sharedFutureView.broadcastAll && G.sharedFutureView.targetId === data.playerId && (!data.shareId || data.shareId === G.sharedFutureView.id)) {
            G.sharedFutureView = null;
            syncState();
        }
        return;
    }

    if (data.cmd === "ACK_PRIVATE_PEEK") {
        const pv = G.privatePeekView;
        if (pv && (!data.peekId || data.peekId === pv.id)) {
            if (Array.isArray(pv.viewerIds)) {
                pv.viewerIds = pv.viewerIds.filter(id => id !== data.playerId);
                if (pv.viewerIds.length === 0) G.privatePeekView = null;
                syncState();
            } else if (pv.viewerId === data.playerId) {
                G.privatePeekView = null;
                syncState();
            }
        }
        return;
    }

    // Chặn mọi thao tác bàn đấu khi trận đấu đang tạm dừng!
    if (G.paused && G.paused.active) return;

    if (data.cmd === "FORCE_RESOLVE_NOPE") {
        if (!G.pendingNope) {
            // Re-sync latest state to clear any stale client UI
            syncState();
            return;
        }
        const nowMs = Date.now();
        const animMatches = (!data.animId || Number(data.animId) === Number(G.pendingNope.animId));
        const expired = (typeof G.pendingNope.expiresAt === "number" && nowMs >= G.pendingNope.expiresAt - 250);
        if (animMatches && (data.fromWatchdog || expired || !nopeInterval || !pendingActionData)) {
            if (nopeInterval) {
                clearInterval(nopeInterval);
                nopeInterval = null;
            }
            resolvePendingAction();
        } else {
            // Still ticking legitimately — broadcast fresh remainingMs so lagged client stays in sync
            if (typeof G.pendingNope.expiresAt === "number") {
                G.pendingNope.remainingMs = Math.max(0, G.pendingNope.expiresAt - nowMs);
            }
            syncState();
        }
        return;
    }

    if (data.cmd === "SKIP_NOPE_WAIT") {
        if (!G.pendingNope) return;
        if (!nopeInterval) startNopeIntervalLoop();

        if (!G.pendingNope.botCheckedNope) {
            const botActed = runBotNopeCheck();
            if (botActed) {
                syncState();
                return;
            }
        }

        const voterId = (data.playerId !== undefined) ? Number(data.playerId) : 0;
        const eligibleIds = getEligibleSkipNopeHumanIds(G.pendingNope.actorId);
        G.pendingNope.eligibleSkipIds = eligibleIds;

        if (eligibleIds.includes(voterId)) {
            skipNopeVotes.add(voterId);
        }
        G.pendingNope.skipVoters = Array.from(skipNopeVotes);

        if (eligibleIds.length === 0 || eligibleIds.every(id => skipNopeVotes.has(id))) {
            if (nopeInterval) {
                clearInterval(nopeInterval);
                nopeInterval = null;
            }
            resolvePendingAction();
        } else {
            syncState();
        }
        return;
    }

    // CO-OP RADIO PING CHIẾN THUẬT & BOT ĐỒNG ĐỘI PHẢN HỒI
    if (data.cmd === "TEAM_PING") {
        if (G.gameMode !== "coop" || !G.coop || G.winner) return;
        const sender = getPlayerById(data.senderId);
        G.coop.pingTrigger = {
            id: nextId(),
            pingType: data.pingType,
            senderId: data.senderId,
            senderName: sender ? sender.name : "Đồng đội"
        };
        if (typeof handleWingmanBotResponse === "function") {
            handleWingmanBotResponse(data.pingType, data.senderId);
        } else {
            syncState();
        }
        return;
    }

    // PHASE 4: CHỌN LÕI CÔNG NGHỆ ĐẦU TRẬN (PICK_AUGMENT)
    if (data.cmd === "PICK_AUGMENT") {
        if (!G.waitingAugmentChoice || !G.waitingAugmentChoice.pendingIds.includes(data.playerId)) return;
        const pid = data.playerId;
        const allowed = (G.waitingAugmentChoice.optionsByPlayer && G.waitingAugmentChoice.optionsByPlayer[pid]) || [];
        const chosenId = allowed.includes(data.augId) ? data.augId : (allowed[0] || "AUG_1_TELEPATHY");
        if (pid === 0) G.teamAugments.p1 = [chosenId];
        else G.teamAugments.p2 = [chosenId];

        G.waitingAugmentChoice.pendingIds = G.waitingAugmentChoice.pendingIds.filter(id => id !== pid);
        if (G.waitingAugmentChoice.pendingIds.length === 0) {
            G.waitingAugmentChoice = null;
            applyInitialAugmentEffects();
            const p1Aug = (typeof AUGMENT_MAP !== "undefined" && G.teamAugments.p1[0]) ? AUGMENT_MAP[G.teamAugments.p1[0]] : null;
            const p2Aug = (typeof AUGMENT_MAP !== "undefined" && G.teamAugments.p2[0]) ? AUGMENT_MAP[G.teamAugments.p2[0]] : null;
            G.roguelikeFxTrigger = {
                id: nextId(),
                icon: "🧬⚡",
                title: "ĐÃ KÍCH HOẠT LÕI CHIẾN THUẬT!",
                subtitle: `${p1Aug ? p1Aug.name : "P1"} & ${p2Aug ? p2Aug.name : "P2"}`,
                theme: "gold"
            };
            G.centerLog = `🧬 <b>LÕI CHIẾN THUẬT KÍCH HOẠT:</b> P1 chọn <b>[${p1Aug ? p1Aug.name : ""}]</b> • P2 chọn <b>[${p2Aug ? p2Aug.name : ""}]</b>! Chiến đấu bắt đầu!`;
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) scheduleBotTurn(1600);
        } else {
            syncState();
        }
        return;
    }

    // PHASE 4: KHO BÁU ĐỒNG ĐỘI MỖI 5 VÒNG (PICK_ARMORY_GIFT)
    if (data.cmd === "PICK_ARMORY_GIFT") {
        if (!G.waitingTeamArmory || !G.waitingTeamArmory.pendingIds.includes(data.playerId)) return;
        const giver = getPlayerById(data.playerId);
        const receiver = G.players.find(x => !x.isBoss && x.id !== data.playerId) || giver;
        G.waitingTeamArmory.pendingIds = G.waitingTeamArmory.pendingIds.filter(id => id !== data.playerId);
        G.waitingTeamArmory.chosenGifts = G.waitingTeamArmory.chosenGifts || [];
        G.waitingTeamArmory.chosenGifts.push({ giverId: data.playerId, receiverId: receiver ? receiver.id : data.playerId, giftId: data.giftId });

        if (G.waitingTeamArmory.pendingIds.length === 0) {
            const gifts = G.waitingTeamArmory.chosenGifts;
            G.waitingTeamArmory = null;
            const summaryLogs = [];
            let extraAlertObj = null;

            gifts.forEach(g => {
                const rec = getPlayerById(g.receiverId);
                const giv = getPlayerById(g.giverId);
                if (!rec) return;
                if (g.giftId === "ARMORY_GOLDEN_DEFUSE") {
                    rec.hand.push("DEFUSE");
                    summaryLogs.push(`🛡️ ${giv ? giv.name : "Đồng đội"} tặng <b>Khiên Gỡ Bom Hoàng Kim (+1 Defuse)</b> cho ${rec.name}`);
                } else if (g.giftId === "ARMORY_LIFE_ELIXIR") {
                    G.coop.teamLives = Math.min((G.coop.maxTeamLives || 2), (G.coop.teamLives || 1) + 1);
                    rec.cursed = false;
                    rec.blindCardsCount = 0;
                    rec.takeThatFrom = null;
                    rec.markedCard = null;
                    summaryLogs.push(`❤️‍🔥 ${giv ? giv.name : "Đồng đội"} tặng <b>Suối Nguồn Sinh Lực (+1 ❤️ & Giải Hiệu Ứng)</b> cho ${rec.name}`);
                } else if (g.giftId === "ARMORY_SPACE_TELESCOPE") {
                    rec.hand.push("SUPER_SKIP");
                    const top5Slice = hostDeck.slice(-5).reverse();
                    const top5 = top5Slice.map(k => CARD_INFO[k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k]?.vnName || k).join(" ➡️ ");
                    summaryLogs.push(`🔭 ${giv ? giv.name : "Đồng đội"} tặng <b>Kính Thiên Văn (+1 Siêu Bỏ Lượt & Soi 5 lá: [${top5}])</b> cho ${rec.name}`);
                    if (!rec.isBot) {
                        G.privatePeekView = {
                            id: nextId(),
                            viewerId: rec.id,
                            title: "🔭 KÍNH THIÊN VĂN KHÔNG GIAN (5 LÁ ĐẦU)",
                            desc: "Thứ tự 5 lá trên cùng của chồng bài (từ #1 rút đầu tiên — chỉ mình bạn xem được):",
                            cards: top5Slice,
                            orderedNumbers: true
                        };
                    }
                }
            });

            G.roguelikeFxTrigger = {
                id: nextId(),
                icon: "🎁✨",
                title: "KHO BÁU ĐỒNG ĐỘI TRAO TAY!",
                subtitle: summaryLogs.join(" • ").replace(/<[^>]+>/g, ""),
                theme: "gold"
            };
            G.centerLog = `🎁✨ <b>KHO BÁU ĐỒNG ĐỘI:</b> ${summaryLogs.join(" | ")}!`;
            syncState(extraAlertObj);
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) scheduleBotTurn(1800);
        } else {
            syncState();
        }
        return;
    }

    // CO-OP CHI VIỆN CHỦ ĐỘNG (SUPPORT_TRANSFER)
    if (data.cmd === "SUPPORT_TRANSFER") {
        if (G.gameMode !== "coop" || !G.coop || G.coop.supportCooldown > 0 || G.currentTurn === 99 || G.winner || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingAugmentChoice || G.waitingTeamArmory || G.coop.emergencySave) return;
        const sender = getPlayerById(data.senderId);
        const ally = G.players.find(x => !x.isBoss && x.alive && x.id !== data.senderId);
        if (!sender || !sender.alive || !ally || sender.hand.length === 0) return;

        const rawIdx = parseInt(data.cardIndex, 10);
        if (isNaN(rawIdx)) return;
        const idx = Math.max(0, Math.min(rawIdx, sender.hand.length - 1));
        const sentCard = sender.hand.splice(idx, 1)[0];
        if (sender.markedCard === sentCard) sender.markedCard = null;
        ally.hand.push(sentCard);
        const fastPass = (typeof teamHasAugment === "function" && teamHasAugment("AUG_2_FAST_PASS"));
        G.coop.supportCooldown = fastPass ? 1 : 2;
        if (G.matchStats) {
            if (sender.id === 0) G.matchStats.p1Saves = (G.matchStats.p1Saves || 0) + 1;
            else G.matchStats.p2Saves = (G.matchStats.p2Saves || 0) + 1;
        }
        G.coop.supportFxTrigger = { id: nextId(), fromId: sender.id, toId: ally.id, cardKey: sentCard };
        G.centerLog = `📦 <b>CHI VIỆN ĐỒNG ĐỘI!</b> <b>${sender.name}</b> đã bắn 1 lá bài sang hỗ trợ <b>${ally.name}</b> (Hồi chiêu: ${G.coop.supportCooldown} lượt)!`;

        // PHASE 4 MUT_2_SUPPORT_TOLL: Cước Phí Chi Viện (Người gửi phải rút 1 lá từ bộ bài)
        if (typeof bossHasMutator === "function" && bossHasMutator("MUT_2_SUPPORT_TOLL") && hostDeck.length > 0) {
            const topSafeIdx = hostDeck.findIndex(k => k !== "BOMB" && k !== "DEVILCAT" && !k.includes("IMPLODING_BOMB"));
            if (topSafeIdx !== -1) {
                const tollCard = hostDeck.splice(topSafeIdx, 1)[0];
                sender.hand.push(tollCard);
                G.centerLog += ` <i>(📦💸 Cước Phí Chi Viện: ${sender.name} phải rút thêm 1 lá từ bộ bài!)</i>`;
            }
        }

        if (checkStreakingBombExplosion(sender)) return;
        if (handleStolenBombIntoHand(ally, sentCard)) return;
        syncState();
        return;
    }

    // CO-OP CỨU VIỆN KHẨN CẤP 5 GIÂY (BẮN DEFUSE CỨU ĐỒNG ĐỘI — HỖ TRỢ BOM HẠT NHÂN 2 DEFUSE)
    if (data.cmd === "COOP_RESCUE_DEFUSE") {
        if (G.gameMode !== "coop" || !G.coop || !G.coop.emergencySave) return;
        const es = G.coop.emergencySave;
        if (data.saverId !== es.saverId) return;
        const saver = getPlayerById(es.saverId);
        const victim = getPlayerById(es.victimId);
        if (!saver || !saver.alive || !victim) return;

        const saverNeeded = es.neededFromSaver || 1;
        const victimUsedCount = es.victimHasCount || 0;
        const saverIndices = getDefuseCardIndices(saver.hand, saver);
        const victimIndices = getDefuseCardIndices(victim.hand, victim);
        if (saverIndices.length < saverNeeded || victimIndices.length < victimUsedCount) return;

        if (emergencyInterval) {
            clearInterval(emergencyInterval);
            emergencyInterval = null;
        }
        G.coop.emergencySave = null;

        if (G.matchStats) {
            if (saver.id === 0) G.matchStats.p1Saves = (G.matchStats.p1Saves || 0) + 1;
            else G.matchStats.p2Saves = (G.matchStats.p2Saves || 0) + 1;
        }

        let usedZombie = false;
        const consumedSaverCards = consumeDefuseCardsFromHand(saver, saverNeeded);
        const consumedVictimCards = consumeDefuseCardsFromHand(victim, victimUsedCount);
        const allUsed = [...consumedSaverCards, ...consumedVictimCards];
        if (allUsed.includes("ZOMBIE_KITTEN")) usedZombie = true;
        const mainUsedKey = consumedSaverCards[0] || "DEFUSE";

        victim.cursed = false;
        G.coop.supportFxTrigger = { id: nextId(), fromId: saver.id, toId: victim.id, cardKey: mainUsedKey };

        if (usedZombie) {
            const deadAllies = G.players.filter(x => !x.alive && !x.isBoss);
            if (deadAllies.length > 0) {
                const revived = deadAllies[0];
                revived.alive = true;
                revived.cursed = false;
                revived.takeThatFrom = null;
                hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, "BOMB");
            }
        }

        const nuclearNote = (saverNeeded + victimUsedCount >= 2) ? " (Hóa giải Bom Hạt Nhân 2 Defuse)" : "";
        if (!victim.isBot) {
            G.waitingInsert = {
                playerId: victim.id,
                cardKey: es.bombKey,
                endTurnAfter: es.endTurnAfterDefuse,
                title: `🚑 ${saver.name.toUpperCase()} ĐÃ BẮN ${CARD_INFO[mainUsedKey].vnName} CỨU BẠN!`,
                desc: `Bạn đã thoát chết ngoạn mục${nuclearNote}! Hãy chọn vị trí nhét quả Mèo Nổ này lại vào chồng bài:`
            };
            G.centerLog = `🚑🛡️ <b>CỨU VIỆN THÀNH CÔNG!</b> <b>${saver.name}</b> kịp thời bắn <b>${CARD_INFO[mainUsedKey].vnName}</b> cứu sống <b>${victim.name}</b>${nuclearNote}!`;
            syncState();
        } else {
            chooseSmartBombInsertPosition(victim, es.bombKey);
            G.centerLog = `🚑🛡️ <b>CỨU VIỆN THÀNH CÔNG!</b> <b>${saver.name}</b> kịp thời bắn <b>${CARD_INFO[mainUsedKey].vnName}</b> cứu sống <b>${victim.name}</b>${nuclearNote}!`;
            if (es.endTurnAfterDefuse) {
                finishTurnStep();
            } else {
                syncState();
                const curP = getPlayerById(G.currentTurn);
                if (curP && curP.isBot) scheduleBotTurn(2500);
            }
        }
        return;
    }

    // XỬ LÝ KHI NGƯỜI CHƠI CHỌN 1 LÁ BÀI ĐỂ NỘP TRONG THU GOM RÁC / GÓP GẠO / CÚNG CÔ HỒN / ĐÀO MỘ
    if (data.cmd === "MASS_CONTRIBUTE_PICK") {
        if (!G.waitingMassContribute || !G.waitingMassContribute.pendingPlayerIds.includes(data.playerId)) return;
        const mc = G.waitingMassContribute;
        const pl = getPlayerById(data.playerId);
        mc.pendingPlayerIds = mc.pendingPlayerIds.filter(id => id !== data.playerId);

        if (pl && pl.hand.length > 0) {
            const rawIdx = parseInt(data.cardIndex, 10);
            if (isNaN(rawIdx)) return;
            const idx = Math.max(0, Math.min(rawIdx, pl.hand.length - 1));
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
            const actor = getPlayerById(sd.playerId);
            if (data.choice === "KEEP_FIRST") {
                deliverDrawnCard(actor, sd.firstCard, {
                    fromBottom: false,
                    nonEndingDraw: false,
                    sourceLabel: "Đào Sâu (Dig Deeper)",
                    normalLogOverride: `⛏️ <b>${actor.name}</b> dùng <b>Đào Sâu</b>: Quyết định giữ lá đầu tiên và kết thúc lượt!`
                });
            } else {
                G.centerLog = `⛏️ <b>${actor.name}</b> không lấy lá đầu, đặt nó lại lên đỉnh và bắt buộc rút lá thứ 2 bên dưới!`;
                executeDraw(actor, false, () => {
                    hostDeck.push(sd.firstCard);
                    if (typeof insertIntoBotMemory === "function") {
                        insertIntoBotMemory(0, sd.firstCard, actor.isBot ? actor.id : null, true);
                    }
                });
            }
            return;
        }

        if (sd.type === "RAISING_HECK") {
            const actor = getPlayerById(sd.playerId);
            if (data.choice === "TAKE_HAND") {
                deliverDrawnCard(actor, sd.bottomCard, {
                    fromBottom: true,
                    nonEndingDraw: false,
                    sourceLabel: "Triệu Hồi Địa Ngục (Raising Heck)",
                    normalLogOverride: `🔥 <b>${actor.name}</b> dùng <b>Triệu Hồi Địa Ngục</b>: Quyết định lấy lá dưới đáy vào tay và kết thúc lượt!`
                });
            } else {
                hostDeck.push(sd.bottomCard);
                if (typeof insertIntoBotMemory === "function") {
                    insertIntoBotMemory(0, sd.bottomCard, actor.isBot ? actor.id : null, true);
                }
                G.centerLog = `🔥 <b>${actor.name}</b> dùng <b>Triệu Hồi Địa Ngục</b>: Đặt lá dưới đáy lên thẳng ĐỈNH bộ bài để bẫy người sau và kết thúc lượt!`;
                finishTurnStep();
            }
            return;
        }

        if (sd.type === "ARMAGEDDON_CHOICE") {
            const actor = getPlayerById(sd.actorId);
            const target = getPlayerById(sd.playerId);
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
        if (sd.type === "COIN_TOSS_HEADS") {
            const actor = getPlayerById(sd.playerId);
            const targetId = parseInt(String(data.choice || "").replace("TARGET_", ""), 10);
            const chosenP = getPlayerById(targetId) || actor;
            G.centerLog = `🪙 <b>${actor.name}</b> tung Đồng Xu ra <b>MẶT NGỬA</b> và chỉ định <b>${chosenP.name}</b> rút 1 lá bài!`;
            executeDraw(chosenP, false, null, true);
            if (!G.winner && !G.waitingInsert && actor.alive) syncState();
            return;
        }
        return;
    }

    if (data.cmd === "SEARCH_PICK") {
        if (!G.waitingSearch || G.waitingSearch.playerId !== data.playerId) return;
        const ws = G.waitingSearch;
        G.waitingSearch = null;
        const p = getPlayerById(data.playerId);
        if (p && Array.isArray(ws.cards) && ws.cards.length > 0) {
            const rawIdx = parseInt(data.pickIdx ?? 0, 10);
            if (isNaN(rawIdx)) return;
            const idx = Math.max(0, Math.min(rawIdx, ws.cards.length - 1));
            const picked = ws.cards.splice(idx, 1)[0];
            ws.cards.forEach(c => hostDeck.push(c));
            shuffleDrawDeck();
            G.fxTrigger = { id: nextId(), actionType: "SEARCH", cardKey: "SEARCH", actorId: p.id, targetId: null };
            deliverDrawnCard(p, picked, {
                fromBottom: false,
                nonEndingDraw: true,
                sourceLabel: "Tìm Kiếm (Search)",
                normalLogOverride: `🔎 <b>${p.name}</b> đã dùng <b>Tìm Kiếm</b> giữ lại 1 lá bí mật lên tay và xào tung phần còn lại vào chồng bài!`
            });
            return;
        }
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot) scheduleBotTurn(2500);
        return;
    }

    if (data.cmd === "DISCARD_PICK") {
        if (!G.waitingDiscardPick || G.waitingDiscardPick.playerId !== data.playerId) return;
        const p = getPlayerById(data.playerId);
        const dp = G.waitingDiscardPick;
        G.waitingDiscardPick = null;

        if (p && G.discardPile.length > 0) {
            const rawIdx = parseInt(data.discardIdx, 10);
            if (isNaN(rawIdx)) return;
            const idx = Math.max(0, Math.min(rawIdx, G.discardPile.length - 1));
            const taken = G.discardPile.splice(idx, 1)[0];
            G.lastPlayedCard = G.discardPile.length > 0 ? G.discardPile[G.discardPile.length - 1] : null;
            if (dp.mode === "ARCHAEOLOGY") {
                const randPos = Math.floor(Math.random() * (hostDeck.length + 1));
                hostDeck.splice(randPos, 0, taken);
                G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
                if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
                G.fxTrigger = {
                    id: nextId(),
                    actionType: "AMATEUR_ARCHAEOLOGY",
                    cardKey: taken,
                    actorId: p.id,
                    targetId: null
                };
                G.centerLog = `🏺 <b>${p.name}</b> đã Khảo Cổ chọn lá <b>${CARD_INFO[taken]?.vnName || taken}</b> từ Khay Bài Đã Đánh nhét ngẫu nhiên vào Chồng Bài Rút!`;
            } else {
                p.hand.push(taken);
                G.fxTrigger = {
                    id: nextId(),
                    actionType: "FIVE_OF_A_KIND",
                    cardKey: taken,
                    actorId: p.id,
                    targetId: null
                };
                G.centerLog = `🌟 <b>${p.name}</b> đã thu hồi lá <b>${CARD_INFO[taken]?.vnName || taken}</b> từ Khay Bài Đã Đánh về tay!`;
                if (handleStolenBombIntoHand(p, taken, false)) return;
            }
        }
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot) scheduleBotTurn(2800);
        return;
    }

    if (data.cmd === "STEAL_PICK") {
        if (!G.waitingStealPick || G.waitingStealPick.stealerId !== data.stealerId) return;
        const stealer = getPlayerById(G.waitingStealPick.stealerId);
        const victim = getPlayerById(G.waitingStealPick.victimId);
        G.waitingStealPick = null;

        if (stealer && victim && victim.hand.length > 0) {
            const rawIdx = parseInt(data.cardIndex, 10);
            if (isNaN(rawIdx)) return;
            const idx = Math.max(0, Math.min(rawIdx, victim.hand.length - 1));
            const stolen = victim.hand.splice(idx, 1)[0];
            if (victim.markedCard === stolen) victim.markedCard = null;
            pruneAnnoyLocksForPlayer(victim);
            stealer.hand.push(stolen);
            recordVictimCardLossAlert(victim, stealer, stolen, "Đánh Đôi");
            G.fxTrigger = {
                id: nextId(),
                actionType: "PAIR",
                cardKey: "STEAL_A_CARD",
                actorId: stealer.id,
                targetId: victim.id
            };
            G.centerLog = `🐾 <b>${stealer.name}</b> đã tự tay rút và lật mở 1 lá bài từ tay <b>${victim.name}</b>!`;
            if (checkStreakingBombExplosion(victim)) return;
            if (handleStolenBombIntoHand(stealer, stolen)) return;
        }
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot) scheduleBotTurn(2800);
        return;
    }

    if (data.cmd === "FAVOR_GIVE") {
        if (!G.waitingFavor || G.waitingFavor.victimId !== data.victimId) return;
        const requester = getPlayerById(G.waitingFavor.requesterId);
        const victim = getPlayerById(G.waitingFavor.victimId);
        G.waitingFavor = null;

        if (victim && requester && victim.hand.length > 0) {
            const rawIdx = parseInt(data.cardIndex, 10);
            if (isNaN(rawIdx)) return;
            const idx = Math.max(0, Math.min(rawIdx, victim.hand.length - 1));
            const givenCard = victim.hand.splice(idx, 1)[0];
            if (victim.markedCard === givenCard) victim.markedCard = null;
            pruneAnnoyLocksForPlayer(victim);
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
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot) scheduleBotTurn(2800);
        return;
    }

    const p = getPlayerById(data.playerId);
    if (!p || !p.alive) return;

    if (data.cmd === "ANTI_SHUFFLE_COUNTER") {
        if (!G.pendingNope || !pendingActionData) return;
        if (pendingActionData.actionType !== "SHUFFLE" || G.pendingNope.nopeCount % 2 !== 0) return;
        if (!consumeSingleUnlockedCard(p, "ANTI_SHUFFLE_NOW")) return;
        recordPlayedCardToDiscard("ANTI_SHUFFLE_NOW", 1);

        if (nopeInterval) {
            clearInterval(nopeInterval);
            nopeInterval = null;
        }
        const blockedActor = pendingActionData.player;
        G.pendingNope = null;
        pendingActionData = null;
        skipNopeVotes.clear();

        G.fxTrigger = {
            id: nextId(),
            actionType: "NOPE",
            cardKey: "ANTI_SHUFFLE_NOW",
            actorId: p.id,
            targetId: blockedActor ? blockedActor.id : null
        };
        G.centerLog = `🌽⚡ <b>${p.name}</b> tung lá NOW <b>Ngô Pha Lê (Anti-Shuffle)</b> CHẶN ĐỨNG và hủy bỏ lá <b>Xào Bài</b> của <b>${blockedActor ? blockedActor.name : 'đối thủ'}</b>!`;
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot) scheduleBotTurn(2200);
        return;
    }

    if (data.cmd === "NOW_PLAY") {
        if (G.winner) return;
        if (data.cardKey === "TIMEBOMB_DEFUSE" || (data.cardKey === "GODCAT" && data.morphKey === "TIMEBOMB_DEFUSE")) {
            if ((p.timebombTurnsLeft || 0) <= 0) return;
            let usedKey = null;
            if (data.cardKey === "TIMEBOMB_DEFUSE" && consumeSingleUnlockedCard(p, "TIMEBOMB_DEFUSE")) {
                usedKey = "TIMEBOMB_DEFUSE";
            } else if (consumeSingleUnlockedCard(p, "GODCAT")) {
                usedKey = "GODCAT";
            } else if (consumeSingleUnlockedCard(p, "TIMEBOMB_DEFUSE")) {
                usedKey = "TIMEBOMB_DEFUSE";
            }
            if (!usedKey) return;
            recordPlayedCardToDiscard(usedKey, 1);
            p.timebombTurnsLeft = 0;
            p.timebombFresh = false;
            G.fxTrigger = { id: nextId(), actionType: "DEFUSE", cardKey: usedKey, actorId: p.id, targetId: null };
            G.centerLog = usedKey === "GODCAT"
                ? `✨✂️ <b>${p.name}</b> kích hoạt <b>Thần Mèo hóa Gỡ Bom Hẹn Giờ (NOW)</b> vô hiệu hóa thành công quả Bom Hẹn Giờ trước mặt!`
                : `✂️⚡ <b>${p.name}</b> kích hoạt <b>Timebomb Defuse (NOW)</b> vô hiệu hóa thành công quả Bom Hẹn Giờ trước mặt!`;
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot && !curP.thinking) scheduleBotTurn(1800);
            return;
        }
        if (data.cardKey === "ALTER_2X_NOW") {
            if (G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingSearch || G.waitingCharityDraws) return;
            if (!consumeSingleUnlockedCard(p, "ALTER_2X_NOW")) return;
            recordPlayedCardToDiscard("ALTER_2X_NOW", 1);
            G.fxTrigger = { id: nextId(), actionType: "ALTER_2X_NOW", cardKey: "ALTER_2X_NOW", actorId: p.id, targetId: null };
            const count = Math.min(2, hostDeck.length);
            const pulled = [];
            for (let i = 0; i < count; i++) pulled.push(hostDeck.pop());
            if (!p.isBot && count > 0) {
                G.waitingAlter = { playerId: p.id, cards: pulled, shareWithNext: false, preserveTurn: true };
                G.centerLog = `⏳⚡ <b>${p.name}</b> đánh lá NOW <b>Sửa Tương Lai 2x</b> (không kết thúc lượt)!`;
                syncState();
                return;
            }
            const topKnow = pulled.slice();
            if (p.isBot && pulled.length > 0) {
                const arranged = (typeof chooseSmartAlterOrderForBot === "function")
                    ? chooseSmartAlterOrderForBot(p, pulled)
                    : pulled.slice();
                arranged.forEach(c => hostDeck.push(c));
                const topToBottom = arranged.slice().reverse();
                if (typeof invalidateOtherBotsTopMemory === "function") {
                    invalidateOtherBotsTopMemory([p.id]);
                }
                if (typeof setBotPrivateTopMemory === "function") {
                    let safePrefix = 0;
                    for (const k of topToBottom) {
                        if (isBombLikeKey(k)) break;
                        safePrefix++;
                    }
                    const topIsBomb = !!(topToBottom[0] && isBombLikeKey(topToBottom[0]));
                    setBotPrivateTopMemory(p.id, topToBottom, topIsBomb, topIsBomb ? 0 : safePrefix);
                }
            } else {
                topKnow.forEach(c => hostDeck.push(c));
            }
            G.centerLog = `⏳⚡ <b>${p.name}</b> đánh lá NOW <b>Sửa Tương Lai 2x</b> sắp xếp 2 lá đỉnh bộ bài!`;
            syncState();
            return;
        }
        return;
    }

    if (data.cmd === "PLAY") {
        const isNormalTurn = (G.currentTurn === data.playerId);
        const isReinforcePlay = (!isNormalTurn && G.gameMode === "coop" && G.coop && G.currentTurn !== 99 &&
            ((p.id === 0 && G.coop.p1Reinforce) || (p.id === 1 && G.coop.p2Reinforce)));
        const hasCoopEmergency = !!(G.coop && G.coop.emergencySave);

        if ((!isNormalTurn && !isReinforcePlay) || G.winner || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingSearch || G.waitingCharityDraws || G.waitingAugmentChoice || G.waitingTeamArmory || hasCoopEmergency) return;

        const cCount = data.comboCount || (data.isPair ? 2 : 1);
        const cInfo = CARD_INFO[data.cardKey];
        if (!cInfo) return;

        let verifiedMorphKey = null;
        if (data.morphKey !== undefined && data.morphKey !== null && data.morphKey !== "") {
            if (cCount !== 1 || data.cardKey !== "GODCAT" || typeof data.morphKey !== "string" || !ALLOWED_GODCAT_MORPH_KEYS.has(data.morphKey)) {
                return;
            }
            verifiedMorphKey = data.morphKey;
        }

        const rawEffectiveKey = verifiedMorphKey || ((data.cardKey === "CLONE" && G.lastActionCard) ? G.lastActionCard : data.cardKey);

        if (rawEffectiveKey === "SHUFFLE" && cCount === 1 && G.antiShuffleBanForPlayerId === p.id) return;

        if (G.gameMode === "coop" && G.coop && G.coop.noEscapeLockRounds > 0 && cCount === 1) {
            if (["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "REVERSE", "TRIPLE_SLAP", "SLAP_1X"].includes(rawEffectiveKey)) return;
        }

        if (G.gameMode === "coop" && !p.isBoss && p.id === 1 && typeof bossHasMutator === "function" && bossHasMutator("MUT_3_RHYTHM_LOCK")) {
            const catGrp = cCount >= 2 ? "STEAL" : (typeof getCardFuncGroup === "function" ? getCardFuncGroup(rawEffectiveKey) : "OTHER");
            if (G.coop && G.coop.p1LastCategoryInRound && catGrp === G.coop.p1LastCategoryInRound) {
                if (G.matchStats) {
                    G.matchStats.teamMisplays = (G.matchStats.teamMisplays || 0) + 1;
                    G.matchStats.p2Misplays = (G.matchStats.p2Misplays || 0) + 1;
                }
                return;
            }
        }

        if (G.gameMode === "coop" && !p.isBoss && typeof bossHasMutator === "function" && bossHasMutator("MUT_6_FORBIDDEN_ZONE") && rawEffectiveKey === "SKIP" && cCount === 1) {
            if (p.hand.length <= 1) return;
        }

        if (isReinforcePlay) {
            if (p.id === 0) G.coop.p1Reinforce = false;
            else if (p.id === 1) G.coop.p2Reinforce = false;
        }

        if (G.gameMode === "coop" && G.coop && p.id === 0 && !p.isBoss) {
            G.coop.p1LastCategoryInRound = cCount >= 2 ? "STEAL" : (typeof getCardFuncGroup === "function" ? getCardFuncGroup(rawEffectiveKey) : "OTHER");
        }

        const unlockedHand = getUnlockedHand(p);
        if (cCount === 5) {
            if (G.gameMode !== "coop" && G.discardPile.length === 0) return;
            let removed = null;
            if (Array.isArray(data.selectedCardKeys) && data.selectedCardKeys.length === 5) {
                removed = removeExplicitUnlockedCatCards(p, data.selectedCardKeys, 5);
                if (!removed) return;
            } else {
                if (!canPlayFiveDifferentCats(unlockedHand)) return;
                removed = removeUnlockedFiveCatsFromPlayer(p);
            }
            removed.forEach(k => recordPlayedCardToDiscard(k, 1));
            const leadKey = removed.find(k => CARD_INFO[k] && !CARD_INFO[k].isWildCat) || removed[0] || data.cardKey;
            G.lastPlayedCard = leadKey;
            startNopeCountdown(p, "FIVE_OF_A_KIND", leadKey, "BỘ 5 LÁ MÈO KHÁC NHAU", null, data.demandedCardKey, isReinforcePlay);
        } else if (cCount === 3) {
            let removed = null;
            if (Array.isArray(data.selectedCardKeys) && data.selectedCardKeys.length === 3) {
                removed = removeExplicitUnlockedCatCards(p, data.selectedCardKeys, 3);
                if (!removed) return;
            } else {
                if (getCatComboMaxCount(unlockedHand, data.cardKey) < 3) return;
                removed = removeUnlockedCatComboFromPlayer(p, data.cardKey, 3);
            }
            removed.forEach(k => recordPlayedCardToDiscard(k, 1));
            const leadKey = removed.find(k => CARD_INFO[k] && !CARD_INFO[k].isWildCat) || removed[0] || data.cardKey;
            const leadName = CARD_INFO[leadKey]?.vnName || cInfo.vnName;
            startNopeCountdown(p, "THREE_OF_A_KIND", leadKey, "BỘ BA " + leadName, data.targetId, data.demandedCardKey, isReinforcePlay);
        } else if (cCount === 2) {
            let removed = null;
            if (Array.isArray(data.selectedCardKeys) && data.selectedCardKeys.length === 2) {
                removed = removeExplicitUnlockedCatCards(p, data.selectedCardKeys, 2);
                if (!removed) return;
            } else {
                if (getCatComboMaxCount(unlockedHand, data.cardKey) < 2) return;
                removed = removeUnlockedCatComboFromPlayer(p, data.cardKey, 2);
            }
            removed.forEach(k => recordPlayedCardToDiscard(k, 1));
            const leadKey = removed.find(k => CARD_INFO[k] && !CARD_INFO[k].isWildCat) || removed[0] || data.cardKey;
            const leadName = CARD_INFO[leadKey]?.vnName || cInfo.vnName;
            startNopeCountdown(p, "PAIR", leadKey, "ĐÔI " + leadName, data.targetId, null, isReinforcePlay);
        } else {
            if (countUnlockedCard(p, data.cardKey) < 1) return;

            let effectiveAction = verifiedMorphKey || data.cardKey;
            if (data.cardKey === "CLONE") {
                if (!G.lastActionCard) return;
                effectiveAction = G.lastActionCard;
            } else if (!cInfo.isCat && !["BOMB", "DEVILCAT", "IMPLODING_BOMB", "TIMEBOMB_KITTEN", "DEFUSE", "ZOMBIE_KITTEN", "NOPE", "ANTI_SHUFFLE_NOW", "TIMEBOMB_DEFUSE"].includes(effectiveAction)) {
                G.lastActionCard = effectiveAction;
            }

            consumeSingleUnlockedCard(p, data.cardKey);
            recordPlayedCardToDiscard(data.cardKey, 1);

            if (G.gameMode === "coop" && !p.isBoss && typeof bossHasMutator === "function" && bossHasMutator("MUT_6_FORBIDDEN_ZONE") && effectiveAction === "SKIP" && p.hand.length > 0) {
                const sacIdx = Math.floor(Math.random() * p.hand.length);
                const sacCard = p.hand.splice(sacIdx, 1)[0];
                recordPlayedCardToDiscard(sacCard, 1);
            }

            if (G.gameMode === "coop" && G.coop && data.cardKey === "GODCAT" && typeof teamHasAugment === "function" && teamHasAugment("AUG_14_SYMBIOTIC_GODCAT")) {
                const ally = G.players.find(x => !x.isBoss && x.alive && x.id !== p.id);
                if (ally) {
                    ally.hand.push("GODCAT");
                    G.coop.bossShield = (G.coop.bossShield || 0) + 20;
                    G.coop.supportFxTrigger = { id: nextId(), fromId: p.id, toId: ally.id, cardKey: "GODCAT" };
                }
            }

            if (effectiveAction === "BARKING_KITTEN") {
                pendingActionData = { player: p, actionType: "BARKING_KITTEN", cardKey: data.cardKey, cardName: cInfo.vnName, targetObj: null, demandedCardKey: null, isReinforce: isReinforcePlay };
                G.pendingNope = { nopeCount: 0 };
                resolvePendingAction();
                return;
            }

            const dispName = verifiedMorphKey ? `THẦN MÈO (${CARD_INFO[verifiedMorphKey].vnName})` : cInfo.vnName;
            startNopeCountdown(p, effectiveAction, verifiedMorphKey || data.cardKey, dispName, data.targetId, data.demandedCardKey, isReinforcePlay);
        }
        checkStreakingBombExplosion(p);
    }
    else if (data.cmd === "NOPE") {
        if (!G.pendingNope) return;
        if (consumeSingleUnlockedCard(p, "NOPE")) {
            recordPlayedCardToDiscard("NOPE", 1);
            const isBossSkill = (G.gameMode === "coop" && pendingActionData && pendingActionData.player && pendingActionData.player.isBoss);
            const hasRuneShield = (G.bossState && (G.bossState.type === 2 || (typeof bossHasMutator === "function" && bossHasMutator("MUT_4_RUNE_SHIELD"))));
            if (isBossSkill && hasRuneShield && !G.bossState.nopeImmunityUsedThisRound && G.pendingNope.nopeCount % 2 === 0) {
                G.bossState.nopeImmunityUsedThisRound = true;
                G.centerLog = `🔮🛡️ <b>KHIÊN PHÉP CỔ NGỮ</b> đã miễn nhiễm lá <b>NOPE</b> đầu tiên của <b>${p.name}</b>! Hãy tung thêm <b>lá NOPE thứ 2</b> để chặn chiêu!`;
            } else {
                G.pendingNope.nopeCount++;
            }

            G.pendingNope.cardKey = "NOPE";
            G.pendingNope.actorId = p.id;
            G.pendingNope.animId = nextId();
            G.pendingNope.timer = 5;
            G.pendingNope.remainingMs = 5000;
            G.pendingNope.totalMs = 5000;
            G.pendingNope.startedAt = Date.now();
            G.pendingNope.expiresAt = Date.now() + 5000;
            G.pendingNope.botCheckedNope = false;
            G.fxTrigger = {
                id: nextId(),
                actionType: (G.pendingNope.nopeCount % 2 === 1) ? "NOPE" : "YUP",
                cardKey: "NOPE",
                actorId: p.id,
                targetId: pendingActionData && pendingActionData.player ? pendingActionData.player.id : null
            };
            skipNopeVotes.clear();
            G.pendingNope.skipVoters = [];
            G.pendingNope.eligibleSkipIds = getEligibleSkipNopeHumanIds(p.id);
            syncState();
            startNopeIntervalLoop();
        }
    }
    else if (data.cmd === "DRAW") {
        const hasCoopEmergency = !!(G.coop && G.coop.emergencySave);
        if (G.currentTurn !== data.playerId || G.winner || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingSearch || G.waitingCharityDraws || G.waitingAugmentChoice || G.waitingTeamArmory || hasCoopEmergency) return;
        executeDraw(p, false);
    }
    else if (data.cmd === "INSERT_CARD") {
        if (!G.waitingInsert || G.waitingInsert.playerId !== data.playerId) return;
        const ins = G.waitingInsert;
        G.waitingInsert = null;
        const cKey = ins.cardKey;
        if (G.matchStats && !p.isBoss) {
            G.matchStats.lastBombTrapSetterId = p.id;
        }
        if (data.pos === 0) {
            hostDeck.push(cKey);
        } else if (data.pos === 1) {
            hostDeck.splice(Math.max(0, hostDeck.length - 1), 0, cKey);
        } else if (data.pos === 2) {
            hostDeck.splice(Math.max(0, hostDeck.length - 2), 0, cKey);
        } else if (data.pos === 3) {
            hostDeck.splice(Math.max(0, hostDeck.length - 3), 0, cKey);
        } else if (data.pos === 4) {
            hostDeck.splice(Math.max(0, hostDeck.length - 4), 0, cKey);
        } else if (data.pos === "bottom") {
            hostDeck.unshift(cKey);
        } else {
            hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, cKey);
        }
        if (typeof insertIntoBotMemory === "function") {
            insertIntoBotMemory(data.pos, cKey, p.isBot ? p.id : null);
        }

        if (cKey === "IMPLODING_BOMB_FACEUP") G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
        G.centerLog = `🤫 <b>${p.name}</b> đã giấu lá bài vào lại trong chồng bài!`;

        if (G.waitingCharityDraws) {
            const chActor = getPlayerById(G.waitingCharityDraws.playerId);
            if (chActor && chActor.alive) {
                stepCharityCaseDraws(chActor);
            } else {
                G.waitingCharityDraws = null;
                finishTurnStep();
            }
            return;
        }

        if (ins.endTurnAfter) {
            finishTurnStep();
        } else {
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) scheduleBotTurn(2500);
        }
    }
    else if (data.cmd === "ALTER_DONE") {
        if (!G.waitingAlter || G.waitingAlter.playerId !== data.playerId) return;
        const alt = G.waitingAlter;
        if (!Array.isArray(data.newCards) || data.newCards.length !== alt.cards.length) return;
        const expectedSorted = alt.cards.slice().sort();
        const receivedSorted = data.newCards.map(x => String(x)).sort();
        for (let i = 0; i < expectedSorted.length; i++) {
            if (expectedSorted[i] !== receivedSorted[i]) return;
        }
        G.waitingAlter = null;

        data.newCards.forEach(c => hostDeck.push(c));
        const topToBottom = data.newCards.slice().reverse();
        if (typeof invalidateOtherBotsTopMemory === "function") {
            invalidateOtherBotsTopMemory(p.isBot ? [p.id] : []);
        }
        if (p.isBot && typeof setBotPrivateTopMemory === "function") {
            let safePrefix = 0;
            for (const k of topToBottom) {
                if (isBombLikeKey(k)) break;
                safePrefix++;
            }
            const topIsBomb = !!(topToBottom[0] && isBombLikeKey(topToBottom[0]));
            setBotPrivateTopMemory(p.id, topToBottom, topIsBomb, topIsBomb ? 0 : safePrefix);
        } else if (botMemory) {
            botMemory.lastPeekedByPlayerId = p.id;
        }

        if (alt.shareWithNext) {
            applySharedFutureToNextPlayer(p, topToBottom);
        } else {
            G.centerLog = alt.preserveTurn
                ? `⏳⚡ <b>${p.name}</b> vừa sắp xếp lại 2 lá đỉnh bằng <b>Sửa Tương Lai 2x (NOW)</b>!`
                : `🪄 <b>${p.name}</b> đã sắp xếp lại các lá bài tương lai trên đỉnh bộ bài!`;
        }
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot && !curP.thinking) scheduleBotTurn(2200);
    }
}

function stepCharityCaseDraws(actor) {
    if (!actor || !actor.alive || !G.waitingCharityDraws) {
        G.waitingCharityDraws = null;
        return;
    }
    while (G.waitingCharityDraws && G.waitingCharityDraws.remaining > 0) {
        if (!actor.alive || G.winner || G.waitingInsert || G.waitingSpecialDecision) return;
        const hadTrap = actor.takeThatFrom !== null;
        const boomBefore = G.boomTriggerCount || 0;
        const aliveBefore = G.players.filter(x => x.alive).length;
        G.waitingCharityDraws.remaining--;
        executeDraw(actor, false, null, true, true);
        if (G.winner || !actor.alive) {
            G.waitingCharityDraws = null;
            return;
        }
        if (G.waitingInsert) {
            G.waitingInsert.endTurnAfter = false;
            syncState();
            return;
        }
        const dramaticEvent = hadTrap || (G.boomTriggerCount || 0) > boomBefore || G.players.filter(x => x.alive).length < aliveBefore;
        if (dramaticEvent && G.waitingCharityDraws && G.waitingCharityDraws.remaining > 0) {
            syncState();
            const pausedActorId = actor.id;
            setTimeout(() => {
                if (G.winner || !G.waitingCharityDraws) return;
                const a = getPlayerById(pausedActorId);
                if (a && a.alive) stepCharityCaseDraws(a);
            }, 1800);
            return;
        }
    }
    G.waitingCharityDraws = null;
    G.centerLog = `🎁 <b>${actor.name}</b> đã rút xong toàn bộ bài Từ Thiện và kết thúc lượt!`;
    finishTurnStep();
}

function checkStreakingBombExplosion(p) {
    if (!p || !p.alive) return false;
    const heldBomb = p.hand.find(k => k === "BOMB" || k === "DEVILCAT");
    if (heldBomb && !p.hand.includes("STREAKING_KITTEN")) {
        p.hand.splice(p.hand.indexOf(heldBomb), 1);
        pruneAnnoyLocksForPlayer(p);
        G.centerLog = `💥 <b>${p.name}</b> bị mất lá Mèo Chạy Rông nên quả Mèo Nổ giấu trên tay phát nổ!`;
        triggerBombOnPlayer(p, heldBomb, false);
        return true;
    }
    return false;
}

function handleStolenBombIntoHand(receiver, cardKey, endTurnAfter = false) {
    if (!receiver || !receiver.alive) return false;

    if (cardKey === "IMPLODING_BOMB") {
        const bIdx = receiver.hand.lastIndexOf("IMPLODING_BOMB");
        if (bIdx !== -1) receiver.hand.splice(bIdx, 1);
        pruneAnnoyLocksForPlayer(receiver);
        G.lastPlayedCard = "IMPLODING_BOMB";
        G.boomTriggerCount++;
        if (!receiver.isBot) {
            G.waitingInsert = {
                playerId: receiver.id,
                cardKey: "IMPLODING_BOMB_FACEUP",
                endTurnAfter: !!endTurnAfter,
                title: "🕳️ CHẠM TRÚNG MÈO NỔ XÁM (LẦN 1)!",
                desc: "Mèo Nổ Xám KHÔNG THỂ giữ trên tay (kể cả khi có Mèo Chạy Rông)! Chọn vị trí nhét lại vào chồng bài ở trạng thái LẬT NGỬA:"
            };
            syncState();
            return true;
        } else {
            chooseSmartBombInsertPosition(receiver, "IMPLODING_BOMB_FACEUP");
            G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
            G.centerLog = `🕳️ <b>${receiver.name}</b> chạm trúng <b>Mèo Nổ Xám</b> lần 1 và đã cài lại ở trạng thái <b>LẬT NGỬA</b>!`;
            if (endTurnAfter) {
                finishTurnStep();
            } else {
                syncState();
                if (G.currentTurn === receiver.id) scheduleBotTurn(2500);
            }
            return true;
        }
    }

    if (cardKey === "IMPLODING_BOMB_FACEUP") {
        const bIdx = receiver.hand.lastIndexOf("IMPLODING_BOMB_FACEUP");
        if (bIdx !== -1) receiver.hand.splice(bIdx, 1);
        pruneAnnoyLocksForPlayer(receiver);
        G.lastPlayedCard = "IMPLODING_BOMB";
        G.boomTriggerCount++;
        receiver.cursed = false;

        if (G.gameMode === "coop" && receiver.isBoss) {
            const { hpLoss } = applyBossDamage(receiver, 100, "IMPLODING_BOMB", false, G.matchStats ? G.matchStats.lastBombTrapSetterId : 0);
            hostDeck.push("IMPLODING_BOMB");
            shuffleDrawDeck();
            G.centerLog = `🕳️💥 <b>BOSS DẪM MÈO NỔ XÁM!</b> <b>${receiver.name}</b> nhận <b>-${hpLoss} HP</b> và quả bom được xào ngược vào bộ bài!`;
            if (checkWinCondition()) return true;
            if (endTurnAfter) finishTurnStep();
            else syncState();
            return true;
        }
        if (G.gameMode === "coop" && !receiver.isBoss) {
            if (G.coop) G.coop.roundHadTeamBombExplosion = true;
            applyCoopTeamLifePenalty(receiver, "IMPLODING_BOMB_FACEUP", !!endTurnAfter);
            return true;
        }

        const hadGodcatOnImplode = Array.isArray(receiver.hand) && receiver.hand.includes("GODCAT");
        handlePlayerDeathCleanup(receiver);
        G.centerLog = hadGodcatOnImplode
            ? `🕳️💥 BÙM! <b>${receiver.name}</b> chạm trúng <b>MÈO NỔ XÁM ĐANG LẬT NGỬA</b> (Không thể tự gỡ kể cả bằng Gỡ Bom hay Thần Mèo — cần bấm Thần Mèo đổi chức năng né trước khi rút) và bay màu!`
            : `🕳️💥 BÙM! <b>${receiver.name}</b> chạm trúng <b>MÈO NỔ XÁM ĐANG LẬT NGỬA</b> (Không thể Gỡ Bom hay giấu bằng Mèo Chạy Rông) và bay màu!`;
        if (checkWinCondition()) return true;

        if (receiver.id === G.currentTurn) {
            G.turnsToTake = 1;
            G.isBeenAttacked = false;
            syncState();
            setTimeout(advanceNextPlayer, 2600);
        } else if (endTurnAfter) {
            finishTurnStep();
        } else {
            syncState();
        }
        return true;
    }

    if (cardKey === "TIMEBOMB_KITTEN") {
        const bIdx = receiver.hand.lastIndexOf("TIMEBOMB_KITTEN");
        if (bIdx !== -1) receiver.hand.splice(bIdx, 1);
        pruneAnnoyLocksForPlayer(receiver);
        G.lastPlayedCard = "TIMEBOMB_KITTEN";
        G.boomTriggerCount++;
        receiver.cursed = false;

        if (G.gameMode === "coop" && receiver.isBoss) {
            const { hpLoss } = applyBossDamage(receiver, 100, "TIMEBOMB_KITTEN", false, 0);
            hostDeck.push("TIMEBOMB_KITTEN");
            shuffleDrawDeck();
            G.centerLog = `⏱️💣 <b>BOSS DÍNH TIMEBOMB KITTEN!</b> <b>${receiver.name}</b> nhận <b>-${hpLoss} HP</b>!`;
            if (checkWinCondition()) return true;
            if (endTurnAfter) finishTurnStep();
            else syncState();
            return true;
        }

        if ((receiver.timebombTurnsLeft || 0) <= 0) {
            receiver.timebombTurnsLeft = 3;
            receiver.timebombFresh = (receiver.id === G.currentTurn);
        }
        G.centerLog = `⏱️💣 <b>BÁO ĐỘNG ĐỎ!</b> <b>${receiver.name}</b> bốc trúng <b>TIMEBOMB KITTEN</b> (Đặt ngửa trước mặt đếm ngược <b>3 lượt</b> — Gỡ bằng <b>Gỡ Bom Hẹn Giờ</b> hoặc <b>✨ Thần Mèo</b>)!`;
        if (endTurnAfter) {
            finishTurnStep();
        } else {
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) scheduleBotTurn(2500);
        }
        return true;
    }

    if (cardKey !== "BOMB" && cardKey !== "DEVILCAT") return false;
    const bombCount = receiver.hand.filter(k => k === "BOMB" || k === "DEVILCAT").length;
    const canHoldOneBomb = receiver.hand.includes("STREAKING_KITTEN") && bombCount <= 1 && !receiver.isBoss;
    if (!canHoldOneBomb) {
        const bIdx = receiver.hand.lastIndexOf(cardKey);
        if (bIdx !== -1) receiver.hand.splice(bIdx, 1);
        pruneAnnoyLocksForPlayer(receiver);
        G.centerLog = `😱💥 <b>${receiver.name}</b> vừa nhận/bốc trúng quả <b>${CARD_INFO[cardKey].vnName}</b>!`;
        triggerBombOnPlayer(receiver, cardKey, !!endTurnAfter);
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
    deadPlayer.timebombTurnsLeft = 0;
    deadPlayer.timebombFresh = false;
    deadPlayer.annoyedLocks = [];
    if (G.waitingCharityDraws && G.waitingCharityDraws.playerId === deadPlayer.id) {
        G.waitingCharityDraws = null;
    }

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
    if (!G.isSoloPractice && alivePlayers.length <= 1) return;

    const bombsInDeck = hostDeck.filter(k => k === "BOMB" || k === "DEVILCAT" || k.includes("IMPLODING_BOMB")).length;
    const bombsInHands = alivePlayers.reduce((sum, pl) => sum + pl.hand.filter(k => k === "BOMB" || k === "DEVILCAT").length, 0);

    if (hostDeck.length === 0 || (bombsInDeck + bombsInHands) === 0) {
        hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, "BOMB");
        if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
        if (typeof adjustPublicBombsRemaining === "function") adjustPublicBombsRemaining(1);
    }
}

function triggerDevilcatExplosion(victim) {
    G.boomTriggerCount++;
    if (G.gameMode === "coop" && victim.isBoss) {
        applyBossDamage(victim, 100, "DEVILCAT");
        G.centerLog += `<br/>💥 <b>${victim.name}</b> dính <b>👹 Quỷ Mèo Nổ</b> nhận <b>-100 sát thương</b>!`;
        if (checkWinCondition()) return;
        finishTurnStep();
        return;
    }

    const defIndices = getDefuseCardIndices(victim.hand, victim);
    let usedCard = null;
    if (defIndices.length > 0) {
        const consumed = consumeDefuseCardsFromHand(victim, 1);
        usedCard = consumed[0] || null;
    }

    if (usedCard) {
        if (usedCard === "ZOMBIE_KITTEN") {
            const deadList = G.players.filter(x => !x.alive);
            if (deadList.length > 0) {
                deadList[0].alive = true;
                deadList[0].cursed = false;
                hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, "BOMB");
                if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
                if (typeof adjustPublicBombsRemaining === "function") adjustPublicBombsRemaining(1);
            }
        }
        G.centerLog += `<br/>🛡️ <b>${victim.name}</b> đã phải hy sinh lá <b>${CARD_INFO[usedCard].vnName}</b> để hóa giải Quỷ Mèo Nổ (Devilcat quay lại bàn)!`;
    } else if (G.gameMode === "coop" && !victim.isBoss) {
        applyCoopTeamLifePenalty(victim, "DEVILCAT", true);
        return;
    } else {
        handlePlayerDeathCleanup(victim);
        G.centerLog += `<br/>💀 <b>${victim.name}</b> không có Gỡ Bom hợp lệ trước Quỷ Mèo Nổ và đã bay màu!`;
    }
    finishTurnStep();
}

function runBotNopeCheck() {
    if (!G.pendingNope || !pendingActionData) return false;
    G.pendingNope.botCheckedNope = true;

    const { player, actionType, targetObj } = pendingActionData;
    let acted = false;

    // Xáo ngẫu nhiên thứ tự kiểm tra Bot để không bao giờ rập khuôn theo số ghế #1 -> #50
    // Bot đang bị Mù Bài (cursed) KHÔNG thể nhìn thấy lá NOPE / Anti-Shuffle trên tay!
    const shuffledBots = G.players.filter(b => b.alive && b.isBot && !b.cursed).sort(() => Math.random() - 0.5);

    // Ưu tiên kiểm tra lá NOW Crystal Corn (Anti-Shuffle) nếu chiêu đang pending là SHUFFLE ở trạng thái chưa bị Nope
    if (actionType === "SHUFFLE" && G.pendingNope.nopeCount % 2 === 0) {
        for (const bot of shuffledBots) {
            if (countUnlockedCard(bot, "ANTI_SHUFFLE_NOW") <= 0) continue;
            if (typeof shouldBotPlayAntiShuffle === "function" && shouldBotPlayAntiShuffle(bot, player, actionType)) {
                consumeSingleUnlockedCard(bot, "ANTI_SHUFFLE_NOW");
                recordPlayedCardToDiscard("ANTI_SHUFFLE_NOW", 1);
                if (nopeInterval) {
                    clearInterval(nopeInterval);
                    nopeInterval = null;
                }
                G.pendingNope = null;
                pendingActionData = null;
                skipNopeVotes.clear();
                G.fxTrigger = {
                    id: nextId(),
                    actionType: "NOPE",
                    cardKey: "ANTI_SHUFFLE_NOW",
                    actorId: bot.id,
                    targetId: player ? player.id : null
                };
                G.centerLog = `🌽⚡ <b>${bot.name}</b> tung lá NOW <b>Ngô Pha Lê (Anti-Shuffle)</b> CHẶN ĐỨNG và hủy bỏ lá <b>Xào Bài</b> của <b>${player ? player.name : 'đối thủ'}</b>!`;
                const curP = getPlayerById(G.currentTurn);
                if (curP && curP.isBot && !curP.thinking) scheduleBotTurn(2200);
                return true;
            }
        }
    }

    for (const bot of shuffledBots) {
        if (countUnlockedCard(bot, "NOPE") <= 0) continue;

        if (typeof shouldBotPlayNope === "function" && shouldBotPlayNope(bot, player, actionType, targetObj, G.pendingNope.nopeCount)) {
            if (!consumeSingleUnlockedCard(bot, "NOPE")) continue;
            recordPlayedCardToDiscard("NOPE", 1);
            const isBossSkill = (G.gameMode === "coop" && player && player.isBoss);
            const hasRuneShield = (G.bossState && (G.bossState.type === 2 || (typeof bossHasMutator === "function" && bossHasMutator("MUT_4_RUNE_SHIELD"))));
            if (isBossSkill && hasRuneShield && !G.bossState.nopeImmunityUsedThisRound && G.pendingNope.nopeCount % 2 === 0) {
                G.bossState.nopeImmunityUsedThisRound = true;
                G.centerLog = `🔮🛡️ <b>KHIÊN PHÉP CỔ NGỮ</b> miễn nhiễm lá <b>NOPE</b> đầu tiên của <b>${bot.name}</b>! Cần lá NOPE thứ 2 để chặn!`;
            } else {
                G.pendingNope.nopeCount++;
            }

            G.pendingNope.cardKey = "NOPE";
            G.pendingNope.actorId = bot.id;
            G.pendingNope.animId = nextId();
            G.pendingNope.timer = 5;
            G.pendingNope.remainingMs = 5000;
            G.pendingNope.totalMs = 5000;
            G.pendingNope.startedAt = Date.now();
            G.pendingNope.expiresAt = Date.now() + 5000;
            G.pendingNope.botCheckedNope = false;
            G.fxTrigger = {
                id: nextId(),
                actionType: (G.pendingNope.nopeCount % 2 === 1) ? "NOPE" : "YUP",
                cardKey: "NOPE",
                actorId: bot.id,
                targetId: player ? player.id : null
            };
            skipNopeVotes.clear();
            G.pendingNope.skipVoters = [];
            G.pendingNope.eligibleSkipIds = getEligibleSkipNopeHumanIds(bot.id);
            acted = true;
            break;
        }
    }
    return acted;
}

function startNopeIntervalLoop() {
    if (nopeInterval) clearInterval(nopeInterval);
    if (!G || !G.pendingNope) return;
    if (typeof G.pendingNope.expiresAt !== "number" || G.pendingNope.expiresAt <= 0) {
        const rem = typeof G.pendingNope.remainingMs === "number" ? G.pendingNope.remainingMs : Math.max(1000, (G.pendingNope.timer || 5) * 1000);
        G.pendingNope.expiresAt = Date.now() + rem;
    }
    // Wall-clock deadline loop (250ms tick): immune to mobile/desktop background tab timer throttling!
    nopeInterval = setInterval(() => {
        if (!G.pendingNope) {
            clearInterval(nopeInterval);
            nopeInterval = null;
            return;
        }
        if (G.paused && G.paused.active) {
            G.pendingNope.remainingMs = Math.max(1000, (G.pendingNope.expiresAt || Date.now()) - Date.now());
            clearInterval(nopeInterval);
            nopeInterval = null;
            return;
        }

        const nowMs = Date.now();
        const remainMs = Math.max(0, (G.pendingNope.expiresAt || nowMs) - nowMs);
        G.pendingNope.remainingMs = remainMs;
        G.pendingNope.timer = Math.ceil(remainMs / 1000);

        if (remainMs <= 3200 && !G.pendingNope.botCheckedNope) {
            const botNoped = runBotNopeCheck();
            if (botNoped) {
                syncState();
                return;
            }
        }

        if (remainMs <= 0) {
            clearInterval(nopeInterval);
            nopeInterval = null;
            resolvePendingAction();
        } else {
            updateNopeTimerOnly();
        }
    }, 250);
}

function getEligibleSkipNopeHumanIds(lastActorId) {
    const aliveConnectedHumans = G.players.filter(x => !x.isBot && x.alive && !x.disconnected);
    if (aliveConnectedHumans.length <= 1) {
        return aliveConnectedHumans.map(x => x.id);
    }
    const others = aliveConnectedHumans.filter(x => Number(x.id) !== Number(lastActorId));
    return (others.length > 0 ? others : aliveConnectedHumans).map(x => x.id);
}

function startNopeCountdown(player, actionType, cardKey, cardName, targetId, demandedCardKey = null, isReinforce = false) {
    let effectiveTargetId = targetId;
    if (actionType === "ATTACK" || actionType === "ATTACK_DEAD") {
        effectiveTargetId = getNextAlivePlayerId(G.currentTurn);
    }
    const targetObj = (effectiveTargetId !== null && effectiveTargetId !== undefined) ? getPlayerById(effectiveTargetId) : null;

    player.customAIChatUsed = false;

    skipNopeVotes.clear();
    const eligibleSkipIds = getEligibleSkipNopeHumanIds(player.id);
    const nowMs = Date.now();
    pendingActionData = { player, actionType, cardKey, cardName, targetObj, demandedCardKey, isReinforce };
    G.pendingNope = {
        animId: nextId(),
        actorId: player.id,
        playerName: player.name,
        actionType: actionType,
        cardKey: cardKey,
        cardName: cardName,
        targetName: targetObj ? targetObj.name : null,
        demandedCardKey: (actionType === "THREE_OF_A_KIND") ? demandedCardKey : null,
        nopeCount: 0,
        timer: 5,
        remainingMs: 5000,
        totalMs: 5000,
        startedAt: nowMs,
        expiresAt: nowMs + 5000,
        botCheckedNope: false,
        skipVoters: [],
        eligibleSkipIds: eligibleSkipIds
    };
    syncState();
    startNopeIntervalLoop();
}

function maybeGrantCoopReinforce(actor, wasReinforce) {
    if (G.gameMode !== "coop" || !G.coop || wasReinforce || !actor || actor.isBot) return;
    if (G.currentTurn !== actor.id && G.currentTurn !== 99) {
        if (actor.id === 0) G.coop.p1Reinforce = true;
        else if (actor.id === 1) G.coop.p2Reinforce = true;
        syncState();
    }
}

// ==================== THỰC THI HIỆU ỨNG BÀI CHUẨN LUẬT 5 PDF ====================
function resolvePendingAction() {
    if (isResolvingPendingAction) return;
    if (nopeInterval) {
        clearInterval(nopeInterval);
        nopeInterval = null;
    }
    if (!G || !G.pendingNope) {
        pendingActionData = null;
        return;
    }

    const nopeSnapshot = G.pendingNope;
    const actionSnapshot = pendingActionData;
    G.pendingNope = null;
    pendingActionData = null;
    skipNopeVotes.clear();

    // Orphan recovery: if host migrated/lagged before pendingActionData synced, NEVER leave nope-modal stuck!
    if (!actionSnapshot || !actionSnapshot.player) {
        G.centerLog = `⚡ Đã tự động đồng bộ lại bàn đấu sau khi kết nối gián đoạn (chiêu ${nopeSnapshot.cardName || "bài"}).`;
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.alive && curP.isBot && !curP.thinking) scheduleBotTurn(1400);
        return;
    }

    isResolvingPendingAction = true;
    try {
        executeResolvedPendingAction(nopeSnapshot.nopeCount || 0, actionSnapshot);
    } catch (err) {
        console.error("[Mèo Nổ] Recovered from resolvePendingAction error:", err);
        G.pendingNope = null;
        pendingActionData = null;
        G.centerLog = `⚡ Đã tự động khôi phục lượt chơi sau sự cố đồng bộ chiêu <b>${actionSnapshot.cardName || ""}</b>!`;
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.alive && curP.isBot && !curP.thinking) scheduleBotTurn(1400);
    } finally {
        isResolvingPendingAction = false;
    }
}

function executeResolvedPendingAction(nopeCount, actionData) {
    const { player, actionType, cardKey, cardName, targetObj, demandedCardKey, isReinforce } = actionData;

    if (nopeCount % 2 === 1) {
        G.centerLog = `🛑 Chiêu <b>${cardName}</b> của <b>${player.name}</b> đã bị <b>NOPE</b> vô hiệu hóa!`;
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot) scheduleBotTurn(2800);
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
            actionType: actionType,
            cardKey: cardKey,
            actorId: player.id,
            targetId: finalTargetObj ? finalTargetObj.id : null
        };
    }

    if (actionType === "BOSS_INTENT_SKILL") {
        resolveBossIntentEffect(player, demandedCardKey);
        return;
    }

    if (actionType === "FIVE_OF_A_KIND") {
        if (G.gameMode === "coop") {
            const boss = G.players.find(x => x.isBoss && x.alive);
            if (boss) {
                applyBossDamage(boss, 100, cardKey, true, player.id);
                G.centerLog = `🌟💥 <b>BỘ 5 MÈO XUYÊN GIÁP!</b> <b>${player.name}</b> xả 5 lá Mèo khác loại gây <b>100 Sát Thương Chuẩn</b> xuyên thẳng mọi lớp Giáp của Boss!`;
                if (checkWinCondition()) return;
            }
        }
        if (!player.isBot && G.discardPile.length > 0) {
            G.waitingDiscardPick = { playerId: player.id, playerName: player.name };
            if (G.gameMode !== "coop") {
                G.centerLog = `🌟 <b>${player.name}</b> đánh <b>Bộ 5 Lá Khác Nhau</b> và đang chọn 1 lá bài từ Khay Bài Đã Đánh!`;
            }
            syncState();
            return;
        } else if (player.isBot && G.discardPile.length > 0) {
            let pickIdx = G.discardPile.lastIndexOf(demandedCardKey);
            if (pickIdx === -1) pickIdx = G.discardPile.length - 1;
            const taken = G.discardPile.splice(pickIdx, 1)[0];
            player.hand.push(taken);
            G.lastPlayedCard = G.discardPile.length > 0 ? G.discardPile[G.discardPile.length - 1] : null;
            if (G.gameMode !== "coop") {
                G.centerLog = `🌟 <b>${player.name}</b> đánh <b>Bộ 5 Lá Khác Nhau</b> và lấy lại lá <b>${CARD_INFO[taken]?.vnName || taken}</b> từ Khay Bài Đã Đánh!`;
            }
            if (handleStolenBombIntoHand(player, taken, false)) return;
            syncState();
            scheduleBotTurn(2800);
            return;
        } else if (G.gameMode === "coop") {
            syncState();
            if (player.isBot) scheduleBotTurn(2800);
            return;
        }
    }

    if (actionType === "SKIP") {
        // PHASE 4 AUG_4_BROTHER_COVER: Bọc Lót Huynh Đệ (P1 đánh SKIP -> giảm cho P2 1 lượt rút ở lượt kế)
        if (G.gameMode === "coop" && G.coop && player.id === 0 && typeof teamHasAugment === "function" && teamHasAugment("AUG_4_BROTHER_COVER")) {
            G.coop.p2CoverDiscount = (G.coop.p2CoverDiscount || 0) + 1;
            G.centerLog = `🛡️🤝 <b>BỌC LÓT HUYNH ĐỆ!</b> <b>${player.name}</b> dùng <b>Bỏ Lượt</b> vừa tự thoát hiểm vừa giảm cho P2 <b>-1 lượt rút</b> ở lượt kế!`;
        } else {
            G.centerLog = `👟 <b>${player.name}</b> đã dùng <b>Bỏ Lượt</b>!`;
        }
        finishTurnStep();
        maybeGrantCoopReinforce(player, isReinforce);
    }
    else if (actionType === "SUPER_SKIP") {
        G.turnsToTake = 1;
        G.isBeenAttacked = false;
        G.lastSlapActive = false;
        G.centerLog = `🚀 <b>${player.name}</b> dùng <b>Siêu Bỏ Lượt</b> xóa sạch toàn bộ mọi lượt phải rút!`;
        advanceNextPlayer();
        maybeGrantCoopReinforce(player, isReinforce);
    }
    else if (actionType === "REVERSE") {
        G.direction *= -1;
        G.coneHolder = player.id;
        G.centerLog = `🔄 <b>${player.name}</b> đeo <b>Vòng Cổ Xấu Hổ 📡</b>, Đảo Chiều vòng đánh và kết thúc 1 lượt!`;
        finishTurnStep();
        maybeGrantCoopReinforce(player, isReinforce);
    }
    else if (actionType === "DRAW_BOTTOM") {
        // PHASE 4 MUT_3_ABYSS_PRESSURE: Áp Suất Đáy Biển (Lá Rút Đáy biến thành lá Bỏ Lượt Skip)
        if (G.gameMode === "coop" && !player.isBoss && typeof bossHasMutator === "function" && bossHasMutator("MUT_3_ABYSS_PRESSURE")) {
            G.centerLog = `🌊🚫 <b>ÁP SUẤT ĐÁY BIỂN!</b> Đáy bộ bài bị khóa nên lá <b>Rút Đáy</b> của <b>${player.name}</b> tự động biến thành <b>Bỏ Lượt (Skip)</b>!`;
            finishTurnStep();
            maybeGrantCoopReinforce(player, isReinforce);
            return;
        }
        if (G.gameMode === "coop" && !player.isBot && typeof teamHasAugment === "function" && teamHasAugment("AUG_5_BOTTOM_SCOUT") && hostDeck.length >= 2) {
            const b1 = CARD_INFO[hostDeck[0] === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : hostDeck[0]]?.vnName || hostDeck[0];
            const b2 = CARD_INFO[hostDeck[1] === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : hostDeck[1]]?.vnName || hostDeck[1];
            G.centerLog = `🔎⬇️ <b>DÒ ĐÁY CẨN TRỌNG!</b> <b>${player.name}</b> soi trước 2 lá cuối <b>[${b1} | ${b2}]</b> và rút lá dưới đáy!`;
        } else {
            G.centerLog = `⬇️ <b>${player.name}</b> dùng <b>Rút Đáy</b> lấy lá cuối cùng của bộ bài!`;
        }
        executeDraw(player, true);
    }
    else if (actionType === "ATTACK") {
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? G.turnsToTake : 0;
        G.turnsToTake = currentRemaining + 2;
        G.isBeenAttacked = true;
        G.lastSlapActive = false;
        G.centerLog = `⚡ <b>${player.name}</b> dùng <b>Tấn Công</b>! <b>${finalTargetObj ? finalTargetObj.name : 'Người kế tiếp'}</b> phải gánh <b>${G.turnsToTake} lượt</b>!`;
        advanceNextPlayer();
        maybeGrantCoopReinforce(player, isReinforce);
    }
    else if (actionType === "ATTACK_DEAD") {
        const deadCount = Math.max(1, G.players.filter(x => !x.alive).length);
        const addTurns = 3 * deadCount;
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? G.turnsToTake : 0;
        G.turnsToTake = currentRemaining + addTurns;
        G.isBeenAttacked = true;
        G.lastSlapActive = false;
        G.centerLog = `👻 <b>${player.name}</b> dùng <b>Tấn Công Vong Hồn</b> (${deadCount} người đã chết = +${addTurns} lượt)! Người kế tiếp phải gánh <b>${G.turnsToTake} lượt</b>!`;
        advanceNextPlayer();
        maybeGrantCoopReinforce(player, isReinforce);
    }
    else if (actionType === "TARGET_ATTACK") {
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? G.turnsToTake : 0;
        G.turnsToTake = currentRemaining + 2;
        G.isBeenAttacked = true;
        G.lastSlapActive = false;
        if (G.sharedFutureView && player.id === G.sharedFutureView.targetId) G.sharedFutureView = null;
        if (onPlayerTurnCompleted(player)) return;
        let nextTId = (finalTargetObj && finalTargetObj.alive) ? finalTargetObj.id : getNextAlivePlayerId(G.currentTurn);
        // PHASE 4 AUG_8_FIREPOWER_RELAY: P1 nhắm Target Attack vào P2 -> Chuyền thẳng sang Boss (99) & cho P2 đánh thêm 1 lá!
        if (G.gameMode === "coop" && G.coop && player.id === 0 && nextTId === 1 && typeof teamHasAugment === "function" && teamHasAugment("AUG_8_FIREPOWER_RELAY")) {
            nextTId = 99;
            G.coop.p2Reinforce = true;
        }
        const prevTurnBeforeTarget = G.currentTurn;
        G.currentTurn = nextTId;
        recordTurnTransition(prevTurnBeforeTarget, nextTId);
        if (G.gameMode === "coop" && G.coop) {
            if (nextTId === 99) {
                G.coop.p1Reinforce = false;
                if (!teamHasAugment("AUG_8_FIREPOWER_RELAY")) G.coop.p2Reinforce = false;
                G.coop.bossSkillUsedThisTurn = false;
            }
        }
        const curTargetP = getPlayerById(G.currentTurn);
        G.centerLog = `🎯 <b>${player.name}</b> dùng <b>Tấn Công Chỉ Định</b> bắt <b>${curTargetP ? curTargetP.name : 'Mục tiêu'}</b> gánh <b>${G.turnsToTake} lượt</b>!`;
        maybeGrantCoopReinforce(player, isReinforce);
        syncState();
        if (curTargetP && curTargetP.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "PERSONAL_ATTACK") {
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? (G.turnsToTake - 1) : 0;
        G.turnsToTake = currentRemaining + 3;
        G.isBeenAttacked = true;
        G.lastSlapActive = false;
        G.centerLog = `🤳 <b>${player.name}</b> dùng <b>Tự Tấn Công 3x</b> (Đi ${G.turnsToTake} lượt liên tiếp)!`;
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "SHUFFLE") {
        shuffleDrawDeck();
        G.centerLog = `🔀 <b>${player.name}</b> đã <b>Xào Bài</b> tung tóe!`;
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "SEE" || actionType === "SEE_5X") {
        const count = actionType === "SEE_5X" ? 5 : 3;
        const topSlice = hostDeck.slice(-count).reverse();
        const topCards = topSlice.map(k => CARD_INFO[k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k].vnName).join(" ➡️ ");

        if (player.isBot && typeof setBotPrivateTopMemory === "function") {
            let safePrefix = 0;
            for (const k of topSlice) {
                if (isBombLikeKey(k)) break;
                safePrefix++;
            }
            const topIsBomb = !!(topSlice[0] && isBombLikeKey(topSlice[0]));
            setBotPrivateTopMemory(player.id, topSlice, topIsBomb, topIsBomb ? 0 : safePrefix);
        }

        const hasTelepathy = (G.gameMode === "coop" && !player.isBoss && typeof teamHasAugment === "function" && teamHasAugment("AUG_1_TELEPATHY"));
        if (!player.isBot || hasTelepathy) {
            const viewerIds = hasTelepathy
                ? G.players.filter(x => !x.isBoss && x.alive && !x.isBot).map(x => x.id)
                : [player.id];
            if (viewerIds.length > 0) {
                G.privatePeekView = {
                    id: nextId(),
                    viewerId: viewerIds[0],
                    viewerIds: viewerIds.length > 1 ? viewerIds : undefined,
                    title: `🔮 XEM TƯƠNG LAI (${topSlice.length} LÁ ĐẦU)`,
                    desc: hasTelepathy
                        ? `🧠 Tâm Linh Tương Thông — ${player.name} chia sẻ ${topSlice.length} lá trên cùng (từ #1 rút đầu tiên):`
                        : `Thứ tự ${topSlice.length} lá trên cùng của chồng bài (từ #1 rút đầu tiên — chỉ mình bạn xem được):`,
                    cards: topSlice,
                    orderedNumbers: true
                };
            }
        }
        G.centerLog = hasTelepathy
            ? `🧠🔮 <b>TÂM LINH TƯƠNG THÔNG:</b> <b>${player.name}</b> chia sẻ ${count} lá đầu bộ bài cho đồng đội: <b>[ ${topCards} ]</b>!`
            : `🔮 <b>${player.name}</b> vừa nhìn lén ${count} lá đầu của bộ bài!`;
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "REVEAL_FUTURE") {
        const topSlice = hostDeck.slice(-3).reverse();
        const topCards = topSlice.map(k => CARD_INFO[k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k].vnName).join(" ➡️ ");
        if (typeof setPublicTopMemory === "function") {
            let safePrefix = 0;
            for (const k of topSlice) {
                if (isBombLikeKey(k)) break;
                safePrefix++;
            }
            const topIsBomb = !!(topSlice[0] && isBombLikeKey(topSlice[0]));
            setPublicTopMemory(topSlice, topIsBomb, topIsBomb ? 0 : safePrefix);
        }
        G.sharedFutureView = {
            id: nextId(),
            fromId: player.id,
            fromName: player.name,
            targetId: -1,
            broadcastAll: true,
            title: `👀 CÔNG KHAI TƯƠNG LAI (${topSlice.length} LÁ ĐẦU)`,
            desc: `${player.name} vừa công khai ${topSlice.length} lá trên cùng của chồng bài cho cả bàn cùng xem (từ #1 rút đầu tiên):`,
            cards: topSlice
        };
        G.centerLog = `👀 <b>CÔNG KHAI 3 LÁ ĐẦU BỘ BÀI:</b> [ ${topCards} ]`;
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "CLAIRVOYANCE") {
        let dist = -1;
        for (let i = hostDeck.length - 1; i >= 0; i--) {
            if (isBombLikeKey(hostDeck[i])) {
                dist = hostDeck.length - i;
                break;
            }
        }
        if (player.isBot && typeof setBotPrivateTopMemory === "function") {
            if (dist === 1) {
                setBotPrivateTopMemory(player.id, [], true, 0);
            } else if (dist > 1) {
                setBotPrivateTopMemory(player.id, [], false, dist - 1);
            } else {
                setBotPrivateTopMemory(player.id, [], false, hostDeck.length);
            }
        }
        if (!player.isBot) {
            const headline = dist !== -1
                ? `Quả Mèo Nổ gần nhất nằm ở vị trí số #${dist} từ trên xuống!`
                : `Không còn quả Mèo Nổ nào trong chồng bài!`;
            const sub = dist === 1
                ? "⚠️ CỰC KỲ NGUY HIỂM: Lá rút kế tiếp trên ĐỈNH chồng bài chính là BOM!"
                : (dist > 1
                    ? `Hiện có ${dist - 1} lá an toàn nằm phía trên quả bom gần nhất (Tổng chồng bài còn ${hostDeck.length} lá).`
                    : `Chồng bài hiện còn ${hostDeck.length} lá và hoàn toàn an toàn.`);
            const tone = dist === 1 ? "danger" : (dist > 1 && dist <= 3 ? "warn" : "safe");
            G.privatePeekView = {
                id: nextId(),
                viewerId: player.id,
                title: "📡 THẤU THỊ WIFI — RADAR DÒ BOM",
                desc: "Kết quả quét tín hiệu bom trong chồng bài rút (Chỉ mình bạn xem được):",
                cards: [],
                highlightBox: {
                    icon: dist === 1 ? "🚨💣" : (dist > 1 ? "📡💣" : "📡✅"),
                    headline,
                    sub,
                    tone
                }
            };
        }
        G.centerLog = `📡 <b>${player.name}</b> dùng <b>Thấu Thị Wifi</b> dò tìm vị trí Mèo Nổ!`;
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "DIG_DEEPER") {
        if (hostDeck.length <= 1) {
            G.centerLog = `⛏️ Chồng bài chỉ còn 1 lá nên <b>Đào Sâu</b> không có tác dụng!`;
            syncState();
            if (player.isBot) scheduleBotTurn(2800);
            return;
        }
        const firstCard = hostDeck.pop();
        const isFaceUpImp = firstCard === "IMPLODING_BOMB_FACEUP";
        const cleanName = CARD_INFO[isFaceUpImp ? "IMPLODING_BOMB" : firstCard].vnName + (isFaceUpImp ? " (ĐANG LẬT NGỬA!)" : "");
        const trapOwner = player.takeThatFrom !== null ? getPlayerById(player.takeThatFrom) : null;
        const hasActiveTrap = !!(trapOwner && trapOwner.alive);

        if (!player.isBot) {
            G.waitingSpecialDecision = {
                type: "DIG_DEEPER",
                playerId: player.id,
                playerName: player.name,
                firstCard: firstCard,
                previewCardKey: firstCard,
                title: hasActiveTrap
                    ? `🧲⛏️ ĐÀO SÂU (DÍNH BẪY CỦA ${trapOwner.name.toUpperCase()})`
                    : `⛏️ ĐÀO SÂU: BẠN VỪA LẬT LÁ ĐẦU TIÊN`,
                desc: hasActiveTrap
                    ? `Lá trên cùng là [${cleanName}]. Do bạn đang dính bẫy Của Tao Nhé, dù bạn chọn bốc lá đầu hay bỏ để rút lá thứ 2 thì lá bạn bốc sẽ BAY THẲNG sang cho ${trapOwner.name} (nếu là Bom thì ${trapOwner.name} phải gỡ hoặc chết)!`
                    : `Lá trên cùng là [${cleanName}]. Bạn muốn giữ nó (kết thúc lượt) hay bỏ nó lại lên đỉnh và bắt buộc rút lá thứ 2 bên dưới?`,
                options: [
                    {
                        choice: "KEEP_FIRST",
                        label: hasActiveTrap
                            ? `🧲 Bốc [${cleanName}] ➡️ Đẩy thẳng cho ${trapOwner.name} & Kết thúc lượt`
                            : `✅ Giữ lá [${cleanName}] vào tay và Kết thúc lượt`,
                        btnClass: hasActiveTrap && isBombLikeKey(firstCard)
                            ? "bg-rose-600 hover:bg-rose-500"
                            : "bg-emerald-600 hover:bg-emerald-500"
                    },
                    {
                        choice: "DRAW_SECOND",
                        label: hasActiveTrap
                            ? `⛏️ Không lấy! Đặt lại lên đỉnh và rút lá thứ 2 giao cho ${trapOwner.name}`
                            : `⛏️ Không lấy! Đặt lại lên đỉnh và rút lá thứ 2 bên dưới`,
                        btnClass: "bg-amber-600 hover:bg-amber-500"
                    }
                ]
            };
            syncState();
            return;
        } else {
            if (hasActiveTrap) {
                if (isBombLikeKey(firstCard)) {
                    deliverDrawnCard(player, firstCard, {
                        fromBottom: false,
                        nonEndingDraw: false,
                        sourceLabel: "Đào Sâu (Dig Deeper)"
                    });
                } else {
                    const valuableGift = ["DEFUSE", "GODCAT", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "SUPER_SKIP", "NOPE"].includes(firstCard);
                    if (valuableGift) {
                        G.centerLog = `⛏️ <b>${player.name}</b> dùng <b>Đào Sâu</b>: Không muốn biếu lá ngon nên đặt lại lên đỉnh và rút lá thứ 2!`;
                        executeDraw(player, false, () => {
                            hostDeck.push(firstCard);
                            if (typeof insertIntoBotMemory === "function") {
                                insertIntoBotMemory(0, firstCard, player.id, true);
                            }
                        });
                    } else {
                        deliverDrawnCard(player, firstCard, {
                            fromBottom: false,
                            nonEndingDraw: false,
                            sourceLabel: "Đào Sâu (Dig Deeper)"
                        });
                    }
                }
            } else if (isBombLikeKey(firstCard)) {
                G.centerLog = `⛏️ <b>${player.name}</b> dùng <b>Đào Sâu</b>: Thấy lá đầu nguy hiểm nên đặt lại lên đỉnh và rút lá thứ 2!`;
                executeDraw(player, false, () => {
                    hostDeck.push(firstCard);
                    if (typeof insertIntoBotMemory === "function") {
                        insertIntoBotMemory(0, firstCard, player.id, true);
                    }
                });
            } else {
                deliverDrawnCard(player, firstCard, {
                    fromBottom: false,
                    nonEndingDraw: false,
                    sourceLabel: "Đào Sâu (Dig Deeper)",
                    normalLogOverride: `⛏️ <b>${player.name}</b> dùng <b>Đào Sâu</b>: Giữ lá đầu tiên vào tay và kết thúc lượt!`
                });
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
        const isFaceUpImp = botCard === "IMPLODING_BOMB_FACEUP";
        const cleanName = CARD_INFO[isFaceUpImp ? "IMPLODING_BOMB" : botCard].vnName + (isFaceUpImp ? " (ĐANG LẬT NGỬA!)" : "");
        const trapOwner = player.takeThatFrom !== null ? getPlayerById(player.takeThatFrom) : null;
        const hasActiveTrap = !!(trapOwner && trapOwner.alive);

        if (!player.isBot) {
            G.waitingSpecialDecision = {
                type: "RAISING_HECK",
                playerId: player.id,
                playerName: player.name,
                bottomCard: botCard,
                previewCardKey: botCard,
                title: hasActiveTrap
                    ? `🧲🔥 TRIỆU HỒI ĐỊA NGỤC (DÍNH BẪY CỦA ${trapOwner.name.toUpperCase()})`
                    : `🔥 TRIỆU HỒI ĐỊA NGỤC: LÁ DƯỚI ĐÁY BỘ BÀI`,
                desc: hasActiveTrap
                    ? `Lá dưới đáy bộ bài là [${cleanName}]. Do bạn đang dính bẫy Của Tao Nhé của ${trapOwner.name}, nếu chọn Bốc/Lấy lá này thì nó sẽ BAY THẲNG sang cho ${trapOwner.name} (kể cả Mèo Nổ / Bom Hẹn Giờ / Mèo Nổ Xám — ${trapOwner.name} phải gỡ hoặc chết)!`
                    : `Lá dưới đáy bộ bài là [${cleanName}]. Chọn lấy vào tay hoặc đặt lên ĐỈNH bộ bài (Dù chọn gì cũng kết thúc lượt của bạn):`,
                options: [
                    {
                        choice: "TAKE_HAND",
                        label: hasActiveTrap
                            ? `🧲 Bốc [${cleanName}] ➡️ Đẩy thẳng cho ${trapOwner.name} & Kết thúc lượt`
                            : `🤲 Lấy [${cleanName}] vào tay và Kết thúc lượt`,
                        btnClass: hasActiveTrap && isBombLikeKey(botCard)
                            ? "bg-rose-600 hover:bg-rose-500"
                            : "bg-emerald-600 hover:bg-emerald-500"
                    },
                    {
                        choice: "PUT_TOP",
                        label: `🔥 Không bốc! Đặt [${cleanName}] lên ĐỈNH bộ bài bẫy người sau (Kết thúc lượt)`,
                        btnClass: "bg-amber-600 hover:bg-amber-500"
                    }
                ]
            };
            syncState();
            return;
        } else {
            if (hasActiveTrap) {
                const valuableGift = ["DEFUSE", "GODCAT", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "SUPER_SKIP", "NOPE"].includes(botCard);
                if (isBombLikeKey(botCard) || !valuableGift) {
                    deliverDrawnCard(player, botCard, {
                        fromBottom: true,
                        nonEndingDraw: false,
                        sourceLabel: "Triệu Hồi Địa Ngục (Raising Heck)"
                    });
                    return;
                } else {
                    hostDeck.push(botCard);
                    if (typeof insertIntoBotMemory === "function") {
                        insertIntoBotMemory(0, botCard, player.id, true);
                    }
                    G.centerLog = `🔥 <b>${player.name}</b> dùng <b>Triệu Hồi Địa Ngục</b> đặt lá dưới đáy lên ĐỈNH bộ bài và kết thúc lượt!`;
                    finishTurnStep();
                    return;
                }
            }
            if (isBombLikeKey(botCard)) {
                hostDeck.push(botCard);
                if (typeof insertIntoBotMemory === "function") {
                    insertIntoBotMemory(0, botCard, player.id, true);
                }
                G.centerLog = `🔥 <b>${player.name}</b> dùng <b>Triệu Hồi Địa Ngục</b> đặt lá dưới đáy lên ĐỈNH bộ bài và kết thúc lượt!`;
                finishTurnStep();
            } else {
                deliverDrawnCard(player, botCard, {
                    fromBottom: true,
                    nonEndingDraw: false,
                    sourceLabel: "Triệu Hồi Địa Ngục (Raising Heck)",
                    normalLogOverride: `🔥 <b>${player.name}</b> dùng <b>Triệu Hồi Địa Ngục</b> lấy lá dưới đáy vào tay và kết thúc lượt!`
                });
            }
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
            const arranged = (typeof chooseSmartAlterOrderForBot === "function")
                ? chooseSmartAlterOrderForBot(player, pulled)
                : pulled.slice();

            arranged.forEach(c => hostDeck.push(c));
            const topToBottom = arranged.slice().reverse();
            if (typeof invalidateOtherBotsTopMemory === "function") {
                invalidateOtherBotsTopMemory([player.id]);
            }
            if (typeof setBotPrivateTopMemory === "function") {
                let safePrefix = 0;
                for (const k of topToBottom) {
                    if (isBombLikeKey(k)) break;
                    safePrefix++;
                }
                const topIsBomb = !!(topToBottom[0] && isBombLikeKey(topToBottom[0]));
                setBotPrivateTopMemory(player.id, topToBottom, topIsBomb, topIsBomb ? 0 : safePrefix);
            }

            if (actionType === "SHARE_FUTURE") {
                applySharedFutureToNextPlayer(player, topToBottom);
            } else {
                G.centerLog = `🪄 <b>${player.name}</b> đã dùng <b>${cardName}</b> tính toán sắp xếp lại đỉnh bộ bài!`;
            }
            syncState();
            if (player.isBot) scheduleBotTurn(2800);
        }
    }
    else if (actionType === "SWAP_TOP_BOTTOM") {
        if (hostDeck.length >= 2) {
            const top = hostDeck.pop();
            const bot = hostDeck.shift();
            hostDeck.push(bot);
            hostDeck.unshift(top);
            G.sharedFutureView = null;
            if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
        }
        G.centerLog = `🔃 <b>${player.name}</b> đã <b>Tráo Đầu Đuôi</b> lá trên cùng và dưới đáy bộ bài!`;
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "CATOMIC_BOMB") {
        const bombs = hostDeck.filter(k => k === "BOMB" || k === "DEVILCAT");
        hostDeck = hostDeck.filter(k => k !== "BOMB" && k !== "DEVILCAT");
        shuffleDrawDeck();
        bombs.forEach(b => hostDeck.push(b));
        G.sharedFutureView = null;
        if (typeof setPublicTopMemory === "function") {
            setPublicTopMemory(bombs.slice().reverse(), bombs.length > 0, 0);
        }
        if (typeof setPublicBombsRemaining === "function" && typeof getPublicEstimatedBombsInDeck === "function") {
            setPublicBombsRemaining(Math.max(getPublicEstimatedBombsInDeck(), bombs.length));
        }
        if (G.matchStats && !player.isBoss) G.matchStats.lastBombTrapSetterId = player.id;
        if (G.gameMode === "coop" && G.coop && typeof teamHasAugment === "function" && teamHasAugment("AUG_16_FORCED_CATOMIC")) {
            G.coop.noEscapeLockRounds = 1;
            G.roguelikeFxTrigger = {
                id: nextId(),
                icon: "☢️🔒",
                title: "BẪY HẠT NHÂN CƯỠNG CHẾ!",
                subtitle: "Toàn bộ Mèo Nổ đã lên đỉnh & KHÓA MỌI BÀI NÉ LƯỢT (Skip/Attack/Reverse) trong 1 vòng!",
                theme: "diamond"
            };
            G.centerLog = `☢️🔒 <b>BẪY HẠT NHÂN CƯỠNG CHẾ!</b> <b>${player.name}</b> đưa ${bombs.length} quả Mèo Nổ lên ĐỈNH và <b>KHÓA TOÀN BỘ BÀI NÉ LƯỢT</b> trong 1 vòng!`;
        } else {
            G.centerLog = `☢️ <b>${player.name}</b> kích hoạt <b>BOM NGUYÊN TỬ</b>: Đưa toàn bộ ${bombs.length} quả Mèo Nổ lên đỉnh bộ bài và kết thúc lượt!`;
        }
        finishTurnStep();
        maybeGrantCoopReinforce(player, isReinforce);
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
            const startArrIdx = Math.max(0, G.players.findIndex(x => x.id === player.id));
            let currArrIdx = startArrIdx;
            for (let step = 0; step < G.players.length; step++) {
                const pl = G.players[currArrIdx];
                if (pl && pl.alive && pl.hand.length > 0) {
                    participants.push(pl);
                    orderIds.push(pl.id);
                }
                currArrIdx = (currArrIdx + G.direction + G.players.length) % G.players.length;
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
            const trapOwner = player.takeThatFrom !== null ? getPlayerById(player.takeThatFrom) : null;
            if (trapOwner && trapOwner.alive) {
                deliverDrawnCard(player, top, {
                    fromBottom: false,
                    nonEndingDraw: false,
                    sourceLabel: "Chôn Giấu (Bury)"
                });
                return;
            }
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
                if (isBombLikeKey(top)) {
                    if (G.turnsToTake <= 1) {
                        hostDeck.push(top);
                        if (typeof insertIntoBotMemory === "function") insertIntoBotMemory(0, top, player.id, false);
                    } else {
                        hostDeck.unshift(top);
                        if (typeof insertIntoBotMemory === "function") insertIntoBotMemory("bottom", top, player.id, false);
                    }
                } else {
                    if (G.turnsToTake > 1) {
                        hostDeck.push(top);
                        if (typeof insertIntoBotMemory === "function") insertIntoBotMemory(0, top, player.id, false);
                    } else {
                        hostDeck.unshift(top);
                        if (typeof insertIntoBotMemory === "function") insertIntoBotMemory("bottom", top, player.id, false);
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
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "CURSE_CAT_BUTT") {
        if (finalTargetObj) {
            finalTargetObj.cursed = true;
            shuffleArray(finalTargetObj.hand);
            G.centerLog = `🍑 <b>${player.name}</b> nguyền rủa <b>${finalTargetObj.name}</b> bị <b>Mù Bài (Úp toàn bộ bài trên tay)</b>!`;
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "TOWER_OF_POWER") {
        player.hasCrown = true;
        if (towerStashPool.length > 0) {
            player.crownStash.push(...towerStashPool.splice(0));
        }
        G.centerLog = `👑 <b>${player.name}</b> đội <b>Vương Miện Tháp Quyền Lực (${player.crownStash.length} lá bảo vệ)</b> lên đầu!`;
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "ILL_TAKE_THAT") {
        if (finalTargetObj) {
            finalTargetObj.takeThatFrom = player.id;
            G.centerLog = `🧲 <b>${player.name}</b> gắn bẫy <b>Của Tao Nhé</b> lên <b>${finalTargetObj.name}</b>!`;
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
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

            const holderDefs = getDefuseCardIndices(holder.hand, holder);
            let usedDef = null;
            if (holderDefs.length > 0) {
                const consumed = consumeDefuseCardsFromHand(holder, 1);
                usedDef = consumed[0] || null;
            }

            if (usedDef) {
                G.centerLog = `🐶💥 <b>MÈO SỦA KÍCH NỔ!</b> <b>${holder.name}</b> giữ lá Mèo Sủa còn lại nên bị phát nổ và mất 1 lá <b>${CARD_INFO[usedDef].vnName}</b>!`;
            } else if (G.gameMode === "coop" && holder.isBoss) {
                applyBossDamage(holder, 100, "BARKING_KITTEN");
                G.centerLog = `🐶💥 <b>MÈO SỦA KÍCH NỔ!</b> Boss <b>${holder.name}</b> dính sát thương <b>-100 HP</b>!`;
                if (checkWinCondition()) return;
            } else if (G.gameMode === "coop" && !holder.isBoss) {
                applyCoopTeamLifePenalty(holder, "BARKING_KITTEN", false);
                return;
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
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "THREE_OF_A_KIND") {
        const dName = CARD_INFO[demandedCardKey]?.vnName || demandedCardKey;
        if (finalTargetObj) {
            if (G.gameMode === "coop" && finalTargetObj.isBoss && !player.isBoss) {
                const { absorbed, hpLoss } = applyBossDamage(finalTargetObj, 75, cardKey, false, player.id);
                if (G.bossState) G.bossState.intentNullified = true;
                let stealMsg = "";
                const foundIdx = finalTargetObj.hand.indexOf(demandedCardKey);
                if (foundIdx !== -1) {
                    const stolen = finalTargetObj.hand.splice(foundIdx, 1)[0];
                    pruneAnnoyLocksForPlayer(finalTargetObj);
                    player.hand.push(stolen);
                    stealMsg = ` + cướp lá <b>${dName}</b>`;
                }
                const shieldNote = absorbed > 0 ? ` (Giáp cản ${absorbed})` : "";
                G.centerLog = `👑💥 <b>BỘ BA PHÁ CHIÊU BOSS!</b> <b>${player.name}</b> gây <b>75 sát thương</b>${shieldNote} (Mất ${hpLoss} HP)${stealMsg} và <b>LÀM GIÁN ĐOẠN 1 KỸ NĂNG CỦA BOSS</b>!`;
                if (checkWinCondition()) return;
            } else if (finalTargetObj.hasCrown && finalTargetObj.crownStash.length > 0) {
                const stolen = finalTargetObj.crownStash.pop();
                player.hand.push(stolen);
                recordVictimCardLossAlert(finalTargetObj, player, stolen, "Đánh Bộ Ba (Vương Miện)");
                G.centerLog = `👑 <b>${finalTargetObj.name}</b> có <b>Tháp Quyền Lực</b> đỡ đòn nên <b>${player.name}</b> chỉ lấy được 1 lá trong Vương Miện!`;
            } else {
                const foundIdx = finalTargetObj.hand.indexOf(demandedCardKey);
                if (foundIdx !== -1) {
                    const stolen = finalTargetObj.hand.splice(foundIdx, 1)[0];
                    if (finalTargetObj.markedCard === stolen) finalTargetObj.markedCard = null;
                    pruneAnnoyLocksForPlayer(finalTargetObj);
                    player.hand.push(stolen);
                    recordVictimCardLossAlert(finalTargetObj, player, stolen, "Đánh Bộ Ba");
                    G.centerLog = `👑 <b>ĐÁNH BỘ BA TRÚNG PHÓC!</b> <b>${player.name}</b> đã chỉ định và lột sạch lá <b>${dName}</b> từ tay <b>${finalTargetObj.name}</b>!`;
                    if (checkStreakingBombExplosion(finalTargetObj)) return;
                    if (handleStolenBombIntoHand(player, stolen)) return;
                } else {
                    G.centerLog = `💨 <b>ĐÁNH BỘ BA HỤT!</b> <b>${player.name}</b> đòi lá <b>${dName}</b> nhưng trên tay <b>${finalTargetObj.name}</b> không có lá này!`;
                }
            }
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "PAIR") {
        if (finalTargetObj) {
            if (G.gameMode === "coop" && finalTargetObj.isBoss && !player.isBoss) {
                const { absorbed, hpLoss } = applyBossDamage(finalTargetObj, 40, cardKey, false, player.id);
                let stealMsg = "";
                if (finalTargetObj.hand.length > 0) {
                    const sIdx = Math.floor(Math.random() * finalTargetObj.hand.length);
                    const stolen = finalTargetObj.hand.splice(sIdx, 1)[0];
                    pruneAnnoyLocksForPlayer(finalTargetObj);
                    player.hand.push(stolen);
                    stealMsg = " + giật 1 lá bài";
                }
                const shieldNote = absorbed > 0 ? ` (Giáp cản ${absorbed})` : "";
                G.centerLog = `🔥💥 <b>ĐÁNH ĐÔI CẤU MÁU BOSS!</b> <b>${player.name}</b> gây <b>40 sát thương</b>${shieldNote} (Mất ${hpLoss} HP)${stealMsg} lên <b>${finalTargetObj.name}</b>!`;
                if (checkWinCondition()) return;
            } else if (finalTargetObj.hasCrown && finalTargetObj.crownStash.length > 0) {
                const stolen = finalTargetObj.crownStash.pop();
                player.hand.push(stolen);
                recordVictimCardLossAlert(finalTargetObj, player, stolen, "Đánh Đôi (Vương Miện)");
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
                    pruneAnnoyLocksForPlayer(finalTargetObj);
                    player.hand.push(stolen);
                    recordVictimCardLossAlert(finalTargetObj, player, stolen, "Đánh Đôi");
                    G.centerLog = `🐾 <b>${player.name}</b> đánh đôi cướp ngẫu nhiên 1 lá bài từ tay <b>${finalTargetObj.name}</b>!`;
                    if (checkStreakingBombExplosion(finalTargetObj)) return;
                    if (handleStolenBombIntoHand(player, stolen)) return;
                }
            }
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "FAVOR") {
        if (finalTargetObj) {
            // PHASE 4 AUG_11_DECOY_MANEUVER: Nghi Binh (Đánh Favor vào đồng đội -> Không lấy bài mà giúp đồng đội Tàng Hình miễn nhiễm kỹ năng Boss 1 vòng)
            if (G.gameMode === "coop" && G.coop && !player.isBoss && !finalTargetObj.isBoss && typeof teamHasAugment === "function" && teamHasAugment("AUG_11_DECOY_MANEUVER")) {
                if (!Array.isArray(G.coop.decoyProtectedIds)) G.coop.decoyProtectedIds = [];
                if (!G.coop.decoyProtectedIds.includes(finalTargetObj.id)) {
                    G.coop.decoyProtectedIds.push(finalTargetObj.id);
                }
                G.roguelikeFxTrigger = {
                    id: nextId(),
                    icon: "🎭🛡️",
                    title: "NGHI BINH TÀNG HÌNH!",
                    subtitle: `${finalTargetObj.name} được miễn nhiễm hoàn toàn khỏi kỹ năng chỉ định & nội tại của Boss trong vòng này!`,
                    theme: "gold"
                };
                G.centerLog = `🎭🛡️ <b>NGHI BINH!</b> <b>${player.name}</b> đánh <b>Xin Xỏ</b> lên <b>${finalTargetObj.name}</b> — Không lấy bài mà giúp <b>${finalTargetObj.name}</b> <b>TÀNG HÌNH</b> miễn nhiễm kỹ năng Boss trong vòng này!`;
                syncState();
                if (player.isBot) scheduleBotTurn(2800);
                return;
            }
            if (finalTargetObj.hasCrown && finalTargetObj.crownStash.length > 0) {
                const stolen = finalTargetObj.crownStash.pop();
                player.hand.push(stolen);
                recordVictimCardLossAlert(finalTargetObj, player, stolen, "Xin Xỏ (Vương Miện)");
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
                    pruneAnnoyLocksForPlayer(finalTargetObj);
                    player.hand.push(stolen);
                    G.centerLog = `🥺 <b>${finalTargetObj.name}</b> đã chọn 1 lá bài trên tay và đưa cho <b>${player.name}</b>!`;
                    if (checkStreakingBombExplosion(finalTargetObj)) return;
                    if (handleStolenBombIntoHand(player, stolen)) return;
                }
            }
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
    else if (actionType === "AMATEUR_ARCHAEOLOGY") {
        if (G.discardPile.length === 0) {
            G.centerLog = `🏺 Khay Bài Đã Đánh hiện trống nên <b>Khảo Cổ Nghiệp Dư</b> không nhét được lá nào!`;
            syncState();
            if (player.isBot) scheduleBotTurn(2500);
            return;
        }
        if (!player.isBot) {
            G.waitingDiscardPick = {
                playerId: player.id,
                playerName: player.name,
                mode: "ARCHAEOLOGY",
                excludeIdx: Math.max(0, G.discardPile.length - 1)
            };
            G.centerLog = `🏺 <b>${player.name}</b> dùng <b>Khảo Cổ Nghiệp Dư</b> đang chọn 1 lá bài từ Khay Bài Đã Đánh!`;
            syncState();
            return;
        } else {
            const availLen = G.discardPile.length > 1 ? G.discardPile.length - 1 : G.discardPile.length;
            let pickIdx = Math.floor(Math.random() * availLen);
            const preferredArch = ["BOMB", "DEVILCAT", "TIMEBOMB_KITTEN", "SUPER_SKIP", "TRIPLE_SLAP", "ATTACK", "DEFUSE"];
            for (const pk of preferredArch) {
                const found = G.discardPile.slice(0, availLen).lastIndexOf(pk);
                if (found !== -1) { pickIdx = found; break; }
            }
            const taken = G.discardPile.splice(pickIdx, 1)[0];
            G.lastPlayedCard = G.discardPile.length > 0 ? G.discardPile[G.discardPile.length - 1] : null;
            const randPos = Math.floor(Math.random() * (hostDeck.length + 1));
            hostDeck.splice(randPos, 0, taken);
            G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
            if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
            G.centerLog = `🏺 <b>${player.name}</b> dùng <b>Khảo Cổ Nghiệp Dư</b> chọn lá <b>${CARD_INFO[taken]?.vnName || taken}</b> nhét ngẫu nhiên vào Chồng Bài Rút!`;
            syncState();
            scheduleBotTurn(2500);
        }
    }
    else if (actionType === "CREEPY_PEEKY") {
        const tgt = (finalTargetObj && finalTargetObj.alive) ? finalTargetObj : pickBestTargetForBot(player, true);
        if (tgt) {
            if (!player.isBot) {
                G.privatePeekView = {
                    id: nextId(),
                    viewerId: player.id,
                    title: `👀 NHÌN TRỘM BÀI CỦA ${tgt.name.toUpperCase()}`,
                    desc: `Toàn bộ ${tgt.hand.length} lá bài trên tay ${tgt.name} (Chỉ mình bạn xem được):`,
                    cards: tgt.hand.slice()
                };
                G.centerLog = `👀 <b>${player.name}</b> dùng <b>Nhìn Trộm (Creepy Peeky)</b> xem bí mật toàn bộ bài trên tay <b>${tgt.name}</b>!`;
                syncState();
                return;
            } else {
                if (typeof recordBotHandPeek === "function") {
                    recordBotHandPeek(player.id, tgt.id, tgt.hand);
                }
                G.centerLog = `👀 <b>${player.name}</b> dùng <b>Nhìn Trộm (Creepy Peeky)</b> soi sạch bài trên tay <b>${tgt.name}</b>!`;
            }
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2500);
    }
    else if (actionType === "SEE_1X") {
        if (hostDeck.length > 0) {
            const topCard = hostDeck[hostDeck.length - 1];
            if (player.isBot && typeof setBotPrivateTopMemory === "function") {
                const isB = isBombLikeKey(topCard);
                setBotPrivateTopMemory(player.id, [topCard], isB, isB ? 0 : 1);
            }
            if (!player.isBot) {
                G.privatePeekView = {
                    id: nextId(),
                    viewerId: player.id,
                    title: "👁️1x XEM TƯƠNG LAI (1 LÁ)",
                    desc: "Lá trên cùng của chồng bài rút (Chỉ mình bạn thấy):",
                    cards: [topCard],
                    orderedNumbers: true
                };
                G.centerLog = `👁️ <b>${player.name}</b> dùng <b>Xem Tương Lai (1x)</b> soi bí mật 1 lá trên cùng!`;
                syncState();
                return;
            }
            G.centerLog = `👁️ <b>${player.name}</b> dùng <b>Xem Tương Lai (1x)</b> soi bí mật 1 lá trên cùng!`;
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2500);
    }
    else if (actionType === "TRIPLE_SLAP") {
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? G.turnsToTake : 0;
        G.turnsToTake = currentRemaining + 3;
        G.isBeenAttacked = true;
        G.lastSlapActive = true;
        if (G.sharedFutureView && player.id === G.sharedFutureView.targetId) G.sharedFutureView = null;
        if (onPlayerTurnCompleted(player)) return;
        const nextTId = (finalTargetObj && finalTargetObj.alive) ? finalTargetObj.id : getNextAlivePlayerId(G.currentTurn);
        const prevTurnBeforeSlap3 = G.currentTurn;
        G.currentTurn = nextTId;
        recordTurnTransition(prevTurnBeforeSlap3, nextTId);
        const curTargetP = getPlayerById(G.currentTurn);
        G.centerLog = `👋🔥 <b>${player.name}</b> tung <b>Tam Tát (Triple Slap)</b> chỉ định <b>${curTargetP ? curTargetP.name : 'Mục tiêu'}</b> phải đi <b>${G.turnsToTake} lượt liên tiếp</b>!`;
        maybeGrantCoopReinforce(player, isReinforce);
        syncState();
        if (curTargetP && curTargetP.isBot) scheduleBotTurn(2600);
    }
    else if (actionType === "SLAP_1X") {
        const wasSlapChain = !!G.lastSlapActive;
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? G.turnsToTake : 0;
        G.turnsToTake = currentRemaining + 1;
        G.isBeenAttacked = true;
        G.lastSlapActive = true;
        if (wasSlapChain && finalTargetObj && finalTargetObj.alive && finalTargetObj.id !== player.id) {
            if (G.sharedFutureView && player.id === G.sharedFutureView.targetId) G.sharedFutureView = null;
            if (onPlayerTurnCompleted(player)) return;
            const prevTurnBeforeSlap1 = G.currentTurn;
            G.currentTurn = finalTargetObj.id;
            recordTurnTransition(prevTurnBeforeSlap1, finalTargetObj.id);
            G.centerLog = `👋💥 <b>TÁT CHỒNG TÁT!</b> <b>${player.name}</b> phản tát chỉ định <b>${finalTargetObj.name}</b> phải gánh toàn bộ <b>${G.turnsToTake} lượt</b>!`;
            maybeGrantCoopReinforce(player, isReinforce);
            syncState();
            if (finalTargetObj.isBot) scheduleBotTurn(2600);
        } else {
            const nextId = getNextAlivePlayerId(G.currentTurn);
            const nextP = getPlayerById(nextId);
            G.centerLog = `👋 <b>${player.name}</b> dùng <b>Tát (Slap 1x)</b> kết thúc lượt và đẩy <b>${G.turnsToTake} lượt</b> sang <b>${nextP ? nextP.name : 'Người kế tiếp'}</b>!`;
            advanceNextPlayer();
            maybeGrantCoopReinforce(player, isReinforce);
        }
    }
    else if (actionType === "COIN_TOSS") {
        const isHeads = Math.random() < 0.5;
        if (isHeads) {
            if (!player.isBot) {
                const aliveList = G.players.filter(x => x.alive).sort((a, b) => (a.id === player.id ? 1 : (b.id === player.id ? -1 : 0)));
                G.waitingSpecialDecision = {
                    type: "COIN_TOSS_HEADS",
                    playerId: player.id,
                    playerName: player.name,
                    previewCardKey: "COIN_TOSS",
                    title: "🪙 ĐỒNG XU RA MẶT NGỬA (HEADS)!",
                    desc: "Chúc mừng! Chọn 1 người chơi bất kỳ trên bàn phải rút ngay 1 lá bài:",
                    options: aliveList.map(x => ({
                        choice: `TARGET_${x.id}`,
                        label: `${x.avatar} ${x.name}${x.id === player.id ? ' (Tự rút)' : ` (${x.hand.length} lá)`}`,
                        btnClass: x.id === player.id ? "bg-emerald-600 hover:bg-emerald-500" : "bg-amber-600 hover:bg-amber-500"
                    }))
                };
                G.centerLog = `🪙 <b>${player.name}</b> tung Đồng Xu ra <b>MẶT NGỬA</b>! Đang chọn người phải rút bài...`;
                syncState();
                return;
            } else {
                const knowNow = (typeof getBotTopKnowledge === "function") ? getBotTopKnowledge(player) : { knownSafe: 0, isTopDead: false };
                const isSafeTop = knowNow.knownSafe > 0 && !knowNow.isTopDead;
                const chosenT = isSafeTop ? player : (pickBestTargetForBot(player, false, true) || player);
                G.centerLog = `🪙 <b>${player.name}</b> tung Đồng Xu ra <b>MẶT NGỬA</b> và chỉ định <b>${chosenT.name}</b> rút ngay 1 lá bài!`;
                executeDraw(chosenT, false, null, true);
                if (!G.winner && !G.waitingInsert && player.alive && G.currentTurn === player.id) {
                    syncState();
                    scheduleBotTurn(2500);
                }
                return;
            }
        } else {
            G.centerLog = `🪙 <b>${player.name}</b> tung Đồng Xu ra <b>MẶT SẤP (TAILS)</b> và phải tự rút ngay 1 lá bài!`;
            executeDraw(player, false, null, true);
            if (!G.winner && !G.waitingInsert && player.alive && G.currentTurn === player.id) {
                syncState();
                if (player.isBot) scheduleBotTurn(2500);
            }
            return;
        }
    }
    else if (actionType === "ANTI_SHUFFLE_ROLLCALL") {
        const bombs = hostDeck.filter(k => k === "BOMB" || k === "DEVILCAT" || k === "IMPLODING_BOMB" || k === "IMPLODING_BOMB_FACEUP");
        hostDeck = hostDeck.filter(k => k !== "BOMB" && k !== "DEVILCAT" && k !== "IMPLODING_BOMB" && k !== "IMPLODING_BOMB_FACEUP");
        shuffleDrawDeck();
        bombs.forEach(b => hostDeck.push(b));
        G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
        G.sharedFutureView = null;
        if (typeof setPublicTopMemory === "function") {
            setPublicTopMemory(bombs.slice().reverse(), bombs.length > 0, 0);
        }
        if (typeof setPublicBombsRemaining === "function" && typeof getPublicEstimatedBombsInDeck === "function") {
            setPublicBombsRemaining(Math.max(getPublicEstimatedBombsInDeck(), bombs.length));
        }
        const nextId = getNextAlivePlayerId(G.currentTurn);
        G.antiShuffleBanForPlayerId = nextId;
        const nextP = getPlayerById(nextId);
        G.centerLog = `📣🚫 <b>KITTEN ROLL CALL!</b> <b>${player.name}</b> đưa toàn bộ <b>${bombs.length} quả Mèo Nổ</b> lên ĐỈNH chồng bài và <b>CẤM ${nextP ? nextP.name : 'người kế tiếp'} dùng Xào Bài</b>!`;
        syncState();
        if (player.isBot) scheduleBotTurn(2500);
    }
    else if (actionType === "STEAL_A_CARD") {
        const tgt = (finalTargetObj && finalTargetObj.alive) ? finalTargetObj : pickBestTargetForBot(player, true);
        if (tgt) {
            if (tgt.hasCrown && tgt.crownStash.length > 0) {
                const stolen = tgt.crownStash.pop();
                player.hand.push(stolen);
                recordVictimCardLossAlert(tgt, player, stolen, "Trộm Bài (Vương Miện)");
                G.centerLog = `👑 <b>${tgt.name}</b> có <b>Tháp Quyền Lực</b> chắn đòn nên <b>${player.name}</b> lấy 1 lá từ Vương Miện!`;
            } else if (tgt.hand.length > 0) {
                const sIdx = Math.floor(Math.random() * tgt.hand.length);
                const stolen = tgt.hand.splice(sIdx, 1)[0];
                if (tgt.markedCard === stolen) tgt.markedCard = null;
                pruneAnnoyLocksForPlayer(tgt);
                player.hand.push(stolen);
                recordVictimCardLossAlert(tgt, player, stolen, "Trộm Bài");
                G.centerLog = `🥷 <b>${player.name}</b> dùng <b>Cướp Bài (Steal A Card)</b> giật ngẫu nhiên 1 lá bài từ tay <b>${tgt.name}</b>!`;
                if (checkStreakingBombExplosion(tgt)) return;
                if (handleStolenBombIntoHand(player, stolen)) return;
            }
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2500);
    }
    else if (actionType === "ANNOY") {
        const tgt = (finalTargetObj && finalTargetObj.alive) ? finalTargetObj : pickBestTargetForBot(player, true);
        if (tgt && tgt.hand.length > 0) {
            const candidates = [];
            for (let i = 0; i < tgt.hand.length; i++) {
                const k = tgt.hand[i];
                if (!["BOMB", "DEVILCAT", "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "TIMEBOMB_KITTEN"].includes(k)) {
                    candidates.push({ idx: i, key: k, locked: isHandIndexLocked(tgt, i) });
                }
            }
            const pool = candidates.filter(c => !c.locked);
            const finalPool = pool.length > 0 ? pool : candidates;
            if (finalPool.length > 0) {
                let picked = finalPool[Math.floor(Math.random() * finalPool.length)];
                // CHỈ ưu tiên khóa lá đích danh nếu Bot HỢP PHÁP biết lá đó (bị Đánh Dấu công khai hoặc chính bot đó từng dùng Creepy Peeky soi)!
                if (player.isBot && typeof botKnowsTargetHasCard === "function") {
                    const prio = ["DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "GODCAT", "NOPE", "SUPER_SKIP", "TRIPLE_SLAP", "ATTACK"];
                    for (const pk of prio) {
                        if (!botKnowsTargetHasCard(player, tgt, pk)) continue;
                        const hit = finalPool.find(c => c.key === pk);
                        if (hit) { picked = hit; break; }
                    }
                }
                if (!Array.isArray(tgt.annoyedLocks)) tgt.annoyedLocks = [];
                tgt.annoyedLocks.push({ cardKey: picked.key, turnsLeft: 2 });
                const lockCardName = CARD_INFO[picked.key]?.vnName || picked.key;
                G.centerLog = `😈🔒 <b>${player.name}</b> dùng <b>Quấy Rối (Annoy)</b> KHÓA 1 lá bài trên tay <b>${tgt.name}</b> trong <b>2 lượt</b>!`;
                if (!player.isBot) {
                    G.privatePeekView = {
                        id: nextId(),
                        viewerId: player.id,
                        title: `😈🔒 ĐÃ KHÓA BÀI CỦA ${tgt.name.toUpperCase()}`,
                        desc: `Lá [${lockCardName}] trên tay ${tgt.name} đã bị khóa vô hiệu hóa trong 2 lượt (Chỉ mình bạn biết lá nào bị khóa):`,
                        cards: [picked.key]
                    };
                }
                syncState();
                if (player.isBot) scheduleBotTurn(2500);
                return;
            } else {
                G.centerLog = `😈 <b>${player.name}</b> dùng <b>Quấy Rối</b> lên <b>${tgt.name}</b> nhưng đối thủ không có lá hợp lệ để khóa!`;
            }
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2500);
    }
    else if (actionType === "FLIP_FLOP") {
        hostDeck.reverse();
        G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
        G.sharedFutureView = null;
        if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
        G.centerLog = `🐟🔄 <b>${player.name}</b> kích hoạt <b>Lật Đảo Ngược (Flip Flop)</b> đảo ngược hoàn toàn thứ tự Chồng Bài Rút!`;
        syncState();
        if (player.isBot) scheduleBotTurn(2500);
    }
    else if (actionType === "DISCARD_FORCE") {
        const tgt = (finalTargetObj && finalTargetObj.alive) ? finalTargetObj : pickBestTargetForBot(player, true);
        if (tgt && tgt.hand.length > 0) {
            const dIdx = Math.floor(Math.random() * tgt.hand.length);
            const discarded = tgt.hand.splice(dIdx, 1)[0];
            if (tgt.markedCard === discarded) tgt.markedCard = null;
            pruneAnnoyLocksForPlayer(tgt);
            recordPlayedCardToDiscard(discarded, 1);
            recordVictimCardLossAlert(tgt, player, discarded, "Ép Bỏ Bài");
            G.centerLog = `🗑️💥 <b>${player.name}</b> dùng <b>Ép Bỏ Bài (Discard)</b> khiến <b>${tgt.name}</b> phải bỏ lá <b>${CARD_INFO[discarded]?.vnName || discarded}</b> vào Khay Đã Đánh!`;
            if (checkStreakingBombExplosion(tgt)) return;
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2500);
    }
    else if (actionType === "SEARCH") {
        const count = Math.min(5, hostDeck.length);
        const pulled = [];
        for (let i = 0; i < count; i++) pulled.push(hostDeck.pop());
        if (pulled.length > 0) {
            if (!player.isBot) {
                G.waitingSearch = { playerId: player.id, cards: pulled };
                G.centerLog = `🔎 <b>${player.name}</b> dùng <b>Tìm Kiếm (Search)</b> xem ${count} lá đầu để giữ lại 1 lá...`;
                syncState();
                return;
            } else {
                const trapOwner = player.takeThatFrom !== null ? getPlayerById(player.takeThatFrom) : null;
                const hasActiveTrap = !!(trapOwner && trapOwner.alive);
                let pickIdx = -1;
                if (hasActiveTrap) {
                    const bombPrio = ["IMPLODING_BOMB_FACEUP", "BOMB", "DEVILCAT", "TIMEBOMB_KITTEN", "IMPLODING_BOMB"];
                    for (const bk of bombPrio) {
                        const hit = pulled.indexOf(bk);
                        if (hit !== -1) { pickIdx = hit; break; }
                    }
                    if (pickIdx === -1) {
                        pickIdx = pulled.findIndex(k => CARD_INFO[k]?.isCat && !CARD_INFO[k]?.isWildCat);
                    }
                } else {
                    const prio = ["DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "GODCAT", "SUPER_SKIP", "TRIPLE_SLAP", "TARGET_ATTACK", "NOPE", "ATTACK", "SKIP", "ALTER_5X", "SEE_5X"];
                    pickIdx = pulled.findIndex(k => !k.includes("BOMB") && k !== "DEVILCAT");
                    for (const pk of prio) {
                        const hit = pulled.indexOf(pk);
                        if (hit !== -1) { pickIdx = hit; break; }
                    }
                }
                if (pickIdx === -1) pickIdx = 0;
                const picked = pulled.splice(pickIdx, 1)[0];
                pulled.forEach(c => hostDeck.push(c));
                shuffleDrawDeck();
                G.sharedFutureView = null;
                if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
                deliverDrawnCard(player, picked, {
                    fromBottom: false,
                    nonEndingDraw: true,
                    sourceLabel: "Tìm Kiếm (Search)",
                    normalLogOverride: `🔎 <b>${player.name}</b> dùng <b>Tìm Kiếm (Search)</b> giữ lại 1 lá bí mật lên tay và xào tung phần còn lại!`
                });
                return;
            }
        }
        syncState();
        if (player.isBot) scheduleBotTurn(2500);
    }
    else if (actionType === "CHARITY_CASE") {
        const aliveCount = Math.max(1, G.players.filter(x => x.alive).length);
        G.waitingCharityDraws = { playerId: player.id, remaining: aliveCount };
        G.centerLog = `🎁 <b>${player.name}</b> kích hoạt <b>Từ Thiện (Charity Case)</b> — Phải rút ngay <b>${aliveCount} lá bài</b> rồi kết thúc lượt!`;
        stepCharityCaseDraws(player);
        return;
    }
    else {
        G.centerLog = `✨ <b>${player.name}</b> vừa đánh lá <b>${cardName}</b>!`;
        syncState();
        if (player.isBot) scheduleBotTurn(2800);
    }
}

// ==================== CO-OP BOSS RAID HELPERS (SKILL, DAMAGE, PASSIVES, NUCLEAR BOMB, EMERGENCY SAVE) ====================
function getDefuseCardIndices(hand, playerObj = null) {
    if (!Array.isArray(hand)) return [];
    const indices = [];
    ["DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "GODCAT"].forEach(key => {
        for (let i = 0; i < hand.length; i++) {
            if (hand[i] === key && (!playerObj || !isHandIndexLocked(playerObj, i))) {
                indices.push(i);
            }
        }
    });
    return indices;
}

function consumeDefuseCardsFromHand(playerObj, count) {
    const consumed = [];
    if (!playerObj || !Array.isArray(playerObj.hand) || count <= 0) return consumed;
    for (let c = 0; c < count; c++) {
        let usedKey = null;
        for (const key of ["DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "GODCAT"]) {
            if (consumeSingleUnlockedCard(playerObj, key)) {
                usedKey = key;
                break;
            }
        }
        if (!usedKey) break;
        consumed.push(usedKey);
        recordPlayedCardToDiscard(usedKey, 1);
        botMemory.defusesUsedCount[playerObj.id] = (botMemory.defusesUsedCount[playerObj.id] || 0) + 1;
    }
    return consumed;
}

function checkCoopSuddenDeathResupply() {
    if (G.gameMode !== "coop" || !G.coop || G.coop.bossHp <= 0) return;
    if (hostDeck.length < 3) {
        if (G.discardPile && G.discardPile.length > 0) {
            hostDeck.push(...G.discardPile);
            G.discardPile = [];
            G.lastPlayedCard = null;
        }
        hostDeck.push("BOMB");
        shuffleDrawDeck();
        if (typeof adjustPublicBombsRemaining === "function") adjustPublicBombsRemaining(1);
        G.centerLog = `🔥 <b>SUDDEN DEATH!</b> Bộ bài cạn dưới 3 lá — Đã tái chế toàn bộ Khay Bài Đánh và bơm thêm <b>+1 Mèo Nổ</b> vào chồng bài!`;
    }
}

function applyBossDamage(boss, rawDmg, bombKey = "BOMB", bypassShield = false, creditPlayerId = null) {
    if (!G.coop) return { absorbed: 0, hpLoss: 0, layerBroken: false };
    G.boomTriggerCount++;
    if (bombKey) {
        G.lastPlayedCard = bombKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : bombKey;
    }

    if (G.matchStats) {
        const cid = (creditPlayerId !== null && creditPlayerId !== undefined) ? creditPlayerId : (G.matchStats.lastBombTrapSetterId || 0);
        if (cid === 1) G.matchStats.p2Damage = (G.matchStats.p2Damage || 0) + rawDmg;
        else G.matchStats.p1Damage = (G.matchStats.p1Damage || 0) + rawDmg;
        G.matchStats.lastAttackerId = cid;
    }

    let remaining = rawDmg;
    let absorbed = 0;
    let layerBroken = false;

    if (!bypassShield) {
        if (G.bossState && G.bossState.type === 4 && G.bossState.shieldLayers > 0) {
            let buf = G.bossState.ironLayerBuffer > 0 ? G.bossState.ironLayerBuffer : 100;
            const blockedIron = Math.min(buf, remaining);
            buf -= blockedIron;
            remaining -= blockedIron;
            absorbed += blockedIron;
            if (buf <= 0) {
                G.bossState.shieldLayers = Math.max(0, G.bossState.shieldLayers - 1);
                G.bossState.ironLayerBuffer = G.bossState.shieldLayers > 0 ? 100 : 0;
                layerBroken = true;
            } else {
                G.bossState.ironLayerBuffer = buf;
            }
        }

        const currentShield = Math.max(0, G.coop.bossShield || 0);
        const blockedVirtual = Math.min(currentShield, remaining);
        G.coop.bossShield = currentShield - blockedVirtual;
        remaining -= blockedVirtual;
        absorbed += blockedVirtual;
    }

    const hpLoss = remaining;
    G.coop.bossHp = Math.max(0, (G.coop.bossHp || 0) - hpLoss);

    let extraEventLog = "";
    if (G.bossState && (G.bossState.type === 1 || G.bossState.type === 2 || G.bossState.type === 3) &&
        G.coop.bossHp > 0 && G.coop.bossHp < (G.coop.bossMaxHp * 0.5) && !G.bossState.enrageTriggered) {
        G.bossState.enrageTriggered = true;
        extraEventLog = G.bossState.type === 1
            ? " 🔥 <b>MÈO BÉO CUỒNG NỘ (&lt;50% HP)!</b> Cuối mỗi vòng sẽ nuốt bài CẢ 2 NGƯỜI và hồi +15 HP mỗi lá!"
            : (G.bossState.type === 2
                ? " 🔮🔥 <b>PHÁP SƯ CUỒNG NỘ (&lt;50% HP)!</b> Mọi người chơi bắt buộc phải rút 2 lá mỗi lượt!"
                : " 🌋 <b>DUNG NHAM CUỒNG NỘ (&lt;50% HP)!</b> Cuối mỗi vòng tự động xào tung bộ bài!");
    }

    if (G.bossState && G.bossState.type === 4 && G.coop.bossHp > 0 && G.coop.bossHp < 100 && !G.bossState.selfDestructTriggered) {
        G.bossState.selfDestructTriggered = true;
        G.bossState.enrageTriggered = true;
        hostDeck.push("BOMB", "BOMB", "BOMB");
        if (typeof adjustPublicBombsRemaining === "function") adjustPublicBombsRemaining(3);
        if (typeof setPublicTopMemory === "function") {
            const curQ = Array.isArray(botMemory.publicKnownQueue) ? botMemory.publicKnownQueue.slice() : [];
            setPublicTopMemory(["BOMB", "BOMB", "BOMB", ...curQ], true, 0);
        }
        extraEventLog = " 🤖⚠️ <b>TITAN TỰ HỦY (&lt;100 HP)!</b> Đã nhét thẳng <b>3 QUẢ MÈO NỔ lên ĐỈNH</b> bộ bài!";
    }

    if (G.coop.bossHp <= 0 && boss) {
        boss.alive = false;
    }
    if (extraEventLog) {
        G.centerLog = (G.centerLog || "") + extraEventLog;
    }
    return { absorbed, hpLoss, layerBroken };
}

function executeBossIntentSkill(boss) {
    if (!G.coop || !boss || !boss.alive) return;
    const intent = drawNextBossIntent();
    G.coop.bossSkillUsedThisTurn = true;

    const intentCardMap = {
        "ATTACK": "ATTACK",
        "TRAP_BOMB": "CATOMIC_BOMB",
        "DEFENSE_HEAL": "TOWER_OF_POWER",
        "ARCANE_SWAP": "SHUFFLE",
        "DROWSY_SKIP": "SKIP",
        "CURSE_ATTACKER": "CURSE_CAT_BUTT",
        "METEOR_BOMBS": "CATOMIC_BOMB",
        "LAVA_BOTTOM": "DRAW_BOTTOM"
    };
    const dispCardKey = intentCardMap[intent.type] || "ATTACK";
    const allies = G.players.filter(x => !x.isBoss && x.alive);
    const targetId = (intent.type === "ATTACK" || intent.type === "ARCANE_SWAP" || intent.type === "CURSE_ATTACKER") && allies.length > 0 ? allies[0].id : null;

    boss.customAIChatUsed = true;
    startNopeCountdown(boss, "BOSS_INTENT_SKILL", dispCardKey, intent.title || "Chiêu Thức Boss", targetId, intent.type, false);
}

function resolveBossIntentEffect(boss, intentType) {
    if (!G.coop || !boss || !boss.alive) return;
    const rawAllies = G.players.filter(x => !x.isBoss && x.alive).sort((a, b) => a.id - b.id);
    const protectedIds = Array.isArray(G.coop.decoyProtectedIds) ? G.coop.decoyProtectedIds : [];
    const allies = rawAllies.filter(x => !protectedIds.includes(x.id));

    if (intentType === "ATTACK" || intentType === "PENALTY") {
        G.coop.pendingHumanPenaltyTurns = (G.coop.pendingHumanPenaltyTurns || 0) + 1;
        const firstAlly = allies[0] || rawAllies[0] || null;
        G.fxTrigger = { id: nextId(), actionType: "ATTACK", cardKey: "ATTACK", actorId: boss.id, targetId: firstAlly ? firstAlly.id : null };
        G.centerLog = `⚔️👹 <b>BOSS TUNG CHIÊU TẤN CÔNG!</b> <b>${boss.name}</b> ép phe ta gánh thêm <b>+1 lượt rút</b> ở vòng sau!`;
    } else if (intentType === "TRAP_BOMB") {
        const bIdx = hostDeck.lastIndexOf("BOMB");
        if (bIdx !== -1) hostDeck.splice(bIdx, 1);
        const offset = Math.random() < 0.5 ? 0 : 1;
        const insertAt = Math.max(0, hostDeck.length - offset);
        hostDeck.splice(insertAt, 0, "BOMB");
        // Boss công khai báo nhét bom vào 2 lá đầu (không ai biết chắc #1 hay #2!)
        if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
        if (botMemory) botMemory.suspectTopIsBomb = true;
        G.fxTrigger = { id: nextId(), actionType: "CATOMIC_BOMB", cardKey: "CATOMIC_BOMB", actorId: boss.id, targetId: null };
        G.centerLog = `💣👹 <b>Ợ HƠI BOM!</b> <b>${boss.name}</b> vừa nhét 1 quả <b>Mèo Nổ vào 2 lá đầu</b> bộ bài!`;
    } else if (intentType === "DROWSY_SKIP") {
        G.fxTrigger = { id: nextId(), actionType: "SKIP", cardKey: "SKIP", actorId: boss.id, targetId: null };
        G.centerLog = `😴👹 <b>NGÁP NGỦ BỎ LƯỢT!</b> <b>${boss.name}</b> lười biếng bỏ qua lượt rút của mình và đẩy nguy hiểm về lại cho P1!`;
        G.turnsToTake = 1;
        G.isBeenAttacked = false;
        advanceNextPlayer();
        return;
    } else if (intentType === "CURSE_ATTACKER") {
        const lastAttackerId = (G.matchStats && G.matchStats.lastAttackerId !== undefined) ? G.matchStats.lastAttackerId : 0;
        const victim = rawAllies.find(x => x.id === lastAttackerId) || rawAllies[0];
        if (victim) {
            victim.cursed = true;
            shuffleArray(victim.hand);
            G.fxTrigger = { id: nextId(), actionType: "CURSE_CAT_BUTT", cardKey: "CURSE_CAT_BUTT", actorId: boss.id, targetId: victim.id };
            G.centerLog = `🍑👹 <b>NGUYỀN RỦA MÙ BÀI!</b> <b>${boss.name}</b> nguyền rủa <b>${victim.name}</b> bị úp mù toàn bộ bài trên tay!`;
        }
    } else if (intentType === "METEOR_BOMBS") {
        for (let m = 0; m < 2; m++) {
            const pos = Math.floor(Math.random() * (hostDeck.length + 1));
            hostDeck.splice(pos, 0, "BOMB");
        }
        if (typeof adjustPublicBombsRemaining === "function") adjustPublicBombsRemaining(2);
        if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
        G.fxTrigger = { id: nextId(), actionType: "CATOMIC_BOMB", cardKey: "CATOMIC_BOMB", actorId: boss.id, targetId: null };
        G.centerLog = `☄️💣 <b>MƯA THIÊN THẠCH!</b> <b>${boss.name}</b> vừa rải thêm <b>2 quả Mèo Nổ</b> ngẫu nhiên vào bộ bài!`;
    } else if (intentType === "LAVA_BOTTOM") {
        G.coop.forceNextPlayerBottomDraw = true;
        const firstAlly = rawAllies[0] || null;
        G.fxTrigger = { id: nextId(), actionType: "DRAW_BOTTOM", cardKey: "DRAW_BOTTOM", actorId: boss.id, targetId: firstAlly ? firstAlly.id : null };
        G.centerLog = `🌋⬇️ <b>DUNG NHAM ÉP RÚT ĐÁY!</b> <b>${boss.name}</b> ép người chơi kế tiếp bắt buộc phải rút bài từ <b>ĐÁY</b> bộ bài!`;
    } else if (intentType === "DEFENSE_HEAL" || intentType === "SHIELD") {
        G.coop.bossShield = (G.coop.bossShield || 0) + 50;
        G.coop.bossHp = Math.min(G.coop.bossMaxHp, (G.coop.bossHp || 0) + 30);
        const safeIdx = hostDeck.findIndex(k => !k.includes("BOMB") && k !== "DEVILCAT");
        if (safeIdx !== -1) boss.hand.push(hostDeck.splice(safeIdx, 1)[0]);
        G.fxTrigger = { id: nextId(), actionType: "TOWER_OF_POWER", cardKey: "TOWER_OF_POWER", actorId: boss.id, targetId: null };
        G.centerLog = `🛡️👹 <b>BOSS PHÒNG THỦ / HỒI MÁU!</b> <b>${boss.name}</b> hồi <b>+30 HP</b>, dựng <b>+50 Giáp Ảo</b> và hút thêm 1 lá!`;
    } else if (intentType === "ARCANE_SWAP") {
        if (allies.length >= 2) {
            const p1 = allies[0];
            const p2 = allies[1];
            const tmp = p1.hand.slice();
            p1.hand = p2.hand.slice();
            p2.hand = tmp;
            p1.markedCard = null;
            p2.markedCard = null;
            if (typeof notifyBotMemoryTargetCardRemoved === "function") {
                notifyBotMemoryTargetCardRemoved(p1.id, null, true);
                notifyBotMemoryTargetCardRemoved(p2.id, null, true);
            }
            G.fxTrigger = { id: nextId(), actionType: "SHUFFLE", cardKey: "SHUFFLE", actorId: boss.id, targetId: p1.id };
            G.centerLog = `🔮👹 <b>CỔ NGỮ HOÁN ĐỔI!</b> <b>${boss.name}</b> đã hoán đổi toàn bộ bài trên tay giữa <b>${p1.name}</b> và <b>${p2.name}</b>!`;
        } else if (allies.length === 1 && boss.hand.length > 0) {
            const p1 = allies[0];
            const bIdx = Math.floor(Math.random() * boss.hand.length);
            const pIdx = p1.hand.length > 0 ? Math.floor(Math.random() * p1.hand.length) : -1;
            if (pIdx !== -1) {
                const cFromP1 = p1.hand.splice(pIdx, 1)[0];
                const cFromBoss = boss.hand.splice(bIdx, 1)[0];
                p1.hand.push(cFromBoss);
                boss.hand.push(cFromP1);
            }
            G.fxTrigger = { id: nextId(), actionType: "SHUFFLE", cardKey: "SHUFFLE", actorId: boss.id, targetId: p1.id };
            G.centerLog = `🔮👹 <b>CỔ NGỮ HOÁN ĐỔI!</b> <b>${boss.name}</b> vừa tráo 1 lá bài với <b>${p1.name}</b>!`;
        }
    }

    syncState();
    scheduleBotTurn(2800);
}

function triggerBossEndOfRoundPassives(boss) {
    if (!G.coop || !boss || !boss.alive || !G.bossState) return;
    const bType = G.bossState.type;
    const allies = G.players.filter(x => !x.isBoss && x.alive).sort((a, b) => a.id - b.id);

    if (bType === 1) {
        if (G.bossState.enrageTriggered) {
            let devouredNames = [];
            let swallowedCount = 0;
            allies.forEach(al => {
                if (al.hand.length > 0) {
                    const rIdx = Math.floor(Math.random() * al.hand.length);
                    const eaten = al.hand.splice(rIdx, 1)[0];
                    if (al.markedCard === eaten) al.markedCard = null;
                    boss.hand.push(eaten);
                    devouredNames.push(al.name);
                    swallowedCount++;
                }
            });
            const healAmt = swallowedCount * 15;
            G.coop.bossHp = Math.min(G.coop.bossMaxHp, (G.coop.bossHp || 0) + healAmt);
            G.centerLog = `🦁🔥 <b>MÈO BÉO CUỒNG NỘ!</b> Cuối vòng Boss nuốt 1 lá của <b>${devouredNames.join(" & ") || "Phe Ta"}</b> và hồi <b>+${healAmt} HP</b> (+15 HP/lá)!`;
        } else {
            const richest = allies.slice().sort((a, b) => b.hand.length - a.hand.length)[0];
            if (richest && richest.hand.length > 0) {
                const rIdx = Math.floor(Math.random() * richest.hand.length);
                const eaten = richest.hand.splice(rIdx, 1)[0];
                if (richest.markedCard === eaten) richest.markedCard = null;
                boss.hand.push(eaten);
                G.centerLog = `🦁🍽️ <b>MÈO BÉO THAM ĂN!</b> Cuối vòng Boss nuốt 1 lá bài từ tay <b>${richest.name}</b>!`;
            }
        }
    } else if (bType === 3 && G.bossState.enrageTriggered) {
        shuffleDrawDeck();
        G.centerLog = `🌋🔥 <b>MÈO HẮC ÁM CUỒNG NỘ!</b> Cuối vòng bộ bài tự động bị xào tung lên!`;
    }

    G.bossState.intentNullified = false;
}

function applyCoopTeamLifePenalty(victim, bombKey, endTurnAfterDefuse) {
    if (!G.coop) return;
    G.boomTriggerCount++;
    if (G.matchStats) {
        G.matchStats.teamMisplays = (G.matchStats.teamMisplays || 0) + 1;
        if (victim && victim.id === 1) G.matchStats.p2Misplays = (G.matchStats.p2Misplays || 0) + 1;
        else G.matchStats.p1Misplays = (G.matchStats.p1Misplays || 0) + 1;
    }

    if (G.coop.teamLives > 1) {
        G.coop.teamLives--;
        victim.cursed = false;
        victim.hand.push("DEFUSE");
        ensureDeckHasEnoughBombs();
        G.centerLog = `💔🛡️ <b>BẤT TỬ LẦN 1!</b> <b>${victim.name}</b> không đủ Gỡ Bom — Đội bị trừ <b>1 Sinh Lực Chung</b> (Còn ${G.coop.teamLives} ❤️), quả bom bị tiêu hủy và cấp <b>1 Defuse tạm thời</b>!`;
        if (endTurnAfterDefuse) {
            finishTurnStep();
        } else {
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) scheduleBotTurn(2500);
        }
    } else {
        G.coop.teamLives = 0;
        G.players.forEach(pl => {
            if (!pl.isBoss) handlePlayerDeathCleanup(pl);
        });
        G.centerLog = `💀💥 <b>CẠN SINH LỰC CHUNG!</b> <b>${victim.name}</b> dính bom khi đội chỉ còn 1 mạng — Cả đội Game Over!`;
        checkWinCondition();
    }
}

function startEmergencyIntervalLoop() {
    if (emergencyInterval) {
        clearInterval(emergencyInterval);
        emergencyInterval = null;
    }
    emergencyInterval = setInterval(() => {
        if (!G.coop || !G.coop.emergencySave) {
            clearInterval(emergencyInterval);
            emergencyInterval = null;
            return;
        }
        if (G.paused && G.paused.active) {
            clearInterval(emergencyInterval);
            emergencyInterval = null;
            return;
        }
        G.coop.emergencySave.timer--;
        if (G.coop.emergencySave.timer <= 0) {
            clearInterval(emergencyInterval);
            emergencyInterval = null;
            const es = G.coop.emergencySave;
            G.coop.emergencySave = null;
            const vObj = getPlayerById(es.victimId);
            if (vObj) applyCoopTeamLifePenalty(vObj, es.bombKey, es.endTurnAfterDefuse);
        } else {
            broadcastEmergencyTick(G.coop.emergencySave.timer);
        }
    }, 1000);
}

function startEmergencyDefuseSave(victim, ally, bombKey, endTurnAfterDefuse, neededFromSaver = 1, victimHasCount = 0) {
    if (emergencyInterval) {
        clearInterval(emergencyInterval);
        emergencyInterval = null;
    }
    G.coop.emergencySave = {
        victimId: victim.id,
        victimName: victim.name,
        saverId: ally.id,
        saverName: ally.name,
        bombKey: bombKey,
        endTurnAfterDefuse: endTurnAfterDefuse,
        neededFromSaver: neededFromSaver,
        victimHasCount: victimHasCount,
        timer: 5,
        remainingMs: 5000,
        totalMs: 5000
    };
    const needTxt = neededFromSaver >= 2 ? "2 lá Defuse (Bom Hạt Nhân)" : "Defuse";
    G.centerLog = `🚨💣 <b>BÁO ĐỘNG ĐỎ!</b> <b>${victim.name}</b> trúng <b>${CARD_INFO[bombKey]?.vnName || "Mèo Nổ"}</b> mà thiếu Gỡ Bom! <b>${ally.name}</b> có <b>5 giây</b> để bắn ${needTxt} cứu đồng đội!`;
    syncState();

    if (ally.isWingman) {
        setTimeout(() => {
            if (G.coop && G.coop.emergencySave && G.coop.emergencySave.saverId === ally.id && !(G.paused && G.paused.active)) {
                handleClientCommand({ cmd: "COOP_RESCUE_DEFUSE", saverId: ally.id });
            }
        }, 1300);
    }

    startEmergencyIntervalLoop();
}

// ==================== RÚT BÀI & CHUYỂN LÁ BỐC (HỖ TRỢ ĐẦY ĐỦ BẪY CỦA TAO NHÉ) ====================
function deliverDrawnCard(drawer, drawn, opts = {}) {
    const {
        fromBottom = false,
        nonEndingDraw = false,
        sourceLabel = "",
        normalLogOverride = null,
        suppressNormalSync = false
    } = opts;

    if (!drawer || !drawn) {
        if (!nonEndingDraw) finishTurnStep();
        else if (!suppressNormalSync) syncState();
        return;
    }

    let receiver = drawer;
    let wasInterceptedByTrap = false;
    const trapOwner = drawer.takeThatFrom !== null ? getPlayerById(drawer.takeThatFrom) : null;
    if (trapOwner && trapOwner.alive) {
        receiver = trapOwner;
        drawer.takeThatFrom = null;
        wasInterceptedByTrap = true;
    } else {
        drawer.takeThatFrom = null;
    }

    const srcSuffix = sourceLabel ? ` bằng <b>${sourceLabel}</b>` : "";
    const trapPrefix = wasInterceptedByTrap
        ? `🧲 <b>BẪY CỦA TAO NHÉ!</b> Lá bài <b>${drawer.name}</b> vừa bốc${srcSuffix} bay thẳng sang cho <b>${receiver.name}</b> ➡️ `
        : "";

    const cleanDrawnKey = drawn === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : drawn;
    G.drawAnimTrigger = { id: nextId(), playerId: receiver.id, cardKey: cleanDrawnKey, fromBottom: !!fromBottom };

    if (drawn === "TIMEBOMB_KITTEN") {
        G.lastPlayedCard = "TIMEBOMB_KITTEN";
        G.boomTriggerCount++;
        drawer.cursed = false;
        receiver.blindCardsCount = 0;

        if (G.gameMode === "coop" && receiver.isBoss) {
            const { hpLoss } = applyBossDamage(receiver, 100, "TIMEBOMB_KITTEN", false, 0);
            hostDeck.push("TIMEBOMB_KITTEN");
            shuffleDrawDeck();
            G.centerLog = `${trapPrefix}⏱️💣 <b>BOSS DÍNH TIMEBOMB KITTEN!</b> <b>${receiver.name}</b> nhận <b>-${hpLoss} HP</b>!`;
            if (checkWinCondition()) return;
            if (!nonEndingDraw) finishTurnStep();
            else if (!suppressNormalSync) syncState();
            return;
        }

        if ((receiver.timebombTurnsLeft || 0) <= 0) {
            receiver.timebombTurnsLeft = 3;
            receiver.timebombFresh = (receiver.id === G.currentTurn);
        }
        if (typeof adjustPublicBombsRemaining === "function") adjustPublicBombsRemaining(-1);
        G.centerLog = `${trapPrefix}⏱️💣 <b>BÁO ĐỘNG ĐỎ!</b> <b>${receiver.name}</b> dính <b>TIMEBOMB KITTEN</b> (Đặt ngửa trước mặt đếm ngược <b>3 lượt</b> — Gỡ bằng <b>Gỡ Bom Hẹn Giờ</b> hoặc <b>✨ Thần Mèo</b>)!`;
        if (!nonEndingDraw) {
            finishTurnStep();
        } else if (!suppressNormalSync) {
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot && !G.waitingCharityDraws) scheduleBotTurn(2500);
        }
        return;
    }

    if (drawn === "IMPLODING_BOMB") {
        G.lastPlayedCard = "IMPLODING_BOMB";
        G.boomTriggerCount++;
        drawer.cursed = false;
        receiver.blindCardsCount = 0;
        if (!receiver.isBot) {
            G.waitingInsert = {
                playerId: receiver.id,
                cardKey: "IMPLODING_BOMB_FACEUP",
                endTurnAfter: !nonEndingDraw,
                title: wasInterceptedByTrap
                    ? "🧲🕳️ DÍNH MÈO NỔ XÁM (LẦN 1) TỪ BẪY CỦA TAO NHÉ!"
                    : "🕳️ RÚT TRÚNG MÈO NỔ XÁM (LẦN 1)!",
                desc: wasInterceptedByTrap
                    ? `${drawer.name} vừa bốc trúng Mèo Nổ Xám và nó bay thẳng sang bạn! Bạn thoát chết lần này — chọn vị trí nhét nó lại ở trạng thái LẬT NGỬA:`
                    : "Bạn thoát chết lần này! Chọn vị trí để nhét nó lại ở trạng thái LẬT NGỬA (Ai rút trúng lần sau sẽ chết ngay!):"
            };
            G.centerLog = `${trapPrefix}🕳️ <b>${receiver.name}</b> nhận trúng <b>Mèo Nổ Xám</b> lần 1 và đang chọn vị trí cài lại ở trạng thái <b>LẬT NGỬA</b>!`;
            syncState();
            return;
        } else {
            chooseSmartBombInsertPosition(receiver, "IMPLODING_BOMB_FACEUP");
            G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
            G.centerLog = `${trapPrefix}🕳️ <b>${receiver.name}</b> nhận trúng <b>Mèo Nổ Xám</b> lần 1 và đã cài lại ở trạng thái <b>LẬT NGỬA</b>!`;
            if (!nonEndingDraw) {
                finishTurnStep();
            } else if (!suppressNormalSync) {
                syncState();
                const curP = getPlayerById(G.currentTurn);
                if (curP && curP.isBot && !G.waitingCharityDraws) scheduleBotTurn(2500);
            }
            return;
        }
    }

    if (drawn === "IMPLODING_BOMB_FACEUP") {
        G.lastPlayedCard = "IMPLODING_BOMB";
        G.boomTriggerCount++;
        drawer.cursed = false;

        if (G.gameMode === "coop" && receiver.isBoss) {
            if (G.matchStats) {
                const setterId = G.matchStats.lastBombTrapSetterId || 0;
                if (setterId === 1) G.matchStats.p2BombsBaited = (G.matchStats.p2BombsBaited || 0) + 1;
                else G.matchStats.p1BombsBaited = (G.matchStats.p1BombsBaited || 0) + 1;
            }
            const { hpLoss } = applyBossDamage(receiver, 100, "IMPLODING_BOMB", false, G.matchStats ? G.matchStats.lastBombTrapSetterId : 0);
            hostDeck.push("IMPLODING_BOMB");
            shuffleDrawDeck();
            G.centerLog = `${trapPrefix}🕳️💥 <b>BOSS DẪM MÈO NỔ XÁM!</b> <b>${receiver.name}</b> nhận <b>-${hpLoss} HP</b> và quả bom được xào ngược vào bộ bài!`;
            if (checkWinCondition()) return;
            if (!nonEndingDraw) finishTurnStep();
            else if (!suppressNormalSync) syncState();
            return;
        }
        if (G.gameMode === "coop" && !receiver.isBoss) {
            if (G.coop) G.coop.roundHadTeamBombExplosion = true;
            applyCoopTeamLifePenalty(receiver, "IMPLODING_BOMB_FACEUP", !nonEndingDraw);
            return;
        }

        const hadGodcatOnImplode = Array.isArray(receiver.hand) && receiver.hand.includes("GODCAT");
        handlePlayerDeathCleanup(receiver);
        if (typeof adjustPublicBombsRemaining === "function") adjustPublicBombsRemaining(-1);
        G.centerLog = hadGodcatOnImplode
            ? `${trapPrefix}🕳️💥 BÙM! <b>${receiver.name}</b> dính <b>MÈO NỔ XÁM ĐANG LẬT NGỬA</b> (Không thể tự gỡ kể cả bằng Gỡ Bom hay Thần Mèo — cần bấm lá Thần Mèo đổi chức năng né trước khi rút) và bay màu!`
            : `${trapPrefix}🕳️💥 BÙM! <b>${receiver.name}</b> dính <b>MÈO NỔ XÁM ĐANG LẬT NGỬA</b> (Không thể dùng Gỡ Bom) và bay màu!`;

        if (checkWinCondition()) return;

        if (receiver.id === G.currentTurn) {
            G.turnsToTake = 1; G.isBeenAttacked = false;
            syncState();
            setTimeout(advanceNextPlayer, 2600);
        } else if (!nonEndingDraw) {
            syncState();
            setTimeout(() => {
                if (!G.winner) finishTurnStep();
            }, 1800);
        } else if (!suppressNormalSync) {
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot && !G.waitingCharityDraws) scheduleBotTurn(2600);
        }
        return;
    }

    if (drawn === "BOMB" || drawn === "DEVILCAT") {
        if (receiver.hand.includes("STREAKING_KITTEN") && !receiver.hand.includes("BOMB") && !receiver.hand.includes("DEVILCAT") && !receiver.isBoss) {
            receiver.hand.push(drawn);
            receiver.cursed = false;
            drawer.cursed = false;
            G.centerLog = `${trapPrefix}🎴 <b>${receiver.name}</b> đã nhận lá bài an toàn (Nhờ <b>🏃 Mèo Chạy Rông</b> âm thầm giấu quả Mèo Nổ trên tay!).`;
            if (!nonEndingDraw) {
                finishTurnStep();
            } else if (!suppressNormalSync) {
                syncState();
                const curP = getPlayerById(G.currentTurn);
                if (curP && curP.isBot && !G.waitingCharityDraws) scheduleBotTurn(2500);
            }
            return;
        }
        drawer.cursed = false;
        triggerBombOnPlayer(receiver, drawn, !nonEndingDraw, trapPrefix, wasInterceptedByTrap ? drawer.name : "");
        return;
    }

    receiver.hand.push(drawn);
    drawer.cursed = false;
    receiver.blindCardsCount = 0;
    if (wasInterceptedByTrap) {
        G.centerLog = `🧲 Do dính bẫy <b>Của Tao Nhé</b>, lá bài <b>${drawer.name}</b> vừa bốc${srcSuffix} đã bay thẳng sang tay <b>${receiver.name}</b>!`;
    } else if (normalLogOverride) {
        G.centerLog = normalLogOverride;
    } else if (!nonEndingDraw) {
        G.centerLog = `🎴 <b>${drawer.name}</b> đã rút 1 lá bài an toàn.`;
    }
    if (!nonEndingDraw) {
        finishTurnStep();
    } else if (!suppressNormalSync) {
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot && !G.waitingCharityDraws) scheduleBotTurn(2500);
    }
}

function executeDraw(p, fromBottom = false, afterPopCallback = null, nonEndingDraw = false, suppressNormalSync = false) {
    if (p && p.id === 0 && G.coop) G.coop.p1Reinforce = false;
    if (p && p.id === 1 && G.coop) G.coop.p2Reinforce = false;

    checkCoopSuddenDeathResupply();
    ensureDeckHasEnoughBombs();

    if (!nonEndingDraw && typeof botRecordPlayerAction === "function") {
        botRecordPlayerAction(p, "DRAW");
    }

    p.customAIChatUsed = false;

    if (!fromBottom) {
        G.sharedFutureView = null;
        if (typeof advanceBotMemoryOnTopDraw === "function") {
            advanceBotMemoryOnTopDraw();
        } else {
            if (botMemory.knownSafeTopCards > 0) botMemory.knownSafeTopCards--;
            if (botMemory.knownQueue.length > 0) botMemory.knownQueue.shift();
            botMemory.knownTopCardIsBomb = false;
        }
        if (G.coop && G.coop.wingmanDirective) {
            G.coop.wingmanDirective.topIsBombAlert = false;
        }
    }

    let drawn = fromBottom ? hostDeck.shift() : hostDeck.pop();
    if (!fromBottom && G.gameMode === "coop" && G.coop && G.coop.forceNextPlayerBottomDraw && !p.isBoss) {
        G.coop.forceNextPlayerBottomDraw = false;
        if (drawn !== undefined) hostDeck.push(drawn);
        drawn = hostDeck.shift();
        fromBottom = true;
    }
    if (typeof afterPopCallback === "function") {
        afterPopCallback();
    }

    deliverDrawnCard(p, drawn, {
        fromBottom,
        nonEndingDraw,
        suppressNormalSync
    });
}

function triggerBombOnPlayer(p, bombKey = "BOMB", endTurnAfterDefuse = true, logPrefix = "", trapDrawerName = "") {
    G.lastPlayedCard = bombKey;
    G.boomTriggerCount++;
    if (G.gameMode === "coop" && G.coop && !p.isBoss) {
        G.coop.roundHadTeamBombExplosion = true;
    }

    // CO-OP BOSS DẪM MÈO NỔ: -100 SÁT THƯƠNG & BOM TUẦN HOÀN XÀO NGƯỢC VÀO BỘ BÀI
    if (G.gameMode === "coop" && p.isBoss) {
        p.cursed = false;
        const rawBombDmg = 100;
        const setterId = (G.matchStats && G.matchStats.lastBombTrapSetterId !== undefined) ? G.matchStats.lastBombTrapSetterId : 0;
        if (G.matchStats) {
            if (setterId === 1) G.matchStats.p2BombsBaited = (G.matchStats.p2BombsBaited || 0) + 1;
            else G.matchStats.p1BombsBaited = (G.matchStats.p1BombsBaited || 0) + 1;
        }
        const { absorbed, hpLoss } = applyBossDamage(p, rawBombDmg, bombKey, false, setterId);
        hostDeck.push(bombKey);
        shuffleDrawDeck();
        const shieldTxt = absorbed > 0 ? ` (Giáp cản ${absorbed})` : "";
        G.centerLog = `${logPrefix}💣💥 <b>TRÚNG ĐÒN CHÍ MẠNG!</b> Boss <b>${p.name}</b> dẫm phải Mèo Nổ nhận <b>-${rawBombDmg} sát thương</b>${shieldTxt} (Mất ${hpLoss} HP)! Quả bom được xào tuần hoàn lại vào bộ bài!`;

        if (checkWinCondition()) return;
        if (endTurnAfterDefuse) {
            finishTurnStep();
        } else if (!G.waitingCharityDraws) {
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) scheduleBotTurn(2500);
        }
        return;
    }

    const isNuclearRule = (G.gameMode === "coop" && G.bossState && G.bossState.type === 3 && !p.isBoss);
    const requiredDefuses = isNuclearRule ? 2 : 1;
    const myDefuseIndices = getDefuseCardIndices(p.hand, p);

    if (myDefuseIndices.length >= requiredDefuses) {
        const consumedCards = consumeDefuseCardsFromHand(p, requiredDefuses);
        p.cursed = false;
        const mainUsedKey = consumedCards[0] || "DEFUSE";
        const usedZombie = consumedCards.includes("ZOMBIE_KITTEN");

        let revivedText = "";
        if (usedZombie) {
            const deadPlayers = G.players.filter(x => !x.alive && (G.gameMode !== "coop" || !x.isBoss));
            if (deadPlayers.length > 0) {
                const revived = deadPlayers[0];
                revived.alive = true;
                revived.cursed = false;
                revived.takeThatFrom = null;
                revivedText = ` và <b>HỒI SINH ${revived.name}</b> sống lại`;
                hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, "BOMB");
                if (typeof invalidateBotTopMemory === "function") invalidateBotTopMemory();
                if (typeof adjustPublicBombsRemaining === "function") adjustPublicBombsRemaining(1);
            }
        }

        const nuclearNote = requiredDefuses >= 2 ? " (Tốn 2 lá Gỡ Bom cho Bom Hạt Nhân!)" : "";
        const usedGodcat = consumedCards.includes("GODCAT");
        const trapNoteDesc = trapDrawerName ? `🧲 Bẫy Của Tao Nhé phản tác dụng — ${trapDrawerName} vừa bốc trúng Mèo Nổ và nó bay thẳng sang bạn! ` : "";
        if (!p.isBot) {
            G.waitingInsert = {
                playerId: p.id, cardKey: bombKey, endTurnAfter: endTurnAfterDefuse,
                title: usedZombie
                    ? `🧟 ĐÃ DÙNG MÈO ZOMBIE GỠ BOM${revivedText.toUpperCase()}!`
                    : (usedGodcat ? `✨🛡️ THẦN MÈO TỰ ĐỘNG HÓA GỠ BOM!` : `🛡️ ĐÃ DÙNG ${CARD_INFO[mainUsedKey].vnName} GỠ BOM!`),
                desc: `${trapNoteDesc}Bạn muốn lén giấu lại quả Mèo Nổ này vào đâu trong chồng bài?${nuclearNote}`
            };
            G.centerLog = `${logPrefix}💣 <b>${p.name}</b> trúng MÈO NỔ nhưng đã dùng <b>${consumedCards.map(k => CARD_INFO[k].vnName).join(" + ")}</b>${nuclearNote}${revivedText}!`;
            syncState();
            return;
        } else {
            if (G.matchStats && !p.isBoss) G.matchStats.lastBombTrapSetterId = p.id;
            chooseSmartBombInsertPosition(p, bombKey);
            G.centerLog = `${logPrefix}💣 <b>${p.name}</b> trúng MÈO NỔ nhưng đã dùng <b>${consumedCards.map(k => CARD_INFO[k].vnName).join(" + ")}</b>${nuclearNote}${revivedText}!`;
            if (checkWinCondition()) return;
            if (endTurnAfterDefuse) {
                finishTurnStep();
            } else if (!G.waitingCharityDraws) {
                syncState();
                const curP = getPlayerById(G.currentTurn);
                if (curP && curP.isBot) scheduleBotTurn(2500);
            }
        }
    } else if (G.gameMode === "coop" && !p.isBoss) {
        const ally = G.players.find(x => !x.isBoss && x.alive && x.id !== p.id);
        const allyDefIndices = ally ? getDefuseCardIndices(ally.hand, ally) : [];
        const remainingNeeded = requiredDefuses - myDefuseIndices.length;
        if (ally && allyDefIndices.length >= remainingNeeded && G.coop) {
            startEmergencyDefuseSave(p, ally, bombKey, endTurnAfterDefuse, remainingNeeded, myDefuseIndices.length);
        } else {
            applyCoopTeamLifePenalty(p, bombKey, endTurnAfterDefuse);
        }
        return;
    } else {
        const hadLockedDefuse = Array.isArray(p.hand) && p.hand.some(k => ["DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "GODCAT"].includes(k));
        handlePlayerDeathCleanup(p);
        if (typeof adjustPublicBombsRemaining === "function") adjustPublicBombsRemaining(-1);
        G.centerLog = hadLockedDefuse
            ? `${logPrefix}💥 BÙM! <b>${p.name}</b> trúng MÈO NỔ và bay màu (Lá Gỡ Bom / Thần Mèo trên tay đang bị khóa bởi Quấy Rối)!`
            : `${logPrefix}💥 BÙM! <b>${p.name}</b> trúng MÈO NỔ và đã bay màu!`;

        if (checkWinCondition()) return;

        if (p.id === G.currentTurn) {
            G.turnsToTake = 1; G.isBeenAttacked = false;
            syncState();
            setTimeout(advanceNextPlayer, 2600);
        } else if (endTurnAfterDefuse) {
            syncState();
            setTimeout(() => {
                if (!G.winner) finishTurnStep();
            }, 1800);
        } else if (!G.waitingCharityDraws) {
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) scheduleBotTurn(2600);
        }
    }
}

function checkWinCondition() {
    const alive = G.players.filter(x => x.alive);

    if (G.isSoloPractice) {
        if (alive.length === 0) {
            G.winner = {
                name: G.players[0]?.name || "Solo",
                avatar: "💥",
                customHeadline: "💥 Bạn đã tự nổ tung trong Solo Practice!"
            };
            G.centerLog = `💥 <b>SOLO PRACTICE KẾT THÚC!</b> Bạn đã trúng Mèo Nổ và không còn Gỡ Bom!`;
            syncState();
            return true;
        }
        return false;
    }

    if (G.gameMode === "coop") {
        const aliveAllies = alive.filter(x => !x.isBoss);
        const bossAlive = G.coop ? (G.coop.bossHp > 0) : alive.some(x => x.isBoss);
        if (!bossAlive && aliveAllies.length > 0) {
            const heroNames = aliveAllies.map(h => h.name).join(" & ");
            const bossMax = G.coop?.bossMaxHp || 250;
            G.winner = {
                name: heroNames,
                avatar: "🏆",
                customHeadline: `⚔️ CHIẾN THẮNG! (${heroNames}) ĐÃ TIÊU DIỆT BOSS!`
            };
            G.centerLog = `🎉 <b>CHIẾN THẮNG CO-OP BOSS RAID!</b> Đội (${heroNames}) đã hạ gục toàn bộ ${bossMax} HP của Boss! 🎉`;
            syncState();
            return true;
        }
        if (aliveAllies.length === 0 || (G.coop && G.coop.teamLives <= 0)) {
            G.winner = {
                name: "PHE BOSS AI",
                avatar: "👹",
                customHeadline: "💀 CẠN SINH LỰC CHUNG — BOSS ĐÃ HẠ GỤC CẢ ĐỘI!"
            };
            G.centerLog = `👹💥 <b>THẤT BẠI CO-OP!</b> Đội đã hết Sinh Lực Chung trước Boss AI!`;
            syncState();
            return true;
        }
        return false;
    }

    if (alive.length === 1) {
        G.winner = { name: alive[0].name, avatar: alive[0].avatar };
        G.centerLog = `🎉 CHÚC MỪNG <b>${alive[0].name}</b> ĐÃ CHIẾN THẮNG CUỐI CÙNG! 🎉`;
        syncState();
        return true;
    }
    return false;
}

function onPlayerTurnCompleted(prevP) {
    if (!prevP) return false;
    if (G.antiShuffleBanForPlayerId === prevP.id) {
        G.antiShuffleBanForPlayerId = null;
    }
    if (Array.isArray(prevP.annoyedLocks) && prevP.annoyedLocks.length > 0) {
        prevP.annoyedLocks.forEach(l => { if (l) l.turnsLeft = (l.turnsLeft || 0) - 1; });
        pruneAnnoyLocksForPlayer(prevP);
    }
    if (prevP.alive && (prevP.timebombTurnsLeft || 0) > 0) {
        if (prevP.timebombFresh) {
            prevP.timebombFresh = false;
        } else {
            prevP.timebombTurnsLeft--;
            if (prevP.timebombTurnsLeft <= 0) {
                prevP.timebombTurnsLeft = 0;
                // Tự động cứu phút chót nếu trên tay còn lá Gỡ Bom Hẹn Giờ hoặc Thần Mèo (không bị khóa)
                let autoDisarmKey = null;
                if (consumeSingleUnlockedCard(prevP, "TIMEBOMB_DEFUSE")) {
                    autoDisarmKey = "TIMEBOMB_DEFUSE";
                } else if (consumeSingleUnlockedCard(prevP, "GODCAT")) {
                    autoDisarmKey = "GODCAT";
                }
                if (autoDisarmKey) {
                    recordPlayedCardToDiscard(autoDisarmKey, 1);
                    G.fxTrigger = { id: nextId(), actionType: "DEFUSE", cardKey: autoDisarmKey, actorId: prevP.id, targetId: null };
                    G.centerLog = autoDisarmKey === "GODCAT"
                        ? `✨✂️ <b>PHÚT CHÓT!</b> Bom Hẹn Giờ điểm 0 nhưng <b>${prevP.name}</b> đã tự động dùng <b>Thần Mèo hóa Gỡ Bom Hẹn Giờ</b> thoát chết ngoạn mục!`
                        : `✂️⚡ <b>PHÚT CHÓT!</b> Bom Hẹn Giờ điểm 0 nhưng <b>${prevP.name}</b> đã tự động dùng <b>Gỡ Bom Hẹn Giờ</b> thoát chết!`;
                } else {
                    const hadLockedTbDef = Array.isArray(prevP.hand) && prevP.hand.some(k => k === "TIMEBOMB_DEFUSE" || k === "GODCAT");
                    G.lastPlayedCard = "TIMEBOMB_KITTEN";
                    G.boomTriggerCount++;
                    G.fxTrigger = { id: nextId(), actionType: "NUKE", cardKey: "TIMEBOMB_KITTEN", actorId: prevP.id, targetId: prevP.id };
                    handlePlayerDeathCleanup(prevP);
                    G.centerLog = hadLockedTbDef
                        ? `⏱️💥 <b>BÙM! HẾT GIỜ!</b> Quả <b>Timebomb Kitten</b> trước mặt <b>${prevP.name}</b> phát nổ (Lá Gỡ Bom Hẹn Giờ / Thần Mèo đang bị khóa bởi Quấy Rối)!`
                        : `⏱️💥 <b>BÙM! HẾT GIỜ!</b> Quả <b>Timebomb Kitten</b> trước mặt <b>${prevP.name}</b> đã phát nổ sau 3 lượt đếm ngược!`;
                    if (checkWinCondition()) return true;
                }
            }
        }
    }
    return false;
}

function finishTurnStep() {
    if (checkWinCondition()) return;
    const curP = getPlayerById(G.currentTurn);
    if (!curP || !curP.alive) {
        G.turnsToTake = 1;
        G.isBeenAttacked = false;
        G.lastSlapActive = false;
        advanceNextPlayer();
        return;
    }
    G.turnsToTake--;
    if (G.turnsToTake <= 0) {
        G.turnsToTake = 1;
        G.isBeenAttacked = false;
        G.lastSlapActive = false;
        advanceNextPlayer();
    } else {
        syncState();
        if (curP.isBot) scheduleBotTurn(2800);
    }
}

function getNextAlivePlayerId(fromTurn) {
    if (G.gameMode === "coop") {
        const allies = G.players.filter(x => !x.isBoss && x.alive).sort((a, b) => a.id - b.id);
        const boss = G.players.find(x => x.isBoss && x.alive);
        const seq = boss ? [...allies, boss] : [...allies];
        if (seq.length === 0) return fromTurn;
        const pos = seq.findIndex(x => x.id === fromTurn);
        if (pos === -1) return seq[0].id;
        return seq[(pos + 1) % seq.length].id;
    }

    const startArrIdx = Math.max(0, G.players.findIndex(x => x.id === fromTurn));
    let idx = startArrIdx;
    let safety = 0;
    do {
        idx = (idx + G.direction + G.players.length) % G.players.length;
        safety++;
    } while (!G.players[idx].alive && safety <= G.players.length);
    return G.players[idx].id;
}

function openTeamArmoryRound() {
    if (G.gameMode !== "coop" || !G.coop || G.winner) return false;
    const allies = G.players.filter(x => !x.isBoss && x.alive);
    const pendingHumans = [];
    const chosenGifts = [];

    allies.forEach(al => {
        const partner = allies.find(x => x.id !== al.id) || al;
        if (al.isBot) {
            const botPick = (G.coop.teamLives < (G.coop.maxTeamLives || 2))
                ? "ARMORY_LIFE_ELIXIR"
                : (!partner.hand.includes("DEFUSE") ? "ARMORY_GOLDEN_DEFUSE" : "ARMORY_SPACE_TELESCOPE");
            chosenGifts.push({ giverId: al.id, receiverId: partner.id, giftId: botPick });
        } else {
            pendingHumans.push(al.id);
        }
    });

    if (pendingHumans.length > 0) {
        G.waitingTeamArmory = {
            pendingIds: pendingHumans,
            chosenGifts: chosenGifts
        };
        return true;
    }
    return false;
}

function recordTurnTransition(prevId, nextId) {
    if (!G || prevId === null || prevId === undefined || prevId === nextId) return;
    if (!Array.isArray(G.recentTurnIds)) G.recentTurnIds = [];
    const filtered = G.recentTurnIds.filter(id => id !== prevId);
    filtered.push(prevId);
    G.recentTurnIds = filtered.length > 4 ? filtered.slice(-4) : filtered;
}

function advanceNextPlayer() {
    if (checkWinCondition()) return;
    const prevTurn = G.currentTurn;
    const prevP = getPlayerById(prevTurn);
    if (G.sharedFutureView && prevTurn === G.sharedFutureView.targetId) {
        G.sharedFutureView = null;
    }
    if (onPlayerTurnCompleted(prevP)) return;
    let nextId = getNextAlivePlayerId(prevTurn);
    G.currentTurn = nextId;
    recordTurnTransition(prevTurn, nextId);

    if (G.gameMode === "coop" && G.coop) {
        if (G.coop.supportCooldown > 0) {
            G.coop.supportCooldown = Math.max(0, G.coop.supportCooldown - 1);
        }
        const allies = G.players.filter(x => !x.isBoss && x.alive).sort((a, b) => a.id - b.id);
        const firstAllyId = allies.length > 0 ? allies[0].id : 0;
        const boss = G.players.find(x => x.isBoss && x.alive);

        if (prevTurn === 99 && nextId !== 99 && G.coop.bossHp > 0 && boss) {
            triggerBossEndOfRoundPassives(boss);

            // PHASE 4 AUG_8_UNITY_STRENGTH: Đoàn Kết Là Sức Mạnh (Cả P1 và P2 đều không bị nổ bom trong vòng -> hồi ngay Chi Viện!)
            if (typeof teamHasAugment === "function" && teamHasAugment("AUG_8_UNITY_STRENGTH") && !G.coop.roundHadTeamBombExplosion) {
                G.coop.supportCooldown = 0;
                G.centerLog = (G.centerLog || "") + ` 🤝⚡ <b>ĐOÀN KẾT LÀ SỨC MẠNH:</b> Cả đội vượt qua vòng an toàn — Nút <b>Chi Viện</b> đã hồi phục ngay lập tức!`;
            }
            G.coop.roundHadTeamBombExplosion = false;
            G.coop.p1LastCategoryInRound = null;
            G.coop.decoyProtectedIds = [];
            if (G.coop.noEscapeLockRounds > 0) G.coop.noEscapeLockRounds--;
            if (G.matchStats) {
                G.matchStats.roundsPlayed = (G.matchStats.roundsPlayed || 1) + 1;
                const rNum = G.matchStats.roundsPlayed;
                if (rNum > 1 && rNum % 5 === 0 && !G.coop.armoryOpenedAtRounds.includes(rNum)) {
                    G.coop.armoryOpenedAtRounds.push(rNum);
                    openTeamArmoryRound();
                }
            }
        }

        if (nextId === 99) {
            G.coop.p1Reinforce = false;
            G.coop.p2Reinforce = false;
            G.coop.bossSkillUsedThisTurn = false;
        } else {
            if (nextId === firstAllyId) {
                G.coop.p1Reinforce = false;
                G.coop.p2Reinforce = false;
                if (G.coop.pendingHumanPenaltyTurns > 0) {
                    G.turnsToTake = Math.max(1, G.turnsToTake) + G.coop.pendingHumanPenaltyTurns;
                    G.isBeenAttacked = true;
                    G.coop.pendingHumanPenaltyTurns = 0;
                }
            }
            // Boss 2 Cuồng Nộ (<50% HP): bắt mọi người chơi rút 2 lá mỗi lượt!
            if (G.bossState && G.bossState.type === 2 && G.bossState.enrageTriggered && G.turnsToTake < 2) {
                G.turnsToTake = 2;
                G.isBeenAttacked = true;
            }
            // AUG_4_BROTHER_COVER: P1 đánh Skip bọc lót giảm 1 lượt rút cho P2
            if (nextId === 1 && (G.coop.p2CoverDiscount || 0) > 0) {
                G.turnsToTake = Math.max(1, G.turnsToTake - G.coop.p2CoverDiscount);
                G.coop.p2CoverDiscount = 0;
            }
        }

        checkCoopSuddenDeathResupply();
    }

    syncState();
    const curP = getPlayerById(G.currentTurn);
    if (curP && curP.isBot && !G.waitingTeamArmory && !G.waitingAugmentChoice) {
        scheduleBotTurn(2800);
    }
}

// ==================== PHÒNG THÍ NGHIỆM GOD-MODE (SANDBOX CONTROLLER) ====================
const SANDBOX_VFX_PRESETS = [
    { label: "⚡ Tấn Công (ATTACK)", actionType: "ATTACK", cardKey: "ATTACK" },
    { label: "🎯 Tấn Công Chỉ Định", actionType: "TARGET_ATTACK", cardKey: "TARGET_ATTACK" },
    { label: "🤮 Tự Vả 3X (PERSONAL)", actionType: "PERSONAL_ATTACK", cardKey: "PERSONAL_ATTACK" },
    { label: "🧟 Cõi Âm Trảm", actionType: "ATTACK_DEAD", cardKey: "ATTACK_DEAD" },
    { label: "☢️ Bom Nguyên Tử", actionType: "CATOMIC_BOMB", cardKey: "CATOMIC_BOMB" },
    { label: "💣 Nổ Bom (NUKE)", actionType: "NUKE", cardKey: "BOMB" },
    { label: "☄️ Ngày Tận Thế", actionType: "ARMAGEDDON", cardKey: "ARMAGEDDON" },
    { label: "🐶 Mèo Sủa (WOOF!)", actionType: "BARKING_KITTEN", cardKey: "BARKING_KITTEN" },
    { label: "🔀 Xào Bài (CASINO)", actionType: "SHUFFLE", cardKey: "SHUFFLE" },
    { label: "🔮 Soi Tương Lai 5X", actionType: "SEE_5X", cardKey: "SEE_5X" },
    { label: "⏳ Sửa Tương Lai", actionType: "ALTER_5X", cardKey: "ALTER_5X" },
    { label: "📡 Thấu Thị Radar", actionType: "CLAIRVOYANCE", cardKey: "CLAIRVOYANCE" },
    { label: "⬇️ Rút Đáy Bài", actionType: "DRAW_BOTTOM", cardKey: "DRAW_BOTTOM" },
    { label: "☯️ Đảo Đỉnh Đáy", actionType: "SWAP_TOP_BOTTOM", cardKey: "SWAP_TOP_BOTTOM" },
    { label: "🌋 Nổi Loạn Đáy", actionType: "RAISING_HECK", cardKey: "RAISING_HECK" },
    { label: "🕳️ Chôn Bài (BURY)", actionType: "BURY", cardKey: "BURY" },
    { label: "⛏️ Đào Sâu", actionType: "DIG_DEEPER", cardKey: "DIG_DEEPER" },
    { label: "🧬 Nhân Bản (CLONE)", actionType: "CLONE", cardKey: "CLONE" },
    { label: "💨 Bỏ Lượt (SKIP)", actionType: "SKIP", cardKey: "SKIP" },
    { label: "🚀 Siêu Bỏ Lượt", actionType: "SUPER_SKIP", cardKey: "SUPER_SKIP" },
    { label: "🔄 Đảo Chiều Cơ Khí", actionType: "REVERSE", cardKey: "REVERSE" },
    { label: "🎀 Xin Xỏ (FAVOR)", actionType: "FAVOR", cardKey: "FAVOR" },
    { label: "🐾 Cướp Bài (PAIR)", actionType: "PAIR", cardKey: "CAT_TACO" },
    { label: "🐾 Bộ 3 Mèo Cướp", actionType: "THREE_OF_A_KIND", cardKey: "CAT_BEARD" },
    { label: "🌟 Ngũ Tinh Trận (5X)", actionType: "FIVE_OF_A_KIND", cardKey: "FERAL_CAT" },
    { label: "🎯 Đánh Dấu (MARK)", actionType: "MARK", cardKey: "MARK" },
    { label: "🍑 Mù Bài (BLIND)", actionType: "CURSE_CAT_BUTT", cardKey: "CURSE_CAT_BUTT" },
    { label: "👑 Tháp Quyền Lực", actionType: "TOWER_OF_POWER", cardKey: "TOWER_OF_POWER" },
    { label: "🧲 Nam Châm Cướp", actionType: "ILL_TAKE_THAT", cardKey: "ILL_TAKE_THAT" },
    { label: "♻️ Thu Gom / Góp Bài", actionType: "GARBAGE_COLLECTION", cardKey: "GARBAGE_COLLECTION" },
    { label: "🏺 Khảo Cổ Nghiệp Dư", actionType: "AMATEUR_ARCHAEOLOGY", cardKey: "AMATEUR_ARCHAEOLOGY" },
    { label: "👀 Nhìn Trộm (Peek)", actionType: "CREEPY_PEEKY", cardKey: "CREEPY_PEEKY" },
    { label: "👁️ Xem Tương Lai 1X", actionType: "SEE_1X", cardKey: "SEE_1X" },
    { label: "👋🔥 Tam Tát 3X", actionType: "TRIPLE_SLAP", cardKey: "TRIPLE_SLAP" },
    { label: "👋 Tát (SLAP 1X)", actionType: "SLAP_1X", cardKey: "SLAP_1X" },
    { label: "🪙 Tung Đồng Xu", actionType: "COIN_TOSS", cardKey: "COIN_TOSS" },
    { label: "🌽 Ngô Pha Lê (Anti-Shuffle)", actionType: "ANTI_SHUFFLE_NOW", cardKey: "ANTI_SHUFFLE_NOW" },
    { label: "📣 Roll Call Cấm Xào", actionType: "ANTI_SHUFFLE_ROLLCALL", cardKey: "ANTI_SHUFFLE_ROLLCALL" },
    { label: "🥷 Cướp Bài (Steal)", actionType: "STEAL_A_CARD", cardKey: "STEAL_A_CARD" },
    { label: "😈🔒 Quấy Rối (Annoy)", actionType: "ANNOY", cardKey: "ANNOY" },
    { label: "🐟🔄 Lật Đảo Ngược", actionType: "FLIP_FLOP", cardKey: "FLIP_FLOP" },
    { label: "🗑️💥 Ép Bỏ Bài", actionType: "DISCARD_FORCE", cardKey: "DISCARD_FORCE" },
    { label: "🔎 Tìm Kiếm (Search)", actionType: "SEARCH", cardKey: "SEARCH" },
    { label: "⏱️💣 Bom Hẹn Giờ", actionType: "NUKE", cardKey: "TIMEBOMB_KITTEN" },
    { label: "✂️⏱️ Gỡ Bom Hẹn Giờ", actionType: "DEFUSE", cardKey: "TIMEBOMB_DEFUSE" },
    { label: "⏳⚡ Sửa 2X (NOW)", actionType: "ALTER_2X_NOW", cardKey: "ALTER_2X_NOW" },
    { label: "🎁 Từ Thiện (Charity)", actionType: "CHARITY_CASE", cardKey: "CHARITY_CASE" },
    { label: "🛑 Chặn (NOPE)", actionType: "NOPE", cardKey: "NOPE" },
    { label: "🔥 Phản Chặn (YUP!)", actionType: "YUP", cardKey: "NOPE" }
];

function toggleSandboxDrawer(forceState = null) {
    sandboxDrawerOpen = (forceState !== null) ? !!forceState : !sandboxDrawerOpen;
    renderUI();
    if (G.isSandboxMode && sandboxDrawerOpen) renderSandboxPanel();
}

function populateSandboxStaticControls() {
    const sel = document.getElementById("sandbox-card-select");
    if (sel && sel.options.length === 0) {
        const keys = Object.keys(CARD_INFO);
        sel.innerHTML = keys.map(k => {
            const info = CARD_INFO[k];
            return `<option value="${k}">${info.icon} ${info.vnName} (${k})</option>`;
        }).join("") + `<option value="IMPLODING_BOMB_FACEUP">🕳️ MÈO NỔ XÁM LẬT NGỬA (IMPLODING_BOMB_FACEUP)</option>`;
    }

    const vfxWrap = document.getElementById("sandbox-vfx-buttons");
    if (vfxWrap && vfxWrap.children.length === 0) {
        vfxWrap.innerHTML = SANDBOX_VFX_PRESETS.map((preset, idx) => `
            <button type="button" onclick="sandboxTriggerVFX(${idx})" class="bg-stone-800 hover:bg-stone-700 border border-amber-400/35 py-1.5 px-2 rounded-xl text-[10px] font-bold text-amber-200 truncate active:scale-95 transition" title="${preset.label}">
                ${preset.label}
            </button>
        `).join("");
    }
}

function renderSandboxPanel() {
    if (!G.isSandboxMode) return;
    populateSandboxStaticControls();

    const xrayBtn = document.getElementById("btn-sandbox-xray");
    const xrayBadge = document.getElementById("sandbox-xray-badge");
    if (xrayBtn && xrayBadge) {
        if (G.sandboxXRay) {
            xrayBtn.className = "w-full bg-cyan-900/70 hover:bg-cyan-800/80 border border-cyan-300 py-2 px-3 rounded-xl font-black text-[11px] text-white flex items-center justify-between transition";
            xrayBadge.innerText = "BẬT";
            xrayBadge.className = "px-2 py-0.5 rounded-full bg-cyan-400 text-black text-[10px] font-black";
        } else {
            xrayBtn.className = "w-full bg-stone-800 hover:bg-stone-700 border border-cyan-400/60 py-2 px-3 rounded-xl font-black text-[11px] text-cyan-300 flex items-center justify-between transition";
            xrayBadge.innerText = "TẮT";
            xrayBadge.className = "px-2 py-0.5 rounded-full bg-stone-900 text-gray-300 text-[10px]";
        }
    }

    const totalEl = document.getElementById("sandbox-deck-total");
    const sliderEl = document.getElementById("sandbox-deck-slider");
    const listEl = document.getElementById("sandbox-deck-list");
    const total = hostDeck.length;

    if (totalEl) totalEl.innerText = `${total} lá`;
    if (sliderEl) {
        sliderEl.min = 1;
        sliderEl.max = Math.max(1, total);
        sandboxSelectedDeckPos = Math.max(1, Math.min(sandboxSelectedDeckPos, Math.max(1, total)));
        sliderEl.value = sandboxSelectedDeckPos;
    }

    updateSandboxDeckInspectText();

    if (listEl) {
        if (total === 0) {
            listEl.innerHTML = `<div class="text-[10.5px] text-gray-400 italic text-center py-2">Bộ bài hiện đang trống (0 lá)</div>`;
        } else {
            // hostDeck.pop() rút từ cuối mảng -> Đỉnh (#1) là phần tử cuối cùng (total - 1)
            const rows = [];
            for (let pos = 1; pos <= total; pos++) {
                const rawKey = hostDeck[total - pos];
                const cleanKey = rawKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : rawKey;
                const info = CARD_INFO[cleanKey] || { icon: "🃏", vnName: rawKey };
                const isDanger = rawKey.includes("BOMB") || rawKey === "DEVILCAT";
                const isSelected = pos === sandboxSelectedDeckPos;
                const tag = pos === 1 ? "🔥 ĐỈNH" : (pos === total ? "⬇️ ĐÁY" : `#${pos}`);
                rows.push(`
                    <div onclick="onSandboxDeckSliderInput(${pos})" class="cursor-pointer flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg text-[10px] border transition ${isSelected ? 'bg-pink-600/40 border-pink-300 text-white font-black' : (isDanger ? 'bg-red-950/65 border-red-600/40 text-red-200 font-bold' : 'bg-stone-900/75 border-stone-800 text-gray-200')}">
                        <span class="truncate">${info.icon} ${info.vnName}${rawKey === 'IMPLODING_BOMB_FACEUP' ? ' (NGỬA)' : ''}</span>
                        <span class="shrink-0 text-[9px] px-1.5 py-0.2 rounded bg-black/50">${tag}</span>
                    </div>
                `);
            }
            listEl.innerHTML = rows.join("");
        }
    }
}

function updateSandboxDeckInspectText() {
    const inspectEl = document.getElementById("sandbox-deck-inspect");
    if (!inspectEl) return;
    const total = hostDeck.length;
    if (total === 0) {
        inspectEl.innerText = "Chồng bài trống (0 lá)";
        return;
    }
    const pos = Math.max(1, Math.min(sandboxSelectedDeckPos, total));
    const rawKey = hostDeck[total - pos];
    const cleanKey = rawKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : rawKey;
    const info = CARD_INFO[cleanKey] || { icon: "🃏", vnName: rawKey };
    const posLabel = pos === 1 ? "#1 (ĐỈNH - Sắp rút)" : (pos === total ? `#${pos} (ĐÁY)` : `#${pos} từ đỉnh`);
    inspectEl.innerText = `${posLabel}: ${info.icon} ${info.vnName}${rawKey === 'IMPLODING_BOMB_FACEUP' ? ' [LẬT NGỬA]' : ''}`;
}

function onSandboxDeckSliderInput(val) {
    sandboxSelectedDeckPos = parseInt(val, 10) || 1;
    const sliderEl = document.getElementById("sandbox-deck-slider");
    if (sliderEl) sliderEl.value = sandboxSelectedDeckPos;
    updateSandboxDeckInspectText();
    // Highlight row without losing slider drag smoothness
    const listEl = document.getElementById("sandbox-deck-list");
    if (listEl && listEl.children.length >= sandboxSelectedDeckPos) {
        Array.from(listEl.children).forEach((child, idx) => {
            if (idx + 1 === sandboxSelectedDeckPos) {
                child.classList.add("ring-2", "ring-pink-300");
            } else {
                child.classList.remove("ring-2", "ring-pink-300");
            }
        });
    }
}

function sandboxGiveCardToMe() {
    if (!G.isSandboxMode) return;
    const sel = document.getElementById("sandbox-card-select");
    const cardKey = sel ? sel.value : "DEFUSE";
    const me = getPlayerById(myPlayerId);
    if (!me) return;
    me.hand.push(cardKey);
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    const cleanName = CARD_INFO[cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cardKey]?.vnName || cardKey;
    G.centerLog = `🛠️ <b>[Sandbox]</b> Đã in lá <b>${cleanName}</b> vào tay <b>${me.name}</b>!`;
    syncState();
}

function sandboxPutCardOnTop() {
    if (!G.isSandboxMode) return;
    const sel = document.getElementById("sandbox-card-select");
    const cardKey = sel ? sel.value : "BOMB";
    hostDeck.push(cardKey);
    if (cardKey === "IMPLODING_BOMB_FACEUP") {
        G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
    }
    sandboxSelectedDeckPos = 1;
    if (typeof SoundFX !== "undefined") SoundFX.cardFlipReveal(false);
    const cleanName = CARD_INFO[cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cardKey]?.vnName || cardKey;
    G.centerLog = `🛠️ <b>[Sandbox]</b> Đã đặt lá <b>${cleanName}</b> lên <b>ĐỈNH (#1)</b> bộ bài!`;
    syncState();
}

function sandboxToggleXRay() {
    if (!G.isSandboxMode) return;
    G.sandboxXRay = !G.sandboxXRay;
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(2);
    G.centerLog = `🛠️ <b>[Sandbox]</b> Đã <b>${G.sandboxXRay ? 'BẬT' : 'TẮT'}</b> chế độ X-Ray lật ngửa bài đối thủ!`;
    syncState();
}

function sandboxShuffleDeck() {
    if (!G.isSandboxMode) return;
    shuffleDrawDeck();
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    G.centerLog = `🛠️ <b>[Sandbox]</b> Đã xào ngẫu nhiên lại toàn bộ <b>${hostDeck.length} lá</b> trong hostDeck!`;
    syncState();
}

function sandboxAdvanceTurn() {
    if (!G.isSandboxMode) return;
    G.turnsToTake = 1;
    G.isBeenAttacked = false;
    advanceNextPlayer();
}

function sandboxTriggerVFX(presetIdx) {
    if (!G.isSandboxMode) return;
    const preset = SANDBOX_VFX_PRESETS[presetIdx];
    if (!preset) return;

    if (preset.actionType === "__SCREEN_BOOM__") {
        triggerScreenExplosionEffect();
        if (typeof SoundFX !== "undefined") SoundFX.explosion();
        G.centerLog = `🛠️ <b>[Sandbox VFX]</b> Đã kích hoạt hiệu ứng <b>Rung Màn Hình & Nổ Bom</b>!`;
        syncState();
        return;
    }

    const opp = G.players.find(x => x.id !== myPlayerId) || getPlayerById(myPlayerId);
    playCardUniqueFX({
        id: nextId(),
        actionType: preset.actionType,
        cardKey: preset.cardKey,
        actorId: myPlayerId,
        targetId: opp ? opp.id : null
    });
    G.centerLog = `🛠️ <b>[Sandbox VFX]</b> Đang trình diễn hiệu ứng <b>${preset.label}</b>!`;
    renderSandboxPanel();
}

const CHAT_BUBBLE_STORAGE_KEY = "meono_chat_bubble_pos_v1";
const mobileChatBubbleState = {
    x: 0,
    y: 0,
    rx: null,
    ry: null,
    size: 54,
    initialized: false,
    suppressNextClick: false,
    rafId: 0
};

function getVisualViewportBox() {
    const vv = window.visualViewport;
    if (vv) {
        return {
            left: vv.offsetLeft || 0,
            top: vv.offsetTop || 0,
            width: vv.width || window.innerWidth,
            height: vv.height || window.innerHeight
        };
    }
    return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
}

function clampBubbleCoords(x, y, size = 54) {
    const vp = getVisualViewportBox();
    const minX = 8;
    const maxX = Math.max(minX, vp.width - size - 8);
    const minY = 50;
    const maxY = Math.max(minY, vp.height - size - 10);
    return {
        x: Math.round(Math.min(maxX, Math.max(minX, x))),
        y: Math.round(Math.min(maxY, Math.max(minY, y)))
    };
}

function applyMobileChatBubbleTransform(scale = 1) {
    const bubble = document.getElementById("mobile-chat-bubble");
    if (!bubble) return;
    bubble.style.transform = scale === 1
        ? `translate3d(${mobileChatBubbleState.x}px, ${mobileChatBubbleState.y}px, 0)`
        : `translate3d(${mobileChatBubbleState.x}px, ${mobileChatBubbleState.y}px, 0) scale(${scale})`;
}

function syncMobileChatBubblePosition(fromRatio = false) {
    const bubble = document.getElementById("mobile-chat-bubble");
    if (!bubble) return;
    const vp = getVisualViewportBox();
    const size = mobileChatBubbleState.size;
    let rawX = mobileChatBubbleState.x;
    let rawY = mobileChatBubbleState.y;

    if (!mobileChatBubbleState.initialized) {
        let saved = null;
        try {
            const raw = localStorage.getItem(CHAT_BUBBLE_STORAGE_KEY);
            if (raw) saved = JSON.parse(raw);
        } catch (_) {}
        if (saved && typeof saved.rx === "number" && typeof saved.ry === "number" && isFinite(saved.rx) && isFinite(saved.ry)) {
            mobileChatBubbleState.rx = saved.rx;
            mobileChatBubbleState.ry = saved.ry;
            rawX = saved.rx * vp.width;
            rawY = saved.ry * vp.height;
        } else {
            rawX = vp.width - size - 12;
            rawY = Math.round(vp.height * 0.56);
            mobileChatBubbleState.rx = rawX / Math.max(1, vp.width);
            mobileChatBubbleState.ry = rawY / Math.max(1, vp.height);
        }
        mobileChatBubbleState.initialized = true;
    } else if (fromRatio && typeof mobileChatBubbleState.rx === "number" && typeof mobileChatBubbleState.ry === "number") {
        rawX = mobileChatBubbleState.rx * vp.width;
        rawY = mobileChatBubbleState.ry * vp.height;
    }

    const clamped = clampBubbleCoords(rawX, rawY, size);
    mobileChatBubbleState.x = clamped.x;
    mobileChatBubbleState.y = clamped.y;
    applyMobileChatBubbleTransform(1);
}

function positionMobileChatPanelNearBubble() {
    if (window.innerWidth >= 1024) return;
    const dock = document.getElementById("table-chat-dock");
    if (!dock) return;

    syncMobileChatBubblePosition(false);

    const vp = getVisualViewportBox();
    const pad = 10;
    const gap = 10;
    const topSafe = Math.max(52, Math.round(vp.top) + 8);
    const bottomSafe = Math.max(topSafe + 180, Math.round(vp.top + vp.height) - 10);

    const panelW = Math.min(320, Math.max(220, Math.round(vp.width - pad * 2)));
    const bubbleX = mobileChatBubbleState.x;
    const bubbleY = mobileChatBubbleState.y;
    const bubbleSize = mobileChatBubbleState.size;
    const bubbleCenterX = bubbleX + bubbleSize / 2;
    const bubbleCenterY = bubbleY + bubbleSize / 2;

    const spaceAbove = bubbleY - topSafe - gap;
    const spaceBelow = bottomSafe - (bubbleY + bubbleSize) - gap;
    const preferredH = Math.min(330, Math.round(vp.height * 0.46));

    let panelH;
    let panelTop;
    let openAbove;

    if (spaceAbove >= 190 && (spaceAbove >= spaceBelow || bubbleCenterY > vp.top + vp.height * 0.52)) {
        openAbove = true;
        panelH = Math.max(170, Math.min(preferredH, spaceAbove));
        panelTop = bubbleY - panelH - gap;
    } else if (spaceBelow >= 170) {
        openAbove = false;
        panelH = Math.max(170, Math.min(preferredH, spaceBelow));
        panelTop = bubbleY + bubbleSize + gap;
    } else {
        // Tight viewport (e.g. mobile keyboard open): fit comfortably inside visible space
        openAbove = spaceAbove >= spaceBelow;
        const maxAvail = Math.max(150, bottomSafe - topSafe);
        panelH = Math.min(preferredH, maxAvail);
        panelTop = openAbove ? topSafe : Math.max(topSafe, bottomSafe - panelH);
    }

    panelTop = Math.round(Math.max(topSafe, Math.min(bottomSafe - panelH, panelTop)));

    let panelLeft = Math.round(bubbleCenterX - panelW / 2);
    panelLeft = Math.max(pad, Math.min(Math.round(vp.width) - panelW - pad, panelLeft));

    // If tight viewport caused vertical overlap with bubble, try nudging horizontally so bubble stays easy to tap
    const overlapsVertically = (panelTop < bubbleY + bubbleSize + 4) && (panelTop + panelH > bubbleY - 4);
    if (overlapsVertically) {
        const leftCandidate = bubbleX - panelW - gap;
        const rightCandidate = bubbleX + bubbleSize + gap;
        if (leftCandidate >= pad) {
            panelLeft = Math.round(leftCandidate);
        } else if (rightCandidate + panelW <= vp.width - pad) {
            panelLeft = Math.round(rightCandidate);
        }
    }

    const originX = Math.max(12, Math.min(panelW - 12, Math.round(bubbleCenterX - panelLeft)));
    const originY = openAbove ? panelH : 0;

    dock.style.left = `${panelLeft}px`;
    dock.style.top = `${panelTop}px`;
    dock.style.width = `${panelW}px`;
    dock.style.height = `${Math.round(panelH)}px`;
    dock.style.transformOrigin = `${originX}px ${originY}px`;
}

function initMobileChatBubbleController() {
    const bubble = document.getElementById("mobile-chat-bubble");
    if (!bubble || bubble.dataset.dragBound === "1") return;
    bubble.dataset.dragBound = "1";

    syncMobileChatBubblePosition(false);

    let activePointerId = null;
    let startClientX = 0;
    let startClientY = 0;
    let startBubbleX = 0;
    let startBubbleY = 0;
    let hasDragged = false;

    const finishDrag = (e, cancelled) => {
        if (activePointerId === null || (e && e.pointerId !== activePointerId)) return;
        const wasDragged = hasDragged;
        activePointerId = null;
        hasDragged = false;
        bubble.classList.remove("is-dragging");
        applyMobileChatBubbleTransform(1);
        try {
            if (e && bubble.hasPointerCapture && bubble.hasPointerCapture(e.pointerId)) {
                bubble.releasePointerCapture(e.pointerId);
            }
        } catch (_) {}

        if (wasDragged) {
            const vp = getVisualViewportBox();
            mobileChatBubbleState.rx = mobileChatBubbleState.x / Math.max(1, vp.width);
            mobileChatBubbleState.ry = mobileChatBubbleState.y / Math.max(1, vp.height);
            try {
                localStorage.setItem(CHAT_BUBBLE_STORAGE_KEY, JSON.stringify({
                    rx: Number(mobileChatBubbleState.rx.toFixed(4)),
                    ry: Number(mobileChatBubbleState.ry.toFixed(4))
                }));
            } catch (_) {}
            if (mobileChatOpen) positionMobileChatPanelNearBubble();
            mobileChatBubbleState.suppressNextClick = true;
            setTimeout(() => { mobileChatBubbleState.suppressNextClick = false; }, 220);
        } else if (!cancelled) {
            mobileChatBubbleState.suppressNextClick = true;
            toggleMobileChat();
            setTimeout(() => { mobileChatBubbleState.suppressNextClick = false; }, 220);
        }
    };

    bubble.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        syncMobileChatBubblePosition(false);
        activePointerId = e.pointerId;
        startClientX = e.clientX;
        startClientY = e.clientY;
        startBubbleX = mobileChatBubbleState.x;
        startBubbleY = mobileChatBubbleState.y;
        hasDragged = false;
        try { bubble.setPointerCapture(e.pointerId); } catch (_) {}
    });

    bubble.addEventListener("pointermove", (e) => {
        if (activePointerId === null || e.pointerId !== activePointerId) return;
        const dx = e.clientX - startClientX;
        const dy = e.clientY - startClientY;
        if (!hasDragged) {
            if (dx * dx + dy * dy <= 64) return;
            hasDragged = true;
            bubble.classList.add("is-dragging");
        }
        const clamped = clampBubbleCoords(startBubbleX + dx, startBubbleY + dy, mobileChatBubbleState.size);
        mobileChatBubbleState.x = clamped.x;
        mobileChatBubbleState.y = clamped.y;
        applyMobileChatBubbleTransform(1.08);
        if (mobileChatOpen && !mobileChatBubbleState.rafId) {
            mobileChatBubbleState.rafId = requestAnimationFrame(() => {
                mobileChatBubbleState.rafId = 0;
                if (mobileChatOpen) positionMobileChatPanelNearBubble();
            });
        }
    });

    bubble.addEventListener("pointerup", (e) => finishDrag(e, false));
    bubble.addEventListener("pointercancel", (e) => finishDrag(e, true));

    // Keyboard / non-pointer click fallback
    bubble.addEventListener("click", (e) => {
        if (mobileChatBubbleState.suppressNextClick) {
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        toggleMobileChat();
    });

    // Keep bubble and open chat popup cleanly positioned when mobile keyboard opens/closes
    if (window.visualViewport) {
        const handleViewportChange = () => {
            if (window.innerWidth >= 1024) return;
            syncMobileChatBubblePosition(false);
            if (mobileChatOpen) positionMobileChatPanelNearBubble();
        };
        window.visualViewport.addEventListener("resize", handleViewportChange);
        window.visualViewport.addEventListener("scroll", handleViewportChange);
    }
}

function toggleMobileChat(forceState = null) {
    const dock = document.getElementById("table-chat-dock");
    if (!dock) return;
    mobileChatOpen = (forceState !== null) ? !!forceState : !mobileChatOpen;

    if (mobileChatOpen) {
        positionMobileChatPanelNearBubble();
    }

    dock.classList.toggle("mobile-chat-open", mobileChatOpen);

    const bubble = document.getElementById("mobile-chat-bubble");
    if (bubble) {
        bubble.classList.toggle("is-open", mobileChatOpen);
        bubble.setAttribute("aria-expanded", mobileChatOpen ? "true" : "false");
    }

    if (mobileChatOpen) {
        chatUnreadCount = 0;
        const badge = document.getElementById("chat-unread-badge");
        if (badge) {
            badge.innerText = "0";
            badge.classList.add("hidden");
        }
        const mobileBadge = document.getElementById("chat-mobile-unread-badge");
        if (mobileBadge) {
            mobileBadge.innerText = "0";
            mobileBadge.classList.add("hidden");
        }
        const bubbleBadge = document.getElementById("chat-bubble-unread-badge");
        if (bubbleBadge) {
            bubbleBadge.innerText = "0";
            bubbleBadge.classList.add("hidden");
        }
        const wrap = document.getElementById("chat-body-wrap");
        if (wrap) {
            wrap.classList.remove("hidden");
            wrap.classList.add("flex");
            const btn = document.getElementById("chat-toggle-btn");
            if (btn) btn.innerText = "Thu gọn";
        }
        const list = document.getElementById("chat-messages");
        if (list) list.scrollTop = list.scrollHeight;
    } else {
        const input = document.getElementById("chat-input");
        if (input && document.activeElement === input) {
            input.blur();
        }
    }
}

function openAppConfirm(message, onConfirm) {
    appConfirmCallback = typeof onConfirm === "function" ? onConfirm : null;
    const modal = document.getElementById("app-confirm-modal");
    const msgEl = document.getElementById("app-confirm-message");
    if (msgEl) msgEl.textContent = message || "Bạn có chắc chắn muốn thực hiện thao tác này?";
    if (modal) {
        modal.classList.remove("hidden");
        modal.classList.add("flex");
    }
}

function confirmAppModalAction(confirmed) {
    const modal = document.getElementById("app-confirm-modal");
    if (modal) {
        modal.classList.add("hidden");
        modal.classList.remove("flex");
    }
    const cb = appConfirmCallback;
    appConfirmCallback = null;
    if (confirmed && typeof cb === "function") {
        cb();
    }
}

// ==================== CHUYỂN QUYỀN CHỦ PHÒNG, TẠM DỪNG & VÀO LẠI PHÒNG ====================
function resumePausedTimersIfHost() {
    if (!isHost || !gameStarted || G.winner || (G.paused && G.paused.active)) return;
    if (G.pendingNope && !nopeInterval) {
        const rem = Math.max(1200, Math.min(5000, Number(G.pendingNope.remainingMs) || 3000));
        G.pendingNope.remainingMs = rem;
        G.pendingNope.expiresAt = Date.now() + rem;
        startNopeIntervalLoop();
        return;
    }
    if (G.coop && G.coop.emergencySave && !emergencyInterval) {
        startEmergencyIntervalLoop();
        return;
    }
    const blocked = !!(
        G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor ||
        G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision ||
        G.waitingMassContribute || G.waitingSearch || G.waitingCharityDraws ||
        G.waitingAugmentChoice || G.waitingTeamArmory || (G.coop && G.coop.emergencySave)
    );
    if (!blocked) {
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.alive && curP.isBot && !curP.thinking) {
            scheduleBotTurn(1200);
        }
    }
}

function handlePromoteHost(msg) {
    isHost = true;
    wsWantHost = true;
    conn.open = true;
    if (msg.roomCode) {
        G.room.code = msg.roomCode;
        saveActiveRoomSession(msg.roomCode);
        if (msg.sessionSecret) storeRoomSessionSecret(msg.roomCode, msg.sessionSecret);
    }
    if (msg.lobbyRoom) {
        G.room = msg.lobbyRoom;
    }

    if (msg.gameStarted && msg.state) {
        gameStarted = true;
        lobbyConnected = true;
        setArenaVisible(true);
        const banner = document.getElementById("rejoin-room-banner");
        if (banner) banner.classList.add("hidden");

        G = msg.state;
        currentMatchEpoch = G.matchEpoch || currentMatchEpoch;
        lastStateSeqReceived = G.stateSeq || 0;
        G.paused = msg.paused || null;

        if (msg.hostSecrets) {
            if (Array.isArray(msg.hostSecrets.hostDeck)) hostDeck = msg.hostSecrets.hostDeck.slice();
            if (Array.isArray(msg.hostSecrets.hostBossDeck)) hostBossDeck = msg.hostSecrets.hostBossDeck.slice();
            if (Array.isArray(msg.hostSecrets.towerStashPool)) towerStashPool = msg.hostSecrets.towerStashPool.slice();
            if (typeof msg.hostSecrets.nextEventId === "number") nextEventId = msg.hostSecrets.nextEventId;
            if (msg.hostSecrets.botMemory && typeof botMemory !== "undefined") {
                Object.assign(botMemory, msg.hostSecrets.botMemory);
            }
            if (msg.hostSecrets.pendingActionData) {
                const pad = msg.hostSecrets.pendingActionData;
                pendingActionData = {
                    player: getPlayerById(pad.playerId),
                    actionType: pad.actionType,
                    cardKey: pad.cardKey,
                    cardName: pad.cardName,
                    targetObj: pad.targetId !== null && pad.targetId !== undefined ? getPlayerById(pad.targetId) : null,
                    demandedCardKey: pad.demandedCardKey,
                    isReinforce: !!pad.isReinforce
                };
            } else {
                pendingActionData = null;
            }
        }

        const me = (G.players || []).find(p => p.clientToken === myClientToken);
        if (me) {
            myPlayerId = me.id;
            me.disconnected = false;
            if (me.tempBotTakeover) {
                me.isBot = false;
                me.tempBotTakeover = false;
                me.thinking = false;
            }
        }

        if (nopeInterval) { clearInterval(nopeInterval); nopeInterval = null; }
        if (emergencyInterval) { clearInterval(emergencyInterval); emergencyInterval = null; }

        lastRenderedHandSignature = "";
        lastOppSignature = "";
        lastOppAnimTurnId = null;
        lastOppAnimTableKey = "";
        lastDiscardSignature = "";
        lastSentHostSecretsSig = "";
        hostSyncCount = 0;
        syncState(null, true);

        const toastMsg = msg.rejoined
            ? `🎉 Bạn đã quay lại phòng #${msg.roomCode} và tiếp quản quyền Chủ phòng!`
            : `👑 ${msg.oldHostName || "Chủ phòng cũ"} đã rời phòng — Bạn đã tiếp quản quyền Chủ phòng!`;
        showGameNotice(toastMsg, 5500);

        if (!(G.paused && G.paused.active)) {
            resumePausedTimersIfHost();
        }
        return;
    }

    // Chuyển quyền Chủ phòng tại Sảnh chờ
    lobbyConnected = true;
    hasReceivedLobbyFromHost = true;
    renderLobbyUI();
    broadcastLobbyUpdate();
    showLobbyNotice(`👑 ${msg.oldHostName || "Chủ phòng cũ"} đã rời sảnh — Bạn hiện là Chủ phòng mới!`, 4800);
}

function handlePlayerDisconnected(msg) {
    if (!isHost || !gameStarted || !G || G.winner) return;
    const p = (G.players || []).find(x => x.clientToken === msg.token || (msg.playerId !== null && x.id === msg.playerId));
    if (p) {
        p.disconnected = true;
    }
    if (msg.paused) {
        G.paused = msg.paused;
    }
    if (G.paused && G.paused.active) {
        if (nopeInterval) { clearInterval(nopeInterval); nopeInterval = null; }
        if (emergencyInterval) { clearInterval(emergencyInterval); emergencyInterval = null; }
    }
    syncState();
    showGameNotice(`⏸️ ${msg.name || "Người chơi"} vừa rời phòng! Trận đấu đã tự động tạm dừng.`, 4500);
}

function handlePlayerRejoined(msg) {
    if (!gameStarted || !G) return;
    if (!isHost) {
        G.paused = msg.paused || null;
        showGameNotice(`🎉 ${msg.name || "Người chơi"} đã quay lại bàn đấu!`, 3600);
        renderUI();
        return;
    }
    let p = (G.players || []).find(x => x.clientToken === msg.token);
    if (!p && msg.playerId !== null && msg.playerId !== undefined) {
        p = getPlayerById(msg.playerId);
    }
    if (p) {
        p.clientToken = msg.token;
        p.disconnected = false;
        if (p.tempBotTakeover) {
            p.isBot = false;
            p.tempBotTakeover = false;
            p.thinking = false;
        }
    }
    G.paused = msg.paused || null;
    syncState();
    showGameNotice(`🎉 ${p ? p.name : (msg.name || "Người chơi")} đã quay lại bàn đấu!`, 3800);
    if (!(G.paused && G.paused.active)) {
        resumePausedTimersIfHost();
    }
}

function toggleManualPause() {
    if (window.TournamentClient && window.TournamentClient.isActive() && !window.TournamentClient.isInWarmup()) {
        window.TournamentClient.togglePause();
        return;
    }
    if (!gameStarted || G.winner || G.isSandboxMode) return;
    if (!isHost) {
        showGameNotice("⏳ Chỉ Chủ phòng mới có thể Tạm dừng / Tiếp tục trận đấu!", 2800);
        return;
    }
    if (G.paused && G.paused.active) {
        hostResumeMatch(false);
    } else {
        G.paused = {
            active: true,
            reason: "MANUAL",
            byName: myProfile.name || "Chủ phòng",
            missingPlayers: [],
            pausedAt: Date.now()
        };
        if (nopeInterval) { clearInterval(nopeInterval); nopeInterval = null; }
        if (emergencyInterval) { clearInterval(emergencyInterval); emergencyInterval = null; }
        conn.sendRaw({
            type: "SET_PAUSE",
            paused: G.paused,
            notice: `⏸️ Chủ phòng (${myProfile.name}) đã tạm dừng trận đấu.`
        });
        syncState();
    }
}

function hostResumeMatch(enableBotTakeover) {
    if (window.TournamentClient && window.TournamentClient.isActive() && !window.TournamentClient.isInWarmup()) {
        window.TournamentClient.togglePause();
        return;
    }
    if (!isHost || !gameStarted) return;
    let botTakeoverNames = [];
    if (enableBotTakeover) {
        (G.players || []).forEach(p => {
            if (p && p.alive && !p.isOriginalBot && p.disconnected) {
                p.isBot = true;
                p.tempBotTakeover = true;
                p.thinking = false;
                botTakeoverNames.push(p.name);
            }
        });
        if (botTakeoverNames.length > 0) {
            G.centerLog = `🤖 <b>Bot đánh hộ tạm thời</b> đã thay mặt <b>${botTakeoverNames.join(", ")}</b> — Người chơi vẫn có thể dùng mã phòng để vào lại bất cứ lúc nào!`;
        }
    }
    G.paused = null;
    conn.sendRaw({
        type: "SET_PAUSE",
        paused: null,
        notice: enableBotTakeover && botTakeoverNames.length > 0
            ? `🤖 Bot tạm đánh hộ cho ${botTakeoverNames.join(", ")} — Trận đấu tiếp tục!`
            : "▶️ Trận đấu đã tiếp tục!"
    });
    syncState();
    resumePausedTimersIfHost();
}

function copyActiveRoomCode() {
    const code = (G && G.room && G.room.code) ? String(G.room.code) : "";
    if (!code) return;
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code);
        }
    } catch (e) {}
    showGameNotice(`📋 Đã copy mã phòng #${code}! Gửi cho bạn bè để vào lại bàn đấu.`, 3000);
}

function renderPauseModal() {
    // Cập nhật chip mã phòng & nút tạm dừng trên thanh tiêu đề
    const roomChip = document.getElementById("active-room-code-chip");
    const roomChipVal = document.getElementById("active-room-code-val");
    const pauseBtn = document.getElementById("pause-toggle-btn");
    const hasOnlineRoom = !!(G && !G.isSandboxMode && G.room && G.room.code && lobbyConnected);

    if (roomChip && roomChipVal) {
        if (hasOnlineRoom) {
            roomChipVal.innerText = G.room.code;
            roomChip.classList.remove("hidden");
        } else {
            roomChip.classList.add("hidden");
        }
    }

    if (pauseBtn) {
        if (gameStarted && !G.winner && !G.isSandboxMode && !G.isTournament) {
            pauseBtn.classList.remove("hidden");
            const isPausedNow = !!(G.paused && G.paused.active);
            pauseBtn.innerText = isPausedNow ? "▶ Tiếp tục" : "⏸ Tạm dừng";
            pauseBtn.classList.toggle("opacity-60", !isHost);
        } else {
            pauseBtn.classList.add("hidden");
        }
    }

    const modal = document.getElementById("pause-modal");
    if (!modal) return;
    if (G && G.paused && G.paused.active && !G.winner) {
        modal.classList.replace("hidden", "flex");
        const titleEl = document.getElementById("pause-modal-title");
        const descEl = document.getElementById("pause-modal-desc");
        const listEl = document.getElementById("pause-missing-list");
        const codeBox = document.getElementById("pause-room-code-box");
        const codeVal = document.getElementById("pause-room-code-value");
        const hostCtrls = document.getElementById("pause-host-controls");
        const botBtn = document.getElementById("btn-pause-bot-takeover");
        const clientWait = document.getElementById("pause-client-wait");

        const missing = Array.isArray(G.paused.missingPlayers) ? G.paused.missingPlayers : [];
        if (titleEl) {
            titleEl.innerText = G.paused.reason === "ORGANIZER"
                ? "Giải đấu đang tạm dừng"
                : (G.paused.reason === "MANUAL"
                    ? "Trận đấu đang tạm dừng"
                    : (G.paused.reason === "HOST_LEFT" ? "Chủ phòng cũ vừa rời bàn" : "Có người chơi vừa rời phòng"));
        }
        if (descEl) {
            descEl.innerText = G.paused.reason === "ORGANIZER"
                ? "Quản trò đã tạm dừng toàn bộ các bàn đấu. Vui lòng chờ giây lát..."
                : (G.paused.reason === "MANUAL"
                    ? `${G.paused.byName || "Chủ phòng"} đã tạm dừng trận đấu. Mọi bộ đếm thời gian đều đang được đóng băng.`
                    : "Trận đấu tự động tạm dừng để chờ người bị rớt mạng quay lại. Khi họ nhập mã phòng vào lại, ván đấu sẽ tự động tiếp tục.");
        }
        if (listEl) {
            if (missing.length > 0) {
                listEl.classList.remove("hidden");
                listEl.innerHTML = missing.map(m => `
                    <div class="flex items-center justify-between bg-[#f3ead8] border-2 border-[#1b1714] shadow-[2px_2px_0_#1b1714] rounded-sm px-3.5 py-2 text-xs">
                        <span class="font-extrabold text-[#1b1714]">${m.avatar || "😺"} ${escapeChatHtml(m.name || "Người chơi")}</span>
                        <span class="font-mono text-[11px] font-extrabold text-[#c23b22]">⏳ Đang chờ vào lại...</span>
                    </div>
                `).join("");
            } else {
                listEl.classList.add("hidden");
                listEl.innerHTML = "";
            }
        }
        if (codeBox && codeVal) {
            if (G.room && G.room.code) {
                codeVal.innerText = G.room.code;
                codeBox.classList.remove("hidden");
            } else {
                codeBox.classList.add("hidden");
            }
        }
        const canControlPause = G.isTournament
            ? Boolean(window.TournamentClient && window.TournamentClient.isOrganizer && window.TournamentClient.isOrganizer())
            : isHost;
        if (hostCtrls && clientWait) {
            if (canControlPause) {
                hostCtrls.classList.remove("hidden");
                clientWait.classList.add("hidden");
                if (botBtn) {
                    const hasDisconnectedAlive = !G.isTournament && (G.players || []).some(p => p && p.alive && !p.isOriginalBot && p.disconnected);
                    botBtn.classList.toggle("hidden", !hasDisconnectedAlive);
                }
            } else {
                hostCtrls.classList.add("hidden");
                clientWait.classList.remove("hidden");
            }
        }
    } else {
        modal.classList.replace("flex", "hidden");
    }
}

// ==================== MOBILE SINGLE-TAP & HOLD-TO-INSPECT CONTROLLER ====================
let cardInspectOverlayOpen = false;
let suppressInspectClickUntil = 0;

function showCardInspectOverlay(cardKey, isBlind = false) {
    const overlay = document.getElementById("card-inspect-overlay");
    const badgeEl = document.getElementById("inspect-card-badge");
    const visualEl = document.getElementById("inspect-card-visual");
    const titleEl = document.getElementById("inspect-card-title");
    const descEl = document.getElementById("inspect-card-desc");
    if (!overlay || !visualEl || !titleEl || !descEl) return;

    if (isBlind) {
        if (badgeEl) badgeEl.innerText = "🍑 ĐANG BỊ MÙ BÀI — THẢ NGÓN TAY ĐỂ ĐÓNG";
        visualEl.innerHTML = createCardHTML("DEFUSE", "", 0, true, true);
        titleEl.innerText = "??? LÁ BÀI ĐANG BỊ ÚP MÙ";
        descEl.innerText = "Bạn đang chịu hiệu ứng Mù Bài nên chưa thể xem nội dung lá bài này. Chỉ có thể đánh mò hoặc rút bài để giải lời nguyền!";
    } else {
        const cleanKey = cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cardKey;
        const info = CARD_INFO[cleanKey] || { vnName: cleanKey, icon: "🃏", quote: "Lá bài đặc biệt trong Mèo Nổ." };
        if (badgeEl) badgeEl.innerText = "🔍 ĐANG SOI LÁ BÀI — THẢ NGÓN TAY ĐỂ ĐÓNG";
        visualEl.innerHTML = createCardHTML(cleanKey, "", 0, true, false);
        titleEl.innerText = `${info.icon || "🃏"} ${info.vnName}`;
        const mainDesc = (info.desc || info.quote || "Lá bài đặc biệt trong Mèo Nổ.").trim();
        const extraQuote = (info.desc && info.quote && info.quote.trim() !== info.desc.trim()) ? `\n“${info.quote.trim()}”` : "";
        descEl.innerText = mainDesc + extraQuote;
    }

    overlay.classList.remove("hidden");
    overlay.classList.add("flex");
    cardInspectOverlayOpen = true;
}

function hideCardInspectOverlay() {
    const overlay = document.getElementById("card-inspect-overlay");
    if (overlay) {
        overlay.classList.add("hidden");
        overlay.classList.remove("flex");
    }
    cardInspectOverlayOpen = false;
}

function initCardTouchAndInspectController() {
    const handArea = document.getElementById("hand-area");
    if (handArea && !handArea.dataset.pointerBound) {
        handArea.dataset.pointerBound = "1";
        let activePtr = null;
        const SWIPE_PLAY_THRESHOLD_PX = 54;

        const getSwipeHintEl = () => document.getElementById("swipe-play-cue");
        const setSwipeCue = (visible, readyToPlay) => {
            const cue = getSwipeHintEl();
            if (!cue) return;
            cue.classList.toggle("hidden", !visible);
            cue.classList.toggle("is-ready", !!readyToPlay);
            cue.innerText = readyToPlay ? "↑ Thả tay để đánh!" : "↑ Vuốt lên để đánh bài";
        };

        const resetCardDragVisual = (cardEl) => {
            if (!cardEl) return;
            cardEl.classList.remove("is-inspecting", "is-dragging-play", "is-drag-ready");
            cardEl.style.removeProperty("--drag-x");
            cardEl.style.removeProperty("--drag-y");
        };

        const clearActivePtr = () => {
            if (!activePtr) return;
            if (activePtr.holdTimer) clearTimeout(activePtr.holdTimer);
            resetCardDragVisual(activePtr.cardEl);
            setSwipeCue(false, false);
            activePtr = null;
        };

        handArea.addEventListener("contextmenu", (e) => {
            e.preventDefault();
        });

        handArea.addEventListener("pointerdown", (e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            const cardEl = e.target.closest(".ek-card[data-hand-index]");
            if (!cardEl) return;

            clearActivePtr();
            const handIndex = parseInt(cardEl.dataset.handIndex, 10);
            const cardKey = cardEl.dataset.cardKey || "";
            const isBlind = cardEl.dataset.blind === "1";
            const isReadOnlyPov = Boolean((G && G.tournamentSpectating) || spectatePovPlayerId !== null || cardEl.dataset.pov === "1");
            if (isNaN(handIndex)) return;

            activePtr = {
                pointerId: e.pointerId,
                pointerType: e.pointerType || "touch",
                startX: e.clientX,
                startY: e.clientY,
                cardEl,
                handIndex,
                cardKey,
                isBlind,
                isReadOnlyPov,
                mode: "pending", // pending | scroll | drag-play | inspect
                dragReady: false,
                holdTimer: null
            };

            // Giữ ngón tay ~330ms -> Soi bài toàn màn hình, thả tay sẽ KHÔNG đánh bài!
            activePtr.holdTimer = setTimeout(() => {
                if (!activePtr || activePtr.mode !== "pending") return;
                activePtr.mode = "inspect";
                activePtr.cardEl.classList.add("is-inspecting");
                showCardInspectOverlay(activePtr.cardKey, activePtr.isBlind);
                try { if (navigator.vibrate) navigator.vibrate(16); } catch (err) {}
            }, 330);
        }, { passive: true });

        handArea.addEventListener("pointermove", (e) => {
            if (!activePtr || e.pointerId !== activePtr.pointerId) return;
            if (activePtr.mode === "inspect" || activePtr.mode === "scroll") return;

            const dx = e.clientX - activePtr.startX;
            const dy = e.clientY - activePtr.startY;
            const absX = Math.abs(dx);
            const absY = Math.abs(dy);

            if (activePtr.mode === "pending") {
                if (absX < 10 && absY < 10) return;
                if (activePtr.holdTimer) {
                    clearTimeout(activePtr.holdTimer);
                    activePtr.holdTimer = null;
                }
                if (activePtr.isReadOnlyPov) {
                    activePtr.mode = "scroll";
                    return;
                }
                // Upward swipe -> engage smooth Swipe-Up-to-Play drag!
                if (dy < -12 && absY > absX * 1.15) {
                    activePtr.mode = "drag-play";
                    activePtr.cardEl.classList.add("is-dragging-play");
                    try { handArea.setPointerCapture(e.pointerId); } catch (_) {}
                } else {
                    // Horizontal swipe / downward move -> let native horizontal scroll take over!
                    activePtr.mode = "scroll";
                    return;
                }
            }

            if (activePtr.mode === "drag-play") {
                if (e.cancelable) e.preventDefault();
                const clampedY = Math.min(18, Math.max(-145, dy));
                const dampedX = Math.max(-42, Math.min(42, dx * 0.28));
                activePtr.cardEl.style.setProperty("--drag-x", `${dampedX}px`);
                activePtr.cardEl.style.setProperty("--drag-y", `${clampedY}px`);

                const nowReady = clampedY <= -SWIPE_PLAY_THRESHOLD_PX;
                if (nowReady !== activePtr.dragReady) {
                    activePtr.dragReady = nowReady;
                    activePtr.cardEl.classList.toggle("is-drag-ready", nowReady);
                    if (nowReady) {
                        try { if (navigator.vibrate) navigator.vibrate(12); } catch (_) {}
                    }
                }
                setSwipeCue(true, nowReady);
            }
        }, { passive: false });

        const finishHandPointer = (e, isCancel) => {
            if (!activePtr || e.pointerId !== activePtr.pointerId) return;
            const state = activePtr;
            try {
                if (handArea.hasPointerCapture && handArea.hasPointerCapture(e.pointerId)) {
                    handArea.releasePointerCapture(e.pointerId);
                }
            } catch (_) {}
            clearActivePtr();

            if (state.mode === "inspect") {
                hideCardInspectOverlay();
                suppressInspectClickUntil = Date.now() + 360;
                return;
            }
            if (isCancel) return;

            if (state.isReadOnlyPov) {
                if (state.mode === "pending" && state.cardKey) {
                    suppressInspectClickUntil = Date.now() + 320;
                    showCardInspectOverlay(state.cardKey, state.isBlind);
                }
                return;
            }

            if (state.mode === "drag-play") {
                if (state.dragReady) {
                    suppressInspectClickUntil = Date.now() + 340;
                    onMyCardClick(state.handIndex);
                }
                return;
            }

            if (state.mode === "pending") {
                // Chạm nhanh 1 lần duy nhất -> Đánh ngay lập tức
                suppressInspectClickUntil = Date.now() + 320;
                onMyCardClick(state.handIndex);
            }
        };

        handArea.addEventListener("pointerup", (e) => finishHandPointer(e, false));
        handArea.addEventListener("pointercancel", (e) => finishHandPointer(e, true));
        window.addEventListener("blur", () => {
            clearActivePtr();
            if (cardInspectOverlayOpen) hideCardInspectOverlay();
        });
    }

    // Hỗ trợ giữ ngón tay để soi lá bài trên khay bài đánh & các bảng chọn bài khác (Alter, Favor, Discard, Search...)
    if (!document.body.dataset.globalInspectBound) {
        document.body.dataset.globalInspectBound = "1";
        let modalPtr = null;

        document.addEventListener("pointerdown", (e) => {
            if (e.target.closest("#hand-area")) return;
            const cardEl = e.target.closest("[data-card-key]");
            if (!cardEl) return;
            if (modalPtr && modalPtr.timer) clearTimeout(modalPtr.timer);
            const cardKey = cardEl.dataset.cardKey || "";
            const isBlind = cardEl.dataset.blind === "1";
            if (!cardKey) return;

            modalPtr = {
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                cardKey,
                isBlind,
                moved: false,
                triggered: false,
                timer: setTimeout(() => {
                    if (!modalPtr || modalPtr.moved) return;
                    modalPtr.triggered = true;
                    showCardInspectOverlay(modalPtr.cardKey, modalPtr.isBlind);
                    try { if (navigator.vibrate) navigator.vibrate(18); } catch (err) {}
                }, 320)
            };
        }, { passive: true });

        document.addEventListener("pointermove", (e) => {
            if (!modalPtr || e.pointerId !== modalPtr.pointerId) return;
            const dx = e.clientX - modalPtr.startX;
            const dy = e.clientY - modalPtr.startY;
            if (!modalPtr.triggered && (dx * dx + dy * dy) > 196) {
                modalPtr.moved = true;
                if (modalPtr.timer) {
                    clearTimeout(modalPtr.timer);
                    modalPtr.timer = null;
                }
            }
        }, { passive: true });

        const endModalPtr = (e) => {
            if (!modalPtr || e.pointerId !== modalPtr.pointerId) return;
            const triggered = modalPtr.triggered;
            if (modalPtr.timer) clearTimeout(modalPtr.timer);
            modalPtr = null;
            if (triggered) {
                hideCardInspectOverlay();
                suppressInspectClickUntil = Date.now() + 420;
            }
        };

        document.addEventListener("pointerup", endModalPtr, { passive: true });
        document.addEventListener("pointercancel", endModalPtr, { passive: true });
        document.addEventListener("click", (e) => {
            if (Date.now() < suppressInspectClickUntil && e.target.closest("[data-card-key], .ek-card, #alter-cards-area")) {
                e.preventDefault();
                e.stopPropagation();
            }
        }, true);
    }
}