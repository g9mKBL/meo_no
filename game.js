// ==================== LOGIC GAME CHUẨN 100% THEO 5 BỘ LUẬT GỐC PDF + SẢNH 1-6 NGƯỜI + SANDBOX GOD-MODE ====================
let mqttClients = [], roomTopic = "", myPlayerId = 0, isHost = true, gameStarted = false;
let lastStateSeqReceived = -1;
let currentMatchEpoch = 0;

let lastRenderedHandSignature = "";
let lastOppSignature = "";
let lastDiscardSignature = "";
let lastPingIdSeen = 0;

let localActionLockUntil = 0;
let stealPickSubmitted = false;
let skipNopeVotes = new Set();

const BROKERS = [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt"
];

const AVATAR_CHOICES = ["👦", "👧", "🦊", "🦁", "🐼", "😼", "🐰", "🐶", "🤖", "👑", "💀", "🧙"];
const myClientToken = "cli-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
let myProfile = { name: "Khoa", avatar: "👦" };
let lastRoomConnectAttemptAt = 0;
let lobbyConnected = false;
let lobbyJoinRetryTimer = null;
let lobbyNoticeTimer = null;
let hasReceivedLobbyFromHost = false;
let sandboxDrawerOpen = true;
let sandboxSelectedDeckPos = 1;

try {
    const saved = localStorage.getItem("meono_player_profile_v1");
    if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.name === "string" && parsed.name.trim()) {
            myProfile.name = parsed.name.trim().slice(0, 16);
        }
        if (parsed && typeof parsed.avatar === "string" && parsed.avatar) {
            myProfile.avatar = parsed.avatar;
        }
    }
} catch (e) {}

let conn = {
    open: false,
    send: function(data) {
        if (G && G.isSandboxMode) return;
        if (!this.open) return;
        const msgId = Date.now() + "-" + Math.random().toString(36).slice(2, 7);
        const msgStr = JSON.stringify({ msgId, sender: myClientToken, payload: data });
        const activeClient = mqttClients.find(c => c && c.connected);
        if (activeClient) {
            activeClient.publish(roomTopic, msgStr);
        }
    }
};

let seenMsgIds = new Set();

function disconnectMqttClients() {
    if (lobbyJoinRetryTimer) {
        clearInterval(lobbyJoinRetryTimer);
        lobbyJoinRetryTimer = null;
    }
    mqttClients.forEach(c => {
        try { if (c) c.end(true); } catch (e) {}
    });
    mqttClients = [];
    conn.open = false;
    seenMsgIds.clear();
}

function createInitialLobbySlots() {
    const slots = [];
    for (let i = 0; i < 6; i++) {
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
        } else if (i <= 3) {
            const tplIdx = i - 1;
            const tpl = BOT_TEMPLATES[tplIdx];
            slots.push({
                slotIndex: i,
                status: "bot",
                clientToken: null,
                name: tpl.name,
                avatar: tpl.avatar,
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
    try {
        if (conn && conn.open && !G.isSandboxMode) {
            if (!isHost && !gameStarted) {
                conn.send({ cmd: "LEAVE_LOBBY", clientToken: myClientToken });
            } else if (isHost && lobbyConnected && !gameStarted) {
                conn.send({ type: "CLOSE_ROOM" });
            }
        }
    } catch (e) {}
});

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

    initLobbyUI();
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

function initLobbyUI() {
    G.room.slots = createInitialLobbySlots();

    const nameInput = document.getElementById("player-name-input");
    if (nameInput) nameInput.value = myProfile.name;

    const avPreview = document.getElementById("my-avatar-preview");
    if (avPreview) avPreview.innerText = myProfile.avatar;

    renderAvatarPicker();
    renderLobbyUI();
}

function renderAvatarPicker() {
    const container = document.getElementById("avatar-picker");
    if (!container) return;
    container.innerHTML = AVATAR_CHOICES.map(av => {
        const active = av === myProfile.avatar;
        return `<button type="button" onclick="selectAvatar('${av}')" class="w-7 h-7 rounded-lg text-sm flex items-center justify-center transition ${active ? 'bg-amber-500 border-2 border-white scale-105 shadow' : 'bg-stone-800/80 border border-stone-700 hover:bg-stone-700'}">${av}</button>`;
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

function quickPickIdentity(name, avatar) {
    myProfile.name = name;
    myProfile.avatar = avatar;
    const nameInput = document.getElementById("player-name-input");
    if (nameInput) nameInput.value = name;
    const avPreview = document.getElementById("my-avatar-preview");
    if (avPreview) avPreview.innerText = avatar;
    renderAvatarPicker();
    saveProfileLocal();
    syncMyProfileToLobby();
}

function onProfileInputChange() {
    const nameInput = document.getElementById("player-name-input");
    const raw = nameInput ? nameInput.value.trim() : "";
    myProfile.name = raw ? raw.slice(0, 16) : "Người chơi";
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

function selectLobbyMode(mode) {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được đổi chế độ chơi!");
        return;
    }
    if (mode === "sandbox" && lobbyConnected) {
        if (conn && conn.open) conn.send({ type: "CLOSE_ROOM" });
        disconnectMqttClients();
        lobbyConnected = false;
        G.room.code = "";
        showLobbyNotice("🛠️ Đã ngắt phòng MQTT công cộng để chuyển sang Phòng Thí Nghiệm Local!");
    }
    G.room.mode = mode;
    renderLobbyUI();
    if (isHost && lobbyConnected && conn.open && mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

function onLobbyBossTypeChange(val) {
    if (!isHost && lobbyConnected) {
        showLobbyNotice("Chỉ Chủ phòng (Host) mới được chọn Boss!");
        return;
    }
    const bType = parseInt(val, 10) || 1;
    G.room.bossType = bType;
    renderLobbyUI();
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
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
    if (isHost && lobbyConnected && conn.open && G.room.mode !== "sandbox") {
        broadcastLobbyUpdate();
    }
}

function hostToggleLockSlot(slotIdx) {
    if (!isHost) return;
    const slot = G.room.slots[slotIdx];
    if (!slot || slot.isHost) return;
    if (slot.status === "empty") {
        slot.status = "locked";
    } else if (slot.status === "locked") {
        slot.status = "empty";
    }
    renderLobbyUI();
    if (lobbyConnected && conn.open && G.room.mode !== "sandbox") broadcastLobbyUpdate();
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
    renderLobbyUI();
    if (lobbyConnected && conn.open && G.room.mode !== "sandbox") broadcastLobbyUpdate();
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
    conn.send({ type: "LOBBY_UPDATE", room: G.room });
}

function renderLobbyUI() {
    const mode = G.room.mode || "normal";
    const btnNormal = document.getElementById("mode-btn-normal");
    const btnCoop = document.getElementById("mode-btn-coop");
    const btnSandbox = document.getElementById("mode-btn-sandbox");
    const modeDesc = document.getElementById("mode-desc-banner");

    const inactiveCls = "py-1.5 px-2 rounded-xl text-[11px] font-bold bg-stone-800 text-gray-300 border border-stone-700 hover:border-amber-400/50 transition";
    if (btnNormal) btnNormal.className = mode === "normal" ? "py-1.5 px-2 rounded-xl text-[11px] font-black bg-amber-500 text-black border border-white shadow transition" : inactiveCls;
    if (btnCoop) btnCoop.className = mode === "coop" ? "py-1.5 px-2 rounded-xl text-[11px] font-black bg-cyan-500 text-black border border-white shadow transition" : inactiveCls;
    if (btnSandbox) btnSandbox.className = mode === "sandbox" ? "py-1.5 px-2 rounded-xl text-[11px] font-black bg-emerald-500 text-black border border-white shadow transition" : inactiveCls;

    if (modeDesc) {
        if (mode === "normal") {
            modeDesc.innerText = "Chơi Thường (1–6 người): Sống sót cuối cùng thắng. Nếu chỉ có 1 người thật & 0 Bot sẽ kích hoạt Solo Practice!";
        } else if (mode === "coop") {
            modeDesc.innerText = "Co-op Boss Raid: 2 Người (hoặc 1 Người + Bot Đồng Đội thông minh nghe lệnh Ping) hợp sức hạ gục 4 Trùm Huyền Thoại!";
        } else {
            modeDesc.innerText = "Phòng Thí Nghiệm (God-Mode): Chạy 100% local không gửi MQTT! Mở khóa soi hostDeck, in bài, X-Ray và test VFX 3 giây.";
        }
    }

    const bossSelector = document.getElementById("coop-boss-selector");
    const bossSelectEl = document.getElementById("coop-boss-type-select");
    const bossLobbyDesc = document.getElementById("coop-boss-lobby-desc");
    if (bossSelector) {
        if (mode === "coop") {
            bossSelector.classList.remove("hidden");
            const selType = parseInt(G.room.bossType, 10) || 1;
            if (bossSelectEl) {
                bossSelectEl.value = String(selType);
                bossSelectEl.disabled = (!isHost && lobbyConnected);
            }
            const bInfo = (typeof BOSS_CATALOG !== "undefined" && BOSS_CATALOG[selType]) ? BOSS_CATALOG[selType] : null;
            if (bossLobbyDesc && bInfo) {
                bossLobbyDesc.innerText = bInfo.passiveText;
            }
        } else {
            bossSelector.classList.add("hidden");
        }
    }

    const roleTag = document.getElementById("lobby-role-tag");
    if (roleTag) {
        if (!isHost && lobbyConnected) {
            roleTag.innerText = "🙋 Bạn là Khách (Client)";
            roleTag.className = "text-[10px] font-black px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/50";
        } else {
            roleTag.innerText = mode === "sandbox" ? "🛠️ Chế độ Test Local" : "👑 Bạn là Chủ Phòng (Host)";
            roleTag.className = "text-[10px] font-black px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/50";
        }
    }

    const netControls = document.getElementById("lobby-network-controls");
    const preConnect = document.getElementById("pre-connect-actions");
    const roomCodeDisplay = document.getElementById("room-code-display");
    const startBtn = document.getElementById("btn-start-match");
    const waitBanner = document.getElementById("client-wait-banner");

    if (netControls) {
        if (mode === "sandbox") {
            netControls.classList.add("hidden");
        } else {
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
    }

    if (startBtn && waitBanner) {
        if (!isHost && lobbyConnected) {
            startBtn.classList.add("hidden");
            waitBanner.classList.remove("hidden");
        } else {
            startBtn.classList.remove("hidden");
            waitBanner.classList.add("hidden");
            startBtn.innerText = mode === "sandbox"
                ? "🛠️ VÀO PHÒNG THÍ NGHIỆM GOD-MODE!"
                : "🚀 BẮT ĐẦU TRẬN ĐẤU!";
        }
    }

    // Đồng bộ checkbox/slider khi Client nhận LOBBY_UPDATE
    if (!isHost && lobbyConnected && G.room.expansions) {
        const expImp = document.getElementById("exp-imploding");
        const expStr = document.getElementById("exp-streaking");
        const expBar = document.getElementById("exp-barking");
        const expBon = document.getElementById("exp-bonus");
        if (expImp) expImp.checked = !!G.room.expansions.imp;
        if (expStr) expStr.checked = !!G.room.expansions.str;
        if (expBar) expBar.checked = !!G.room.expansions.bar;
        if (expBon) expBon.checked = !!G.room.expansions.bonus;
        const iqSl = document.getElementById("bot-iq-slider");
        if (iqSl && G.room.botIQ) {
            iqSl.value = G.room.botIQ;
            if (typeof updateBotIQSlider === "function") updateBotIQSlider(G.room.botIQ);
        }
    }

    renderLobbySlots();
}

function renderLobbySlots() {
    const grid = document.getElementById("lobby-slots-grid");
    if (!grid) return;
    const slots = G.room.slots || [];
    const humans = slots.filter(s => s.status === "human").length;
    const bots = slots.filter(s => s.status === "bot").length;
    const summaryEl = document.getElementById("lobby-seats-summary");
    if (summaryEl) {
        let modeHint = "";
        if (G.room.mode === "coop") {
            modeHint = humans === 1 ? " • 🤖 Tự ghép Bot Đồng Đội (Wingman) nghe lệnh Ping" : " • ⚔️ P1 & P2 Hợp Lực Đánh Boss";
        } else if (humans === 1 && bots === 0 && G.room.mode !== "sandbox") {
            modeHint = " • 🎯 Solo Practice";
        }
        summaryEl.innerText = `Hiện có ${humans} Người thật + ${bots} Bot AI (Tổng ${humans + bots}/6 ghế)${modeHint}`;
    }

    const canManage = isHost || !lobbyConnected;
    const botOptionsHtml = BOT_TEMPLATES.map((b, idx) => `<option value="${idx}">${b.avatar} ${b.name}</option>`).join("");

    grid.innerHTML = slots.map((slot, idx) => {
        const seatNum = idx + 1;
        if (slot.status === "human") {
            const isSelf = slot.clientToken === myClientToken;
            const roleBadge = slot.isHost
                ? `<span class="text-[9px] font-black bg-amber-500 text-black px-1.5 py-0.5 rounded-full">👑 Host</span>`
                : `<span class="text-[9px] font-black bg-emerald-600 text-white px-1.5 py-0.5 rounded-full">🙋 Người chơi</span>`;
            const kickBtn = (canManage && !slot.isHost)
                ? `<button type="button" onclick="hostClearSlot(${idx})" class="text-[9.5px] bg-stone-800 hover:bg-red-700 text-gray-300 hover:text-white px-1.5 py-0.5 rounded-lg border border-stone-600">✕ Mời ra</button>`
                : "";
            return `
                <div class="bg-stone-950/90 border-2 ${isSelf ? 'border-yellow-400 shadow-[0_0_16px_rgba(250,204,21,0.25)]' : 'border-emerald-500/70'} rounded-2xl p-2.5 flex flex-col justify-between gap-1.5 min-h-[96px]">
                    <div class="flex items-center justify-between gap-1">
                        <span class="text-[9.5px] font-bold text-gray-400">Ghế #${seatNum}</span>
                        ${roleBadge}
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-2xl shrink-0">${slot.avatar || "😀"}</span>
                        <div class="min-w-0">
                            <div class="text-xs font-black text-white truncate">${slot.name}${isSelf ? " (Bạn)" : ""}</div>
                            <div class="text-[9.5px] text-emerald-300 font-bold">Đã sẵn sàng</div>
                        </div>
                    </div>
                    <div class="flex justify-end">${kickBtn}</div>
                </div>
            `;
        }

        if (slot.status === "bot") {
            const botTag = G.room.mode === "coop"
                ? `<span class="text-[9px] font-black bg-rose-600 text-white px-1.5 py-0.5 rounded-full">👹 Boss AI</span>`
                : `<span class="text-[9px] font-black bg-purple-600 text-white px-1.5 py-0.5 rounded-full">🤖 Bot AI</span>`;
            const botControls = canManage ? `
                <div class="flex items-center gap-1 mt-0.5">
                    <select onchange="hostAssignBotToSlot(${idx}, this.value)" class="flex-1 bg-stone-900 border border-stone-700 rounded-lg px-1.5 py-0.5 text-[10px] text-amber-200 font-bold focus:outline-none">
                        ${BOT_TEMPLATES.map((b, bi) => `<option value="${bi}" ${bi === slot.botTemplateIndex ? 'selected' : ''}>${b.avatar} ${b.name}</option>`).join("")}
                    </select>
                    <button type="button" onclick="hostClearSlot(${idx})" class="bg-stone-800 hover:bg-red-700 text-gray-300 hover:text-white px-1.5 py-0.5 rounded-lg text-[10px] border border-stone-600" title="Gỡ Bot">✕</button>
                </div>
            ` : `<div class="text-[9.5px] text-purple-300 font-bold">Máy chủ điều khiển</div>`;

            return `
                <div class="bg-stone-950/85 border-2 border-purple-500/60 rounded-2xl p-2.5 flex flex-col justify-between gap-1.5 min-h-[96px]">
                    <div class="flex items-center justify-between gap-1">
                        <span class="text-[9.5px] font-bold text-gray-400">Ghế #${seatNum}</span>
                        ${botTag}
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-2xl shrink-0">${slot.avatar || "🤖"}</span>
                        <div class="min-w-0">
                            <div class="text-xs font-black text-purple-200 truncate">${slot.name}</div>
                            <div class="text-[9px] text-gray-400">AI ${G.room.botIQ || 400} IQ</div>
                        </div>
                    </div>
                    ${botControls}
                </div>
            `;
        }

        if (slot.status === "locked") {
            const unlockBtn = canManage
                ? `<button type="button" onclick="hostToggleLockSlot(${idx})" class="w-full bg-stone-800 hover:bg-stone-700 text-amber-300 text-[10px] font-bold py-1 rounded-xl border border-stone-600">🔓 Mở ghế</button>`
                : "";
            return `
                <div class="bg-black/45 border border-stone-800 rounded-2xl p-2.5 flex flex-col justify-between gap-1.5 min-h-[96px] opacity-65">
                    <div class="flex items-center justify-between">
                        <span class="text-[9.5px] font-bold text-gray-500">Ghế #${seatNum}</span>
                        <span class="text-[9px] font-bold bg-stone-800 text-gray-400 px-1.5 py-0.5 rounded-full">🔒 Khóa</span>
                    </div>
                    <div class="text-center text-xs font-bold text-gray-500 my-auto">Ghế đã đóng</div>
                    ${unlockBtn}
                </div>
            `;
        }

        // Trạng thái "empty"
        const emptyActions = canManage ? `
            <div class="flex items-center gap-1">
                <select onchange="if(this.value!=='') hostAssignBotToSlot(${idx}, this.value)" class="flex-1 bg-stone-900 border border-stone-700 rounded-lg px-1.5 py-0.5 text-[10px] text-emerald-300 font-bold focus:outline-none">
                    <option value="">+ Gán Bot...</option>
                    ${botOptionsHtml}
                </select>
                <button type="button" onclick="hostToggleLockSlot(${idx})" class="bg-stone-800 hover:bg-stone-700 text-gray-300 px-1.5 py-0.5 rounded-lg text-[10px] border border-stone-600" title="Khóa ghế">🔒</button>
            </div>
        ` : `<div class="text-[9.5px] text-gray-500 text-center">Đang mở đón khách</div>`;

        return `
            <div class="bg-black/35 border-2 border-dashed border-stone-700 rounded-2xl p-2.5 flex flex-col justify-between gap-1.5 min-h-[96px]">
                <div class="flex items-center justify-between">
                    <span class="text-[9.5px] font-bold text-gray-400">Ghế #${seatNum}</span>
                    <span class="text-[9px] font-bold bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded-full border border-emerald-700/50">Trống</span>
                </div>
                <div class="text-center text-[11px] font-bold text-gray-400 my-auto">Chờ bạn bè vào...</div>
                ${emptyActions}
            </div>
        `;
    }).join("");
}

function connectCloudRoom(code, onReadyCallback) {
    roomTopic = "meono-khoa-chuyen-v10-2026/room-" + code;
    let firstConnected = false;

    BROKERS.forEach(url => {
        try {
            const client = mqtt.connect(url, { connectTimeout: 5000, reconnectPeriod: 2500 });
            mqttClients.push(client);

            client.on("connect", () => {
                if (G.isSandboxMode) return;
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
                if (G.isSandboxMode) return;
                try {
                    const msg = JSON.parse(message.toString());
                    if (msg.sender === myClientToken) return;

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
                        alert("Chủ phòng đã đóng phòng chơi!");
                        location.reload();
                        return;
                    }

                    if (isHost) {
                        if (data && data.cmd === "JOIN_LOBBY") {
                            handleHostLobbyJoin(data);
                            return;
                        }
                        if (data && data.cmd === "UPDATE_PROFILE") {
                            const s = G.room.slots.find(x => x.status === "human" && x.clientToken === data.clientToken);
                            if (s) {
                                s.name = (data.name || "Người chơi").slice(0, 16);
                                s.avatar = data.avatar || "😀";
                                renderLobbyUI();
                                broadcastLobbyUpdate();
                            }
                            return;
                        }
                        if (data && data.cmd === "LEAVE_LOBBY") {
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
                        if (data && data.cmd === "CLIENT_JOINED") {
                            if (gameStarted) syncState();
                            return;
                        }
                        handleClientCommand(data);
                    } else {
                        if (data && data.type === "JOIN_REJECTED" && data.targetToken === myClientToken) {
                            disconnectMqttClients();
                            lobbyConnected = false;
                            hasReceivedLobbyFromHost = false;
                            isHost = true;
                            G.room.code = "";
                            G.room.slots = createInitialLobbySlots();
                            renderLobbyUI();
                            showLobbyNotice("❌ " + (data.reason || "Không thể vào phòng!"), 5000);
                            return;
                        }
                        if (data && data.type === "LOBBY_UPDATE" && data.room) {
                            hasReceivedLobbyFromHost = true;
                            if (lobbyJoinRetryTimer) {
                                clearInterval(lobbyJoinRetryTimer);
                                lobbyJoinRetryTimer = null;
                            }
                            G.room = data.room;
                            const statusEl = document.getElementById("host-status-text");
                            if (statusEl) statusEl.innerText = "✅ Đã kết nối phòng! Đang chờ Chủ phòng bấm Bắt đầu...";
                            renderLobbyUI();
                            return;
                        }
                        if (data && data.type === "NOPE_TICK") {
                            if (G && G.pendingNope && data.matchEpoch === G.matchEpoch) {
                                G.pendingNope.timer = data.timer;
                                updateNopeTimerOnly();
                            }
                            return;
                        }
                        if (data && data.type === "EMERGENCY_TICK") {
                            if (G && G.coop && G.coop.emergencySave && data.matchEpoch === G.matchEpoch) {
                                G.coop.emergencySave.timer = data.timer;
                                updateEmergencyTimerOnly();
                            }
                            return;
                        }
                        if (data && data.type === "STATE") {
                            if (lobbyJoinRetryTimer) {
                                clearInterval(lobbyJoinRetryTimer);
                                lobbyJoinRetryTimer = null;
                            }
                            document.getElementById("lobby-screen").classList.add("hidden");
                            handleServerState(data);
                        }
                    }
                } catch (e) {}
            });
        } catch (err) {}
    });
}

function handleHostLobbyJoin(data) {
    if (!data || !data.clientToken) return;
    if (gameStarted) {
        const existingPlayer = G.players.find(p => p.clientToken === data.clientToken);
        if (existingPlayer) {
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
    slot.name = (data.name || "Khách").slice(0, 16);
    slot.avatar = data.avatar || "😀";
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
    if (elapsed < 2000) {
        const remain = ((2000 - elapsed) / 1000).toFixed(1);
        showLobbyNotice(`⏳ Giới hạn chống spam: Vui lòng chờ ${remain}s trước khi kết nối phòng!`);
        return false;
    }
    lastRoomConnectAttemptAt = now;
    return true;
}

function createRoom() {
    if (G.room.mode === "sandbox") {
        showLobbyNotice("🛠️ Chế độ Phòng Thí Nghiệm chạy hoàn toàn Local — hãy bấm Bắt đầu ngay!");
        return;
    }
    if (!checkRoomConnectRateLimit()) return;

    disconnectMqttClients();
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    isHost = true;
    myPlayerId = 0;
    gameStarted = false;
    lobbyConnected = true;
    hasReceivedLobbyFromHost = true;
    G.isSandboxMode = false;
    G.room.code = code;

    if (!G.room.slots || G.room.slots.length !== 6) {
        G.room.slots = createInitialLobbySlots();
    }
    G.room.slots[0].name = myProfile.name;
    G.room.slots[0].avatar = myProfile.avatar;
    G.room.slots[0].clientToken = myClientToken;

    renderLobbyUI();
    const statusEl = document.getElementById("host-status-text");
    if (statusEl) statusEl.innerText = "🔄 Đang mở kết nối phòng MQTT...";

    connectCloudRoom(code, () => {
        if (statusEl) statusEl.innerText = "✅ Phòng đã sẵn sàng! Đọc mã 4 số cho bạn bè hoặc bấm Bắt đầu.";
        broadcastLobbyUpdate();
    });
}

function joinRoom() {
    const code = document.getElementById("join-code-input").value.trim();
    if (code.length !== 4) {
        showLobbyNotice("⚠️ Vui lòng nhập đúng mã phòng gồm 4 chữ số!");
        return;
    }
    if (!checkRoomConnectRateLimit()) return;

    disconnectMqttClients();
    isHost = false;
    gameStarted = false;
    lobbyConnected = true;
    hasReceivedLobbyFromHost = false;
    G.isSandboxMode = false;
    G.room.mode = "normal";
    G.room.code = code;

    renderLobbyUI();
    const statusEl = document.getElementById("host-status-text");
    if (statusEl) statusEl.innerText = "⏳ Đang xin vào ghế trống của phòng " + code + "...";

    connectCloudRoom(code, () => {
        const sendJoin = () => {
            conn.send({
                cmd: "JOIN_LOBBY",
                clientToken: myClientToken,
                name: myProfile.name,
                avatar: myProfile.avatar
            });
        };
        sendJoin();
        lobbyJoinRetryTimer = setInterval(() => {
            if (!hasReceivedLobbyFromHost && lobbyConnected && !gameStarted) {
                sendJoin();
            } else if (hasReceivedLobbyFromHost || !lobbyConnected || gameStarted) {
                clearInterval(lobbyJoinRetryTimer);
                lobbyJoinRetryTimer = null;
            }
        }, 1200);
    });
}

function leaveLobby() {
    if (!isHost && lobbyConnected && conn && conn.open) {
        conn.send({ cmd: "LEAVE_LOBBY", clientToken: myClientToken });
    } else if (isHost && lobbyConnected && conn && conn.open) {
        conn.send({ type: "CLOSE_ROOM" });
    }
    setTimeout(() => {
        disconnectMqttClients();
        isHost = true;
        lobbyConnected = false;
        hasReceivedLobbyFromHost = false;
        gameStarted = false;
        G.room.code = "";
        G.room.slots = createInitialLobbySlots();
        renderLobbyUI();
    }, 120);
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

    if (G.room.mode === "coop") {
        const humanCount = activeSlots.filter(s => s.status === "human").length;
        if (humanCount === 0) {
            showLobbyNotice("⚔️ Chế độ Co-op Đánh Boss cần ít nhất 1 Người chơi thật!");
            return;
        }
    }

    if (G.room.mode === "sandbox") {
        disconnectMqttClients();
        lobbyConnected = false;
        G.isSandboxMode = true;
    } else {
        G.isSandboxMode = false;
    }

    isHost = true;
    gameStarted = true;
    sandboxDrawerOpen = true;
    document.getElementById("lobby-screen").classList.add("hidden");
    initGameHost();
}

function leaveRoom() {
    if (G && G.isSandboxMode) {
        location.reload();
        return;
    }
    if (conn && conn.open) conn.send({ type: "CLOSE_ROOM" });
    setTimeout(() => location.reload(), 200);
}

function requestRestart() { sendCommand({ cmd: "RESTART" }); }

// ==================== TRẠNG THÁI GAME ====================
let G = {
    matchEpoch: 0,
    stateSeq: 0,
    botIQ: 400,
    gameMode: "normal",
    isSoloPractice: false,
    isSandboxMode: false,
    sandboxXRay: false,
    room: {
        code: "",
        mode: "normal",
        bossType: 1,
        maxSlots: 6,
        botIQ: 400,
        expansions: { imp: true, str: true, bar: true, bonus: true },
        slots: []
    },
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
    boomTriggerCount: 0,
    fxTrigger: null,
    drawAnimTrigger: null,
    bossState: {
        type: 1,
        currentIntent: null,
        intentNullified: false,
        enrageTriggered: false,
        shieldLayers: 0,
        ironLayerBuffer: 0,
        nopeImmunityUsedThisRound: false,
        selfDestructTriggered: false
    },
    coop: {
        active: false,
        teamLives: 2,
        maxTeamLives: 2,
        supportCooldown: 0,
        p1Reinforce: false,
        p2Reinforce: false,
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
    const tier1 = BOSS_MUTATOR_CATALOG.filter(m => m.tier === 1).map(m => m.id);
    const tier2 = BOSS_MUTATOR_CATALOG.filter(m => m.tier === 2).map(m => m.id);
    const tier3 = BOSS_MUTATOR_CATALOG.filter(m => m.tier === 3).map(m => m.id);
    const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
    if (bossType === 1) return [pickOne(tier1)].filter(Boolean);
    if (bossType === 2) return [pickOne(tier1), pickOne(tier2)].filter(Boolean);
    if (bossType === 3) return [pickOne(tier2), pickOne(tier3)].filter(Boolean);
    return [pickOne(tier1), pickOne(tier2), pickOne(tier3)].filter(Boolean);
}

function rollThreeTieredAugments(excludeIds = []) {
    if (typeof AUGMENT_CATALOG === "undefined" || !Array.isArray(AUGMENT_CATALOG)) return [];
    const pickFromTier = (tierName) => {
        const pool = AUGMENT_CATALOG.filter(a => a.tier === tierName && !excludeIds.includes(a.id));
        if (pool.length === 0) return AUGMENT_CATALOG.find(a => a.tier === tierName)?.id;
        return pool[Math.floor(Math.random() * pool.length)].id;
    };
    return [
        pickFromTier("SILVER"),
        pickFromTier("GOLD"),
        pickFromTier("DIAMOND")
    ].filter(Boolean);
}

function applyInitialAugmentEffects() {
    if (G.gameMode !== "coop" || !G.coop) return;
    const allies = G.players.filter(p => !p.isBoss && p.alive).sort((a, b) => a.id - b.id);

    // AUG_5_TEAM_CONVERGENCE: Tăng giới hạn khởi đầu lên 8 lá (+1 lá an toàn cho mỗi đồng đội)
    if (typeof teamHasAugment === "function" && teamHasAugment("AUG_5_TEAM_CONVERGENCE")) {
        allies.forEach(al => {
            const safeIdx = hostDeck.findIndex(k => !k.includes("BOMB") && k !== "DEVILCAT");
            if (safeIdx !== -1) {
                al.hand.push(hostDeck.splice(safeIdx, 1)[0]);
            }
        });
    }

    // AUG_14_SYMBIOTIC_GODCAT: Nhận 1 lá Thần Mèo (GODCAT) ngay đầu trận
    allies.forEach(al => {
        if (typeof playerHasAugment === "function" && playerHasAugment(al.id, "AUG_14_SYMBIOTIC_GODCAT")) {
            if (!al.hand.includes("GODCAT")) {
                al.hand.push("GODCAT");
            }
        }
    });

    // AUG_15_ALL_IN_GAMBIT: Tất Tay Quân Cờ -> Khóa Sinh Lực Chung ở mức 1 Mạng
    if (typeof teamHasAugment === "function" && teamHasAugment("AUG_15_ALL_IN_GAMBIT")) {
        G.coop.maxTeamLives = 1;
        G.coop.teamLives = 1;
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
        type: "ATTACK",
        icon: "⚔️",
        title: "⚔️ Tấn Công",
        shortLabel: "Sắp ép rút bài!",
        tooltip: "Boss sắp tung đòn ép phe ta rút thêm bài!"
    };
    if (G.bossState) {
        G.bossState.currentIntent = meta;
        G.bossState.intentNullified = false;
    }
    if (G.coop) G.coop.bossIntent = meta;
    return meta;
}

// ==================== KHỞI TẠO BỘ BÀI CHUẨN THEO PDF + RANDOM TÍNH CÁCH BOT MỖI VÁN ====================
function initGameHost() {
    if (nopeInterval) { clearInterval(nopeInterval); nopeInterval = null; }
    if (emergencyInterval) { clearInterval(emergencyInterval); emergencyInterval = null; }
    botMemory = { knownTopCardIsBomb: false, knownSafeTopCards: 0, knownQueue: [], lastPeekedByPlayerId: null, defusesUsedCount: {} };
    lastRenderedHandSignature = "";
    lastOppSignature = "";
    lastDiscardSignature = "";
    lastBoomSeen = 0;
    lastFxIdSeen = 0;
    lastDrawAnimIdSeen = 0;
    lastSupportFxIdSeen = 0;
    lastPingIdSeen = 0;
    lastRoguelikeFxIdSeen = 0;
    lastSixthSenseAlertSeq = -1;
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

    const gameMode = (G.room && G.room.mode) ? G.room.mode : "normal";
    G.gameMode = gameMode;
    G.isSandboxMode = (gameMode === "sandbox");
    if (!G.isSandboxMode) G.sandboxXRay = false;

    const selectedBossType = parseInt(document.getElementById("coop-boss-type-select")?.value || G.room.bossType || 1, 10) || 1;
    const bossDef = (typeof BOSS_CATALOG !== "undefined" && BOSS_CATALOG[selectedBossType]) ? BOSS_CATALOG[selectedBossType] : {
        type: 1, name: "Mèo Béo Tham Ăn", avatar: "🦁", maxHp: 250, shieldLayers: 0
    };

    if (gameMode === "coop") {
        const humanSlots = activeSlots.filter(s => s.status !== "bot");
        humanSlots.forEach((slot, hIdx) => {
            G.players.push({
                id: hIdx,
                slotIndex: slot.slotIndex,
                clientToken: slot.clientToken || myClientToken,
                name: slot.name || ("Chiến Binh " + (hIdx + 1)),
                isBot: false,
                isWingman: false,
                isBoss: false,
                team: "human",
                avatar: slot.avatar || "😀",
                hand: [],
                alive: true,
                chat: "Sẵn sàng hợp lực!",
                thinking: false,
                cursed: false,
                blindCardsCount: 0,
                markedCard: null,
                hasCrown: false,
                crownStash: [],
                takeThatFrom: null,
                barkingFaceUp: false
            });
        });

        // CHƠI SOLO TRONG CO-OP -> TỰ ĐỘNG GHÉP BOT ĐỒNG ĐỘI (WINGMAN BOT) NGHE LỆNH PING!
        if (humanSlots.length === 1) {
            G.players.push({
                id: 1,
                slotIndex: 1,
                clientToken: null,
                name: "Đồng Đội AI",
                isBot: true,
                isWingman: true,
                isBoss: false,
                team: "human",
                avatar: "🐶",
                type: "fortress",
                persona: "Bot Đồng Đội trung thành, luôn tuân lệnh Radio Ping của bạn!",
                hand: [],
                alive: true,
                chat: "🐶 Đã sẵn sàng nghe lệnh Ping của bạn!",
                thinking: false,
                cursed: false,
                blindCardsCount: 0,
                markedCard: null,
                hasCrown: false,
                crownStash: [],
                takeThatFrom: null,
                barkingFaceUp: false
            });
        }

        G.players.push({
            id: 99,
            slotIndex: 5,
            clientToken: null,
            name: bossDef.name,
            isBot: true,
            isWingman: false,
            isBoss: true,
            team: "boss",
            avatar: bossDef.avatar,
            type: "aggressive",
            persona: bossDef.passiveText || "Boss Huyền Thoại",
            hand: [],
            alive: true,
            chat: "Các ngươi không đủ tuổi hạ gục ta đâu!",
            thinking: false,
            cursed: false,
            blindCardsCount: 0,
            markedCard: null,
            hasCrown: false,
            crownStash: [],
            takeThatFrom: null,
            barkingFaceUp: false
        });
    } else {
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
                    isBoss: false,
                    team: "solo",
                    avatar: slot.avatar || tpl.avatar,
                    type: tpl.type,
                    persona: tpl.persona,
                    hand: [],
                    alive: true,
                    chat: "Bàn này để tao tính!",
                    thinking: false,
                    cursed: false,
                    blindCardsCount: 0,
                    markedCard: null,
                    hasCrown: false,
                    crownStash: [],
                    takeThatFrom: null,
                    barkingFaceUp: false
                });
            } else {
                G.players.push({
                    id: idx,
                    slotIndex: slot.slotIndex,
                    clientToken: slot.clientToken || myClientToken,
                    name: slot.name || "Người chơi " + (idx + 1),
                    isBot: false,
                    isBoss: false,
                    team: "solo",
                    avatar: slot.avatar || "😀",
                    hand: [],
                    alive: true,
                    chat: "Sẵn sàng!",
                    thinking: false,
                    cursed: false,
                    blindCardsCount: 0,
                    markedCard: null,
                    hasCrown: false,
                    crownStash: [],
                    takeThatFrom: null,
                    barkingFaceUp: false
                });
            }
        });
    }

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

    // Đảm bảo bộ bài đủ chia 7 lá cho tối đa 6 người kể cả khi tắt hết các bản mở rộng
    while (hostDeck.length < (totalPlayers * 7 + 12)) {
        ["SKIP", "ATTACK", "SHUFFLE", "SEE", "FAVOR", "NOPE", "CAT_TACO", "CAT_RAINBOW", "CAT_POTATO", "CAT_BEARD", "CAT_MELON"].forEach(k => hostDeck.push(k));
    }

    shuffleDrawDeck();

    towerStashPool = [];
    if (useBar) {
        for(let i=0; i<6; i++) towerStashPool.push(hostDeck.pop());
        hostDeck.push("TOWER_OF_POWER");
        shuffleDrawDeck();
    }

    G.players.forEach((p) => {
        if (gameMode === "coop" && p.isBoss) {
            p.hand = [];
            for (let i = 0; i < 7; i++) p.hand.push(hostDeck.pop());
        } else {
            p.hand = ["DEFUSE"];
            for (let i = 0; i < 7; i++) p.hand.push(hostDeck.pop());
        }
    });

    hostDeck.push("DEFUSE");
    hostDeck.push("DEFUSE");
    if (useBonus) {
        hostDeck.push("ZOMBIE_KITTEN");
        hostDeck.push("ZOMBIE_KITTEN");
    }

    let totalBombsNeeded = G.isSoloPractice ? 2 : (gameMode === "coop" ? Math.max(3, humanCount + 2) : ((totalPlayers - 1) + (useStr ? 1 : 0)));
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
    G.currentTurn = G.players[0] ? G.players[0].id : 0;
    G.direction = 1; G.coneHolder = null;
    G.turnsToTake = 1; G.isBeenAttacked = false; G.lastPlayedCard = null; G.lastActionCard = null;
    G.implodingFaceUpPos = -1; G.topIsFaceUpImploding = false;
    G.pendingNope = null; G.waitingInsert = null; G.waitingAlter = null; G.waitingFavor = null; G.waitingStealPick = null; G.waitingDiscardPick = null; G.waitingSpecialDecision = null; G.waitingMassContribute = null;
    G.waitingAugmentChoice = null; G.waitingTeamArmory = null; G.winner = null;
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
        lastBombTrapSetterId: 0
    };
    G.bossState = {
        type: bossDef.type || 1,
        currentIntent: null,
        intentNullified: false,
        enrageTriggered: false,
        shieldLayers: bossDef.shieldLayers || 0,
        ironLayerBuffer: (bossDef.shieldLayers || 0) > 0 ? 100 : 0,
        nopeImmunityUsedThisRound: false,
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
        // Khởi tạo vòng chọn Lõi Công Nghệ (18 Lõi Roguelike) đầu trận
        const allies = G.players.filter(p => !p.isBoss);
        const p1Opts = rollThreeTieredAugments([]);
        const p2Opts = rollThreeTieredAugments(p1Opts);
        const pendingHumanIds = [];
        allies.forEach(al => {
            if (al.isBot) {
                const chosen = (al.id === 1 ? p2Opts[1] || p2Opts[0] : p1Opts[1] || p1Opts[0]);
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
        G.centerLog = `⚔️ <b>CO-OP BOSS RAID</b>: Đối đầu <b>${bossDef.avatar} ${bossDef.name} (${bossDef.maxHp} HP)</b>! Hãy chọn <b>Lõi Công Nghệ</b> để bắt đầu!`;
    } else {
        G.centerLog = `🔥 Ván đấu <b>${totalPlayers} người chơi</b> bắt đầu! Chúc mọi người may mắn!`;
    }

    syncState();
    const firstTurnP = getPlayerById(G.currentTurn);
    if (firstTurnP && firstTurnP.isBot && !G.waitingAugmentChoice) {
        setTimeout(botTurnLogic, 1800);
    }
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
    if (G.coop && G.coop.wingmanDirective) {
        G.coop.wingmanDirective.topIsBombAlert = false;
    }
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
    const topCard = hostDeck.length > 0 ? hostDeck[hostDeck.length - 1] : null;
    G.topIsFaceUpImploding = (topCard === "IMPLODING_BOMB_FACEUP");
    if (G.gameMode === "coop" && G.coop) {
        const hasSixthSense = (typeof teamHasAugment === "function" && teamHasAugment("AUG_1_SIXTH_SENSE"));
        G.coop.sixthSenseTopBomb = !!(hasSixthSense && topCard && (topCard === "BOMB" || topCard === "DEVILCAT" || topCard.includes("IMPLODING_BOMB")));
    }
    if (!G.isSandboxMode && conn && conn.open) conn.send({ type: "STATE", state: G, alert: extraAlert });
    if (extraAlert && extraAlert.playerId === myPlayerId) alert(extraAlert.msg);
    renderUI();
    if (G.isSandboxMode) renderSandboxPanel();
}

function broadcastNopeTick(timerVal) {
    if (!G.isSandboxMode && conn && conn.open) {
        conn.send({ type: "NOPE_TICK", timer: timerVal, matchEpoch: G.matchEpoch });
    }
    updateNopeTimerOnly();
}

function broadcastEmergencyTick(timerVal) {
    if (!G.isSandboxMode && conn && conn.open) {
        conn.send({ type: "EMERGENCY_TICK", timer: timerVal, matchEpoch: G.matchEpoch });
    }
    updateEmergencyTimerOnly();
}

function handleServerState(data) {
    if (data.type === "STATE") {
        gameStarted = true;
        if (data.state.matchEpoch && data.state.matchEpoch !== currentMatchEpoch) {
            currentMatchEpoch = data.state.matchEpoch;
            lastStateSeqReceived = -1;
            lastBoomSeen = 0;
            lastFxIdSeen = 0;
            lastDrawAnimIdSeen = 0;
            lastSupportFxIdSeen = 0;
            lastPingIdSeen = 0;
            lastRoguelikeFxIdSeen = 0;
            lastSixthSenseAlertSeq = -1;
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
        const foundMe = (G.players || []).find(p => p.clientToken === myClientToken);
        if (foundMe) myPlayerId = foundMe.id;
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

function updateEmergencyTimerOnly() {
    if (!G.coop || !G.coop.emergencySave) return;
    const tEl = document.getElementById("coop-emergency-timer");
    const bEl = document.getElementById("coop-emergency-bar");
    if (tEl) tEl.innerText = G.coop.emergencySave.timer;
    if (bEl) {
        const pct = Math.max(0, Math.min(100, (G.coop.emergencySave.timer / 5) * 100));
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
            if (bState.type === 2) {
                extraNote += bState.nopeImmunityUsedThisRound ? " • Miễn Nope #1: Đã phá!" : " • Miễn Nope #1: Đang bật!";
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
    if (hpText) hpText.innerText = `${hp} / ${maxHp}`;
    if (hpBar) hpBar.style.width = hpPct + "%";
    if (shText) shText.innerText = `${shield}`;
    if (shBar) shBar.style.width = shieldPct + "%";
    if (ironEl) {
        if (bState.type === 4) {
            ironEl.classList.remove("hidden");
            const layers = Math.max(0, bState.shieldLayers || 0);
            const buf = Math.max(0, bState.ironLayerBuffer || 0);
            ironEl.innerText = layers > 0 ? `🔩 ${layers} Giáp Sắt (${buf} HP/lớp)` : "💥 Đã vỡ hết Giáp Sắt!";
        } else {
            ironEl.classList.add("hidden");
        }
    }

    const curIntent = bState.currentIntent || G.coop.bossIntent;
    const intentIconEl = document.getElementById("coop-boss-intent-icon");
    const intentEl = document.getElementById("coop-boss-intent");
    const intentTipEl = document.getElementById("coop-boss-intent-tooltip");
    if (curIntent) {
        if (intentIconEl) intentIconEl.innerText = bState.intentNullified ? "🚫" : (curIntent.icon || "⚔️");
        if (intentEl) {
            intentEl.innerText = bState.intentNullified
                ? `🚫 Ý đồ Boss (${curIntent.title || curIntent.label}) ĐÃ BỊ HỢP LỰC SONG SÁT VÔ HIỆU HÓA!`
                : `Ý đồ vòng này: ${curIntent.title || curIntent.label || "Đang thăm dò"} — ${curIntent.shortLabel || ""}`;
        }
        if (intentTipEl) intentTipEl.innerText = curIntent.tooltip || "Boss sẽ thi triển kỹ năng này khi tới lượt Boss!";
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
            else if (player.isWingman && player.chat) stEl.innerText = player.chat;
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
        supBtn.innerText = cd > 0 ? `📦 Chi Viện (${cd} lượt)` : "📦 Chi Viện";
        if (canSupport) {
            supBtn.classList.remove("opacity-45", "pointer-events-none");
        } else {
            supBtn.classList.add("opacity-45", "pointer-events-none");
        }
    }

    // PHASE 4: Nút Hợp Lực Song Sát (AUG_9_TWIN_STRIKE) & Nghịch Chuyển Càn Khôn (AUG_18_COSMIC_REVERSAL)
    const twinBtn = document.getElementById("btn-coop-twin-strike");
    if (twinBtn) {
        const hasTwinAug = (typeof teamHasAugment === "function" && teamHasAugment("AUG_9_TWIN_STRIKE"));
        if (hasTwinAug && p1 && p2) {
            twinBtn.classList.remove("hidden");
            const pairFound = (typeof findCrossSpaceCatPair === "function") ? findCrossSpaceCatPair(p1.hand, p2.hand) : null;
            const canUseTwin = !!(pairFound && G.currentTurn !== 99 && !G.winner && !G.pendingNope && !G.waitingAugmentChoice && !G.waitingTeamArmory);
            twinBtn.classList.toggle("opacity-40", !canUseTwin);
            twinBtn.classList.toggle("pointer-events-none", !canUseTwin);
            twinBtn.title = pairFound
                ? `Hợp Lực Song Sát: Ghép đôi ${CARD_INFO[pairFound.catKey]?.vnName || pairFound.catKey} gây 40 DMG & hủy Ý Đồ Boss!`
                : "Cần P1 và P2 có 2 lá Mèo cùng loại (hoặc Mèo Hoang) để kích hoạt!";
        } else {
            twinBtn.classList.add("hidden");
        }
    }

    const cosmicBtn = document.getElementById("btn-coop-cosmic-reversal");
    if (cosmicBtn) {
        const hasCosmicAug = (typeof teamHasAugment === "function" && teamHasAugment("AUG_18_COSMIC_REVERSAL"));
        if (hasCosmicAug) {
            cosmicBtn.classList.remove("hidden");
            const canUseCosmic = !!(!G.coop.cosmicReversalUsed && G.currentTurn !== 99 && !G.winner && !G.pendingNope && !G.waitingAugmentChoice && !G.waitingTeamArmory);
            cosmicBtn.innerText = G.coop.cosmicReversalUsed ? "🌌 Đã Đảo Càn Khôn" : "🌌 Đảo Càn Khôn (1 lần)";
            cosmicBtn.classList.toggle("opacity-40", !canUseCosmic);
            cosmicBtn.classList.toggle("pointer-events-none", !canUseCosmic);
        } else {
            cosmicBtn.classList.add("hidden");
        }
    }

    // PHASE 4: Thanh hiển thị Lõi Công Nghệ của P1 & P2 (#coop-augments-bar)
    const augBar = document.getElementById("coop-augments-bar");
    if (augBar && typeof AUGMENT_MAP !== "undefined") {
        const allAugIds = [...((G.teamAugments && G.teamAugments.p1) || []), ...((G.teamAugments && G.teamAugments.p2) || [])];
        if (allAugIds.length > 0) {
            augBar.classList.remove("hidden");
            augBar.innerHTML = allAugIds.map((aId, idx) => {
                const a = AUGMENT_MAP[aId];
                if (!a) return "";
                const ownerLabel = idx === 0 ? "P1" : "P2";
                const badgeCls = a.tier === "DIAMOND"
                    ? "bg-fuchsia-950/90 border-fuchsia-400 text-fuchsia-200"
                    : (a.tier === "GOLD" ? "bg-amber-950/90 border-amber-400 text-amber-200" : "bg-slate-800/90 border-slate-400 text-slate-200");
                return `<span title="[${ownerLabel} • ${a.tierLabel}] ${a.name}: ${a.desc}" class="border ${badgeCls} text-[9px] font-black px-2 py-0.5 rounded-full cursor-help">${a.icon} ${ownerLabel}: ${a.name}</span>`;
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
        const hasTelepathy = (typeof teamHasAugment === "function" && teamHasAugment("AUG_7_TELEPATHY"));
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
                <div class="text-sm font-black text-white mt-1">${mvpPlayer.avatar} ${mvpPlayer.name}</div>
                <div class="text-[11px] text-amber-200 font-bold mt-0.5">Gây tổng cộng <b>${mvpDmg} DMG</b> lên Boss</div>
            </div>
            <div class="bg-emerald-950/75 border-2 border-emerald-400 rounded-2xl p-3 text-left">
                <div class="text-[10px] font-black text-emerald-300 uppercase">🛡️ Thiên Thần Hộ Mệnh</div>
                <div class="text-sm font-black text-white mt-1">${angelPlayer.avatar} ${angelPlayer.name}</div>
                <div class="text-[11px] text-emerald-200 font-bold mt-0.5">Chi viện & cứu bồ <b>${angelSaves} lần</b></div>
            </div>
            <div class="bg-rose-950/75 border-2 border-rose-400 rounded-2xl p-3 text-left">
                <div class="text-[10px] font-black text-rose-300 uppercase">💣 Chúa Tể Dẫn Bom</div>
                <div class="text-sm font-black text-white mt-1">${bombLord.avatar} ${bombLord.name}</div>
                <div class="text-[11px] text-rose-200 font-bold mt-0.5">Bẫy Boss dẫm nổ <b>${bombCount} quả Bom</b></div>
            </div>
        `;
    }

    const shameEl = document.getElementById("boss-result-shame");
    if (shameEl) {
        const clownPlayer = (st.p2Misplays || 0) > (st.p1Misplays || 0) ? p2 : p1;
        const totalMis = st.teamMisplays || 0;
        shameEl.innerHTML = totalMis > 0
            ? `🤡 <b>GIẢI KẺ PHẢN BỘI BÓP TEAM:</b> <b>${clownPlayer.avatar} ${clownPlayer.name}</b> — Đã gây ra <b>${totalMis} pha bóp đồng đội</b> (Mất máu chung / phạm luật Đột Biến)!`
            : `🤡 <b>DANH HIỆU PHỐI HỢP HOÀN HẢO:</b> Cả đội có <b>0 pha bóp team</b> — Không ai phải đội mũ Chúa Hề trận này!`;
    }

    const statsTableEl = document.getElementById("boss-result-stats-table");
    if (statsTableEl) {
        statsTableEl.innerHTML = `
            <div class="flex justify-between items-center bg-stone-900/80 px-3 py-1.5 rounded-xl border border-stone-700">
                <span class="font-bold text-cyan-300">${p1.avatar} ${p1.name}:</span>
                <span class="text-white font-black">${st.p1Damage || 0} DMG • ${st.p1Saves || 0} Cứu bồ • ${st.p1BombsBaited || 0} Bẫy Bom</span>
            </div>
            <div class="flex justify-between items-center bg-stone-900/80 px-3 py-1.5 rounded-xl border border-stone-700">
                <span class="font-bold text-amber-300">${p2.avatar} ${p2.name}:</span>
                <span class="text-white font-black">${st.p2Damage || 0} DMG • ${st.p2Saves || 0} Cứu bồ • ${st.p2BombsBaited || 0} Bẫy Bom</span>
            </div>
        `;
    }
}

function renderUI() {
    if (!G.players || G.players.length === 0) return;
    const meSafe = getPlayerById(myPlayerId) || G.players[0];

    const roleBadge = document.getElementById("my-role-badge");
    if (roleBadge && meSafe) {
        const modeTag = G.isSandboxMode ? " 🛠️" : (G.gameMode === "coop" ? " ⚔️" : (G.isSoloPractice ? " 🎯" : ""));
        roleBadge.innerText = `${meSafe.avatar} ${meSafe.name}${modeTag}`;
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
        discardCountLabel.innerText = `Khay bài đã đánh: ${G.discardPile ? G.discardPile.length : 0} lá`;
    }

    const dirBadge = document.getElementById("direction-badge");
    dirBadge.innerText = G.direction === 1 ? "↻ Thuận" : "↺ Ngược";

    const warnEl = document.getElementById("faceup-bomb-warning");
    if (G.topIsFaceUpImploding) warnEl.classList.remove("hidden");
    else warnEl.classList.add("hidden");

    const goModal = document.getElementById("gameover-modal");
    if (G.winner) {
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

    if (G.coop && G.coop.emergencySave) {
        banner.innerText = `🚨 BÁO ĐỘNG ĐỎ: ĐANG CHỜ ${G.coop.emergencySave.saverName.toUpperCase()} BẮN DEFUSE CỨU ${G.coop.emergencySave.victimName.toUpperCase()}!`;
        banner.className = "text-xs font-extrabold uppercase px-4 py-1 rounded-full bg-red-700 text-yellow-300 animate-pulse shadow-lg border border-yellow-300";
    } else if (G.waitingMassContribute) {
        const names = G.waitingMassContribute.pendingPlayerIds.map(id => getPlayerById(id)?.name).join(", ");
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
    } else if (G.currentTurn === myPlayerId && meSafe && meSafe.alive) {
        banner.innerText = "👉 LƯỢT CỦA BẠN: ĐÁNH BÀI HOẶC RÚT BÀI!";
        banner.className = "text-xs font-extrabold uppercase px-4 py-1 rounded-full bg-emerald-600 text-white animate-pulse shadow-lg border border-yellow-300";
    } else if (isMyReinforceTurn) {
        banner.innerText = `⚡ BẠN ĐANG RẢNH TAY: CÓ THỂ ĐÁNH HỘ 1 LÁ BÀI CHO ${currentP.name.toUpperCase()}!`;
        banner.className = "text-xs font-extrabold uppercase px-4 py-1 rounded-full bg-amber-600 text-white animate-pulse shadow-lg border border-yellow-200";
    } else {
        banner.innerText = `${currentP.avatar} ${currentP.name} đang đi lượt...`;
        banner.className = "text-xs font-bold uppercase px-4 py-1 rounded-full bg-stone-900/90 text-amber-300 border border-stone-700";
    }

    const oppSig = G.currentTurn + "|" + G.direction + "|" + G.coneHolder + "|" + G.gameMode + "|" + !!G.sandboxXRay + "|" +
        G.players.map(p => `${p.id}:${p.alive}:${p.hand.length}:${G.sandboxXRay ? p.hand.join(',') : ''}:${p.thinking}:${p.chat}:${p.hasCrown}:${p.crownStash.length}:${p.cursed}:${p.takeThatFrom}:${p.markedCard}:${p.barkingFaceUp}:${p.personaTitle || ''}`).join(";");

    if (oppSig !== lastOppSignature && G.gameMode !== "coop") {
        lastOppSignature = oppSig;
        const oppArea = document.getElementById("opponents-area");
        oppArea.innerHTML = "";
        const arrowChar = G.direction === 1 ? "❯" : "❮";
        const isCompactSix = G.players.length >= 5;
        const nodeWidthCls = isCompactSix ? "w-[122px] lg:w-[144px]" : "w-[142px] lg:w-[166px]";

        G.players.forEach((p, idx) => {
            const isCurrent = p.id === G.currentTurn;
            const isMe = p.id === myPlayerId;
            let badges = "";
            if (G.coneHolder === p.id) badges += `<span title="Vòng cổ xấu hổ">📡</span>`;
            if (p.hasCrown) badges += `<span title="Tháp Quyền Lực">👑(${p.crownStash.length})</span>`;
            if (p.cursed) badges += `<span title="Mù Bài">🍑</span>`;
            if (p.takeThatFrom !== null) badges += `<span title="Bẫy Của Tao Nhé">🧲</span>`;
            if (p.barkingFaceUp) badges += `<span title="Đang lộ Mèo Sủa">🐶</span>`;

            const teamTag = G.gameMode === "coop"
                ? (p.isBot ? `<span class="text-[8px] bg-rose-700/85 text-white px-1 rounded font-black">BOSS</span>` : `<span class="text-[8px] bg-cyan-700/85 text-white px-1 rounded font-black">PHE TA</span>`)
                : "";
            const personaTag = (p.isBot && p.personaTitle)
                ? `<div class="text-[8px] text-cyan-300 font-bold truncate">🎭 ${p.personaTitle}</div>`
                : '';
            const markedInfo = p.markedCard ? `<div class="text-[8px] bg-orange-600 text-white px-1 rounded truncate">👁️ ${CARD_INFO[p.markedCard].vnName}</div>` : '';
            const chatBubble = p.thinking
                ? `<div class="text-[9.5px] text-cyan-300 font-bold animate-pulse truncate">🧠 Đang tính bài...</div>`
                : `<div class="text-[9.5px] text-amber-200/95 italic truncate">"${p.chat}"</div>`;

            let xrayStrip = "";
            if (G.isSandboxMode && G.sandboxXRay && !isMe && p.hand.length > 0) {
                const chips = p.hand.map(k => {
                    const cleanK = k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k;
                    const info = CARD_INFO[cleanK] || { icon: "🃏", vnName: k };
                    let chipColor = "bg-stone-800 text-gray-200";
                    if (k.includes("BOMB") || k === "DEVILCAT") chipColor = "bg-red-700 text-white";
                    else if (k === "DEFUSE" || k === "ZOMBIE_KITTEN") chipColor = "bg-lime-700 text-white";
                    else if (k === "GODCAT") chipColor = "bg-amber-500 text-black";
                    else if (k === "NOPE") chipColor = "bg-rose-600 text-white";
                    return `<span class="xray-card-chip ${chipColor}" title="${info.vnName}">${info.icon} ${info.vnName}</span>`;
                }).join("");
                xrayStrip = `<div class="xray-hand-strip casino-scroll">${chips}</div>`;
            }

            oppArea.innerHTML += `
                <div id="player-node-${p.id}" class="player-node px-2 py-1 rounded-2xl ${isCurrent ? 'is-active-turn' : ''} ${!p.alive ? 'opacity-30 grayscale' : ''} flex flex-col gap-0.5 ${nodeWidthCls} shrink-0 shadow-lg">
                    ${isCurrent ? `<div class="turn-ribbon">🎯 ĐANG ĐI LƯỢT</div>` : ''}
                    <div class="flex items-center gap-1.5">
                        <div class="text-xl lg:text-2xl relative shrink-0">${p.avatar}</div>
                        <div class="text-left overflow-hidden flex-1">
                            <div class="font-bold text-[10.5px] flex items-center gap-1 ${isCurrent ? 'text-yellow-300' : 'text-white'} truncate">
                                <span class="truncate">${p.name}${isMe ? ' (Bạn)' : ''}</span> ${teamTag} <span class="text-[9px] shrink-0">${badges}</span>
                            </div>
                            ${personaTag}
                            ${chatBubble}
                            <div class="text-[9.5px] text-gray-300 font-bold">${p.alive ? `🃏 ${p.hand.length} lá` : '💀 Đã nổ'}</div>
                            ${markedInfo}
                        </div>
                    </div>
                    ${xrayStrip}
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

    const me = meSafe;
    const myBadges = [];
    if (G.coneHolder === me.id) myBadges.push("📡 Đang đeo Vòng Cổ Xấu Hổ");
    if (me.hasCrown) myBadges.push(`👑 Vương Miện Bảo Vệ (${me.crownStash.length} lá)`);
    if (me.cursed) myBadges.push("🍑 Đang bị Mù Bài");
    if ((me.blindCardsCount || 0) > 0 && !me.cursed) myBadges.push(`🌫️ Ám Khí Đỉnh Bài (Mù ${me.blindCardsCount} lá cuối)`);
    if (me.takeThatFrom !== null) myBadges.push("🧲 Đang dính bẫy Của Tao Nhé");
    if (me.barkingFaceUp) myBadges.push("🐶 Đang có Mèo Sủa lật ngửa trước mặt");
    if (G.coop && G.coop.noEscapeLockRounds > 0) myBadges.push("☢️🔒 Đang khóa bài Né Lượt (1 vòng)");
    if (G.coop && Array.isArray(G.coop.decoyProtectedIds) && G.coop.decoyProtectedIds.includes(me.id)) myBadges.push("🎭 Đang Tàng Hình (Nghi Binh)");
    if (isMyReinforceTurn) myBadges.push("⚡ Đang được Đánh Hộ 1 lá cho đồng đội");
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
    const hasCoopEmergency = !!(G.coop && G.coop.emergencySave);
    if (G.currentTurn === myPlayerId && me.alive && !G.pendingNope && !G.waitingInsert && !G.waitingAlter && !G.waitingFavor && !G.waitingStealPick && !G.waitingDiscardPick && !G.waitingSpecialDecision && !G.waitingMassContribute && !G.waitingAugmentChoice && !G.waitingTeamArmory && !hasCoopEmergency && !G.winner) {
        drawBtn.classList.remove("opacity-50", "pointer-events-none");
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
        drawBtn.classList.add("opacity-50", "pointer-events-none");
        drawBtn.classList.remove("sixth-sense-pulse");
    }

    const hasDiscardFlag = ((G.discardPile && G.discardPile.length > 0) || G.gameMode === "coop") ? 1 : 0;
    const handSig = me.hand.join(",") + "|" + me.cursed + "|" + (me.blindCardsCount || 0) + "|" + hasDiscardFlag;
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
            const isCardBlind = me.cursed || ((me.blindCardsCount || 0) > 0 && cIdx >= total - (me.blindCardsCount || 0));
            handArea.innerHTML += createCardHTML(cardKey, `onMyCardClick(${cIdx})`, comboLevel, false, isCardBlind, style, cIdx);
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

        const isBossImmunityActive = (G.gameMode === "coop" && G.bossState && G.bossState.type === 2 && !G.bossState.nopeImmunityUsedThisRound && G.pendingNope.actorId === 99);
        const isCanceled = G.pendingNope.nopeCount % 2 === 1;
        const st = document.getElementById("nope-status");
        if (isBossImmunityActive && G.pendingNope.nopeCount === 0) {
            st.innerHTML = "🔮🛡️ BOSS MIỄN NHIỄM NOPE #1 — Cần 2 lá NOPE liên tiếp để chặn!";
            st.className = "text-xs font-black text-purple-200 mb-3 py-2 px-3 bg-purple-950/90 border border-purple-400/70 rounded-xl text-center animate-pulse";
        } else if (G.pendingNope.nopeCount === 0) {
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
            const victim = getPlayerById(G.waitingStealPick.victimId);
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
    const me = getPlayerById(myPlayerId);
    if (!me || !me.alive) return;

    const isMyNormalTurn = (G.currentTurn === myPlayerId);
    const isMyReinforceTurn = (G.gameMode === "coop" && G.coop && !isMyNormalTurn && G.currentTurn !== 99 &&
        ((myPlayerId === 0 && G.coop.p1Reinforce) || (myPlayerId === 1 && G.coop.p2Reinforce)));
    const hasCoopEmergency = !!(G.coop && G.coop.emergencySave);

    if ((!isMyNormalTurn && !isMyReinforceTurn) || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingAugmentChoice || G.waitingTeamArmory || hasCoopEmergency || G.winner) {
        if (!isMyNormalTurn && !isMyReinforceTurn) alert("Chưa đến lượt của bạn!");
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

    // PHASE 4 AUG_16_FORCED_CATOMIC: Khóa toàn bộ bài né lượt trong 1 vòng
    if (G.gameMode === "coop" && G.coop && G.coop.noEscapeLockRounds > 0) {
        if (["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "REVERSE"].includes(cardKey)) {
            alert("☢️🔒 Hiệu ứng [Bẫy Hạt Nhân Cưỡng Chế] đang hoạt động: Mọi bài né lượt (Skip / Attack / Reverse) đều bị khóa trong vòng này!");
            return;
        }
    }

    // PHASE 4 MUT_3_RHYTHM_LOCK: Khóa Nhịp Đồng Đội (P2 không được đánh bài trùng nhóm công năng với P1)
    if (G.gameMode === "coop" && me.id === 1 && typeof bossHasMutator === "function" && bossHasMutator("MUT_3_RHYTHM_LOCK")) {
        if (G.coop && G.coop.p1LastCategoryInRound && typeof getCardFuncGroup === "function" && getCardFuncGroup(cardKey) === G.coop.p1LastCategoryInRound) {
            alert(`🔒 Đột Biến [Khóa Nhịp Đồng Đội]: P1 vừa đánh bài nhóm [${G.coop.p1LastCategoryInRound}] nên P2 không được đánh bài trùng nhóm công năng trong cùng 1 vòng!`);
            return;
        }
    }

    // PHASE 4 MUT_6_FORBIDDEN_ZONE: Vùng Cấm Địa (Đánh SKIP phải hiến tế thêm 1 lá khác trên tay)
    if (G.gameMode === "coop" && typeof bossHasMutator === "function" && bossHasMutator("MUT_6_FORBIDDEN_ZONE") && cardKey === "SKIP") {
        if (me.hand.length <= 1) {
            alert("🚫 Đột Biến [Vùng Cấm Địa]: Đánh lá Bỏ Lượt (Skip) bắt buộc phải hiến tế thêm 1 lá khác trên tay, nhưng bạn chỉ còn 1 lá!");
            return;
        }
    }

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
    const me = getPlayerById(myPlayerId);
    if (!me) return;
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
        const fiveDesc = G.gameMode === "coop"
            ? `Gây 120 Sát Thương XUYÊN GIÁP Boss${discardCount > 0 ? ` + Lấy 1 lá Khay Đã Đánh (${discardCount})` : ""}!`
            : `Lấy 1 lá từ Khay Đã Đánh (${discardCount} lá)!`;
        html += `
            <button id="btn-choose-five" class="w-full bg-gradient-to-r from-fuchsia-600 via-indigo-600 to-cyan-500 hover:brightness-110 py-3.5 px-4 rounded-2xl font-black text-sm text-white border-2 border-white shadow-lg flex items-center justify-between">
                <span>🌟 ĐÁNH BỘ 5 LÁ KHÁC NHAU (Tốn 5 lá Mèo khác loại)</span>
                <span class="text-xs bg-black/35 text-cyan-200 px-2.5 py-1 rounded-lg">${fiveDesc}</span>
            </button>
        `;
    }

    content.innerHTML = html;

    const btnPair = document.getElementById("btn-choose-pair");
    if (btnPair) {
        btnPair.onclick = () => {
            modal.classList.replace("flex", "hidden");
            openTargetUI(`🔥 Đánh Đôi ${cInfo.vnName} (Chọn mục tiêu):`, (targetId) => {
                sendLockedPlay({ cmd: "PLAY", playerId: myPlayerId, cardKey, comboCount: 2, targetId, demandedCardKey: null });
            }, true);
        };
    }

    const btnTriple = document.getElementById("btn-choose-triple");
    if (btnTriple) {
        btnTriple.onclick = () => {
            modal.classList.replace("flex", "hidden");
            openTargetUI(`👑 Đánh Bộ Ba ${cInfo.vnName} (Chọn mục tiêu):`, (targetId) => {
                openDemandCardPickerModal(cardKey, targetId);
            }, true);
        };
    }

    const btnFive = document.getElementById("btn-choose-five");
    if (btnFive) {
        btnFive.onclick = () => {
            if (G.gameMode !== "coop" && (!G.discardPile || G.discardPile.length === 0)) {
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
    const targetPlayer = getPlayerById(targetId);
    if (!targetPlayer) return;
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
        if (!requireNonEmptyHand || (G.gameMode === "coop" && x.isBoss)) return true;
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

function openCoopSupportModal() {
    if (G.gameMode !== "coop" || !G.coop || G.coop.supportCooldown > 0 || G.currentTurn === 99) return;
    const me = getPlayerById(myPlayerId);
    const ally = G.players.find(x => !x.isBoss && x.alive && x.id !== myPlayerId);
    if (!me || !me.alive || !ally || me.hand.length === 0) return;

    const modal = document.getElementById("coop-support-modal");
    const desc = document.getElementById("coop-support-desc");
    const cardsArea = document.getElementById("coop-support-cards");
    if (!modal || !cardsArea) return;

    if (desc) desc.innerText = `Chọn 1 lá bài trên tay bạn để bắn thẳng sang hỗ trợ ${ally.name} (Hồi chiêu 3 lượt):`;
    cardsArea.innerHTML = "";
    const overlap = calcDynamicScreenFitOverlap(me.hand.length, 130, Math.min(window.innerWidth - 120, 820));
    me.hand.forEach((cKey, idx) => {
        const style = `--overlap: ${overlap}px; z-index: ${idx + 10};`;
        cardsArea.innerHTML += createCardHTML(cKey, `sendCoopSupportCard(${idx})`, 0, false, me.cursed, style, idx);
    });
    modal.classList.replace("hidden", "flex");
}

function closeCoopSupportModal() {
    const modal = document.getElementById("coop-support-modal");
    if (modal) modal.classList.replace("flex", "hidden");
}

function sendCoopSupportCard(cardIndex) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 800;
    closeCoopSupportModal();
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "SUPPORT_TRANSFER", senderId: myPlayerId, cardIndex });
}

function sendCoopEmergencyRescue() {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 800;
    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
    sendCommand({ cmd: "COOP_RESCUE_DEFUSE", saverId: myPlayerId });
}

function sendTeamPing(pingType) {
    if (G.gameMode !== "coop" || !G.coop || G.winner) return;
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 500;
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(2);
    sendCommand({ cmd: "TEAM_PING", senderId: myPlayerId, pingType });
}

function pickAugmentCard(augId) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 600;
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(3);
    sendCommand({ cmd: "PICK_AUGMENT", playerId: myPlayerId, augId });
}

function pickTeamArmoryGift(giftId) {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 600;
    if (typeof SoundFX !== "undefined" && typeof SoundFX.chestFanfare === "function") SoundFX.chestFanfare();
    sendCommand({ cmd: "PICK_ARMORY_GIFT", playerId: myPlayerId, giftId });
}

function sendCoopTwinStrike() {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 700;
    if (typeof SoundFX !== "undefined" && typeof SoundFX.lightningStrike === "function") SoundFX.lightningStrike();
    sendCommand({ cmd: "COOP_TWIN_STRIKE", playerId: myPlayerId });
}

function sendCoopCosmicReversal() {
    if (Date.now() < localActionLockUntil) return;
    localActionLockUntil = Date.now() + 700;
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(4);
    sendCommand({ cmd: "COOP_COSMIC_REVERSAL", playerId: myPlayerId });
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
    const actor = getPlayerById(mc.actorId);
    const hasScrapRecycle = (G.gameMode === "coop" && typeof teamHasAugment === "function" && teamHasAugment("AUG_3_SCRAP_RECYCLE"));

    if (mc.mode === "GARBAGE_COLLECTION") {
        mc.collectedCards.forEach(item => {
            if (hasScrapRecycle && (item.playerId === 0 || item.playerId === 1)) {
                const otherAlly = G.players.find(x => !x.isBoss && x.alive && x.id !== item.playerId);
                if (otherAlly) {
                    otherAlly.hand.push(item.card);
                    return;
                }
            }
            hostDeck.push(item.card);
        });
        shuffleDrawDeck();
        G.centerLog = hasScrapRecycle
            ? `♻️🗑️ <b>TÁI CHẾ PHẾ LIỆU!</b> <b>${actor.name}</b> dùng <b>Thu Gom Rác</b>: Bài của P1 & P2 bay thẳng sang tay nhau thay vì vào bộ bài!`
            : `🗑️ <b>${actor.name}</b> dùng <b>Thu Gom Rác</b>: Tất cả mọi người đã tự chọn 1 lá bài bỏ vào chồng bài và xào tung lên!`;
    } else if (mc.mode === "GRAVE_ROBBER") {
        mc.collectedCards.forEach(item => hostDeck.push(item.card));
        shuffleDrawDeck();
        G.centerLog = `🪦 <b>${actor.name}</b> dùng <b>Kẻ Đào Mộ</b>: Những người đã chết đã nộp bài vào chồng bài và xào tung lên!`;
    } else if (mc.mode === "POTLUCK") {
        // Sắp xếp các lá bài theo đúng thứ tự vòng đánh từ người đánh trở đi rồi đặt lên đỉnh bộ bài!
        mc.orderPlayerIds.forEach(pid => {
            const found = mc.collectedCards.find(x => x.playerId === pid);
            if (!found) return;
            if (hasScrapRecycle && (pid === 0 || pid === 1)) {
                const otherAlly = G.players.find(x => !x.isBoss && x.alive && x.id !== pid);
                if (otherAlly) {
                    otherAlly.hand.push(found.card);
                    return;
                }
            }
            hostDeck.push(found.card);
        });
        const topCardNow = hostDeck[hostDeck.length - 1];
        botMemory.knownTopCardIsBomb = !!(topCardNow && (topCardNow.includes("BOMB") || topCardNow === "DEVILCAT"));
        botMemory.knownSafeTopCards = botMemory.knownTopCardIsBomb ? 0 : 1;
        botMemory.knownQueue = topCardNow ? [topCardNow] : [];
        G.centerLog = hasScrapRecycle
            ? `♻️🍲 <b>TÁI CHẾ PHẾ LIỆU!</b> <b>${actor.name}</b> dùng <b>Góp Gạo</b>: Bài của đồng đội bay sang tay nhau, chỉ bài của Boss bị đặt lên ĐỈNH!`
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
        const chosenId = allowed.includes(data.augId) ? data.augId : (allowed[0] || "AUG_1_SIXTH_SENSE");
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
                title: "ĐÃ KÍCH HOẠT LÕI CÔNG NGHỆ!",
                subtitle: `${p1Aug ? p1Aug.name : "P1"} & ${p2Aug ? p2Aug.name : "P2"}`,
                theme: "gold"
            };
            G.centerLog = `🧬 <b>LÕI CÔNG NGHỆ KÍCH HOẠT:</b> P1 chọn <b>[${p1Aug ? p1Aug.name : ""}]</b> • P2 chọn <b>[${p2Aug ? p2Aug.name : ""}]</b>! Chiến đấu bắt đầu!`;
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) setTimeout(botTurnLogic, 1600);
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
                    if (!teamHasAugment("AUG_15_ALL_IN_GAMBIT")) {
                        G.coop.teamLives = Math.min((G.coop.maxTeamLives || 2), (G.coop.teamLives || 1) + 1);
                    }
                    rec.cursed = false;
                    rec.blindCardsCount = 0;
                    rec.takeThatFrom = null;
                    rec.markedCard = null;
                    summaryLogs.push(`❤️‍🔥 ${giv ? giv.name : "Đồng đội"} tặng <b>Suối Nguồn Sinh Lực (+1 ❤️ & Giải Hiệu Ứng)</b> cho ${rec.name}`);
                } else if (g.giftId === "ARMORY_SPACE_TELESCOPE") {
                    rec.hand.push("SUPER_SKIP");
                    const top5 = hostDeck.slice(-5).reverse().map(k => CARD_INFO[k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k]?.vnName || k).join(" ➡️ ");
                    summaryLogs.push(`🔭 ${giv ? giv.name : "Đồng đội"} tặng <b>Kính Thiên Văn (+1 Siêu Bỏ Lượt & Soi 5 lá: [${top5}])</b> cho ${rec.name}`);
                    if (!rec.isBot) {
                        extraAlertObj = { playerId: rec.id, msg: `🔭 Kính Thiên Văn Không Gian soi 5 lá đầu bộ bài:\n\n${top5}` };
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
            if (curP && curP.isBot) setTimeout(botTurnLogic, 1800);
        } else {
            syncState();
        }
        return;
    }

    // PHASE 4 AUG_9_TWIN_STRIKE: HỢP LỰC SONG SÁT (GHÉP ĐÔI MÈO XUYÊN KHÔNG GIAN P1 + P2)
    if (data.cmd === "COOP_TWIN_STRIKE") {
        if (G.gameMode !== "coop" || !G.coop || G.currentTurn === 99 || G.winner || G.pendingNope || G.waitingAugmentChoice || G.waitingTeamArmory) return;
        if (typeof teamHasAugment !== "function" || !teamHasAugment("AUG_9_TWIN_STRIKE")) return;
        const allies = G.players.filter(x => !x.isBoss && x.alive).sort((a, b) => a.id - b.id);
        const p1 = allies[0];
        const p2 = allies[1];
        const boss = G.players.find(x => x.isBoss && x.alive);
        if (!p1 || !p2 || !boss || typeof findCrossSpaceCatPair !== "function") return;
        const pairInfo = findCrossSpaceCatPair(p1.hand, p2.hand);
        if (!pairInfo) return;

        const c1 = p1.hand.splice(pairInfo.p1Index, 1)[0];
        const c2 = p2.hand.splice(pairInfo.p2Index, 1)[0];
        recordPlayedCardToDiscard(c1, 1);
        recordPlayedCardToDiscard(c2, 1);

        const { hpLoss } = applyBossDamage(boss, 40, pairInfo.catKey, false, data.playerId);
        if (G.bossState) G.bossState.intentNullified = true;
        G.roguelikeFxTrigger = {
            id: nextId(),
            icon: "🐾⚡",
            title: "HỢP LỰC SONG SÁT (-40 HP)!",
            subtitle: `${p1.name} & ${p2.name} ghép đôi ${CARD_INFO[pairInfo.catKey]?.vnName || pairInfo.catKey} xuyên không gian & hủy Ý Đồ Boss!`,
            theme: "gold"
        };
        G.centerLog = `🐾⚡ <b>HỢP LỰC SONG SÁT!</b> <b>${p1.name}</b> & <b>${p2.name}</b> ghép đôi <b>${CARD_INFO[pairInfo.catKey]?.vnName || pairInfo.catKey}</b> xuyên không gian gây <b>-${hpLoss} HP</b> và <b>HỦY Ý ĐỒ CỦA BOSS</b> vòng này!`;
        if (checkWinCondition()) return;
        syncState();
        return;
    }

    // PHASE 4 AUG_18_COSMIC_REVERSAL: NGHỊCH CHUYỂN CÀN KHÔN (LẬT NGƯỢC TOÀN BỘ BỘ BÀI 1 LẦN/TRẬN)
    if (data.cmd === "COOP_COSMIC_REVERSAL") {
        if (G.gameMode !== "coop" || !G.coop || G.coop.cosmicReversalUsed || G.currentTurn === 99 || G.winner || G.pendingNope || G.waitingAugmentChoice || G.waitingTeamArmory) return;
        if (typeof teamHasAugment !== "function" || !teamHasAugment("AUG_18_COSMIC_REVERSAL")) return;
        const caller = getPlayerById(data.playerId) || G.players[0];
        G.coop.cosmicReversalUsed = true;
        hostDeck.reverse();
        G.implodingFaceUpPos = hostDeck.indexOf("IMPLODING_BOMB_FACEUP");
        const topNow = hostDeck[hostDeck.length - 1];
        botMemory.knownTopCardIsBomb = !!(topNow && (topNow.includes("BOMB") || topNow === "DEVILCAT"));
        botMemory.knownSafeTopCards = botMemory.knownTopCardIsBomb ? 0 : 1;
        botMemory.knownQueue = topNow ? [topNow] : [];
        if (G.matchStats && caller) G.matchStats.lastBombTrapSetterId = caller.id;

        G.roguelikeFxTrigger = {
            id: nextId(),
            icon: "🌌🔄",
            title: "NGHỊCH CHUYỂN CÀN KHÔN!",
            subtitle: `${caller ? caller.name : "Phe Ta"} đã lật ngược toàn bộ bộ bài (Đáy thành Đỉnh) ngay trước lượt Boss!`,
            theme: "diamond"
        };
        G.centerLog = `🌌🔄 <b>NGHỊCH CHUYỂN CÀN KHÔN!</b> <b>${caller ? caller.name : "Phe Ta"}</b> đã lật ngược toàn bộ ${hostDeck.length} lá trong bộ bài (Đáy biến thành Đỉnh)!`;
        syncState();
        return;
    }

    // CO-OP CHI VIỆN CHỦ ĐỘNG (SUPPORT_TRANSFER)
    if (data.cmd === "SUPPORT_TRANSFER") {
        if (G.gameMode !== "coop" || !G.coop || G.coop.supportCooldown > 0 || G.currentTurn === 99 || G.winner || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingAugmentChoice || G.waitingTeamArmory || G.coop.emergencySave) return;
        const sender = getPlayerById(data.senderId);
        const ally = G.players.find(x => !x.isBoss && x.alive && x.id !== data.senderId);
        if (!sender || !sender.alive || !ally || sender.hand.length === 0) return;

        const idx = Math.max(0, Math.min(data.cardIndex, sender.hand.length - 1));
        const sentCard = sender.hand.splice(idx, 1)[0];
        if (sender.markedCard === sentCard) sender.markedCard = null;
        ally.hand.push(sentCard);
        const fastSupply = (typeof teamHasAugment === "function" && teamHasAugment("AUG_2_FAST_SUPPLY") && sentCard !== "DEFUSE");
        G.coop.supportCooldown = fastSupply ? 2 : 3;
        if (G.matchStats) {
            if (sender.id === 0) G.matchStats.p1Saves = (G.matchStats.p1Saves || 0) + 1;
            else G.matchStats.p2Saves = (G.matchStats.p2Saves || 0) + 1;
        }
        G.coop.supportFxTrigger = { id: nextId(), fromId: sender.id, toId: ally.id, cardKey: sentCard };
        G.centerLog = `📦 <b>CHI VIỆN ĐỒNG ĐỘI!</b> <b>${sender.name}</b> đã bắn 1 lá bài sang hỗ trợ <b>${ally.name}</b> (Hồi chiêu: ${G.coop.supportCooldown} lượt)!`;

        // PHASE 4 MUT_1_FREIGHT_TOLL: Vận Chuyển Có Cước (Người gửi phải rút 1 lá từ bộ bài)
        if (typeof bossHasMutator === "function" && bossHasMutator("MUT_1_FREIGHT_TOLL") && hostDeck.length > 0) {
            const topSafeIdx = hostDeck.findIndex(k => k !== "BOMB" && k !== "DEVILCAT" && !k.includes("IMPLODING_BOMB"));
            if (topSafeIdx !== -1) {
                const tollCard = hostDeck.splice(topSafeIdx, 1)[0];
                sender.hand.push(tollCard);
                G.centerLog += ` <i>(⛓️ Vận Chuyển Có Cước: ${sender.name} phải rút thêm 1 lá cước phí!)</i>`;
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
        const saverIndices = getDefuseCardIndices(saver.hand);
        const victimIndices = getDefuseCardIndices(victim.hand);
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
                if (curP && curP.isBot) setTimeout(botTurnLogic, 2500);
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
            const actor = getPlayerById(sd.playerId);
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
            const actor = getPlayerById(sd.playerId);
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
        return;
    }

    if (data.cmd === "DISCARD_PICK") {
        if (!G.waitingDiscardPick || G.waitingDiscardPick.playerId !== data.playerId) return;
        const p = getPlayerById(data.playerId);
        G.waitingDiscardPick = null;

        if (p && G.discardPile.length > 0) {
            const idx = Math.max(0, Math.min(data.discardIdx, G.discardPile.length - 1));
            const taken = G.discardPile.splice(idx, 1)[0];
            p.hand.push(taken);
            G.lastPlayedCard = G.discardPile.length > 0 ? G.discardPile[G.discardPile.length - 1] : null;
            G.centerLog = `🌟 <b>${p.name}</b> đã thu hồi lá <b>${CARD_INFO[taken]?.vnName || taken}</b> từ Khay Bài Đã Đánh về tay!`;
        }
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot) setTimeout(botTurnLogic, 2500);
        return;
    }

    if (data.cmd === "STEAL_PICK") {
        if (!G.waitingStealPick || G.waitingStealPick.stealerId !== data.stealerId) return;
        const stealer = getPlayerById(G.waitingStealPick.stealerId);
        const victim = getPlayerById(G.waitingStealPick.victimId);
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
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot) setTimeout(botTurnLogic, 2500);
        return;
    }

    if (data.cmd === "FAVOR_GIVE") {
        if (!G.waitingFavor || G.waitingFavor.victimId !== data.victimId) return;
        const requester = getPlayerById(G.waitingFavor.requesterId);
        const victim = getPlayerById(G.waitingFavor.victimId);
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
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot) setTimeout(botTurnLogic, 3000);
        return;
    }

    const p = getPlayerById(data.playerId);
    if (!p || !p.alive) return;

    if (data.cmd === "PLAY") {
        const isNormalTurn = (G.currentTurn === data.playerId);
        const isReinforcePlay = (!isNormalTurn && G.gameMode === "coop" && G.coop && G.currentTurn !== 99 &&
            ((p.id === 0 && G.coop.p1Reinforce) || (p.id === 1 && G.coop.p2Reinforce)));
        const hasCoopEmergency = !!(G.coop && G.coop.emergencySave);

        if ((!isNormalTurn && !isReinforcePlay) || G.winner || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingAugmentChoice || G.waitingTeamArmory || hasCoopEmergency) return;

        const cCount = data.comboCount || (data.isPair ? 2 : 1);
        const cInfo = CARD_INFO[data.cardKey];
        if (!cInfo) return;

        const rawEffectiveKey = data.morphKey || ((data.cardKey === "CLONE" && G.lastActionCard) ? G.lastActionCard : data.cardKey);

        // PHASE 4 AUG_16_FORCED_CATOMIC: Kiểm tra khóa bài né lượt
        if (G.gameMode === "coop" && G.coop && G.coop.noEscapeLockRounds > 0 && cCount === 1) {
            if (["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "REVERSE"].includes(rawEffectiveKey)) return;
        }

        // PHASE 4 MUT_3_RHYTHM_LOCK: Kiểm tra khóa nhịp đồng đội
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

        // PHASE 4 MUT_6_FORBIDDEN_ZONE: Đánh SKIP phải hiến tế thêm 1 lá khác trên tay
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

        if (cCount === 5) {
            if (!canPlayFiveDifferentCats(p.hand) || (G.gameMode !== "coop" && G.discardPile.length === 0)) return;
            const removed = removeFiveDifferentCatsFromHand(p.hand);
            removed.forEach(k => recordPlayedCardToDiscard(k, 1));
            G.lastPlayedCard = data.cardKey;
            startNopeCountdown(p, "FIVE_OF_A_KIND", data.cardKey, "BỘ 5 LÁ MÈO KHÁC NHAU", null, data.demandedCardKey, isReinforcePlay);
        } else if (cCount === 3) {
            if (getCatComboMaxCount(p.hand, data.cardKey) < 3) return;
            const removed = removeCatComboCardsFromHand(p.hand, data.cardKey, 3);
            removed.forEach(k => recordPlayedCardToDiscard(k, 1));
            startNopeCountdown(p, "THREE_OF_A_KIND", data.cardKey, "BỘ BA " + cInfo.vnName, data.targetId, data.demandedCardKey, isReinforcePlay);
        } else if (cCount === 2) {
            if (getCatComboMaxCount(p.hand, data.cardKey) < 2) return;
            const removed = removeCatComboCardsFromHand(p.hand, data.cardKey, 2);
            removed.forEach(k => recordPlayedCardToDiscard(k, 1));
            startNopeCountdown(p, "PAIR", data.cardKey, "ĐÔI " + cInfo.vnName, data.targetId, null, isReinforcePlay);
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

            // PHASE 4 MUT_6_FORBIDDEN_ZONE: Hiến tế thêm 1 lá bài ngẫu nhiên trên tay khi đánh SKIP
            if (G.gameMode === "coop" && !p.isBoss && typeof bossHasMutator === "function" && bossHasMutator("MUT_6_FORBIDDEN_ZONE") && effectiveAction === "SKIP" && p.hand.length > 0) {
                const sacIdx = Math.floor(Math.random() * p.hand.length);
                const sacCard = p.hand.splice(sacIdx, 1)[0];
                recordPlayedCardToDiscard(sacCard, 1);
            }

            // PHASE 4 AUG_14_SYMBIOTIC_GODCAT: Thần Mèo Cộng Sinh -> Chuyền GODCAT sang tay đồng đội & Boss +20 Giáp Ảo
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

            const dispName = data.morphKey ? `THẦN MÈO (${CARD_INFO[data.morphKey].vnName})` : cInfo.vnName;
            startNopeCountdown(p, effectiveAction, data.morphKey || data.cardKey, dispName, data.targetId, data.demandedCardKey, isReinforcePlay);
        }
        checkStreakingBombExplosion(p);
    }
    else if (data.cmd === "NOPE") {
        if (!G.pendingNope) return;
        const idx = p.hand.indexOf("NOPE");
        if (idx !== -1) {
            p.hand.splice(idx, 1);
            recordPlayedCardToDiscard("NOPE", 1);
            const isBossSkill = (G.gameMode === "coop" && pendingActionData && pendingActionData.player && pendingActionData.player.isBoss);
            if (isBossSkill && G.bossState && G.bossState.type === 2 && !G.bossState.nopeImmunityUsedThisRound && G.pendingNope.nopeCount % 2 === 0) {
                G.bossState.nopeImmunityUsedThisRound = true;
                p.chat = "🔮 Phá lớp Miễn Nhiễm NOPE #1 của Boss!";
                G.centerLog = `🔮🛡️ <b>MÈO PHÁP SƯ CỔ NGỮ</b> đã miễn nhiễm lá <b>NOPE</b> đầu tiên của <b>${p.name}</b>! Hãy tung thêm <b>lá NOPE thứ 2</b> để chặn chiêu!`;
            } else {
                p.chat = "NOPE thẳng mặt!";
                G.pendingNope.nopeCount++;
            }

            // PHASE 4 AUG_10_DOUBLE_COUNTER: Phản Đòn Kép (Cả 2 đồng đội cùng ném Nope trong 3 giây vào chiêu Boss)
            if (isBossSkill && G.coop && typeof teamHasAugment === "function" && teamHasAugment("AUG_10_DOUBLE_COUNTER") && !p.isBoss) {
                const nowMs = Date.now();
                if (!Array.isArray(G.coop.doubleCounterActors) || (nowMs - (G.coop.doubleCounterFirstAt || 0) > 3500)) {
                    G.coop.doubleCounterActors = [p.id];
                    G.coop.doubleCounterFirstAt = nowMs;
                } else if (!G.coop.doubleCounterActors.includes(p.id)) {
                    G.coop.doubleCounterActors.push(p.id);
                }
                if (G.coop.doubleCounterActors.length >= 2) {
                    G.coop.doubleCounterActors = [];
                    if (nopeInterval) { clearInterval(nopeInterval); nopeInterval = null; }
                    const bossObj = pendingActionData.player;
                    G.pendingNope = null;
                    pendingActionData = null;
                    skipNopeVotes.clear();
                    G.roguelikeFxTrigger = {
                        id: nextId(),
                        icon: "🛑⚡",
                        title: "PHẢN ĐÒN KÉP KÍCH HOẠT!",
                        subtitle: "Cả 2 người chơi cùng tung NOPE trong 3 giây — Hủy chiêu Boss & ép Boss bốc ngay 1 lá trên đỉnh!",
                        theme: "gold"
                    };
                    G.centerLog = `🛑⚡ <b>PHẢN ĐÒN KÉP!</b> Cả 2 đồng đội cùng tung <b>NOPE</b> trong 3 giây — Hủy sạch kỹ năng của <b>${bossObj.name}</b> và ép Boss phải bốc ngay 1 lá bài trên đỉnh!`;
                    syncState();
                    setTimeout(() => {
                        if (bossObj && bossObj.alive && !G.winner) {
                            executeDraw(bossObj, false);
                        }
                    }, 1200);
                    return;
                }
            }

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
        const hasCoopEmergency = !!(G.coop && G.coop.emergencySave);
        if (G.currentTurn !== data.playerId || G.winner || G.pendingNope || G.waitingInsert || G.waitingAlter || G.waitingFavor || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute || G.waitingAugmentChoice || G.waitingTeamArmory || hasCoopEmergency) return;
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

        // PHASE 4 AUG_13_KAMIKAZE: Cảm Tử Quân -> Nhét Bom ở vị trí #1 trên đỉnh (pos === 0) giật sét 80 DMG vào Boss!
        if (data.pos === 0 && (cKey.includes("BOMB") || cKey === "DEVILCAT") && G.gameMode === "coop" && !p.isBoss && typeof playerHasAugment === "function" && playerHasAugment(p.id, "AUG_13_KAMIKAZE")) {
            const boss = G.players.find(x => x.isBoss && x.alive);
            if (boss) {
                const { hpLoss } = applyBossDamage(boss, 80, "KAMIKAZE", false, p.id);
                G.roguelikeFxTrigger = {
                    id: nextId(),
                    icon: "⚡💣",
                    title: "CẢM TỬ QUÂN (80 DMG)!",
                    subtitle: `${p.name} nhét Bom ngay vị trí #1 trên đỉnh — Giật sét -${hpLoss} HP vào Boss!`,
                    theme: "diamond"
                };
                G.centerLog = `⚡💣 <b>CẢM TỬ QUÂN!</b> <b>${p.name}</b> liều mạng nhét Mèo Nổ ngay vị trí #1 trên ĐỈNH và giật sét <b>-${hpLoss} HP</b> thẳng vào mặt Boss!`;
                if (checkWinCondition()) return;
            }
        }

        if (ins.endTurnAfter) {
            finishTurnStep();
        } else {
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) setTimeout(botTurnLogic, 2500);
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
        if (G.gameMode === "coop" && !p.isBoss && typeof teamHasAugment === "function" && teamHasAugment("AUG_7_TELEPATHY")) {
            const teleStr = data.newCards.slice().reverse().map((k, idx) => `#${idx + 1}: ${CARD_INFO[k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k].vnName}`).join(" ➡️ ");
            G.centerLog += `<br/>🧠 <b>THẦN GIAO CÁCH CẢM:</b> Thấu thị tương lai vừa xếp cho cả đội: <b>${teleStr}</b>`;
        }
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
    if (!G.isSoloPractice && alivePlayers.length <= 1) return;

    const bombsInDeck = hostDeck.filter(k => k === "BOMB" || k === "DEVILCAT" || k.includes("IMPLODING_BOMB")).length;
    const bombsInHands = alivePlayers.reduce((sum, pl) => sum + pl.hand.filter(k => k === "BOMB" || k === "DEVILCAT").length, 0);

    if (hostDeck.length === 0 || (bombsInDeck + bombsInHands) === 0) {
        hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, "BOMB");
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
    } else if (G.gameMode === "coop" && !victim.isBoss) {
        applyCoopTeamLifePenalty(victim, "DEVILCAT", true);
        return;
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
            const isBossSkill = (G.gameMode === "coop" && player && player.isBoss);
            if (isBossSkill && G.bossState && G.bossState.type === 2 && !G.bossState.nopeImmunityUsedThisRound && G.pendingNope.nopeCount % 2 === 0) {
                G.bossState.nopeImmunityUsedThisRound = true;
                bot.chat = "🔮 Tao phá lớp Miễn Nhiễm NOPE #1 của Boss rồi — Đồng đội bồi thêm lá NOPE nữa!";
                G.centerLog = `🔮🛡️ <b>MÈO PHÁP SƯ CỔ NGỮ</b> miễn nhiễm lá <b>NOPE</b> đầu tiên của <b>${bot.name}</b>! Cần lá NOPE thứ 2 để chặn!`;
            } else {
                G.pendingNope.nopeCount++;
            }

            // PHASE 4 AUG_10_DOUBLE_COUNTER: Phản Đòn Kép khi Bot Đồng Đội bồi NOPE cùng người chơi
            if (isBossSkill && G.coop && !bot.isBoss && typeof teamHasAugment === "function" && teamHasAugment("AUG_10_DOUBLE_COUNTER")) {
                const nowMs = Date.now();
                if (!Array.isArray(G.coop.doubleCounterActors) || (nowMs - (G.coop.doubleCounterFirstAt || 0) > 3500)) {
                    G.coop.doubleCounterActors = [bot.id];
                    G.coop.doubleCounterFirstAt = nowMs;
                } else if (!G.coop.doubleCounterActors.includes(bot.id)) {
                    G.coop.doubleCounterActors.push(bot.id);
                }
                if (G.coop.doubleCounterActors.length >= 2) {
                    G.coop.doubleCounterActors = [];
                    if (nopeInterval) { clearInterval(nopeInterval); nopeInterval = null; }
                    const bossObj = player;
                    G.pendingNope = null;
                    pendingActionData = null;
                    skipNopeVotes.clear();
                    G.roguelikeFxTrigger = {
                        id: nextId(),
                        icon: "🛑⚡",
                        title: "PHẢN ĐÒN KÉP KÍCH HOẠT!",
                        subtitle: "Cả 2 đồng đội cùng tung NOPE trong 3 giây — Hủy chiêu Boss & ép Boss bốc ngay 1 lá trên đỉnh!",
                        theme: "gold"
                    };
                    G.centerLog = `🛑⚡ <b>PHẢN ĐÒN KÉP!</b> Cả 2 đồng đội cùng tung <b>NOPE</b> trong 3 giây — Hủy sạch kỹ năng của <b>${bossObj.name}</b> và ép Boss phải bốc ngay 1 lá bài trên đỉnh!`;
                    syncState();
                    setTimeout(() => {
                        if (bossObj && bossObj.alive && !G.winner) {
                            executeDraw(bossObj, false);
                        }
                    }, 1200);
                    return false;
                }
            }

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

function startNopeCountdown(player, actionType, cardKey, cardName, targetId, demandedCardKey = null, isReinforce = false) {
    let effectiveTargetId = targetId;
    if (actionType === "ATTACK" || actionType === "ATTACK_DEAD") {
        effectiveTargetId = getNextAlivePlayerId(G.currentTurn);
    }
    const targetObj = (effectiveTargetId !== null && effectiveTargetId !== undefined) ? getPlayerById(effectiveTargetId) : null;

    if (player.isBot && !player.customAIChatUsed) {
        player.chat = generateSmartContextualChat(player, cardKey, targetObj, botMemory.knownTopCardIsBomb);
    }
    player.customAIChatUsed = false;

    skipNopeVotes.clear();
    pendingActionData = { player, actionType, cardKey, cardName, targetObj, demandedCardKey, isReinforce };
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
    if (!G.pendingNope || !pendingActionData) return;
    const nopeCount = G.pendingNope.nopeCount;
    G.pendingNope = null;
    skipNopeVotes.clear();
    const { player, actionType, cardKey, cardName, targetObj, demandedCardKey, isReinforce } = pendingActionData;
    pendingActionData = null;

    if (nopeCount % 2 === 1) {
        G.centerLog = `🛑 Chiêu <b>${cardName}</b> của <b>${player.name}</b> đã bị <b>NOPE</b> vô hiệu hóa!`;
        syncState();
        const curP = getPlayerById(G.currentTurn);
        if (curP && curP.isBot) setTimeout(botTurnLogic, 2200);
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

    if (actionType === "BOSS_INTENT_SKILL") {
        resolveBossIntentEffect(player, demandedCardKey);
        return;
    }

    if (actionType === "FIVE_OF_A_KIND") {
        if (G.gameMode === "coop") {
            const boss = G.players.find(x => x.isBoss && x.alive);
            if (boss) {
                const hasEliteFive = (typeof teamHasAugment === "function" && teamHasAugment("AUG_17_ELITE_FIVE_CATS"));
                const trueDmg = hasEliteFive ? 220 : 120;
                applyBossDamage(boss, trueDmg, cardKey, true, player.id);
                if (hasEliteFive && G.coop) {
                    G.coop.skipBossNextTurn = true;
                    G.players.filter(x => !x.isBoss).forEach(al => {
                        al.cursed = false;
                        al.blindCardsCount = 0;
                        al.takeThatFrom = null;
                        al.markedCard = null;
                    });
                    G.roguelikeFxTrigger = {
                        id: nextId(),
                        icon: "🌟🐾",
                        title: "NGŨ MÈO TINH ANH (220 DMG CHUẨN)!",
                        subtitle: "Bắn 220 Sát Thương Chuẩn Xuyên Giáp, xóa mọi hiệu ứng xấu & ĐẨY LÙI LƯỢT CỦA BOSS 1 VÒNG!",
                        theme: "diamond"
                    };
                    G.centerLog = `🌟🐾 <b>NGŨ MÈO TINH ANH!</b> <b>${player.name}</b> xả Bộ 5 Mèo gây <b>220 Sát Thương Chuẩn Xuyên Giáp</b>, giải sạch hiệu ứng xấu và <b>ĐẨY LÙI LƯỢT BOSS 1 VÒNG</b>!`;
                } else {
                    G.centerLog = `🌟💥 <b>BỘ 5 MÈO XUYÊN GIÁP!</b> <b>${player.name}</b> xả 5 lá Mèo khác loại gây <b>120 Sát Thương Chuẩn</b> xuyên thẳng mọi lớp Giáp của Boss!`;
                }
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
            syncState();
            setTimeout(botTurnLogic, 2600);
            return;
        } else if (G.gameMode === "coop") {
            syncState();
            if (player.isBot) setTimeout(botTurnLogic, 2400);
            return;
        }
    }

    if (actionType === "SKIP") {
        G.centerLog = `👟 <b>${player.name}</b> đã dùng <b>Bỏ Lượt</b>!`;
        finishTurnStep();
        maybeGrantCoopReinforce(player, isReinforce);
    }
    else if (actionType === "SUPER_SKIP") {
        G.turnsToTake = 1;
        G.isBeenAttacked = false;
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
        if (G.gameMode === "coop" && !player.isBoss && typeof bossHasMutator === "function" && bossHasMutator("MUT_2_BOTTOM_CHURN")) {
            G.turnsToTake = (G.turnsToTake || 1) + 1;
        }
        if (G.gameMode === "coop" && !player.isBot && typeof playerHasAugment === "function" && playerHasAugment(player.id, "AUG_4_BOTTOM_DRILL") && hostDeck.length >= 2) {
            const b1 = CARD_INFO[hostDeck[0] === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : hostDeck[0]]?.vnName || hostDeck[0];
            const b2 = CARD_INFO[hostDeck[1] === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : hostDeck[1]]?.vnName || hostDeck[1];
            G.centerLog = `⛏️⬇️ <b>KHOAN ĐÁY!</b> <b>${player.name}</b> soi trước 2 lá cuối <b>[${b1} | ${b2}]</b> và rút lá dưới đáy!`;
        } else {
            G.centerLog = `⬇️ <b>${player.name}</b> dùng <b>Rút Đáy</b> lấy lá cuối cùng của bộ bài!`;
        }
        executeDraw(player, true);
    }
    else if (actionType === "ATTACK") {
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? G.turnsToTake : 0;
        // PHASE 4 AUG_8_FIREPOWER_RELAY: Tiếp Sức Hỏa Lực (P1 đánh Attack vào P2 -> P2 được đánh thêm 1 lá & đẩy toàn bộ lượt rút sang Boss!)
        if (G.gameMode === "coop" && G.coop && player.id === 0 && typeof teamHasAugment === "function" && teamHasAugment("AUG_8_FIREPOWER_RELAY")) {
            G.turnsToTake = currentRemaining + 2;
            G.isBeenAttacked = true;
            G.coop.p2Reinforce = true;
            G.currentTurn = 99;
            G.coop.p1Reinforce = false;
            G.coop.bossSkillUsedThisTurn = false;
            G.roguelikeFxTrigger = {
                id: nextId(),
                icon: "🔥🚀",
                title: "TIẾP SỨC HỎA LỰC!",
                subtitle: `P1 chuyền lửa qua P2 — P2 được đánh thêm 1 lá & dồn thẳng ${G.turnsToTake} lượt rút sang Boss!`,
                theme: "gold"
            };
            G.centerLog = `🔥🚀 <b>TIẾP SỨC HỎA LỰC!</b> <b>${player.name}</b> chuyền lửa qua P2 — P2 được đánh hộ thêm 1 lá và dồn thẳng <b>${G.turnsToTake} lượt rút</b> sang cho <b>Boss</b>!`;
            syncState();
            const bossP = getPlayerById(99);
            if (bossP && bossP.isBot) setTimeout(botTurnLogic, 3000);
            return;
        }
        G.turnsToTake = currentRemaining + 2;
        G.isBeenAttacked = true;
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
        G.centerLog = `👻 <b>${player.name}</b> dùng <b>Tấn Công Vong Hồn</b> (${deadCount} người đã chết = +${addTurns} lượt)! Người kế tiếp phải gánh <b>${G.turnsToTake} lượt</b>!`;
        advanceNextPlayer();
        maybeGrantCoopReinforce(player, isReinforce);
    }
    else if (actionType === "TARGET_ATTACK") {
        const currentRemaining = (G.isBeenAttacked || G.turnsToTake > 1) ? G.turnsToTake : 0;
        G.turnsToTake = currentRemaining + 2;
        G.isBeenAttacked = true;
        let nextTId = (finalTargetObj && finalTargetObj.alive) ? finalTargetObj.id : getNextAlivePlayerId(G.currentTurn);
        // PHASE 4 AUG_8_FIREPOWER_RELAY: P1 nhắm Target Attack vào P2 -> Chuyền thẳng sang Boss (99) & cho P2 đánh thêm 1 lá!
        if (G.gameMode === "coop" && G.coop && player.id === 0 && nextTId === 1 && typeof teamHasAugment === "function" && teamHasAugment("AUG_8_FIREPOWER_RELAY")) {
            nextTId = 99;
            G.coop.p2Reinforce = true;
        }
        G.currentTurn = nextTId;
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
        if (curTargetP && curTargetP.isBot) setTimeout(botTurnLogic, 3000);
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

        const hasTelepathy = (G.gameMode === "coop" && !player.isBoss && typeof teamHasAugment === "function" && teamHasAugment("AUG_7_TELEPATHY"));
        G.centerLog = hasTelepathy
            ? `🧠🔮 <b>TÂM LINH TƯƠNG THÔNG:</b> <b>${player.name}</b> chia sẻ ${count} lá đầu bộ bài cho đồng đội: <b>[ ${topCards} ]</b>!`
            : `🔮 <b>${player.name}</b> vừa nhìn lén ${count} lá đầu của bộ bài!`;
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
        if (player.isBot) setTimeout(botTurnLogic, 3000);
    }
    else if (actionType === "THREE_OF_A_KIND") {
        const dName = CARD_INFO[demandedCardKey]?.vnName || demandedCardKey;
        if (finalTargetObj) {
            if (G.gameMode === "coop" && finalTargetObj.isBoss && !player.isBoss) {
                const { absorbed, hpLoss } = applyBossDamage(finalTargetObj, 60, cardKey, false, player.id);
                let stealMsg = "";
                const foundIdx = finalTargetObj.hand.indexOf(demandedCardKey);
                if (foundIdx !== -1) {
                    const stolen = finalTargetObj.hand.splice(foundIdx, 1)[0];
                    player.hand.push(stolen);
                    stealMsg = ` và cướp được lá <b>${dName}</b>`;
                }
                const shieldNote = absorbed > 0 ? ` (Giáp cản ${absorbed})` : "";
                G.centerLog = `👑💥 <b>BỘ BA TẤN CÔNG BOSS!</b> <b>${player.name}</b> gây <b>60 sát thương</b>${shieldNote} (Mất ${hpLoss} HP)${stealMsg} lên <b>${finalTargetObj.name}</b>!`;
                if (checkWinCondition()) return;
            } else if (finalTargetObj.hasCrown && finalTargetObj.crownStash.length > 0) {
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
        if (player.isBot) setTimeout(botTurnLogic, 2600);
    }
    else if (actionType === "PAIR") {
        if (finalTargetObj) {
            if (G.gameMode === "coop" && finalTargetObj.isBoss && !player.isBoss) {
                const { absorbed, hpLoss } = applyBossDamage(finalTargetObj, 35, cardKey, false, player.id);
                let stealMsg = "";
                if (finalTargetObj.hand.length > 0) {
                    const sIdx = Math.floor(Math.random() * finalTargetObj.hand.length);
                    const stolen = finalTargetObj.hand.splice(sIdx, 1)[0];
                    player.hand.push(stolen);
                    stealMsg = " + giật 1 lá bài";
                }
                const shieldNote = absorbed > 0 ? ` (Giáp cản ${absorbed})` : "";
                G.centerLog = `🔥💥 <b>ĐÁNH ĐÔI CẤU MÁU BOSS!</b> <b>${player.name}</b> gây <b>35 sát thương</b>${shieldNote} (Mất ${hpLoss} HP)${stealMsg} lên <b>${finalTargetObj.name}</b>!`;
                if (checkWinCondition()) return;
            } else if (finalTargetObj.hasCrown && finalTargetObj.crownStash.length > 0) {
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
        if (player.isBot) setTimeout(botTurnLogic, 2600);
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
                if (player.isBot) setTimeout(botTurnLogic, 2600);
                return;
            }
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

// ==================== CO-OP BOSS RAID HELPERS (SKILL, DAMAGE, PASSIVES, NUCLEAR BOMB, EMERGENCY SAVE) ====================
function getDefuseCardIndices(hand) {
    if (!Array.isArray(hand)) return [];
    const indices = [];
    ["DEFUSE", "ZOMBIE_KITTEN", "GODCAT"].forEach(key => {
        for (let i = 0; i < hand.length; i++) {
            if (hand[i] === key) indices.push(i);
        }
    });
    return indices;
}

function consumeDefuseCardsFromHand(playerObj, count) {
    const consumed = [];
    if (!playerObj || !Array.isArray(playerObj.hand) || count <= 0) return consumed;
    for (let c = 0; c < count; c++) {
        let dIdx = playerObj.hand.indexOf("DEFUSE");
        if (dIdx === -1) dIdx = playerObj.hand.indexOf("ZOMBIE_KITTEN");
        if (dIdx === -1) dIdx = playerObj.hand.indexOf("GODCAT");
        if (dIdx === -1) break;
        const usedKey = playerObj.hand.splice(dIdx, 1)[0];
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
    if (G.bossState && (G.bossState.type === 1 || G.bossState.type === 3) &&
        G.coop.bossHp > 0 && G.coop.bossHp < (G.coop.bossMaxHp * 0.5) && !G.bossState.enrageTriggered) {
        G.bossState.enrageTriggered = true;
        extraEventLog = G.bossState.type === 1
            ? " 🔥 <b>MÈO BÉO CUỒNG NỘ (&lt;50% HP)!</b> Cuối mỗi vòng sẽ nuốt bài CẢ 2 NGƯỜI và hồi máu!"
            : " 🌋 <b>DUNG NHAM CUỒNG NỘ (&lt;50% HP)!</b> Cuối mỗi vòng tự động xào tung bộ bài!";
    }

    if (G.bossState && G.bossState.type === 4 && G.coop.bossHp > 0 && G.coop.bossHp < 100 && !G.bossState.selfDestructTriggered) {
        G.bossState.selfDestructTriggered = true;
        G.bossState.enrageTriggered = true;
        hostDeck.push("BOMB", "BOMB", "BOMB");
        botMemory.knownTopCardIsBomb = true;
        botMemory.knownSafeTopCards = 0;
        botMemory.knownQueue.unshift("BOMB", "BOMB", "BOMB");
        extraEventLog = " 🤖⚠️ <b>TITAN TỰ HỦY (&lt;100 HP)!</b> Đã nhét thẳng <b>3 QUẢ MÈO NỔ lên ĐỈNH</b> bộ bài!";
    }

    if (G.coop.bossHp <= 0 && boss) {
        boss.alive = false;
        boss.chat = "KHÔNG THỂ NÀO... TA ĐÃ BỊ HẠ GỤC! 💀";
    } else if (boss) {
        if (bypassShield) {
            boss.chat = `Á! Bộ 5 Mèo xuyên thẳng giáp gây ${hpLoss} sát thương chuẩn! 💀`;
        } else if (layerBroken) {
            boss.chat = `🔩💥 Vỡ 1 lớp Giáp Sắt! Còn ${G.bossState ? G.bossState.shieldLayers : 0} lớp nữa!`;
        } else {
            boss.chat = absorbed > 0
                ? `Giáp cản ${absorbed} dmg, ta chỉ mất ${hpLoss} HP! 😤`
                : `Á! Mất ${hpLoss} HP rồi! Các ngươi khá lắm! 😡`;
        }
    }
    if (extraEventLog) {
        G.centerLog = (G.centerLog || "") + extraEventLog;
    }
    return { absorbed, hpLoss, layerBroken };
}

function executeBossIntentSkill(boss) {
    if (!G.coop || !boss || !boss.alive) return;
    const intent = (G.bossState && G.bossState.currentIntent) || G.coop.bossIntent || drawNextBossIntent();
    G.coop.bossSkillUsedThisTurn = true;
    G.coop.doubleCounterActors = [];
    G.coop.doubleCounterFirstAt = 0;

    const intentCardMap = {
        "ATTACK": "ATTACK",
        "TRAP_BOMB": "CATOMIC_BOMB",
        "DEFENSE_HEAL": "TOWER_OF_POWER",
        "ARCANE_SWAP": "SHUFFLE"
    };
    const dispCardKey = intentCardMap[intent.type] || "ATTACK";
    const allies = G.players.filter(x => !x.isBoss && x.alive);
    const targetId = (intent.type === "ATTACK" || intent.type === "ARCANE_SWAP") && allies.length > 0 ? allies[0].id : null;

    boss.chat = `⚡ Chuẩn bị thi triển: ${intent.title || intent.type}!`;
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
        boss.chat = "⚔️ Xung Kích! Vòng sau phe ngươi phải rút thêm +1 lá!";
        G.fxTrigger = { id: nextId(), actionType: "ATTACK", cardKey: "ATTACK", actorId: boss.id, targetId: firstAlly ? firstAlly.id : null };
        G.centerLog = `⚔️👹 <b>BOSS TUNG CHIÊU TẤN CÔNG!</b> <b>${boss.name}</b> ép phe ta gánh thêm <b>+1 lượt rút</b> ở vòng sau!`;
    } else if (intentType === "TRAP_BOMB") {
        const bIdx = hostDeck.lastIndexOf("BOMB");
        if (bIdx !== -1) hostDeck.splice(bIdx, 1);
        hostDeck.push("BOMB");
        botMemory.knownTopCardIsBomb = true;
        botMemory.knownSafeTopCards = 0;
        botMemory.knownQueue.unshift("BOMB");
        boss.chat = "💣 Ta vừa nhét 1 quả Mèo Nổ lên thẳng ĐỈNH bộ bài đấy!";
        G.fxTrigger = { id: nextId(), actionType: "CATOMIC_BOMB", cardKey: "CATOMIC_BOMB", actorId: boss.id, targetId: null };
        G.centerLog = `💣👹 <b>BOSS ĐẶT BẪY!</b> <b>${boss.name}</b> vừa nhét 1 quả <b>Mèo Nổ lên ĐỈNH bộ bài</b>!`;
    } else if (intentType === "DEFENSE_HEAL" || intentType === "SHIELD") {
        G.coop.bossShield = (G.coop.bossShield || 0) + 50;
        G.coop.bossHp = Math.min(G.coop.bossMaxHp, (G.coop.bossHp || 0) + 30);
        const safeIdx = hostDeck.findIndex(k => !k.includes("BOMB") && k !== "DEVILCAT");
        if (safeIdx !== -1) boss.hand.push(hostDeck.splice(safeIdx, 1)[0]);
        boss.chat = "🛡️ Hồi +30 HP, dựng +50 Giáp Ảo và hút thêm 1 lá!";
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
            boss.chat = "🔮 Cổ Ngữ Hoán Đổi! Toàn bộ bài trên tay P1 & P2 đã bị tráo đổi!";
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
            boss.chat = "🔮 Cổ Ngữ Hoán Đổi bài trên tay ngươi!";
            G.fxTrigger = { id: nextId(), actionType: "SHUFFLE", cardKey: "SHUFFLE", actorId: boss.id, targetId: p1.id };
            G.centerLog = `🔮👹 <b>CỔ NGỮ HOÁN ĐỔI!</b> <b>${boss.name}</b> vừa tráo 1 lá bài với <b>${p1.name}</b>!`;
        } else {
            G.centerLog = `🎭🛡️ Nhờ <b>Nghi Binh Tàng Hình</b>, chiêu Hoán Đổi của <b>${boss.name}</b> đã bị trượt mục tiêu!`;
        }
    }

    syncState();
    setTimeout(botTurnLogic, 1600);
}

function triggerBossEndOfRoundPassives(boss) {
    if (!G.coop || !boss || !boss.alive || !G.bossState) return;
    const bType = G.bossState.type;
    const protectedIds = Array.isArray(G.coop.decoyProtectedIds) ? G.coop.decoyProtectedIds : [];
    const allies = G.players.filter(x => !x.isBoss && x.alive && !protectedIds.includes(x.id)).sort((a, b) => a.id - b.id);

    if (bType === 1) {
        if (G.bossState.enrageTriggered) {
            let devouredNames = [];
            allies.forEach(al => {
                if (al.hand.length > 0) {
                    const rIdx = Math.floor(Math.random() * al.hand.length);
                    const eaten = al.hand.splice(rIdx, 1)[0];
                    if (al.markedCard === eaten) al.markedCard = null;
                    boss.hand.push(eaten);
                    devouredNames.push(al.name);
                }
            });
            G.coop.bossHp = Math.min(G.coop.bossMaxHp, (G.coop.bossHp || 0) + 35);
            boss.chat = "🦁🔥 CUỒNG NỘ! Ta nuốt bài cả 2 người và hồi +35 HP!";
            G.centerLog = `🦁🔥 <b>MÈO BÉO CUỒNG NỘ!</b> Cuối vòng Boss nuốt 1 lá của <b>${devouredNames.join(" & ") || "Phe Ta"}</b> và hồi <b>+35 HP</b>!`;
        } else {
            const richest = allies.slice().sort((a, b) => b.hand.length - a.hand.length)[0];
            if (richest && richest.hand.length > 0) {
                const rIdx = Math.floor(Math.random() * richest.hand.length);
                const eaten = richest.hand.splice(rIdx, 1)[0];
                if (richest.markedCard === eaten) richest.markedCard = null;
                boss.hand.push(eaten);
                boss.chat = `🦁 Ngoàm! Ta nuốt 1 lá của ${richest.name} (nhiều bài nhất)!`;
                G.centerLog = `🦁🍽️ <b>MÈO BÉO THAM ĂN!</b> Cuối vòng Boss nuốt 1 lá bài từ tay <b>${richest.name}</b>!`;
            }
        }
    } else if (bType === 2) {
        G.bossState.nopeImmunityUsedThisRound = false;
    } else if (bType === 3 && G.bossState.enrageTriggered) {
        shuffleDrawDeck();
        boss.chat = "🌋🔥 DUNG NHAM CUỒNG NỘ! Ta xào tung lại toàn bộ bộ bài!";
        G.centerLog = `🌋🔥 <b>MÈO HẮC ÁM CUỒNG NỘ!</b> Cuối vòng bộ bài tự động bị xào tung lên!`;
    }

    drawNextBossIntent();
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
            if (curP && curP.isBot) setTimeout(botTurnLogic, 2500);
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
        timer: 5
    };
    const needTxt = neededFromSaver >= 2 ? "2 lá Defuse (Bom Hạt Nhân)" : "Defuse";
    G.centerLog = `🚨💣 <b>BÁO ĐỘNG ĐỎ!</b> <b>${victim.name}</b> trúng <b>${CARD_INFO[bombKey]?.vnName || "Mèo Nổ"}</b> mà thiếu Gỡ Bom! <b>${ally.name}</b> có <b>5 giây</b> để bắn ${needTxt} cứu đồng đội!`;
    syncState();

    if (ally.isWingman) {
        setTimeout(() => {
            if (G.coop && G.coop.emergencySave && G.coop.emergencySave.saverId === ally.id) {
                ally.chat = `🚑 Có tao đây! Bắn ngay ${needTxt} cứu ${victim.name}!`;
                handleClientCommand({ cmd: "COOP_RESCUE_DEFUSE", saverId: ally.id });
            }
        }, 1300);
    }

    emergencyInterval = setInterval(() => {
        if (!G.coop || !G.coop.emergencySave) {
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
            const vObj = getPlayerById(es.victimId) || victim;
            applyCoopTeamLifePenalty(vObj, es.bombKey, es.endTurnAfterDefuse);
        } else {
            broadcastEmergencyTick(G.coop.emergencySave.timer);
        }
    }, 1000);
}

// ==================== RÚT BÀI ====================
function executeDraw(p, fromBottom = false, afterPopCallback = null) {
    if (p && p.id === 0 && G.coop) G.coop.p1Reinforce = false;
    if (p && p.id === 1 && G.coop) G.coop.p2Reinforce = false;

    checkCoopSuddenDeathResupply();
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
        if (G.coop && G.coop.wingmanDirective) {
            G.coop.wingmanDirective.topIsBombAlert = false;
        }
    }

    let drawn = fromBottom ? hostDeck.shift() : hostDeck.pop();
    if (typeof afterPopCallback === "function") {
        afterPopCallback();
    }

    let receiver = p;
    const trapOwner = p.takeThatFrom !== null ? getPlayerById(p.takeThatFrom) : null;
    if (trapOwner && trapOwner.alive) {
        receiver = trapOwner;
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
        p.cursed = false;

        if (G.gameMode === "coop" && receiver.isBoss) {
            const rawBombDmg = (typeof teamHasAugment === "function" && teamHasAugment("AUG_15_ALL_IN_GAMBIT")) ? 150 : 100;
            if (G.matchStats) {
                const setterId = G.matchStats.lastBombTrapSetterId || 0;
                if (setterId === 1) G.matchStats.p2BombsBaited = (G.matchStats.p2BombsBaited || 0) + 1;
                else G.matchStats.p1BombsBaited = (G.matchStats.p1BombsBaited || 0) + 1;
            }
            const { hpLoss } = applyBossDamage(receiver, rawBombDmg, "IMPLODING_BOMB", false, G.matchStats ? G.matchStats.lastBombTrapSetterId : 0);
            hostDeck.push("IMPLODING_BOMB");
            shuffleDrawDeck();
            G.centerLog = `🕳️💥 <b>BOSS DẪM MÈO NỔ XÁM!</b> <b>${receiver.name}</b> nhận <b>-${hpLoss} HP</b> và quả bom được xào ngược vào bộ bài!`;
            if (checkWinCondition()) return;
            finishTurnStep();
            return;
        }
        if (G.gameMode === "coop" && !receiver.isBoss) {
            applyCoopTeamLifePenalty(receiver, "IMPLODING_BOMB_FACEUP", true);
            return;
        }

        handlePlayerDeathCleanup(receiver);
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
        if (receiver.hand.includes("STREAKING_KITTEN") && !receiver.hand.includes("BOMB") && !receiver.hand.includes("DEVILCAT") && !receiver.isBoss) {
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
    // PHASE 4 MUT_4_TOP_MIASMA: Ám Khí Đỉnh Bài (Rút bài từ đỉnh bị Mù Bài 2 lá trên tay)
    if (G.gameMode === "coop" && !receiver.isBoss && typeof bossHasMutator === "function" && bossHasMutator("MUT_4_TOP_MIASMA")) {
        receiver.blindCardsCount = fromBottom ? 0 : 2;
    } else {
        receiver.blindCardsCount = 0;
    }
    if (receiver.id === p.id) {
        G.centerLog = `🎴 <b>${p.name}</b> đã rút 1 lá bài an toàn.`;
    }
    finishTurnStep();
}

function triggerBombOnPlayer(p, bombKey = "BOMB", endTurnAfterDefuse = true) {
    G.lastPlayedCard = bombKey;
    G.boomTriggerCount++;

    // CO-OP BOSS DẪM MÈO NỔ: -100 SÁT THƯƠNG (HOẶC -150 VỚI AUG_15_ALL_IN_GAMBIT) & BOM TUẦN HOÀN XÀO NGƯỢC VÀO BỘ BÀI
    if (G.gameMode === "coop" && p.isBoss) {
        p.cursed = false;
        const rawBombDmg = (typeof teamHasAugment === "function" && teamHasAugment("AUG_15_ALL_IN_GAMBIT")) ? 150 : 100;
        const setterId = (G.matchStats && G.matchStats.lastBombTrapSetterId !== undefined) ? G.matchStats.lastBombTrapSetterId : 0;
        if (G.matchStats) {
            if (setterId === 1) G.matchStats.p2BombsBaited = (G.matchStats.p2BombsBaited || 0) + 1;
            else G.matchStats.p1BombsBaited = (G.matchStats.p1BombsBaited || 0) + 1;
        }
        const { absorbed, hpLoss } = applyBossDamage(p, rawBombDmg, bombKey, false, setterId);
        hostDeck.push(bombKey);
        shuffleDrawDeck();
        const shieldTxt = absorbed > 0 ? ` (Giáp cản ${absorbed})` : "";
        G.centerLog = `💣💥 <b>TRÚNG ĐÒN CHÍ MẠNG!</b> Boss <b>${p.name}</b> dẫm phải Mèo Nổ nhận <b>-${rawBombDmg} sát thương</b>${shieldTxt} (Mất ${hpLoss} HP)! Quả bom được xào tuần hoàn lại vào bộ bài!`;

        if (checkWinCondition()) return;
        if (endTurnAfterDefuse) {
            finishTurnStep();
        } else {
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) setTimeout(botTurnLogic, 2500);
        }
        return;
    }

    const isNuclearRule = (G.gameMode === "coop" && G.bossState && G.bossState.type === 3 && !p.isBoss);
    const requiredDefuses = isNuclearRule ? 2 : 1;
    const myDefuseIndices = getDefuseCardIndices(p.hand);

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
                revived.chat = "Đội mồ sống dậy báo thù đây! 🧟";
                revivedText = ` và <b>HỒI SINH ${revived.name}</b> sống lại`;
                hostDeck.splice(Math.floor(Math.random() * (hostDeck.length + 1)), 0, "BOMB");
            }
        }

        // PHASE 4 AUG_12_ZOMBIE_PACT: Huyết Khế Zombie -> Hồi +1 Sinh Lực Chung nhưng quả bom bị ép đặt ở vị trí #1 trên ĐỈNH!
        if (usedZombie && G.gameMode === "coop" && G.coop && !p.isBoss && typeof playerHasAugment === "function" && playerHasAugment(p.id, "AUG_12_ZOMBIE_PACT")) {
            if (!teamHasAugment("AUG_15_ALL_IN_GAMBIT")) {
                G.coop.teamLives = Math.min(3, (G.coop.teamLives || 1) + 1);
                G.coop.maxTeamLives = Math.max(G.coop.maxTeamLives || 2, G.coop.teamLives);
            }
            hostDeck.push(bombKey);
            botMemory.knownTopCardIsBomb = true;
            botMemory.knownSafeTopCards = 0;
            botMemory.knownQueue.unshift(bombKey);
            if (G.matchStats) G.matchStats.lastBombTrapSetterId = p.id;
            G.roguelikeFxTrigger = {
                id: nextId(),
                icon: "🧟🩸",
                title: "HUYẾT KHẾ ZOMBIE (+1 ❤️)!",
                subtitle: `${p.name} dùng Mèo Zombie gỡ bom hồi +1 Sinh Lực Chung & đặt Bom ngay vị trí #1 trên ĐỈNH!`,
                theme: "gold"
            };
            G.centerLog = `🧟🩸 <b>HUYẾT KHẾ ZOMBIE!</b> <b>${p.name}</b> gỡ bom bằng Mèo Zombie hồi <b>+1 Sinh Lực Chung</b>, và quả Mèo Nổ bị khóa ngay ở <b>vị trí #1 trên ĐỈNH</b>!`;
            if (endTurnAfterDefuse) {
                finishTurnStep();
            } else {
                syncState();
                const curP = getPlayerById(G.currentTurn);
                if (curP && curP.isBot) setTimeout(botTurnLogic, 2500);
            }
            return;
        }

        const nuclearNote = requiredDefuses >= 2 ? " (Tốn 2 lá Gỡ Bom cho Bom Hạt Nhân!)" : "";
        if (!p.isBot) {
            G.waitingInsert = {
                playerId: p.id, cardKey: bombKey, endTurnAfter: endTurnAfterDefuse,
                title: usedZombie ? `🧟 ĐÃ DÙNG MÈO ZOMBIE GỠ BOM${revivedText.toUpperCase()}!` : `🛡️ ĐÃ DÙNG ${CARD_INFO[mainUsedKey].vnName} GỠ BOM!`,
                desc: `Bạn muốn lén giấu lại quả Mèo Nổ này vào đâu trong chồng bài?${nuclearNote}`
            };
            G.centerLog = `💣 <b>${p.name}</b> trúng MÈO NỔ nhưng đã dùng <b>${consumedCards.map(k => CARD_INFO[k].vnName).join(" + ")}</b>${nuclearNote}${revivedText}!`;
            syncState();
            return;
        } else {
            if (G.matchStats && !p.isBoss) G.matchStats.lastBombTrapSetterId = p.id;
            chooseSmartBombInsertPosition(p, bombKey);
            G.centerLog = `💣 <b>${p.name}</b> trúng MÈO NỔ nhưng đã dùng <b>${consumedCards.map(k => CARD_INFO[k].vnName).join(" + ")}</b>${nuclearNote}${revivedText}!`;
            if (checkWinCondition()) return;
            if (endTurnAfterDefuse) {
                finishTurnStep();
            } else {
                syncState();
                const curP = getPlayerById(G.currentTurn);
                if (curP && curP.isBot) setTimeout(botTurnLogic, 2500);
            }
        }
    } else if (G.gameMode === "coop" && !p.isBoss) {
        const ally = G.players.find(x => !x.isBoss && x.alive && x.id !== p.id);
        const allyDefIndices = ally ? getDefuseCardIndices(ally.hand) : [];
        const remainingNeeded = requiredDefuses - myDefuseIndices.length;
        if (ally && allyDefIndices.length >= remainingNeeded && G.coop) {
            startEmergencyDefuseSave(p, ally, bombKey, endTurnAfterDefuse, remainingNeeded, myDefuseIndices.length);
        } else {
            applyCoopTeamLifePenalty(p, bombKey, endTurnAfterDefuse);
        }
        return;
    } else {
        if (p.isBot) p.chat = "Tạm biệt mọi người... Bùm! 💀";
        handlePlayerDeathCleanup(p);
        G.centerLog = `💥 BÙM! <b>${p.name}</b> trúng MÈO NỔ và đã bay màu!`;

        if (checkWinCondition()) return;

        if (p.id === G.currentTurn || endTurnAfterDefuse) {
            G.turnsToTake = 1; G.isBeenAttacked = false;
            syncState();
            setTimeout(advanceNextPlayer, 2600);
        } else {
            syncState();
            const curP = getPlayerById(G.currentTurn);
            if (curP && curP.isBot) setTimeout(botTurnLogic, 2600);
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

function finishTurnStep() {
    if (checkWinCondition()) return;
    const curP = getPlayerById(G.currentTurn);
    if (!curP || !curP.alive) {
        G.turnsToTake = 1;
        G.isBeenAttacked = false;
        advanceNextPlayer();
        return;
    }
    G.turnsToTake--;
    if (G.turnsToTake <= 0) {
        G.turnsToTake = 1;
        G.isBeenAttacked = false;

        // PHASE 4 HOOKS KHI KẾT THÚC LƯỢT CỦA ĐỒNG ĐỘI TRONG CO-OP
        if (G.gameMode === "coop" && G.coop && !curP.isBoss) {
            const allies = G.players.filter(x => !x.isBoss && x.alive).sort((a, b) => a.id - b.id);
            if (allies.length >= 2) {
                const p1 = allies[0];
                const p2 = allies[1];
                const diff = Math.abs(p1.hand.length - p2.hand.length);

                // MUT_5_SOUL_CHAINS: Xiềng Xích Sinh Tử (Lệch > 2 lá khi kết thúc lượt -> Sét đánh bay 1 lá của người nhiều bài hơn)
                if (typeof bossHasMutator === "function" && bossHasMutator("MUT_5_SOUL_CHAINS") && diff > 2) {
                    const richer = p1.hand.length > p2.hand.length ? p1 : p2;
                    const nonBombIdx = richer.hand.findIndex(k => k !== "BOMB" && k !== "DEVILCAT");
                    if (nonBombIdx !== -1) {
                        const lost = richer.hand.splice(nonBombIdx, 1)[0];
                        recordPlayedCardToDiscard(lost, 1);
                        if (G.matchStats) {
                            G.matchStats.teamMisplays = (G.matchStats.teamMisplays || 0) + 1;
                            if (richer.id === 1) G.matchStats.p2Misplays = (G.matchStats.p2Misplays || 0) + 1;
                            else G.matchStats.p1Misplays = (G.matchStats.p1Misplays || 0) + 1;
                        }
                        G.roguelikeFxTrigger = {
                            id: nextId(),
                            icon: "⛓️⚡",
                            title: "XIỀNG XÍCH SINH TỬ!",
                            subtitle: `Lệch bài > 2 lá! Sét hắc ám đánh bay 1 lá [${CARD_INFO[lost]?.vnName || lost}] của ${richer.name}!`,
                            theme: "mutator"
                        };
                        G.centerLog += `<br/>⛓️⚡ <b>XIỀNG XÍCH SINH TỬ!</b> Do lệch bài > 2 lá, sét hắc ám đánh bay lá <b>${CARD_INFO[lost]?.vnName || lost}</b> của <b>${richer.name}</b>!`;
                    }
                }
                // AUG_5_TEAM_CONVERGENCE: Thu Viện Đồng Đội (Tự động cân bằng 1 lá nếu lệch >= 3 lá)
                else if (typeof teamHasAugment === "function" && teamHasAugment("AUG_5_TEAM_CONVERGENCE") && diff >= 3) {
                    const richer = p1.hand.length > p2.hand.length ? p1 : p2;
                    const poorer = richer.id === p1.id ? p2 : p1;
                    const safeTransferIdx = richer.hand.findIndex(k => k !== "BOMB" && k !== "DEVILCAT");
                    if (safeTransferIdx !== -1) {
                        const moved = richer.hand.splice(safeTransferIdx, 1)[0];
                        poorer.hand.push(moved);
                        G.centerLog += `<br/>⚖️ <b>THU VIỆN ĐỒNG ĐỘI:</b> Tự động chuyển 1 lá bài từ <b>${richer.name}</b> sang cân bằng cho <b>${poorer.name}</b>!`;
                    }
                }
            }
        }

        advanceNextPlayer();
    } else {
        syncState();
        if (curP.isBot) setTimeout(botTurnLogic, 3000);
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

function advanceNextPlayer() {
    if (checkWinCondition()) return;
    const prevTurn = G.currentTurn;
    let nextId = getNextAlivePlayerId(G.currentTurn);
    G.currentTurn = nextId;

    if (G.gameMode === "coop" && G.coop) {
        if (G.coop.supportCooldown > 0) {
            G.coop.supportCooldown = Math.max(0, G.coop.supportCooldown - 1);
        }
        const allies = G.players.filter(x => !x.isBoss && x.alive).sort((a, b) => a.id - b.id);
        const firstAllyId = allies.length > 0 ? allies[0].id : 0;
        const boss = G.players.find(x => x.isBoss && x.alive);

        // PHASE 4 AUG_17_ELITE_FIVE_CATS: Đẩy lùi lượt của Boss trong 1 vòng
        if (nextId === 99 && G.coop.skipBossNextTurn) {
            G.coop.skipBossNextTurn = false;
            nextId = firstAllyId;
            G.currentTurn = firstAllyId;
            G.coop.p1LastCategoryInRound = null;
            G.coop.decoyProtectedIds = [];
            if (G.coop.noEscapeLockRounds > 0) G.coop.noEscapeLockRounds--;
            if (G.matchStats) G.matchStats.roundsPlayed = (G.matchStats.roundsPlayed || 1) + 1;
            G.centerLog = `🌟🐾 <b>NGŨ MÈO TINH ANH:</b> Lượt của Boss bị đẩy lùi hoàn toàn — Chuyển thẳng sang vòng mới của Phe Ta!`;
        } else if (prevTurn === 99 && nextId !== 99 && G.coop.bossHp > 0 && boss) {
            triggerBossEndOfRoundPassives(boss);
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
        } else if (nextId === firstAllyId) {
            G.coop.p1Reinforce = false;
            G.coop.p2Reinforce = false;
            if (G.coop.pendingHumanPenaltyTurns > 0) {
                G.turnsToTake = Math.max(1, G.turnsToTake) + G.coop.pendingHumanPenaltyTurns;
                G.isBeenAttacked = true;
                G.coop.pendingHumanPenaltyTurns = 0;
            }
        }

        // PHASE 4 AUG_6_EMERGENCY_PREP: Chuẩn Bị Khẩn Cấp (Phải gánh >= 3 lượt rút liên tiếp -> Tự động thu hồi 1 lá từ Khay Bài Đã Đánh)
        const activePlayer = getPlayerById(G.currentTurn);
        if (activePlayer && !activePlayer.isBoss && G.turnsToTake >= 3 && G.discardPile && G.discardPile.length > 0 &&
            typeof playerHasAugment === "function" && playerHasAugment(activePlayer.id, "AUG_6_EMERGENCY_PREP")) {
            const recIdx = Math.floor(Math.random() * G.discardPile.length);
            const salvaged = G.discardPile.splice(recIdx, 1)[0];
            activePlayer.hand.push(salvaged);
            G.lastPlayedCard = G.discardPile.length > 0 ? G.discardPile[G.discardPile.length - 1] : null;
            G.centerLog += `<br/>🧰 <b>CHUẨN BỊ KHẨN CẤP:</b> Do phải rút ${G.turnsToTake} lượt, <b>${activePlayer.name}</b> tự động thu hồi lá <b>${CARD_INFO[salvaged]?.vnName || salvaged}</b> từ Khay Đã Đánh!`;
        }

        checkCoopSuddenDeathResupply();
    }

    syncState();
    const curP = getPlayerById(G.currentTurn);
    if (curP && curP.isBot && !G.waitingTeamArmory && !G.waitingAugmentChoice) {
        setTimeout(botTurnLogic, 3000);
    }
}

// ==================== PHÒNG THÍ NGHIỆM GOD-MODE (SANDBOX CONTROLLER) ====================
const SANDBOX_VFX_PRESETS = [
    { label: "💣 Nổ Bom (NUKE)", actionType: "NUKE", cardKey: "BOMB" },
    { label: "🛑 Chặn (NOPE)", actionType: "NOPE", cardKey: "NOPE" },
    { label: "⚡ Tấn Công (SLASH)", actionType: "ATTACK", cardKey: "ATTACK" },
    { label: "🚀 Siêu Bỏ Lượt", actionType: "SUPER_SKIP", cardKey: "SUPER_SKIP" },
    { label: "🔮 Soi Tương Lai", actionType: "SEE_5X", cardKey: "SEE_5X" },
    { label: "🔀 Xào Bài (TORNADO)", actionType: "SHUFFLE", cardKey: "SHUFFLE" },
    { label: "🔄 Đảo Chiều", actionType: "REVERSE", cardKey: "REVERSE" },
    { label: "🐾 Cướp Bài (HEIST)", actionType: "FAVOR", cardKey: "FAVOR" },
    { label: "🎯 Đánh Dấu (MARK)", actionType: "MARK", cardKey: "MARK" },
    { label: "🍑 Mù Bài (BLIND)", actionType: "CURSE_CAT_BUTT", cardKey: "CURSE_CAT_BUTT" },
    { label: "👑 Tháp Quyền Lực", actionType: "TOWER_OF_POWER", cardKey: "TOWER_OF_POWER" },
    { label: "🐶 Mèo Sủa (WOOF!)", actionType: "BARKING_KITTEN", cardKey: "BARKING_KITTEN" },
    { label: "☄️ Ngày Tận Thế", actionType: "ARMAGEDDON", cardKey: "ARMAGEDDON" },
    { label: "💥 Rung Màn Hình", actionType: "__SCREEN_BOOM__", cardKey: "BOMB" }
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