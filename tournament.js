// MÈO NỔ — 50–200 Player Multi-Table Tournament Client Module
// Clean vanilla JS integrating with server.ts TournamentCoordinator & game.js Arena UI.

(function () {
    'use strict';

    const STORAGE_KEY = 'meono_last_tournament_v1';
    const SECRET_PREFIX = 'meono_t_secret_';

    const state = {
        active: false,
        connected: false,
        code: '',
        sessionSecret: '',
        snapshot: null,
        tableState: null,
        ws: null,
        pingTimer: null,
        reconnectTimer: null,
        explicitClosed: false,
        inWarmupMatch: false,
        clickBuffer: 0,
        clickFlushTimer: null,
        lastEmojiSentAt: 0,
        specChatMessages: [],
        specChatOpen: false,
        specUnread: 0,
        bxhDrawerOpen: false,
        orgDrawerOpen: false,
        tablesDrawerOpen: false,
        betsDrawerOpen: false,
        lobbySetupTab: 'rules',
        deckSearchQuery: '',
        assignSelectedToken: '',
        assignSearchQuery: '',
        assignDragToken: '',
        lastHudSig: '',
        betMarket: 'CHAMPION',
        betTargetToken: '',
        betSecondaryToken: '',
        betChoice: 'OVER',
        betAmount: 100,
        podiumRevealStep: 0,
        podiumTimers: [],
        podiumFireworksLoop: null,
        podiumCeremonyKey: '',
        lastBannerIdShown: 0,
        hudTicker: null,
        toastTimer: null,
        lastCountdownKey: '',
        finalsVictoryMusicTriggeredKey: '',
    };

    function escapeHtml(raw) {
        return String(raw ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getMyToken() {
        if (typeof myClientToken === 'string' && myClientToken.length >= 12) return myClientToken;
        let tok = localStorage.getItem('meono_client_token_v1');
        if (!tok || tok.length < 12) {
            tok = 't_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
            try { localStorage.setItem('meono_client_token_v1', tok); } catch (_) {}
        }
        return tok;
    }

    function getProfile() {
        const nameEl = document.getElementById('player-name-input');
        const avatarEl = document.getElementById('my-avatar-preview');
        const name = (typeof myProfile !== 'undefined' && myProfile?.name)
            ? myProfile.name
            : (nameEl?.value || 'Bài Thủ');
        const avatar = (typeof myProfile !== 'undefined' && myProfile?.avatar)
            ? myProfile.avatar
            : (avatarEl?.textContent || '😺');
        return { name: String(name).trim() || 'Bài Thủ', avatar: String(avatar).trim() || '😺' };
    }

    function saveSession(code, secret) {
        try {
            const key = String(code || '').trim().toUpperCase();
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ code: String(code || '').trim(), savedAt: Date.now() }));
            if (secret && key) localStorage.setItem(SECRET_PREFIX + key, secret);
        } catch (_) {}
    }

    function getStoredSecret(code) {
        try {
            const key = String(code || '').trim().toUpperCase();
            return (key ? localStorage.getItem(SECRET_PREFIX + key) : '') || '';
        } catch (_) { return ''; }
    }

    function clearSession(code) {
        try {
            localStorage.removeItem(STORAGE_KEY);
            const key = String(code || '').trim().toUpperCase();
            if (key) localStorage.removeItem(SECRET_PREFIX + key);
        } catch (_) {}
    }

    function sendWs(payload) {
        if (state.ws && state.ws.readyState === WebSocket.OPEN) {
            state.ws.send(JSON.stringify(payload));
            return true;
        }
        return false;
    }

    function showToast(msg, isError = false) {
        let el = document.getElementById('tournament-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'tournament-toast';
            el.className = 'fixed top-4 left-1/2 -translate-x-1/2 z-[260] pointer-events-none transition-all';
            document.body.appendChild(el);
        }
        el.innerHTML = `<div class="flat-card-2d px-4 py-2 text-xs sm:text-sm font-extrabold ${isError ? 'bg-[#ffe2dc] text-[#9e2514]' : 'bg-[#fff2be] text-[#1b140f]'} shadow-[0_6px_0_#1b140f]">${escapeHtml(msg)}</div>`;
        el.classList.remove('hidden');
        if (state.toastTimer) clearTimeout(state.toastTimer);
        state.toastTimer = setTimeout(() => el.classList.add('hidden'), 3600);
    }

    function spawnLobbyFloatingEmoji(emoji, senderName) {
        const container = document.getElementById('tournament-root') || document.body;
        const existing = container.querySelectorAll('.t-float-emoji');
        if (existing.length >= 8) existing[0].remove();
        const node = document.createElement('div');
        node.className = 't-float-emoji fixed bottom-24 z-[240] pointer-events-none flex flex-col items-center animate-bounce';
        node.style.left = `${18 + Math.random() * 64}%`;
        node.innerHTML = `<span class="text-4xl drop-shadow-md">${escapeHtml(emoji)}</span><span class="text-[11px] font-extrabold bg-[#1b140f] text-[#ffd266] px-2 py-0.5 rounded-md border border-[#ffd266]/40">${escapeHtml(senderName)}</span>`;
        container.appendChild(node);
        setTimeout(() => node.remove(), 2100);
    }

    function ensureRootMount() {
        let root = document.getElementById('tournament-root');
        if (!root) {
            root = document.createElement('div');
            root.id = 'tournament-root';
            document.body.appendChild(root);
        }
        return root;
    }

    function clearPodiumTimers() {
        if (Array.isArray(state.podiumTimers) && state.podiumTimers.length > 0) {
            state.podiumTimers.forEach((t) => clearTimeout(t));
            state.podiumTimers = [];
        }
        if (state.podiumFireworksLoop) {
            clearInterval(state.podiumFireworksLoop);
            state.podiumFireworksLoop = null;
        }
    }

    function closeSocket(explicitLeave = false) {
        state.explicitClosed = true;
        if (state.pingTimer) { clearInterval(state.pingTimer); state.pingTimer = null; }
        if (state.reconnectTimer) { clearTimeout(state.reconnectTimer); state.reconnectTimer = null; }
        if (state.hudTicker) { clearInterval(state.hudTicker); state.hudTicker = null; }
        if (state.clickFlushTimer) { clearTimeout(state.clickFlushTimer); state.clickFlushTimer = null; }
        clearPodiumTimers();
        if (state.ws) {
            const ws = state.ws;
            state.ws = null;
            try {
                if (explicitLeave && ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({ type: 'TOURNAMENT_LEAVE' }));
                }
                ws.onclose = null;
                ws.onmessage = null;
                ws.onerror = null;
                ws.close(1000, 'Tournament closed');
            } catch (_) {}
        }
        if (typeof VoiceChat !== 'undefined') {
            if (explicitLeave) {
                VoiceChat.leave(true);
            } else {
                VoiceChat.bindTransport('tournament', null, false);
            }
        }
        state.connected = false;
    }

    function openTournamentSocket(onOpenPayload) {
        closeSocket(false);
        state.explicitClosed = false;
        const proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
        const ws = new WebSocket(`${proto}${location.host}/ws`);
        state.ws = ws;

        ws.onopen = () => {
            if (state.ws !== ws || state.explicitClosed) return;
            state.connected = true;
            ws.send(JSON.stringify(onOpenPayload));
            if (state.pingTimer) clearInterval(state.pingTimer);
            state.pingTimer = setInterval(() => {
                if (state.ws === ws && ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({ type: 'PING', t: Date.now() }));
                }
            }, 12000);
        };

        ws.onmessage = (ev) => {
            if (state.ws !== ws) return;
            let msg;
            try { msg = JSON.parse(ev.data); } catch (_) { return; }
            if (!msg || typeof msg !== 'object') return;
            if (msg.type === 'PONG') return;
            if (typeof VoiceChat !== 'undefined' && VoiceChat.handleWsMessage(msg)) return;

            if (msg.type === 'TOURNAMENT_ERROR') {
                showToast(msg.message || 'Có lỗi xảy ra!', true);
                if (!state.snapshot) {
                    state.active = false;
                    renderAll();
                }
                return;
            }

            if (msg.type === 'TOURNAMENT_WELCOME') {
                state.active = true;
                state.code = msg.code || '';
                if (msg.sessionSecret) {
                    state.sessionSecret = msg.sessionSecret;
                    saveSession(state.code, msg.sessionSecret);
                }
                state.snapshot = msg.tournament;
                if (state.snapshot?.phase === 'FINALS_PLAY') {
                    state.betsDrawerOpen = true;
                }
                ensureHudTicker();
                renderAll();
                return;
            }

            if (msg.type === 'TOURNAMENT_STATE') {
                const prevPhase = state.snapshot?.phase;
                state.snapshot = msg.tournament;
                if (state.snapshot?.phase === 'FINALS_PLAY' && prevPhase !== 'FINALS_PLAY') {
                    // Auto-open Pick'Ems summary board when Finals begins
                    state.betsDrawerOpen = true;
                }
                if (state.snapshot?.phase === 'LOBBY') {
                    state.finalsVictoryMusicTriggeredKey = '';
                }
                if (state.snapshot?.phase === 'PODIUM') {
                    const res = state.snapshot.podiumResult;
                    const cKey = `${state.snapshot.code}:${res?.podium?.[0]?.token || ''}:${res?.finalsTurns || 0}`;
                    if (prevPhase !== 'PODIUM' || state.podiumCeremonyKey !== cKey) {
                        const cameFromFinals = prevPhase === 'FINALS_PLAY';
                        startPodiumCeremony(cKey, cameFromFinals);
                    }
                } else if (prevPhase === 'PODIUM') {
                    clearPodiumTimers();
                    if (typeof SoundFX !== 'undefined' && typeof SoundFX.stopSpecialVictoryMusicAndResumeNormal === 'function') {
                        SoundFX.stopSpecialVictoryMusicAndResumeNormal();
                    }
                    state.podiumRevealStep = 0;
                    state.podiumCeremonyKey = '';
                }
                if (state.snapshot && !['GROUP_PLAY', 'FINALS_PLAY'].includes(state.snapshot.phase)) {
                    // When transitioning from FINALS_PLAY -> PODIUM, keep #pixi-arena visible during the 2s pause + 5s fade-to-black
                    const keepArenaForFadeToBlack = state.snapshot.phase === 'PODIUM' && state.podiumRevealStep < 0;
                    if (!keepArenaForFadeToBlack && !state.inWarmupMatch && typeof setArenaVisible === 'function') {
                        setArenaVisible(false);
                    }
                    if (!state.inWarmupMatch && typeof VoiceChat !== 'undefined') {
                        VoiceChat.leave(true);
                    }
                    if (!keepArenaForFadeToBlack) {
                        state.tableState = null;
                    }
                    state.tablesDrawerOpen = false;
                    state.bxhDrawerOpen = false;
                    state.orgDrawerOpen = false;
                    state.betsDrawerOpen = false;
                    state.specChatOpen = false;
                    state.lastHudSig = '';
                }
                renderAll();
                return;
            }

            if (msg.type === 'TOURNAMENT_TABLES_UPDATE') {
                if (state.snapshot && Array.isArray(msg.tablesSummary)) {
                    state.snapshot.tablesSummary = msg.tablesSummary;
                    renderHudOnly();
                }
                return;
            }

            if (msg.type === 'TOURNAMENT_COUNTDOWN') {
                if (state.inWarmupMatch) {
                    state.inWarmupMatch = false;
                    if (typeof window.abortWarmupToTournament === 'function') {
                        window.abortWarmupToTournament();
                    }
                }
                if (state.snapshot) {
                    state.snapshot.phase = 'COUNTDOWN';
                    state.snapshot.countdownEndsAt = msg.endsAt;
                    state.snapshot.countdownTargetPhase = msg.targetPhase;
                    state.snapshot.currentRound = msg.round ?? state.snapshot.currentRound;
                }
                ensureHudTicker();
                renderAll();
                return;
            }

            if (msg.type === 'TOURNAMENT_LOBBY_EMOJI') {
                spawnLobbyFloatingEmoji(msg.emoji, msg.senderName || 'Bài thủ');
                return;
            }

            if (msg.type === 'TOURNAMENT_BROADCAST') {
                showToast(`📢 ${msg.text}`, false);
                return;
            }

            if (msg.type === 'TOURNAMENT_SPEC_CHAT') {
                state.specChatMessages.push({
                    senderName: msg.senderName || 'Khán giả',
                    senderAvatar: msg.senderAvatar || '👁️',
                    text: msg.text || '',
                    ts: msg.ts || Date.now(),
                });
                if (state.specChatMessages.length > 80) state.specChatMessages.shift();
                if (!state.specChatOpen) state.specUnread += 1;
                renderHudOnly();
                return;
            }

            if (msg.type === 'STATE' && msg.state) {
                const prevTableId = state.tableState?.tournamentTable?.tableId ? String(state.tableState.tournamentTable.tableId) : '';
                state.tableState = msg.state;
                const nextTableId = msg.state?.tournamentTable?.tableId ? String(msg.state.tournamentTable.tableId) : '';
                if (state.inWarmupMatch) {
                    state.inWarmupMatch = false;
                    if (typeof window.abortWarmupToTournament === 'function') {
                        window.abortWarmupToTournament();
                    }
                }
                if (typeof setArenaVisible === 'function') setArenaVisible(true);
                if (typeof handleServerState === 'function') {
                    handleServerState({ type: 'STATE', state: msg.state, alert: msg.alert || null });
                }
                // If Finals match just ended with a winner, immediately stop BGM after 2s pause and fade in "Đường đến ngày vinh quang"
                if (msg.state?.tournamentTable?.isFinals && msg.state?.winner) {
                    const winKey = `${state.code || ''}:${msg.state.winner.name || 'champion'}`;
                    if (state.finalsVictoryMusicTriggeredKey !== winKey) {
                        state.finalsVictoryMusicTriggeredKey = winKey;
                        setTimeout(() => {
                            if (typeof SoundFX !== 'undefined' && typeof SoundFX.playFinalsVictoryTransition === 'function') {
                                SoundFX.playFinalsVictoryTransition(5000);
                            }
                        }, 2000);
                    }
                }
                if (typeof VoiceChat !== 'undefined') {
                    VoiceChat.bindTransport('tournament', sendWs, true);
                    if (prevTableId !== nextTableId) {
                        VoiceChat.refreshJoin();
                    }
                    VoiceChat.syncDom();
                }
                if (typeof updateTournamentMenuVisibility === 'function') {
                    updateTournamentMenuVisibility();
                }
                const stageEl = document.getElementById('t-overlay-stage');
                if (stageEl && stageEl.innerHTML !== '') stageEl.innerHTML = '';
                ensureHudTicker();
                renderHudOnly();
                return;
            }

            if (msg.type === 'RELAY' && msg.payload) {
                if (msg.payload.type === 'EMOJI' && typeof spawnFloatingEmoji === 'function') {
                    spawnFloatingEmoji(msg.payload.emoji, msg.payload.senderName || 'Khán giả');
                } else if (msg.payload.type === 'CHAT' && typeof handleIncomingTableChat === 'function') {
                    handleIncomingTableChat(msg.payload);
                }
            }
        };

        ws.onclose = () => {
            if (state.ws !== ws) return;
            state.ws = null;
            state.connected = false;
            if (!state.explicitClosed && state.active && state.code) {
                state.reconnectTimer = setTimeout(() => {
                    const prof = getProfile();
                    openTournamentSocket({
                        type: 'TOURNAMENT_JOIN',
                        code: state.code,
                        token: getMyToken(),
                        sessionSecret: state.sessionSecret || getStoredSecret(state.code),
                        name: prof.name,
                        avatar: prof.avatar,
                    });
                }, 900);
            }
        };
    }

    function ensureHudTicker() {
        if (state.hudTicker) return;
        state.hudTicker = setInterval(() => {
            if (!state.active || !state.snapshot) return;
            const phase = state.snapshot.phase;
            if (phase === 'COUNTDOWN') {
                renderCountdownOverlay();
            } else if (phase === 'ROUND_SUMMARY' && state.snapshot.wildcardVote) {
                const remMs = Math.max(0, state.snapshot.wildcardVote.endsAt - Date.now());
                const sec = Math.ceil(remMs / 1000);
                const el = document.getElementById('t-wildcard-timer');
                if (el) {
                    const mins = Math.floor(sec / 60);
                    const secs = sec % 60;
                    el.innerText = `${mins}:${secs < 10 ? '0' : ''}${secs} (${sec}s)`;
                }
                const bar = document.getElementById('t-wildcard-progress');
                if (bar) {
                    const pct = Math.max(0, Math.min(100, (remMs / 60000) * 100));
                    bar.style.width = `${pct}%`;
                }
            }
        }, 250);
    }

    function firePodiumFireworks(tier) {
        if (typeof confetti !== 'function') return;
        try {
            if (tier === 3) {
                confetti({ particleCount: 55, angle: 62, spread: 58, origin: { x: 0.16, y: 0.7 }, colors: ['#fb923c', '#fed7aa', '#fef08a'] });
                confetti({ particleCount: 55, angle: 118, spread: 58, origin: { x: 0.84, y: 0.7 }, colors: ['#fb923c', '#fed7aa', '#fef08a'] });
            } else if (tier === 2) {
                confetti({ particleCount: 75, angle: 60, spread: 68, origin: { x: 0.14, y: 0.64 }, colors: ['#bae6fd', '#e0f2fe', '#ffffff', '#ffd266'] });
                confetti({ particleCount: 75, angle: 120, spread: 68, origin: { x: 0.86, y: 0.64 }, colors: ['#bae6fd', '#e0f2fe', '#ffffff', '#ffd266'] });
            } else if (tier === 1) {
                confetti({ particleCount: 130, spread: 95, origin: { x: 0.5, y: 0.52 }, colors: ['#facc15', '#fef08a', '#d14031', '#ffffff'] });
                const tA = setTimeout(() => {
                    try {
                        confetti({ particleCount: 75, angle: 65, spread: 65, origin: { x: 0.12, y: 0.58 }, colors: ['#facc15', '#d14031', '#ffffff'] });
                        confetti({ particleCount: 75, angle: 115, spread: 65, origin: { x: 0.88, y: 0.58 }, colors: ['#facc15', '#d14031', '#ffffff'] });
                    } catch (_) {}
                }, 280);
                const tB = setTimeout(() => {
                    try {
                        confetti({ particleCount: 90, spread: 110, origin: { x: 0.5, y: 0.4 }, colors: ['#fef08a', '#ffd266', '#fb7185', '#38bdf8'] });
                    } catch (_) {}
                }, 620);
                state.podiumTimers.push(tA, tB);
            } else if (tier === 'loop') {
                const side = Math.random() < 0.5;
                confetti({
                    particleCount: 42,
                    angle: side ? 62 : 118,
                    spread: 64,
                    origin: { x: side ? 0.12 + Math.random() * 0.15 : 0.73 + Math.random() * 0.15, y: 0.55 + Math.random() * 0.2 },
                    colors: ['#facc15', '#fef08a', '#d14031', '#38bdf8', '#4ade80', '#ffffff'],
                });
                const tMid = setTimeout(() => {
                    try {
                        confetti({
                            particleCount: 48,
                            spread: 85,
                            origin: { x: 0.25 + Math.random() * 0.5, y: 0.32 + Math.random() * 0.22 },
                            colors: ['#ffd266', '#fb7185', '#fef08a', '#38bdf8', '#ffffff'],
                        });
                    } catch (_) {}
                }, 420);
                state.podiumTimers.push(tMid);
            }
        } catch (_) {}
    }

    function startPodiumFireworksLoop() {
        if (state.podiumFireworksLoop) {
            clearInterval(state.podiumFireworksLoop);
            state.podiumFireworksLoop = null;
        }
        firePodiumFireworks('loop');
        state.podiumFireworksLoop = setInterval(() => {
            if (!state.active || state.snapshot?.phase !== 'PODIUM' || state.podiumRevealStep < 1) return;
            firePodiumFireworks('loop');
        }, 1900);
    }

    function applyPodiumStep(step) {
        state.podiumRevealStep = step;
        const stage = document.getElementById('t-podium-stage');
        if (stage) {
            stage.setAttribute('data-step', String(step));
        } else {
            renderOverlayStage();
        }
    }

    function startPodiumCeremony(ceremonyKey, cameFromFinals = true) {
        clearPodiumTimers();
        state.podiumCeremonyKey = ceremonyKey || String(Date.now());

        const scheduleStep = (delayMs, step, fireworkTier, popPitch, onRun) => {
            const id = setTimeout(() => {
                if (!state.active || state.snapshot?.phase !== 'PODIUM') return;
                if (typeof onRun === 'function') onRun();
                applyPodiumStep(step);
                if (fireworkTier) firePodiumFireworks(fireworkTier);
                if (popPitch && typeof SoundFX !== 'undefined' && typeof SoundFX.balatroPop === 'function') {
                    try { SoundFX.balatroPop(popPitch); } catch (_) {}
                }
            }, delayMs);
            state.podiumTimers.push(id);
        };

        if (cameFromFinals) {
            // 0s - 2s: Pause 2 seconds on the Finals table arena after the final turn
            state.podiumRevealStep = -2;
            // 2s - 7s: Fade to black over 5 seconds + fade current BGM to 0 & fade in "Đường Đến Ngày Vinh Quang - Bức Tường"
            scheduleStep(2000, -1, 0, 0, () => {
                const p1Name = state.snapshot?.podiumResult?.podium?.[0]?.name || 'champion';
                const winKey = `${state.code || ''}:${p1Name}`;
                if (state.finalsVictoryMusicTriggeredKey !== winKey) {
                    state.finalsVictoryMusicTriggeredKey = winKey;
                    if (typeof SoundFX !== 'undefined' && typeof SoundFX.playFinalsVictoryTransition === 'function') {
                        SoundFX.playFinalsVictoryTransition(5000);
                    }
                }
            });
            // 7s - 12s: Screen is now 100% black -> hide arena behind blackout and hold 5 seconds while the anthem swells
            scheduleStep(7000, 0, 0, 0, () => {
                if (!state.inWarmupMatch && typeof setArenaVisible === 'function') {
                    setArenaVisible(false);
                }
                state.tableState = null;
                renderHudOnly();
            });
            // 12s: Slowly fade in Podium UI, begin continuous looping fireworks, and reveal 3rd place
            scheduleStep(12000, 1, 3, 2, () => {
                startPodiumFireworksLoop();
            });
            // 14.2s: Reveal 2nd place
            scheduleStep(14200, 2, 2, 4);
            // 16.5s: Reveal 1st place Champion + animated Crown descending onto Champion's head
            scheduleStep(16500, 3, 1, 6, () => {
                if (typeof SoundFX !== 'undefined' && typeof SoundFX.crystalChime === 'function') {
                    try { SoundFX.crystalChime(); } catch (_) {}
                }
            });
            // 18.8s: Reveal side awards & summary actions
            scheduleStep(18800, 4, 0, 0);
        } else {
            // Joined or refreshed while already in PODIUM
            state.podiumRevealStep = 0;
            if (typeof SoundFX !== 'undefined' && typeof SoundFX.playFinalsVictoryTransition === 'function') {
                SoundFX.playFinalsVictoryTransition(1800);
            }
            scheduleStep(600, 1, 3, 2, () => {
                startPodiumFireworksLoop();
            });
            scheduleStep(1800, 2, 2, 4);
            scheduleStep(3200, 3, 1, 6);
            scheduleStep(4500, 4, 0, 0);
        }
    }

    // ==================== LOBBY ENTRY INJECTION ====================
    function renderLobbyEntryCard() {
        const mount = document.getElementById('tournament-lobby-entry');
        if (!mount) return;
        mount.innerHTML = `
            <div class="flat-subpanel-2d p-3.5 flex flex-col gap-2.5 border-[#d14031]/50">
                <div class="flex items-center justify-between gap-2">
                    <div class="font-display text-sm sm:text-base font-extrabold text-[#1b140f] flex items-center gap-1.5">
                        <span>🏆</span><span>Chế độ Giải Đấu</span>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <input id="t-create-code-input" type="text" autocomplete="off" spellcheck="false" placeholder="Mã giải tùy chọn..."
                           class="sketch-input flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm font-mono font-extrabold text-center">
                    <button type="button" onclick="TournamentClient.createTournament()" class="btn-2d btn-2d-crimson px-3.5 py-2 text-xs sm:text-sm font-extrabold shrink-0 whitespace-nowrap">
                        👑 Tạo Giải Mới
                    </button>
                </div>
                <div class="flex items-center gap-2">
                    <input id="t-join-code-input" type="text" autocomplete="off" spellcheck="false" placeholder="Nhập mã giải..."
                           class="sketch-input flex-1 min-w-0 px-3 py-2 text-sm font-mono font-extrabold text-center tracking-wider">
                    <button type="button" onclick="TournamentClient.joinTournament()" class="btn-2d btn-2d-gold px-4 py-2 text-sm font-extrabold shrink-0 whitespace-nowrap">
                        Vào Giải
                    </button>
                </div>
            </div>
        `;
    }

    async function checkSavedTournamentSession() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (!parsed?.code || Date.now() - (parsed.savedAt || 0) > 2 * 60 * 60 * 1000) {
                clearSession(parsed?.code);
                return;
            }
            const resp = await fetch(`/api/tournament/${encodeURIComponent(parsed.code)}/status?token=${encodeURIComponent(getMyToken())}`);
            if (!resp.ok) return;
            const info = await resp.json();
            if (info?.exists && info.canRejoin) {
                const mount = document.getElementById('tournament-lobby-entry');
                if (mount && !document.getElementById('t-rejoin-banner')) {
                    const div = document.createElement('div');
                    div.id = 't-rejoin-banner';
                    div.className = 'mt-2 flat-card-2d px-3 py-2 flex items-center justify-between gap-2 bg-[#fff2be]';
                    div.innerHTML = `
                        <span class="text-xs font-extrabold text-[#1b140f]">🏆 Giải ${escapeHtml(info.code)} đang mở (${escapeHtml(info.phase)})</span>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" onclick="TournamentClient.joinTournament('${escapeHtml(info.code)}')" class="btn-2d btn-2d-green px-2.5 py-1 text-xs">▶ Vào lại</button>
                            <button type="button" onclick="TournamentClient.dismissRejoin('${escapeHtml(info.code)}')" class="btn-2d btn-2d-cream px-2 py-1 text-xs">✕</button>
                        </div>
                    `;
                    mount.appendChild(div);
                }
            } else {
                clearSession(parsed.code);
            }
        } catch (_) {}
    }

    // ==================== RENDER OVERLAY STAGES ====================
    function renderAll() {
        renderOverlayStage();
        renderHudOnly();
    }

    function renderOverlayStage() {
        const root = ensureRootMount();
        let stage = document.getElementById('t-overlay-stage');
        if (!stage) {
            stage = document.createElement('div');
            stage.id = 't-overlay-stage';
            root.appendChild(stage);
        }

        if (!state.active || !state.snapshot) {
            stage.innerHTML = '';
            return;
        }

        if (state.inWarmupMatch) {
            stage.innerHTML = `
                <div class="fixed bottom-4 left-4 z-[96] flat-card-2d px-3.5 py-2 flex items-center gap-2.5 bg-[#fff2be]">
                    <span class="text-xs sm:text-sm font-extrabold text-[#1b140f]">⚡ Đang đấu tập chờ giải <b>#${escapeHtml(state.code)}</b> (${state.snapshot.totalContestants} thí sinh)</span>
                    <button type="button" onclick="TournamentClient.exitWarmupBackToLobby()" class="btn-2d btn-2d-crimson px-3 py-1 text-xs whitespace-nowrap">⬅ Về sảnh giải</button>
                </div>
            `;
            return;
        }

        const snap = state.snapshot;
        const phase = snap.phase;

        if (phase === 'COUNTDOWN') {
            renderCountdownOverlay();
            return;
        }
        if (phase === 'GROUP_PLAY' || phase === 'FINALS_PLAY') {
            stage.innerHTML = '';
            return;
        }
        if (phase === 'LOBBY') {
            const activeEl = document.activeElement;
            const activeId = activeEl && activeEl.id ? activeEl.id : '';
            const selStart = (activeEl && typeof activeEl.selectionStart === 'number') ? activeEl.selectionStart : null;
            const selEnd = (activeEl && typeof activeEl.selectionEnd === 'number') ? activeEl.selectionEnd : null;
            const prevLobbyScroll = document.getElementById('t-lobby-scroll-wrap')?.scrollTop || 0;
            const prevDeckScroll = document.getElementById('t-deck-card-grid')?.scrollTop || 0;
            const prevRosterScroll = document.getElementById('t-lobby-roster-scroll')?.scrollTop || 0;
            const prevAssignScroll = document.getElementById('t-assign-tables-scroll')?.scrollTop || 0;

            stage.innerHTML = renderTournamentLobbyHtml(snap);

            const lobbyWrap = document.getElementById('t-lobby-scroll-wrap');
            if (lobbyWrap && prevLobbyScroll > 0) lobbyWrap.scrollTop = prevLobbyScroll;
            const deckGrid = document.getElementById('t-deck-card-grid');
            if (deckGrid && prevDeckScroll > 0) deckGrid.scrollTop = prevDeckScroll;
            const rosterWrap = document.getElementById('t-lobby-roster-scroll');
            if (rosterWrap && prevRosterScroll > 0) rosterWrap.scrollTop = prevRosterScroll;
            const assignWrap = document.getElementById('t-assign-tables-scroll');
            if (assignWrap && prevAssignScroll > 0) assignWrap.scrollTop = prevAssignScroll;
            if (activeId) {
                const restored = document.getElementById(activeId);
                if (restored && typeof restored.focus === 'function') {
                    try {
                        restored.focus({ preventScroll: true });
                        if (selStart !== null && typeof restored.setSelectionRange === 'function') {
                            restored.setSelectionRange(selStart, selEnd ?? selStart);
                        }
                    } catch (_) {}
                }
            }
            return;
        }
        if (phase === 'ROUND_SUMMARY') {
            stage.innerHTML = renderRoundSummaryHtml(snap);
            return;
        }
        if (phase === 'FINALS_BETTING') {
            stage.innerHTML = renderFinalsBettingHtml(snap);
            return;
        }
        if (phase === 'PODIUM') {
            const res = snap.podiumResult;
            const cKey = `${snap.code}:${res?.podium?.[0]?.token || ''}:${res?.finalsTurns || 0}`;
            const existingPodium = stage.querySelector('#t-podium-stage');
            if (existingPodium && existingPodium.getAttribute('data-ceremony-key') === cKey) {
                existingPodium.setAttribute('data-step', String(state.podiumRevealStep ?? 0));
                return;
            }
            stage.innerHTML = renderPodiumHtml(snap, cKey);
            return;
        }
        stage.innerHTML = '';
    }

    function renderCountdownOverlay() {
        const stage = document.getElementById('t-overlay-stage');
        const snap = state.snapshot;
        if (!stage || !snap) return;
        const remainMs = Math.max(0, (snap.countdownEndsAt || Date.now()) - Date.now());
        const num = remainMs > 2200 ? '3' : (remainMs > 1200 ? '2' : (remainMs > 300 ? '1' : 'BẮT ĐẦU!'));
        const isStartText = num === 'BẮT ĐẦU!';
        const subtitle = snap.countdownTargetPhase === 'FINALS_PLAY'
            ? '👑 TRẬN CHUNG KẾT ĐỈNH CAO SẮP KHAI MẠC!'
            : `🔥 VÒNG BẢNG ${snap.currentRound}/${snap.settings.totalGroupRounds} — ĐANG CHIA BÀN ĐẤU!`;
        if (num !== state.lastCountdownKey) {
            state.lastCountdownKey = num;
            if (typeof SoundFX !== 'undefined' && typeof SoundFX.balatroPop === 'function') {
                try { SoundFX.balatroPop(isStartText ? 6 : 3); } catch (_) {}
            }
        }
        stage.innerHTML = `
            <div class="fixed inset-0 z-[220] bg-[#120b07]/90 flex flex-col items-center justify-center p-4 text-center">
                <div class="flat-modal-2d max-w-md w-full p-8 flex flex-col items-center gap-4">
                    <div class="font-display text-sm sm:text-base font-extrabold text-[#c93e31]">${escapeHtml(subtitle)}</div>
                    <div class="font-display ${isStartText ? 'text-5xl sm:text-6xl whitespace-nowrap' : 'text-7xl sm:text-8xl'} font-extrabold text-[#d14031] tabular-nums drop-shadow-[0_4px_0_#1b140f]">${num}</div>
                </div>
            </div>
        `;
    }

    function getNormalizedTournamentDeckConfig(snap) {
        const raw = snap?.settings?.deckConfig || {};
        const mode = (raw.deckSizeMode === 'compact' || raw.deckSizeMode === 'custom') ? raw.deckSizeMode : 'full';
        const customDeckCount = Math.max(20, Math.min(2000, parseInt(raw.customDeckCount, 10) || 80));
        const expRaw = raw.expansions || {};
        const expansions = {
            imp: expRaw.imp !== undefined ? Boolean(expRaw.imp) : true,
            str: expRaw.str !== undefined ? Boolean(expRaw.str) : true,
            bar: expRaw.bar !== undefined ? Boolean(expRaw.bar) : true,
            bonus: expRaw.bonus !== undefined ? Boolean(expRaw.bonus) : true,
        };
        const customCardCounts = (raw.customCardCounts && typeof raw.customCardCounts === 'object')
            ? Object.assign({}, raw.customCardCounts)
            : null;
        return { deckSizeMode: mode, customDeckCount, expansions, customCardCounts };
    }

    function getEffectiveTournamentCardCounts(snap, dc) {
        if (dc.customCardCounts && typeof dc.customCardCounts === 'object') {
            return Object.assign({}, dc.customCardCounts);
        }
        const tablePlayers = Math.max(5, parseInt(snap?.settings?.playersPerTable, 10) || 6);
        if (typeof computeDefaultCardCounts === 'function') {
            return computeDefaultCardCounts(dc.deckSizeMode, dc.customDeckCount, dc.expansions, tablePlayers);
        }
        return {};
    }

    function buildTournamentDeckGridRowsHtml(counts, totalCards, isOrg, searchQ) {
        const maxCards = (typeof MAX_CUSTOM_DECK_CARDS === 'number') ? MAX_CUSTOM_DECK_CARDS : 2000;
        const items = (typeof getAllEditableDeckCardKeys === 'function') ? getAllEditableDeckCardKeys() : [];
        const q = String(searchQ || '').trim().toLowerCase();
        const filtered = q
            ? items.filter((item) => {
                const info = (typeof CARD_INFO !== 'undefined') ? CARD_INFO[item.key] : null;
                const text = `${info ? info.vnName : item.key} ${item.key} ${item.groupLabel}`.toLowerCase();
                return text.includes(q);
            })
            : items;

        if (filtered.length === 0) {
            return `<div class="col-span-full text-center text-xs font-bold text-[#6b4f35] py-4">Không tìm thấy lá bài khớp với "${escapeHtml(q)}"</div>`;
        }

        const parts = [];
        for (let i = 0; i < filtered.length; i++) {
            const item = filtered[i];
            const info = (typeof CARD_INFO !== 'undefined') ? CARD_INFO[item.key] : null;
            if (!info) continue;
            const qty = Math.max(0, parseInt(counts[item.key], 10) || 0);
            const disableMinus = !isOrg || qty <= 0;
            const disablePlus = !isOrg || totalCards >= maxCards;
            parts.push(`
                <div class="deck-card-item ${qty === 0 ? 'is-zero' : ''}">
                    <div class="deck-card-meta">
                        <span class="deck-card-icon" aria-hidden="true">${info.icon || '🃏'}</span>
                        <div class="min-w-0 flex-1">
                            <div class="text-xs font-extrabold text-[#1b140f] leading-tight truncate" title="${escapeHtml(info.vnName)}">${escapeHtml(info.vnName)}</div>
                            <div class="text-[10px] font-bold text-[#6b4f35] leading-tight truncate">${escapeHtml(item.groupLabel)}</div>
                        </div>
                    </div>
                    <div class="deck-qty-stepper">
                        <button type="button" class="deck-qty-btn" ${disableMinus ? 'disabled' : ''} onclick="TournamentClient.adjustDeckCardCount('${item.key}', -1, event)">−</button>
                        <span class="deck-qty-val">${qty}</span>
                        <button type="button" class="deck-qty-btn is-plus" ${disablePlus ? 'disabled' : ''} onclick="TournamentClient.adjustDeckCardCount('${item.key}', 1, event)">+</button>
                    </div>
                </div>
            `);
        }
        return parts.join('');
    }

    function renderTournamentDeckConfiguratorHtml(snap, isOrg) {
        const dc = getNormalizedTournamentDeckConfig(snap);
        const counts = getEffectiveTournamentCardCounts(snap, dc);
        const totalCards = (typeof sumCardCountsMap === 'function')
            ? sumCardCountsMap(counts)
            : Object.values(counts).reduce((a, b) => a + (parseInt(b, 10) || 0), 0);
        const maxCards = (typeof MAX_CUSTOM_DECK_CARDS === 'number') ? MAX_CUSTOM_DECK_CARDS : 2000;
        const tablePlayers = Math.max(5, parseInt(snap?.settings?.playersPerTable, 10) || 6);
        const compactTarget = (typeof computeTargetDeckCount === 'function') ? computeTargetDeckCount('compact', dc.customDeckCount, tablePlayers) : 42;
        const fullTarget = (typeof computeTargetDeckCount === 'function') ? computeTargetDeckCount('full', dc.customDeckCount, tablePlayers) : 82;
        const customExact = dc.customCardCounts ? totalCards : dc.customDeckCount;
        const disabledAttr = isOrg ? '' : 'disabled';
        const isCustomized = Boolean(dc.customCardCounts);
        const rowsHtml = buildTournamentDeckGridRowsHtml(counts, totalCards, isOrg, state.deckSearchQuery);

        return `
            <div class="flex flex-col gap-3">
                <div>
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span class="font-display text-xs sm:text-sm font-extrabold text-[#1b140f]">🃏 Bộ Bài Mỗi Bàn (${tablePlayers} người/bàn)</span>
                        <span id="t-deck-size-badge" class="font-mono text-xs font-extrabold text-[#d9480f] tabular-nums">${totalCards} lá/bàn</span>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <button type="button" ${disabledAttr} onclick="TournamentClient.setDeckSizeMode('compact')"
                                class="deck-size-option ${dc.deckSizeMode === 'compact' ? 'is-selected' : 'opacity-85'} p-2.5 text-left ${!isOrg ? 'cursor-default' : ''}">
                            <div class="font-display text-xs sm:text-sm font-extrabold mb-0.5">⚡ Ván Nhanh</div>
                            <div class="text-[11px] font-bold text-[#5a422b]">~${compactTarget} lá</div>
                        </button>
                        <button type="button" ${disabledAttr} onclick="TournamentClient.setDeckSizeMode('full')"
                                class="deck-size-option ${dc.deckSizeMode === 'full' ? 'is-selected' : 'opacity-85'} p-2.5 text-left ${!isOrg ? 'cursor-default' : ''}">
                            <div class="font-display text-xs sm:text-sm font-extrabold mb-0.5">🔥 Chuẩn Đầy Đủ</div>
                            <div class="text-[11px] font-bold text-[#5a422b]">~${fullTarget} lá</div>
                        </button>
                        <button type="button" ${disabledAttr} onclick="TournamentClient.setDeckSizeMode('custom')"
                                class="deck-size-option ${dc.deckSizeMode === 'custom' ? 'is-selected' : 'opacity-85'} p-2.5 text-left ${!isOrg ? 'cursor-default' : ''}">
                            <div class="font-display text-xs sm:text-sm font-extrabold mb-0.5">🎛️ Tự Chọn</div>
                            <div class="text-[11px] font-bold text-[#5a422b]">${customExact} lá</div>
                        </button>
                    </div>
                    ${dc.deckSizeMode === 'custom' ? `
                        <div class="mt-2 flat-subpanel-2d p-2 flex flex-wrap items-center gap-2 bg-[#fffaf0]">
                            <span class="font-display text-xs font-extrabold">Số lá:</span>
                            <input id="t-deck-custom-slider" type="range" min="20" max="2000" step="5" value="${dc.customDeckCount}" ${disabledAttr}
                                   onchange="TournamentClient.setDeckCustomCount(this.value)" class="sketch-range flex-1 min-w-[130px]">
                            <input id="t-deck-custom-input" type="number" min="20" max="2000" value="${dc.customDeckCount}" ${disabledAttr}
                                   onchange="TournamentClient.setDeckCustomCount(this.value)" class="sketch-input w-20 py-1 text-center font-mono text-xs font-extrabold">
                        </div>
                    ` : ''}
                </div>

                <div>
                    <div class="font-display text-xs sm:text-sm font-extrabold text-[#1b140f] mb-1.5">📦 Gói Mở Rộng</div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <label class="exp-card-toggle p-2">
                            <input type="checkbox" ${dc.expansions.imp ? 'checked' : ''} ${disabledAttr} onchange="TournamentClient.toggleDeckExpansion('imp', this.checked)" class="w-4 h-4 accent-[#d14031] shrink-0">
                            <div class="font-display text-xs font-extrabold text-[#1b140f]">🌋 Imploding</div>
                        </label>
                        <label class="exp-card-toggle p-2">
                            <input type="checkbox" ${dc.expansions.str ? 'checked' : ''} ${disabledAttr} onchange="TournamentClient.toggleDeckExpansion('str', this.checked)" class="w-4 h-4 accent-[#d14031] shrink-0">
                            <div class="font-display text-xs font-extrabold text-[#1b140f]">🏃 Streaking</div>
                        </label>
                        <label class="exp-card-toggle p-2">
                            <input type="checkbox" ${dc.expansions.bar ? 'checked' : ''} ${disabledAttr} onchange="TournamentClient.toggleDeckExpansion('bar', this.checked)" class="w-4 h-4 accent-[#d14031] shrink-0">
                            <div class="font-display text-xs font-extrabold text-[#1b140f]">🐶 Barking</div>
                        </label>
                        <label class="exp-card-toggle p-2">
                            <input type="checkbox" ${dc.expansions.bonus ? 'checked' : ''} ${disabledAttr} onchange="TournamentClient.toggleDeckExpansion('bonus', this.checked)" class="w-4 h-4 accent-[#d14031] shrink-0">
                            <div class="font-display text-xs font-extrabold text-[#1b140f]">😇 Good &amp; Zombie</div>
                        </label>
                    </div>
                </div>

                <div class="flat-subpanel-2d p-2.5 flex flex-col gap-2 bg-[#fffaf0]">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="font-display text-xs sm:text-sm font-extrabold text-[#1b140f]">📋 Số Lượng Từng Lá</div>
                        <div class="flex items-center gap-1.5">
                            <span id="t-deck-total-badge" class="font-mono text-xs font-extrabold ${totalCards >= maxCards ? 'bg-[#fde2dc] text-[#9e2514]' : 'bg-[#fff2be] text-[#1b140f]'} border-2 border-[#1b140f] px-2 py-0.5 rounded-md tabular-nums">${totalCards} / ${maxCards} lá</span>
                            ${isOrg ? `<button type="button" onclick="TournamentClient.resetDeckCardCounts()" class="btn-2d btn-2d-cream px-2 py-1 text-[11px] whitespace-nowrap">${isCustomized ? '↺ Mặc định' : '↺ Cân bằng'}</button>` : ''}
                        </div>
                    </div>
                    <input id="t-deck-card-search" type="text" value="${escapeHtml(state.deckSearchQuery)}" oninput="TournamentClient.onDeckSearchInput(this.value)" placeholder="🔍 Tìm lá bài..." class="sketch-input w-full px-3 py-1.5 text-xs font-bold">
                    <div id="t-deck-card-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-[240px] overflow-y-auto casino-scroll pr-0.5">
                        ${rowsHtml}
                    </div>
                </div>
            </div>
        `;
    }

    function buildTournamentAssignTablesGridHtml(plan, isOrg, searchQ) {
        const tables = plan?.tables || [];
        const q = String(searchQ || '').trim().toLowerCase();
        const selectedTok = isOrg ? state.assignSelectedToken : '';
        const selectedTableIdx = selectedTok
            ? tables.findIndex((tb) => (tb.players || []).some((p) => p.token === selectedTok))
            : -1;
        const maxCap = Math.max(10, Number(plan?.maxPerTable) || 6);

        return tables.map((tb) => {
            const players = tb.players || [];
            const filteredPlayers = q
                ? players.filter((p) => `${p.name} ${p.isBot ? 'bot' : ''}`.toLowerCase().includes(q))
                : players;
            if (q && filteredPlayers.length === 0) return '';

            const invalidSize = players.length > 0 && (players.length < 2 || players.length > 10);
            const lowSize = players.length >= 2 && players.length < 5;
            const badgeCls = invalidSize
                ? 'bg-[#fde2dc] text-[#9e2514] border-[#9e2514]'
                : (lowSize ? 'bg-[#fff2be] text-[#92400e] border-[#1b140f]' : 'bg-[#e2f5dc] text-[#14532d] border-[#1b140f]');

            const canMoveHere = Boolean(isOrg && selectedTok && selectedTableIdx !== tb.tableIndex && players.length < maxCap);
            const dropAttrs = isOrg
                ? `ondragover="event.preventDefault()" ondrop="TournamentClient.onDropAssignTable(event, ${tb.tableIndex})"`
                : '';

            const rowsHtml = filteredPlayers.map((p) => {
                const isSelected = selectedTok === p.token;
                const dragAttrs = isOrg
                    ? `draggable="true" data-token="${escapeHtml(p.token)}" ondragstart="TournamentClient.onDragStartAssign(event, this.dataset.token)" ondragend="TournamentClient.onDragEndAssign()" ondragover="event.preventDefault()" ondrop="event.stopPropagation(); TournamentClient.onDropAssignPlayer(event, this.dataset.token)" onclick="TournamentClient.onClickAssignPlayer(this.dataset.token)"`
                    : '';
                return `
                    <div ${dragAttrs}
                         class="flex items-center justify-between gap-1.5 px-2 py-1 rounded-md border text-xs transition-colors ${isOrg ? 'cursor-pointer hover:bg-[#fff2be]' : ''} ${isSelected ? 'bg-[#ffd266] border-[#d14031] ring-2 ring-[#d14031]/50' : 'bg-[#fffaf0] border-[#1b140f]/25'}">
                        <span class="font-bold truncate text-[#1b140f]">
                            ${escapeHtml(p.avatar)} ${escapeHtml(p.name)}
                            ${p.isBot ? '<span class="text-[9px] font-mono bg-[#e7d6b5] px-1 rounded ml-0.5">BOT</span>' : ''}
                        </span>
                        ${isOrg ? `<span class="text-[10px] font-extrabold shrink-0 ${isSelected ? 'text-[#d14031]' : 'text-[#6b4f35]'}">${isSelected ? 'Đang chọn' : '⇅'}</span>` : ''}
                    </div>
                `;
            }).join('') || '<div class="text-[11px] italic text-[#6b4f35] text-center py-2">Trống</div>';

            return `
                <div ${dropAttrs} class="flat-subpanel-2d p-2.5 flex flex-col gap-1.5 bg-[#fff8ea]">
                    <div class="flex items-center justify-between gap-2 pb-1 border-b border-[#1b140f]/15">
                        <span class="font-display text-xs font-extrabold text-[#1b140f]">${escapeHtml(tb.label)}</span>
                        <div class="flex items-center gap-1.5">
                            <span class="font-mono text-[11px] font-extrabold px-1.5 py-0.5 rounded border ${badgeCls} tabular-nums">${players.length}/${plan.maxPerTable}</span>
                            ${canMoveHere ? `<button type="button" onclick="TournamentClient.moveSelectedToTable(${tb.tableIndex})" class="btn-2d btn-2d-gold px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap">+ Chuyển vào</button>` : ''}
                        </div>
                    </div>
                    <div class="flex flex-col gap-1">
                        ${rowsHtml}
                    </div>
                </div>
            `;
        }).join('') || '<div class="col-span-full text-center text-xs font-bold text-[#6b4f35] py-5">Không tìm thấy thí sinh phù hợp.</div>';
    }

    function renderTournamentTableAssignHtml(snap, isOrg) {
        const plan = snap.lobbyTablePlan || { mode: 'random', tableCount: 1, maxPerTable: snap.settings?.playersPerTable || 6, tables: [] };
        const isManual = plan.mode === 'manual';
        const allPlayers = (plan.tables || []).flatMap((tb) => tb.players || []);
        const selectedPlayer = (isOrg && state.assignSelectedToken)
            ? allPlayers.find((p) => p.token === state.assignSelectedToken)
            : null;
        if (state.assignSelectedToken && !selectedPlayer && isManual) {
            state.assignSelectedToken = '';
        }

        const toolbarHtml = `
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-extrabold text-[#1b140f]">
                    ${isManual
                        ? `✍️ Đã xếp <span class="text-[#d14031]">${plan.tableCount} bàn</span> (${snap.totalContestants} thí sinh)`
                        : `🎲 Đang bật tự động chia ngẫu nhiên (<span class="text-[#d14031]">${plan.tableCount} bàn</span>)`}
                </div>
                ${isOrg ? `
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" onclick="TournamentClient.randomizeTables()" class="btn-2d btn-2d-gold px-3 py-1 text-xs font-extrabold whitespace-nowrap">
                            🎲 Chia Random
                        </button>
                        ${isManual ? `
                            <button type="button" onclick="TournamentClient.resetTablesRandom()" class="btn-2d btn-2d-cream px-2.5 py-1 text-xs font-extrabold whitespace-nowrap">
                                🔁 Tự động Random khi vào giải
                            </button>
                        ` : ''}
                    </div>
                ` : ''}
            </div>
        `;

        if (!isManual) {
            return `
                <div class="flex flex-col gap-3">
                    ${toolbarHtml}
                    <div class="flat-subpanel-2d p-4 bg-[#fffaf0] flex flex-col items-center text-center gap-3">
                        <div class="text-xs sm:text-sm font-bold text-[#3a291d]">
                            <b>${snap.totalContestants}</b> thí sinh sẽ được chia ngẫu nhiên vào <b>${plan.tableCount}</b> bàn (tối đa <b>${plan.maxPerTable}</b> người/bàn) khi bắt đầu giải đấu.
                        </div>
                        ${isOrg ? `
                            <button type="button" onclick="TournamentClient.randomizeTables()" class="btn-2d btn-2d-crimson px-5 py-2 text-xs sm:text-sm font-extrabold">
                                🎲 Chia Bảng Ngay Để Xem &amp; Sắp Xếp
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }

        const selectedBannerHtml = selectedPlayer ? `
            <div class="flat-subpanel-2d px-3 py-2 bg-[#fff2be] flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#1b140f]">
                <span>Đã chọn: <b>${escapeHtml(selectedPlayer.avatar)} ${escapeHtml(selectedPlayer.name)}</b> — Bấm người khác để Hoán đổi hoặc bấm <b>+ Chuyển vào</b> bàn đích</span>
                <button type="button" onclick="TournamentClient.clearAssignSelection()" class="btn-2d btn-2d-cream px-2 py-0.5 text-[11px]">Bỏ chọn</button>
            </div>
        ` : '';

        return `
            <div class="flex flex-col gap-2.5">
                ${toolbarHtml}
                ${selectedBannerHtml}
                <input id="t-assign-search" type="text" value="${escapeHtml(state.assignSearchQuery)}" oninput="TournamentClient.onAssignSearchInput(this.value)" placeholder="🔍 Tìm thí sinh trong các bàn..." class="sketch-input w-full px-3 py-1.5 text-xs font-bold">
                <div id="t-assign-tables-scroll" class="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto casino-scroll pr-0.5">
                    ${buildTournamentAssignTablesGridHtml(plan, isOrg, state.assignSearchQuery)}
                </div>
            </div>
        `;
    }

    function renderTournamentLobbyHtml(snap) {
        const s = snap.settings;
        const me = snap.me;
        const isOrg = snap.isOrganizer;
        const lbRows = (snap.leaderboard || []).map((p, idx) => `
            <div class="flex items-center justify-between gap-2 ${me?.token === p.token ? 'bg-[#fff2be]' : 'bg-[#fffaf0]'} border-2 border-[#1b140f] rounded-lg px-2.5 py-1.5 text-xs">
                <span class="font-bold truncate">${idx + 1}. ${escapeHtml(p.avatar)} ${escapeHtml(p.name)} ${p.isBot ? '<span class="text-[10px] font-mono bg-[#e7d6b5] px-1 rounded">BOT</span>' : ''}</span>
                <span class="font-mono text-[11px] font-extrabold text-[#2f6e30] shrink-0">Sẵn sàng</span>
            </div>
        `).join('');

        const dc = getNormalizedTournamentDeckConfig(snap);
        const effCounts = getEffectiveTournamentCardCounts(snap, dc);
        const effTotalCards = (typeof sumCardCountsMap === 'function')
            ? sumCardCountsMap(effCounts)
            : Object.values(effCounts).reduce((a, b) => a + (parseInt(b, 10) || 0), 0);

        const scoringRuleBoxHtml = `
            <div class="flat-subpanel-2d p-2.5 bg-[#fffaf0] text-[11px] sm:text-xs font-bold text-[#3a291d] flex flex-col gap-1">
                <div class="font-display font-extrabold text-[#d14031]">📐 Công Thức Tính Điểm Vòng Bảng</div>
                <div><b>N</b> = số người trong bàn · <b>Rank</b> = thứ hạng (1 = sống cuối, N = nổ đầu)</div>
                <div class="font-mono text-[11px] bg-[#fff2be] border border-[#1b140f]/25 rounded px-2 py-1">
                    Tổng điểm = làm tròn 1 số lẻ ( ((N − Rank) / (N − 1)) × 100 + Thưởng )
                </div>
                <div>Thưởng: <b>Hạng 1</b> +<b>(N − 5) × 2</b> · <b>Hạng 2</b> +<b>(N − 5) × 1</b> · Hạng khác +0</div>
            </div>
        `;

        const rulesPanelHtml = isOrg ? `
            <div class="flex flex-col gap-2.5">
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-bold">
                    <label class="flex flex-col gap-1">
                        <span>Số người / bàn (5–10)</span>
                        <input type="number" min="5" max="10" value="${s.playersPerTable}" onchange="TournamentClient.updateSetting('playersPerTable', Number(this.value))" class="sketch-input px-2 py-1.5 font-mono font-extrabold">
                    </label>
                    <label class="flex flex-col gap-1">
                        <span>Số vòng bảng (1–5)</span>
                        <input type="number" min="1" max="5" value="${s.totalGroupRounds}" onchange="TournamentClient.updateSetting('totalGroupRounds', Number(this.value))" class="sketch-input px-2 py-1.5 font-mono font-extrabold">
                    </label>
                    <label class="flex flex-col gap-1">
                        <span>Top vào Chung kết (Tối đa 8)</span>
                        <input type="number" min="2" max="8" value="${Math.min(8, s.finalistsCount)}" onchange="TournamentClient.updateSetting('finalistsCount', Math.min(8, Math.max(2, Number(this.value) || 8)))" class="sketch-input px-2 py-1.5 font-mono font-extrabold">
                    </label>
                    <label class="flex flex-col gap-1">
                        <span>Giờ mỗi pha đánh (15–30s)</span>
                        <div class="flex items-center gap-1">
                            <input type="checkbox" ${s.turnTimerEnabled ? 'checked' : ''} onchange="TournamentClient.updateSetting('turnTimerEnabled', this.checked)" class="w-4 h-4 accent-[#d14031]">
                            <input type="number" min="15" max="30" value="${s.turnTimerSec}" onchange="TournamentClient.updateSetting('turnTimerSec', Number(this.value))" class="sketch-input w-full px-2 py-1 font-mono font-extrabold">
                        </div>
                    </label>
                    <div class="flex flex-col justify-center gap-1 pt-1 col-span-2 sm:col-span-2">
                        <div class="flex flex-wrap items-center gap-3">
                            <label class="flex items-center gap-1.5 cursor-pointer">
                                <input type="checkbox" ${s.secondChanceEnabled ? 'checked' : ''} onchange="TournamentClient.updateSetting('secondChanceEnabled', this.checked)" class="w-4 h-4 accent-[#d14031]">
                                <span>💫 Second Chance (-1 lá)</span>
                            </label>
                            <label class="flex items-center gap-1.5 cursor-pointer">
                                <input type="checkbox" ${s.suddenDeathEnabled ? 'checked' : ''} onchange="TournamentClient.updateSetting('suddenDeathEnabled', this.checked)" class="w-4 h-4 accent-[#d14031]">
                                <span>⚡ Sudden Death (10s)</span>
                            </label>
                            <label class="flex items-center gap-1.5 cursor-pointer">
                                <input type="checkbox" ${s.spectatorsSeeHands ? 'checked' : ''} onchange="TournamentClient.updateSetting('spectatorsSeeHands', this.checked)" class="w-4 h-4 accent-[#d14031]">
                                <span>👁️ Khán giả thấy bài</span>
                            </label>
                        </div>
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#1b140f]/15">
                    <span class="text-xs font-extrabold text-[#5a422b]">🤖 Lấp Bot:</span>
                    <button type="button" onclick="TournamentClient.fillBots(50)" class="btn-2d btn-2d-gold px-2.5 py-1 text-xs whitespace-nowrap">50 người</button>
                    <button type="button" onclick="TournamentClient.fillBots(100)" class="btn-2d btn-2d-gold px-2.5 py-1 text-xs whitespace-nowrap">100 người</button>
                    <button type="button" onclick="TournamentClient.fillBots(200)" class="btn-2d btn-2d-gold px-2.5 py-1 text-xs whitespace-nowrap">200 người</button>
                    <button type="button" onclick="TournamentClient.clearBots()" class="btn-2d btn-2d-cream px-2.5 py-1 text-xs whitespace-nowrap">🧹 Xóa Bot</button>
                </div>
            </div>
        ` : `
            <div class="flex flex-col gap-2.5">
                <div class="text-xs font-bold text-[#3a291d] grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div>🪑 <b>${s.playersPerTable}</b> người/bàn</div>
                    <div>🔁 <b>${s.totalGroupRounds}</b> vòng bảng</div>
                    <div>👑 Top <b>${Math.min(8, s.finalistsCount)}</b> vào Chung kết (Tối đa 8)</div>
                    <div>⏱️ Timer: <b>${s.turnTimerEnabled ? s.turnTimerSec + 's' : 'Tắt'}</b></div>
                    <div>💫 Second Chance: <b>${s.secondChanceEnabled ? 'Bật' : 'Tắt'}</b></div>
                    <div>🃏 Bộ bài: <b>${effTotalCards} lá/bàn</b></div>
                </div>
            </div>
        `;

        const setupTabsContainerHtml = `
            <div class="flat-subpanel-2d p-3 flex flex-col gap-3">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1b140f]/15">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" onclick="TournamentClient.setLobbySetupTab('rules')"
                                class="btn-2d ${state.lobbySetupTab === 'rules' ? 'btn-2d-crimson' : 'btn-2d-cream'} px-3 py-1 text-xs font-extrabold whitespace-nowrap">
                            ⚙️ Luật Giải Đấu
                        </button>
                        <button type="button" onclick="TournamentClient.setLobbySetupTab('deck')"
                                class="btn-2d ${state.lobbySetupTab === 'deck' ? 'btn-2d-crimson' : 'btn-2d-cream'} px-3 py-1 text-xs font-extrabold whitespace-nowrap">
                            🃏 Bộ Bài (${effTotalCards} lá)
                        </button>
                        <button type="button" onclick="TournamentClient.setLobbySetupTab('tables')"
                                class="btn-2d ${state.lobbySetupTab === 'tables' ? 'btn-2d-crimson' : 'btn-2d-cream'} px-3 py-1 text-xs font-extrabold whitespace-nowrap">
                            🪑 Chia Bảng (${snap.lobbyTablePlan?.tableCount || 1} bàn)
                        </button>
                    </div>
                </div>
                ${state.lobbySetupTab === 'deck'
                    ? renderTournamentDeckConfiguratorHtml(snap, isOrg)
                    : (state.lobbySetupTab === 'tables'
                        ? renderTournamentTableAssignHtml(snap, isOrg)
                        : rulesPanelHtml)}
            </div>
        `;

        const spectatorRows = (snap.spectatorsList || []).map((sp) => `
            <div class="flex items-center justify-between gap-2 bg-[#fffaf0] border-2 border-[#1b140f] rounded-lg px-2.5 py-1.5 text-xs">
                <span class="font-bold truncate">👁️ ${escapeHtml(sp.avatar)} ${escapeHtml(sp.name)} ${sp.isBot ? '<span class="text-[10px] font-mono bg-[#e7d6b5] px-1 rounded">BOT</span>' : ''}</span>
                <span class="font-mono text-[11px] font-extrabold text-[#5a422b] shrink-0">Khán giả</span>
            </div>
        `).join('');

        return `
            <div id="t-lobby-scroll-wrap" class="fixed inset-0 z-[200] bg-[#120b07]/82 overflow-y-auto casino-scroll p-3 sm:p-5 flex justify-center items-start">
                <div class="flat-modal-2d w-full max-w-5xl p-4 sm:p-6 flex flex-col gap-4 my-auto">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#1b140f]/20">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <span class="text-3xl">🏆</span>
                            <div>
                                <div class="font-display text-lg sm:text-2xl font-extrabold text-[#1b140f]">Sảnh Giải Đấu Mèo Nổ</div>
                                <div class="text-xs font-bold text-[#5a422b]">
                                    Mã phòng: <span class="font-mono text-sm font-extrabold text-[#d14031]">${escapeHtml(snap.code)}</span>
                                    · <b>${snap.totalContestants}</b> thí sinh · <b>${snap.totalSpectators}</b> khán giả
                                </div>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="TournamentClient.copyCode()" class="btn-2d btn-2d-cream px-3 py-1.5 text-xs whitespace-nowrap">📋 Chép Mã</button>
                            <button type="button" onclick="TournamentClient.switchRole('${me?.role === 'player' ? 'spectator' : 'player'}')" class="btn-2d btn-2d-gold px-3 py-1.5 text-xs whitespace-nowrap">
                                ${me?.role === 'player' ? '👁️ Chuyển Khán giả' : '🎮 Đăng ký Thí sinh'}
                            </button>
                            <button type="button" onclick="TournamentClient.leaveTournament()" class="btn-2d btn-2d-crimson px-3 py-1.5 text-xs whitespace-nowrap">🚪 Rời Giải</button>
                        </div>
                    </div>

                    ${setupTabsContainerHtml}

                    <!-- Contestant Roster -->
                    <div class="flat-subpanel-2d p-3 flex flex-col gap-2">
                        <div class="flex items-center justify-between">
                            <span class="font-display text-sm font-extrabold">👥 Danh Sách Thí Sinh (${snap.totalContestants}/200)</span>
                            <span class="font-mono text-xs font-extrabold text-[#2f6e30]">🪙 1.000 chip</span>
                        </div>
                        <div id="t-lobby-roster-scroll" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-[220px] overflow-y-auto casino-scroll pr-1">
                            ${lbRows || '<div class="text-xs text-[#6b4f35] col-span-full text-center py-4">Chưa có thí sinh...</div>'}
                        </div>
                    </div>

                    <!-- Spectator Roster List -->
                    <div class="flat-subpanel-2d p-3 flex flex-col gap-2">
                        <div class="flex items-center justify-between">
                            <span class="font-display text-sm font-extrabold">👁️ Danh Sách Khán Giả (${snap.totalSpectators})</span>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-[160px] overflow-y-auto casino-scroll pr-1">
                            ${spectatorRows || '<div class="text-xs text-[#6b4f35] col-span-full text-center py-3">Chưa có khán giả nào...</div>'}
                        </div>
                    </div>

                    <div class="flex items-center justify-center pt-1">
                        ${isOrg
                            ? `<button type="button" onclick="TournamentClient.startOrNextPhase()" class="btn-2d btn-2d-crimson px-8 py-3 text-base font-extrabold whitespace-nowrap">🚀 BẮT ĐẦU GIẢI ĐẤU</button>`
                            : `<div class="flat-card-2d px-5 py-2.5 text-sm font-extrabold text-[#5a422b]">⏳ Chờ Quản trò bắt đầu...</div>`
                        }
                    </div>
                </div>
            </div>
        `;
    }

    function renderRoundSummaryHtml(snap) {
        const isLastGroupRound = snap.currentRound >= snap.settings.totalGroupRounds;
        const summaries = (snap.lastRoundSummary || []).map((tb) => {
            const top3 = (tb.placements || []).slice(0, 3).map((pl) => `
                <div class="flex items-center justify-between text-xs font-bold">
                    <span class="truncate">#${pl.rank} ${escapeHtml(pl.avatar)} ${escapeHtml(pl.name)} ${pl.secondChanceTriggered ? '💫' : ''}</span>
                    <span class="font-mono text-[#2f6e30] font-extrabold">+${pl.pointsAwarded}đ</span>
                </div>
            `).join('');
            return `
                <div class="flat-subpanel-2d p-2.5 flex flex-col gap-1">
                    <div class="font-display text-xs font-extrabold text-[#d14031]">${escapeHtml(tb.tableLabel)} · 🏆 ${escapeHtml(tb.winnerName)}</div>
                    ${top3}
                </div>
            `;
        }).join('');

        const lbAll = (snap.leaderboard || []);
        const lbTop = lbAll.map((p) => `
            <div class="flex items-center justify-between text-xs font-bold px-2.5 py-1.5 rounded-lg border-2 border-[#1b140f] ${p.token === snap.me?.token ? 'bg-[#fff2be]' : (p.isFinalist ? 'bg-[#e2f5dc]' : 'bg-[#fffaf0]')}">
                <span class="truncate">${p.rank}. ${escapeHtml(p.avatar)} ${escapeHtml(p.name)} ${p.isWildcard ? '🎟️' : ''} ${p.secondChancePending ? '💫(-1 lá)' : ''}</span>
                <span class="font-mono font-extrabold tabular-nums shrink-0">${p.points}đ</span>
            </div>
        `).join('');

        let wildcardHtml = '';
        if (snap.wildcardVote) {
            const wv = snap.wildcardVote;
            const remMs = Math.max(0, wv.endsAt - Date.now());
            const sec = Math.ceil(remMs / 1000);
            const mins = Math.floor(sec / 60);
            const secs = sec % 60;
            const pct = Math.max(0, Math.min(100, (remMs / 60000) * 100));
            const amFinalist = Boolean(snap.me?.isFinalist);
            wildcardHtml = `
                <div class="flat-subpanel-2d p-3.5 bg-[#fff2be] border-2 border-[#d14031] flex flex-col gap-2.5 shadow-[0_4px_0_#1b140f]">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <div class="font-display text-sm sm:text-base font-extrabold text-[#d14031] flex items-center gap-1.5">
                                <span>🗳️ BẢNG BÌNH CHỌN VÉ VỚT VÀO CHUNG KẾT (1 PHÚT)</span>
                            </div>
                            <div class="text-xs font-bold text-[#3a291d]">
                                ${amFinalist
                                    ? '👑 Bạn đã lọt vào thẳng Vòng Chung Kết! Những người chơi chưa vào Chung Kết đang bỏ phiếu chọn 1 Vé Vớt.'
                                    : '👉 Bạn có quyền bình chọn! Hãy chọn 1 thí sinh bên dưới để trao tấm Vé Vớt vào Vòng Chung Kết:'}
                            </div>
                        </div>
                        <div class="flex items-center gap-2 shrink-0">
                            <span id="t-wildcard-timer" class="font-mono text-xs sm:text-sm font-extrabold bg-[#d14031] text-white px-2.5 py-1 rounded-md border-2 border-[#1b140f] tabular-nums">
                                ${mins}:${secs < 10 ? '0' : ''}${secs} (${sec}s)
                            </span>
                            ${snap.isOrganizer ? `
                                <button type="button" onclick="TournamentClient.finalizeWildcardNow()" class="btn-2d btn-2d-gold px-2.5 py-1 text-xs font-extrabold whitespace-nowrap" title="Chốt phiếu bầu và công bố người được vớt ngay">
                                    ⚡ Chốt &amp; Công bố Vé Vớt
                                </button>
                            ` : ''}
                        </div>
                    </div>
                    <div class="w-full h-2 bg-[#1b140f]/15 rounded-full overflow-hidden border border-[#1b140f]">
                        <div id="t-wildcard-progress" class="h-full bg-[#d14031] transition-all duration-200" style="width: ${pct}%"></div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        ${wv.candidates.map((c) => {
                            const isVoted = wv.myVote === c.token;
                            return `
                                <button type="button" ${amFinalist ? 'disabled' : ''} onclick="TournamentClient.voteWildcard('${escapeHtml(c.token)}')"
                                        class="btn-2d ${isVoted ? 'btn-2d-green' : 'btn-2d-cream'} px-3 py-2 text-xs justify-between items-center ${amFinalist ? 'opacity-90 cursor-default' : ''}">
                                    <span class="truncate font-extrabold">${isVoted ? '✓ ' : ''}${escapeHtml(c.avatar)} ${escapeHtml(c.name)} (${c.points}đ)</span>
                                    <span class="font-mono font-extrabold bg-[#1b140f]/10 px-2 py-0.5 rounded shrink-0 tabular-nums">${c.votes} phiếu 👍</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        } else if (snap.wildcardWinner) {
            const ww = snap.wildcardWinner;
            wildcardHtml = `
                <div class="flat-subpanel-2d p-3.5 bg-[#e2f5dc] border-2 border-[#14532d] flex flex-wrap items-center justify-between gap-3 shadow-[0_4px_0_#1b140f]">
                    <div class="flex items-center gap-3 min-w-0">
                        <span class="text-3xl sm:text-4xl shrink-0">${escapeHtml(ww.avatar)}</span>
                        <div class="min-w-0">
                            <div class="font-display text-sm sm:text-base font-extrabold text-[#14532d]">🎉 THÔNG BÁO KẾT QUẢ VÉ VỚT CHUNG KẾT!</div>
                            <div class="text-xs sm:text-sm font-extrabold text-[#1b140f] truncate">
                                <span class="text-[#d14031]">${escapeHtml(ww.name)}</span> (${ww.points}đ) đã chính thức được vớt vào Vòng Chung Kết ${ww.votes > 0 ? `với <b>${ww.votes} phiếu bầu</b>!` : '!'}
                            </div>
                        </div>
                    </div>
                    <span class="font-mono text-xs font-extrabold bg-[#ffd266] text-[#1b140f] px-3 py-1 rounded-md border-2 border-[#1b140f] shrink-0">🎟️ ĐÃ VÀO CHUNG KẾT</span>
                </div>
            `;
        }

        return `
            <div class="fixed inset-0 z-[200] bg-[#120b07]/84 overflow-y-auto casino-scroll p-3 sm:p-5 flex justify-center items-start">
                <div class="flat-modal-2d w-full max-w-5xl p-4 sm:p-6 flex flex-col gap-4 my-auto">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b-2 border-[#1b140f]/20">
                        <div>
                            <h2 class="font-display text-xl sm:text-2xl font-extrabold text-[#1b140f]">
                                📊 Tổng Kết Vòng ${snap.currentRound}/${snap.settings.totalGroupRounds}
                            </h2>
                            ${snap.tieBreakerSlotsAdded > 0 ? `<div class="text-xs font-bold text-[#d14031]">⚖️ +${snap.tieBreakerSlotsAdded} suất Chung kết do bằng điểm ranh giới</div>` : ''}
                        </div>
                        <button type="button" onclick="TournamentClient.leaveTournament()" class="btn-2d btn-2d-crimson px-3 py-1.5 text-xs whitespace-nowrap">🚪 Rời Giải</button>
                    </div>

                    ${wildcardHtml}

                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        <div class="lg:col-span-7 flex flex-col gap-2">
                            <div class="font-display text-sm font-extrabold">🪑 Kết Quả Từng Bàn</div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[280px] overflow-y-auto casino-scroll pr-1">
                                ${summaries}
                            </div>
                        </div>
                        <div class="lg:col-span-5 flex flex-col gap-2">
                            <div class="font-display text-sm font-extrabold">🏅 Bảng Xếp Hạng Tổng (${lbAll.length})</div>
                            <div class="flex flex-col gap-1.5 max-h-[320px] overflow-y-auto casino-scroll pr-1">
                                ${lbTop}
                            </div>
                        </div>
                    </div>

                    <div class="flex justify-center pt-1">
                        ${snap.isOrganizer
                            ? `<button type="button" onclick="TournamentClient.startOrNextPhase()" class="btn-2d btn-2d-crimson px-7 py-3 text-sm sm:text-base font-extrabold whitespace-nowrap">
                                ${isLastGroupRound ? '🎯 MỞ SÀN PICK\'EMS CHUNG KẾT!' : `▶ VÀO VÒNG BẢNG ${snap.currentRound + 1}`}
                               </button>`
                            : `<div class="flat-card-2d px-5 py-2 text-xs sm:text-sm font-extrabold text-[#5a422b]">⏳ Chờ Quản trò chuyển giai đoạn...</div>`
                        }
                    </div>
                </div>
            </div>
        `;
    }

    function renderFinalsBettingHtml(snap) {
        const me = snap.me;
        const amFinalist = Boolean(me?.isFinalist);
        const finalists = snap.finalistsList || [];
        if (!state.betTargetToken && finalists[0]) state.betTargetToken = finalists[0].token;

        const oddsMap = {
            CHAMPION: 3.0, FIRST_BOMB: 3.5, FIRST_ELIM: 3.0, FIRST_NOPED: 3.0,
            OVER_UNDER_TURNS: 1.95, OVER_UNDER_NOPES: 1.95, OVER_UNDER_DEFUSES: 1.95,
            OVER_UNDER_ATTACKS: 1.95, OVER_UNDER_FAVORS: 1.95, OVER_UNDER_TIME: 1.95,
            OVER_UNDER_CHAMP_CARDS: 1.95,
        };
        if (!oddsMap[state.betMarket]) state.betMarket = 'CHAMPION';

        const K = finalists.length || 4;
        const drawPileCount = snap.finalsTracker?.drawPileCount || 40;
        const ouThresholds = {
            OVER_UNDER_TURNS: { label: `Tổng Số Lượt Cả Bàn (Mốc: ${Math.round(drawPileCount * 0.85) + 0.5} lượt)` },
            OVER_UNDER_NOPES: { label: `Tổng Lá Nope Tung Ra (Mốc: ${Math.max(2, Math.round(K * 0.8)) + 0.5} lá)` },
            OVER_UNDER_DEFUSES: { label: `Tổng Lần Gỡ Bom Defuse (Mốc: ${Math.max(1, K - 2) + 0.5} lần)` },
            OVER_UNDER_ATTACKS: { label: `Tổng Lá Attack / Slap (Mốc: ${K + 0.5} lá)` },
            OVER_UNDER_FAVORS: { label: `Tổng Lần Cướp Bài Favor/Combo (Mốc: ${Math.max(1, Math.round(K * 0.7)) + 0.5} lần)` },
            OVER_UNDER_TIME: { label: `Thời Gian Trận Đấu (Mốc: ${Math.floor((drawPileCount * 4) / 60)}:${((drawPileCount * 4) % 60).toString().padStart(2, '0')})` },
            OVER_UNDER_CHAMP_CARDS: { label: `Bài Trên Tay Vô Địch Lúc Thắng (Mốc: 5.5 lá)` },
        };
        const isOverUnder = state.betMarket.startsWith('OVER_UNDER_');

        const marketTabs = [
            { id: 'CHAMPION', label: '🏆 Vô Địch' },
            { id: 'FIRST_BOMB', label: '💣 Nổ Đầu Tiên' },
            { id: 'FIRST_ELIM', label: '💀 Chết Đầu Tiên' },
            { id: 'FIRST_NOPED', label: '✋ Bị Nope Đầu' },
            { id: 'OVER_UNDER', label: '📊 Kèo Trên / Dưới' },
        ];
        const activeTabId = isOverUnder ? 'OVER_UNDER' : state.betMarket;

        const finOptions = finalists.map((f) => `<option value="${escapeHtml(f.token)}" ${state.betTargetToken === f.token ? 'selected' : ''}>${escapeHtml(f.avatar)} ${escapeHtml(f.name)} (${f.points}đ)</option>`).join('');
        const ouOptions = Object.keys(ouThresholds).map((k) => `<option value="${k}" ${state.betMarket === k ? 'selected' : ''}>${ouThresholds[k].label}</option>`).join('');
        const choice = state.betChoice || 'OVER';
        const estPayout = Math.round((Number(state.betAmount) || 0) * (oddsMap[state.betMarket] || 3.0));

        const myBetsHtml = (snap.myBets || []).map((b) => `
            <div class="flex items-center justify-between gap-2 bg-[#fffaf0] border-2 border-[#1b140f] rounded-lg px-2.5 py-1.5 text-xs">
                <div class="min-w-0">
                    <div class="font-extrabold truncate">${escapeHtml(b.label)}</div>
                    <div class="font-mono text-[11px] text-[#5a422b]">Đặt ${b.amount} 🪙 → Nhận <b>${Math.round(b.amount * b.odds)} 🪙</b></div>
                </div>
                <button type="button" onclick="TournamentClient.cancelBet('${escapeHtml(b.id)}')" class="btn-2d btn-2d-crimson px-2 py-1 text-[11px] shrink-0">Hủy</button>
            </div>
        `).join('') || '<div class="text-xs text-[#6b4f35] italic text-center py-3">Chưa có lựa chọn Pick\'Ems nào.</div>';

        const votersCount = Number(snap.pickEmsVotersCount ?? 0);
        const eligibleVotersCount = Math.max(1, Number(snap.pickEmsEligibleVotersCount ?? snap.totalContestants ?? 1));
        const votePct = Math.max(0, Math.min(100, Math.round((votersCount / eligibleVotersCount) * 100)));
        const pickEmsByMarket = Array.isArray(snap.pickEmsByMarket) ? snap.pickEmsByMarket : [];

        return `
            <div class="fixed inset-0 z-[200] bg-[#120b07]/85 overflow-y-auto casino-scroll p-3 sm:p-5 flex justify-center items-start">
                <div class="flat-modal-2d w-full max-w-5xl p-4 sm:p-6 flex flex-col gap-4 my-auto">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b-2 border-[#1b140f]/20">
                        <div>
                            <h2 class="font-display text-xl sm:text-2xl font-extrabold text-[#1b140f]">🎯 Sàn Pick'Ems Chung Kết (${finalists.length} Cao Thủ)</h2>
                            <div class="text-xs font-bold text-[#5a422b]">
                                Chip của bạn: <span class="font-mono text-sm font-extrabold text-[#2f6e30] tabular-nums">${me?.chips ?? 0} 🪙</span>
                                · Tổng lượt Pick'Ems: <b>${snap.totalBetsCount}</b>
                            </div>
                        </div>
                        <div class="flex flex-col items-end gap-1">
                            <div class="bg-[#fff2be] border-2 border-[#1b140f] px-3 py-1 rounded-lg font-display text-xs sm:text-sm font-extrabold text-[#1b140f] shadow-[0_2px_0_#1b140f] flex items-center gap-1.5 tabular-nums">
                                <span>🗳️ Số người đã vote:</span>
                                <span class="font-mono text-sm sm:text-base font-extrabold text-[#d14031]">${votersCount}/${eligibleVotersCount}</span>
                            </div>
                            <div class="w-40 h-2 bg-[#1b140f]/15 rounded-full overflow-hidden border border-[#1b140f]">
                                <div class="h-full bg-[#2f6e30] transition-all duration-300" style="width: ${votePct}%"></div>
                            </div>
                        </div>
                    </div>

                    <div class="flex flex-wrap gap-1.5">
                        ${finalists.map((f) => `
                            <span class="bg-[#fff2be] border-2 border-[#1b140f] rounded-lg px-2.5 py-1 text-xs font-extrabold">${escapeHtml(f.avatar)} ${escapeHtml(f.name)} ${f.isWildcard ? '🎟️' : ''} · ${f.points}đ</span>
                        `).join('')}
                    </div>

                    ${amFinalist ? `
                        <div class="flat-subpanel-2d p-4 bg-[#e2f5dc] text-center font-display text-sm sm:text-base font-extrabold text-[#14532d]">
                            👑 Bạn là Thí sinh Chung Kết (không tham gia Pick'Ems). Hiện đã có <span class="font-mono text-[#d14031]">${votersCount}/${eligibleVotersCount}</span> người đã vote!
                        </div>
                    ` : `
                        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                            <div class="lg:col-span-7 flat-subpanel-2d p-3 flex flex-col gap-3">
                                <div class="flex flex-wrap gap-1.5">
                                    ${marketTabs.map((m) => `
                                        <button type="button" onclick="TournamentClient.selectBetMarket('${m.id}')"
                                                class="btn-2d ${activeTabId === m.id ? 'btn-2d-crimson' : 'btn-2d-cream'} px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap">${m.label}</button>
                                    `).join('')}
                                </div>

                                ${isOverUnder ? `
                                    <label class="flex flex-col gap-1 text-xs font-extrabold">
                                        <span>Chọn kèo Trên / Dưới:</span>
                                        <select onchange="TournamentClient.setBetField('betMarket', this.value)" class="sketch-input px-3 py-2 text-sm font-bold">${ouOptions}</select>
                                    </label>
                                    <div class="flex items-center gap-2">
                                        <button type="button" onclick="TournamentClient.setBetChoice('OVER')" class="btn-2d flex-1 py-2 text-xs font-extrabold ${choice === 'OVER' ? 'btn-2d-crimson' : 'btn-2d-cream'}">⬆️ TRÊN (OVER)</button>
                                        <button type="button" onclick="TournamentClient.setBetChoice('UNDER')" class="btn-2d flex-1 py-2 text-xs font-extrabold ${choice === 'UNDER' ? 'btn-2d-crimson' : 'btn-2d-cream'}">⬇️ DƯỚI (UNDER)</button>
                                    </div>
                                ` : `
                                    <label class="flex flex-col gap-1 text-xs font-extrabold">
                                        <span>Chọn thí sinh:</span>
                                        <select onchange="TournamentClient.setBetField('betTargetToken', this.value)" class="sketch-input px-3 py-2 text-sm font-bold">${finOptions}</select>
                                    </label>
                                `}

                                <div class="flex flex-wrap items-center gap-2">
                                    <input type="number" min="10" max="${me?.chips ?? 1000}" value="${state.betAmount}" onchange="TournamentClient.setBetField('betAmount', Number(this.value))" class="sketch-input w-24 px-2.5 py-1.5 font-mono text-sm font-extrabold">
                                    ${[50, 100, 250].map((v) => `<button type="button" onclick="TournamentClient.setBetField('betAmount', ${v})" class="btn-2d btn-2d-gold px-2.5 py-1.5 text-xs font-mono">+${v}</button>`).join('')}
                                    <button type="button" onclick="TournamentClient.setBetField('betAmount', ${me?.chips ?? 0})" class="btn-2d btn-2d-cream px-2.5 py-1.5 text-xs font-extrabold">ALL IN</button>
                                    <span class="text-xs font-extrabold text-[#2f6e30] ml-auto tabular-nums">Nhận: ~${estPayout} 🪙</span>
                                </div>

                                <button type="button" onclick="TournamentClient.placeBet()" class="btn-2d btn-2d-green w-full py-2.5 text-sm font-extrabold">🎯 XÁC NHẬN PICK'EMS</button>
                            </div>

                            <div class="lg:col-span-5 flat-subpanel-2d p-3 flex flex-col gap-2">
                                <div class="font-display text-sm font-extrabold">🧾 Pick'Ems Của Bạn (${(snap.myBets || []).length})</div>
                                <div class="flex flex-col gap-1.5 max-h-[240px] overflow-y-auto casino-scroll pr-1">
                                    ${myBetsHtml}
                                </div>
                            </div>
                        </div>
                    `}

                    <!-- Live Pick'Ems Vote Tally Board (shows voters progress e.g. 10/50, 20/50) -->
                    <div class="flat-subpanel-2d p-3 bg-[#fffaf0] flex flex-col gap-2">
                        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1b140f]/15 pb-1.5">
                            <span class="font-display text-xs sm:text-sm font-extrabold text-[#1b140f]">📊 Bảng Thống Kê Vote Pick'Ems Trực Tiếp (Top 3 Mỗi Hạng Mục)</span>
                            <span class="font-mono text-xs font-extrabold bg-[#1b140f] text-[#ffd266] px-2.5 py-0.5 rounded tabular-nums">Đã vote: ${votersCount}/${eligibleVotersCount}</span>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                            ${pickEmsByMarket.map((mkt) => `
                                <div class="bg-[#fff2be]/60 border-2 border-[#1b140f] rounded-lg p-2 flex flex-col gap-1">
                                    <div class="flex items-center justify-between gap-1 border-b border-[#1b140f]/15 pb-0.5">
                                        <span class="font-display text-xs font-extrabold text-[#d14031] truncate">${escapeHtml(mkt.title)}</span>
                                        <span class="font-mono text-[10px] font-extrabold text-[#5a422b] shrink-0 tabular-nums">${mkt.marketVotersCount ?? 0}/${mkt.eligibleVotersCount ?? eligibleVotersCount}</span>
                                    </div>
                                    ${Array.isArray(mkt.top3) && mkt.top3.length > 0 ? mkt.top3.map((entry, idx) => `
                                        <div class="flex items-center justify-between gap-1 text-[11px] font-bold px-1.5 py-0.5 rounded ${idx === 0 ? 'bg-[#ffd266]/65 text-[#1b140f]' : 'bg-[#fffaf0] text-[#3a291d]'}">
                                            <span class="truncate font-extrabold">#${idx + 1} ${escapeHtml(entry.avatar)} ${escapeHtml(entry.name)}</span>
                                            <span class="font-mono text-[10px] font-extrabold text-[#d14031] shrink-0 tabular-nums">${entry.pickCount}/${eligibleVotersCount}</span>
                                        </div>
                                    `).join('') : `<div class="text-[11px] italic text-[#6b4f35] py-1">Chưa có vote (0/${eligibleVotersCount})</div>`}
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <div class="flex justify-center pt-1">
                        ${snap.isOrganizer
                            ? `<button type="button" onclick="TournamentClient.startOrNextPhase()" class="btn-2d btn-2d-crimson px-8 py-3 text-base font-extrabold whitespace-nowrap">⚔️ KHÓA PICK'EMS &amp; BẮT ĐẦU CHUNG KẾT!</button>`
                            : `<div class="flat-card-2d px-5 py-2 text-xs sm:text-sm font-extrabold text-[#5a422b]">⏳ Chờ Quản trò bắt đầu Chung kết...</div>`
                        }
                    </div>
                </div>
            </div>
        `;
    }

    function renderPodiumHtml(snap, ceremonyKey) {
        const res = snap.podiumResult;
        if (!res) return '';
        const p3 = res.podium[2];
        const p2 = res.podium[1];
        const p1 = res.podium[0];
        const step = Number.isFinite(Number(state.podiumRevealStep)) ? Number(state.podiumRevealStep) : 0;
        const cKey = ceremonyKey || state.podiumCeremonyKey || `${snap.code}:${p1?.token || ''}:${res.finalsTurns || 0}`;
        const aw = res.awards || {};

        const myBetSummary = (snap.myBets || []).map((b) => `
            <div class="flex items-center justify-between text-xs font-bold px-2.5 py-1 rounded border border-[#1b140f]/30 ${b.status === 'WON' ? 'bg-[#e2f5dc]' : 'bg-[#fde2dc]'}">
                <span class="truncate">${escapeHtml(b.label)}</span>
                <span class="font-mono font-extrabold ${b.status === 'WON' ? 'text-[#2f6e30]' : 'text-[#9e2514]'}">
                    ${b.status === 'WON' ? `+${b.payout} 🪙` : `-${b.amount} 🪙`}
                </span>
            </div>
        `).join('');

        return `
            <div id="t-podium-stage" data-ceremony-key="${escapeHtml(cKey)}" data-step="${step}" class="t-podium-backdrop fixed inset-0 z-[210] overflow-y-auto casino-scroll p-3 sm:p-5 flex justify-center items-start">
                <div class="t-podium-beams fixed inset-0 pointer-events-none overflow-hidden z-0">
                    <div class="t-stage-beam is-left"></div>
                    <div class="t-stage-beam is-right"></div>
                    <div class="t-stage-beam is-center"></div>
                </div>
                <div class="t-podium-inner relative z-[1] w-full max-w-4xl p-4 sm:p-6 flex flex-col gap-5 my-auto">
                    <div class="text-center flex flex-col items-center gap-1">
                        <div class="font-display text-2xl sm:text-3xl font-extrabold text-[#ffd266] drop-shadow-[0_3px_0_#1b140f]">🏆 VINH DANH NHÀ VÔ ĐỊCH GIẢI ${escapeHtml(snap.code)}</div>
                    </div>

                    <!-- Sequential 3rd -> 2nd -> 1st Podium -->
                    <div class="grid grid-cols-3 gap-2.5 sm:gap-4 items-end pt-14">
                        <div class="t-pedestal-slot is-rank-2">
                            <div class="t-pedestal-spot"></div>
                            <div class="relative z-[1] flat-subpanel-2d p-3 sm:p-4 text-center bg-[#e5e7eb]">
                                <div class="text-2xl sm:text-3xl">🥈</div>
                                <div class="text-3xl sm:text-4xl my-1">${escapeHtml(p2?.avatar || '🐱')}</div>
                                <div class="font-display text-xs sm:text-sm font-extrabold truncate text-[#1b140f]">${escapeHtml(p2?.name || 'Á Quân')}</div>
                                <div class="font-mono text-xs font-bold text-[#5a422b]">${p2?.points || 0}đ</div>
                            </div>
                        </div>
                        <div class="t-pedestal-slot is-rank-1">
                            <div class="t-pedestal-spot"></div>
                            <div class="t-champion-card relative z-[1] flat-subpanel-2d p-4 sm:p-5 text-center bg-[#fff2be] border-[#d14031]">
                                <!-- Animated Crowning Rig descending onto the Champion's head -->
                                <div class="t-champion-avatar-stage relative inline-flex flex-col items-center justify-center my-1">
                                    <div class="t-champion-crown-rig" aria-hidden="true">
                                        <div class="t-crown-halo"></div>
                                        <div class="t-crown-shockwave"></div>
                                        <span class="t-crown-sparkle is-s1">✨</span>
                                        <span class="t-crown-sparkle is-s2">✨</span>
                                        <svg class="t-crown-svg" viewBox="0 0 64 48" fill="none">
                                            <path d="M6 38L11 14L24 26L32 8L40 26L53 14L58 38H6Z" fill="#facc15" stroke="#1b140f" stroke-width="3.5" stroke-linejoin="round"/>
                                            <rect x="6" y="37" width="52" height="7" rx="3" fill="#eab308" stroke="#1b140f" stroke-width="3"/>
                                            <circle cx="32" cy="8" r="4" fill="#ef4444" stroke="#1b140f" stroke-width="2.5"/>
                                            <circle cx="11" cy="14" r="3.5" fill="#38bdf8" stroke="#1b140f" stroke-width="2.2"/>
                                            <circle cx="53" cy="14" r="3.5" fill="#38bdf8" stroke="#1b140f" stroke-width="2.2"/>
                                            <circle cx="32" cy="27" r="3.5" fill="#ef4444" stroke="#1b140f" stroke-width="2"/>
                                        </svg>
                                    </div>
                                    <div class="t-champion-avatar text-5xl sm:text-6xl leading-none select-none">${escapeHtml(p1?.avatar || '🦁')}</div>
                                </div>
                                <div class="font-display text-sm sm:text-lg font-extrabold text-[#d14031] truncate mt-1">${escapeHtml(p1?.name || 'Quán Quân')}</div>
                                <div class="font-mono text-xs font-extrabold text-[#1b140f]">${p1?.points || 0}đ ${p1?.isWildcard ? '· 🎟️ Vé Vớt!' : ''}</div>
                            </div>
                        </div>
                        <div class="t-pedestal-slot is-rank-3">
                            <div class="t-pedestal-spot"></div>
                            <div class="relative z-[1] flat-subpanel-2d p-3 sm:p-4 text-center bg-[#fed7aa]">
                                <div class="text-2xl sm:text-3xl">🥉</div>
                                <div class="text-3xl sm:text-4xl my-1">${escapeHtml(p3?.avatar || '🦊')}</div>
                                <div class="font-display text-xs sm:text-sm font-extrabold truncate text-[#1b140f]">${escapeHtml(p3?.name || 'Hạng Ba')}</div>
                                <div class="font-mono text-xs font-bold text-[#5a422b]">${p3?.points || 0}đ</div>
                            </div>
                        </div>
                    </div>

                    <div class="t-podium-awards-section flex flex-col gap-4">
                        <!-- 3 Fun Awards -->
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div class="flat-subpanel-2d p-3 text-center">
                                <div class="text-xs font-extrabold text-[#d14031]">💣 Thánh Nhọ</div>
                                <div class="text-sm font-extrabold truncate text-[#1b140f]">${aw.unluckiest ? `${escapeHtml(aw.unluckiest.avatar)} ${escapeHtml(aw.unluckiest.name)}` : '—'}</div>
                                <div class="text-[11px] font-bold text-[#5a422b]">${escapeHtml(aw.unluckiest?.metric || 'Chưa có')}</div>
                            </div>
                            <div class="flat-subpanel-2d p-3 text-center">
                                <div class="text-xs font-extrabold text-[#b45309]">✋ Kẻ Gây Rối</div>
                                <div class="text-sm font-extrabold truncate text-[#1b140f]">${aw.troublemaker ? `${escapeHtml(aw.troublemaker.avatar)} ${escapeHtml(aw.troublemaker.name)}` : '—'}</div>
                                <div class="text-[11px] font-bold text-[#5a422b]">${escapeHtml(aw.troublemaker?.metric || 'Chưa có')}</div>
                            </div>
                            <div class="flat-subpanel-2d p-3 text-center">
                                <div class="text-xs font-extrabold text-[#7e22ce]">🎯 Vua Pick'Ems</div>
                                <div class="text-sm font-extrabold truncate text-[#1b140f]">${aw.oracleBettor ? `${escapeHtml(aw.oracleBettor.avatar)} ${escapeHtml(aw.oracleBettor.name)}` : '—'}</div>
                                <div class="text-[11px] font-bold text-[#5a422b]">${escapeHtml(aw.oracleBettor?.metric || 'Chưa có')}</div>
                            </div>
                        </div>

                        ${myBetSummary ? `
                            <div class="flat-subpanel-2d p-2.5 flex flex-col gap-1.5">
                                <div class="font-display text-xs font-extrabold text-[#1b140f]">🪙 Kết Quả Pick'Ems Của Bạn (Tổng chip: ${snap.me?.chips ?? 0} 🪙)</div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[110px] overflow-y-auto casino-scroll">${myBetSummary}</div>
                            </div>
                        ` : ''}

                        <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
                            <button type="button" onclick="TournamentClient.copyShareSummary()" class="btn-2d btn-2d-gold px-3.5 py-2 text-xs font-extrabold whitespace-nowrap">📋 Sao Chép Tổng Kết</button>
                            <button type="button" onclick="TournamentClient.exportData('json')" class="btn-2d btn-2d-cream px-3.5 py-2 text-xs font-extrabold whitespace-nowrap">📥 Xuất JSON</button>
                            <button type="button" onclick="TournamentClient.exportData('csv')" class="btn-2d btn-2d-cream px-3.5 py-2 text-xs font-extrabold whitespace-nowrap">📊 Xuất CSV</button>
                            ${snap.isOrganizer ? `<button type="button" onclick="TournamentClient.rematch()" class="btn-2d btn-2d-green px-4 py-2 text-xs font-extrabold whitespace-nowrap">🔄 Tái Đấu Nhanh</button>` : ''}
                            <button type="button" onclick="TournamentClient.leaveTournament()" class="btn-2d btn-2d-crimson px-4 py-2 text-xs font-extrabold whitespace-nowrap">🏠 Về Sảnh Chính</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // ==================== IN-GAME TOURNAMENT HUD ====================
    function updateTurnTimerDom() {
        // Turn timer is rendered directly on the active player's circular avatar ring in game.js.
    }

    function renderHudOnly() {
        const root = ensureRootMount();
        let hud = document.getElementById('t-ingame-hud');
        if (!hud) {
            hud = document.createElement('div');
            hud.id = 't-ingame-hud';
            root.appendChild(hud);
        }

        const snap = state.snapshot;
        if (typeof updateTournamentMenuVisibility === 'function') {
            updateTournamentMenuVisibility();
        }
        if (!state.active || !snap || state.inWarmupMatch || (snap.phase !== 'GROUP_PLAY' && snap.phase !== 'FINALS_PLAY')) {
            if (hud.innerHTML !== '') hud.innerHTML = '';
            state.lastHudSig = '';
            return;
        }

        const t = state.tableState;
        const me = snap.me;
        const canFreeSpec = Boolean(me?.canFreeSpectate);
        const tablesList = snap.tablesSummary || [];
        const currentTableId = t?.tournamentTable?.tableId || (canFreeSpec ? me?.watchingTableId : me?.tableId) || '';
        const currentTableSummary = tablesList.find((tb) => tb.tableId === currentTableId) || null;
        const currentTableLabel = t?.tournamentTable?.tableLabel || currentTableSummary?.tableLabel || (snap.phase === 'FINALS_PLAY' ? 'CHUNG KẾT' : `Vòng ${snap.currentRound}`);
        const currentSpectatorCount = Number(t?.tournamentTable?.spectatorCount ?? currentTableSummary?.spectatorCount ?? 0);
        const myAssignedTableSummary = me?.tableId ? tablesList.find((tb) => tb.tableId === me.tableId) : null;
        const activeTablesList = tablesList.filter((tb) => !tb.finished);
        const activeTablesCount = activeTablesList.length;
        const isPlayerFromFinishedTable = Boolean(
            snap.phase === 'GROUP_PLAY' &&
            me?.role === 'player' &&
            (myAssignedTableSummary?.finished || me?.eliminated || t?.winner) &&
            activeTablesCount > 0
        );
        const isWaitingGroupEnd = Boolean(!canFreeSpec && me?.role === 'player' && (me?.eliminated || t?.winner));

        const hudSig = [
            snap.phase,
            snap.currentRound,
            snap.paused ? 1 : 0,
            snap.totalContestants,
            currentTableId,
            currentTableLabel,
            currentSpectatorCount,
            t?.winner?.name || '',
            me?.eliminated ? 1 : 0,
            me?.role || '',
            canFreeSpec ? 1 : 0,
            snap.broadcastBanner?.id || 0,
            state.bxhDrawerOpen ? 1 : 0,
            state.orgDrawerOpen ? 1 : 0,
            state.tablesDrawerOpen ? 1 : 0,
            state.specChatOpen ? 1 : 0,
            state.betsDrawerOpen ? 1 : 0,
            state.specUnread,
            canFreeSpec ? state.specChatMessages.length : 0,
            (snap.myBets || []).length,
            JSON.stringify(tablesList.map((tb) => `${tb.tableId}:${tb.aliveCount}:${tb.finished}:${tb.spectatorCount || 0}`)),
            state.bxhDrawerOpen ? JSON.stringify((snap.leaderboard || []).map(p => `${p.rank}:${p.points}:${p.eliminated}`)) : '',
            state.orgDrawerOpen ? JSON.stringify((snap.leaderboard || []).filter(p => !p.isBot && !p.eliminated).map(p => p.token)) : '',
            (state.betsDrawerOpen && snap.phase === 'FINALS_PLAY') ? `${snap.finalsTracker?.totalTurns || 0}:${snap.finalsTracker?.totalNopes || 0}:${JSON.stringify(snap.pickEmsByMarket || [])}` : '',
        ].join('|');

        if (hudSig === state.lastHudSig) return;
        state.lastHudSig = hudSig;

        const activeEl = document.activeElement;
        const activeId = activeEl && activeEl.id && hud.contains(activeEl) ? activeEl.id : '';
        const activeVal = (activeId && typeof activeEl.value === 'string') ? activeEl.value : null;

        const bannerHtml = snap.broadcastBanner ? `
            <div class="fixed top-[54px] left-1/2 -translate-x-1/2 z-[95] pointer-events-none max-w-[92vw]">
                <div class="bg-[#d14031] text-[#fff8ea] border-2 border-[#1b140f] px-4 py-1 rounded-full font-display text-xs sm:text-sm font-extrabold shadow-[0_4px_0_#1b140f] truncate">
                    📢 ${escapeHtml(snap.broadcastBanner.text)}
                </div>
            </div>
        ` : '';

        const totalAliveAcrossTables = tablesList.reduce((acc, tb) => acc + (tb.aliveCount || 0), 0);
        const totalSeatsAcrossTables = tablesList.reduce((acc, tb) => acc + (tb.totalSeats || 0), 0);

        const tablesDrawerHtml = state.tablesDrawerOpen ? `
            <div class="fixed top-[102px] right-3 z-[97] w-[340px] max-w-[94vw] flat-modal-2d p-3 flex flex-col gap-2 max-h-[68dvh]">
                <div class="flex items-center justify-between border-b border-[#1b140f]/20 pb-1.5">
                    <div>
                        <span class="font-display text-xs font-extrabold">🪑 Các Bàn Đấu (${activeTablesCount}/${tablesList.length} đang đấu)</span>
                        <div class="text-[10px] font-bold text-[#5a422b] tabular-nums">Còn ${totalAliveAcrossTables}/${totalSeatsAcrossTables} thí sinh đang sống</div>
                    </div>
                    <button type="button" onclick="TournamentClient.toggleDrawer('tables')" class="btn-2d-mini">✕</button>
                </div>
                <div class="flex flex-col gap-1.5 overflow-y-auto casino-scroll pr-0.5 text-xs">
                    ${tablesList.map((tb) => {
                        const isMyTable = Boolean((me?.tableId && me.tableId === tb.tableId) || (!canFreeSpec && currentTableId === tb.tableId));
                        const isViewingThis = Boolean(currentTableId === tb.tableId);
                        const specCnt = Number(tb.spectatorCount || 0);
                        return `
                            <div class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border-2 border-[#1b140f] ${isMyTable || isViewingThis ? 'bg-[#fff2be]' : 'bg-[#fffaf0]'}">
                                <div class="min-w-0">
                                    <div class="font-extrabold text-[#1b140f] truncate flex flex-wrap items-center gap-1">
                                        <span>Bàn ${tb.tableIndex}</span>
                                        ${isMyTable ? '<span class="text-[10px] font-mono bg-[#ffd266] px-1.5 py-0.5 rounded border border-[#1b140f]">Bàn bạn</span>' : ''}
                                        ${specCnt > 0 ? `<span class="text-[10px] font-mono bg-[#1b140f] text-[#4ade80] px-1.5 py-0.5 rounded border border-[#4ade80]/60 tabular-nums" title="Số người đang xem bàn này">👁️ ${specCnt}</span>` : ''}
                                    </div>
                                    <div class="font-mono text-[11px] font-bold tabular-nums ${tb.finished ? 'text-[#2f6e30]' : 'text-[#5a422b]'}">
                                        ${tb.finished
                                            ? `🏁 Đã xong · ${escapeHtml(tb.winnerName || 'Có người thắng')}`
                                            : `🟢 Còn ${tb.aliveCount}/${tb.totalSeats} người`}
                                    </div>
                                </div>
                                <div class="flex items-center gap-1 shrink-0">
                                    ${canFreeSpec ? `
                                        <button type="button" onclick="TournamentClient.watchTable('${escapeHtml(tb.tableId)}')"
                                                class="btn-2d ${isViewingThis ? 'btn-2d-gold' : (tb.finished ? 'btn-2d-cream' : 'btn-2d-green')} px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap shrink-0">
                                            ${isViewingThis ? 'Đang xem' : (tb.finished ? '👁️ Xem lại' : '👁️ Xem bàn')}
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
                        `;
                    }).join('') || '<div class="text-xs text-[#6b4f35] italic text-center py-3">Chưa có bàn đấu...</div>'}
                </div>
            </div>
        ` : '';

        const bxhDrawerHtml = state.bxhDrawerOpen ? `
            <div class="fixed top-[102px] right-3 z-[97] w-[280px] max-w-[90vw] flat-modal-2d p-3 flex flex-col gap-2 max-h-[60dvh]">
                <div class="flex items-center justify-between border-b border-[#1b140f]/20 pb-1.5">
                    <span class="font-display text-xs font-extrabold">📊 BXH Giải Đấu (${(snap.leaderboard || []).length})</span>
                    <button type="button" onclick="TournamentClient.toggleDrawer('bxh')" class="btn-2d-mini">✕</button>
                </div>
                <div class="flex flex-col gap-1 overflow-y-auto casino-scroll pr-0.5 text-xs">
                    ${(snap.leaderboard || []).map((p) => `
                        <div class="flex items-center justify-between gap-1 px-2 py-1 rounded border border-[#1b140f]/20 ${p.token === me?.token ? 'bg-[#fff2be] font-extrabold' : (p.eliminated ? 'bg-[#e5e7eb] opacity-70' : 'bg-[#fffaf0]')}">
                            <span class="truncate">${p.rank}. ${escapeHtml(p.avatar)} ${escapeHtml(p.name)}</span>
                            <span class="font-mono font-extrabold shrink-0 tabular-nums">${p.points}đ</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : '';

        const orgDrawerHtml = (snap.isOrganizer && state.orgDrawerOpen) ? `
            <div class="fixed top-[102px] right-3 z-[97] w-[300px] max-w-[92vw] flat-modal-2d p-3 flex flex-col gap-2.5 max-h-[65dvh] overflow-y-auto casino-scroll">
                <div class="flex items-center justify-between border-b border-[#1b140f]/20 pb-1.5">
                    <span class="font-display text-xs font-extrabold">🎛️ Bảng Điều Khiển Quản Trò</span>
                    <button type="button" onclick="TournamentClient.toggleDrawer('org')" class="btn-2d-mini">✕</button>
                </div>
                <button type="button" onclick="TournamentClient.togglePause()" class="btn-2d ${snap.paused ? 'btn-2d-green' : 'btn-2d-gold'} py-2 text-xs font-extrabold">
                    ${snap.paused ? '▶ Tiếp Tục Toàn Bộ Các Bàn' : '⏸️ Tạm Dừng Toàn Bộ Giải'}
                </button>
                <div class="flex items-center gap-1.5">
                    <input id="t-broadcast-input" type="text" maxlength="120" placeholder="Thông báo toàn giải..." class="sketch-input flex-1 px-2.5 py-1.5 text-xs font-bold">
                    <button type="button" onclick="TournamentClient.sendBroadcast()" class="btn-2d btn-2d-crimson px-2.5 py-1.5 text-xs shrink-0">Gửi</button>
                </div>
                <div class="text-[11px] font-extrabold text-[#5a422b]">Chuyển sang Khán giả:</div>
                <div class="flex flex-col gap-1 max-h-[160px] overflow-y-auto casino-scroll">
                    ${(snap.leaderboard || []).filter((p) => !p.isBot && !p.eliminated && p.token !== snap.me?.token).map((p) => `
                        <div class="flex items-center justify-between gap-1 bg-[#fffaf0] px-2 py-1 rounded border border-[#1b140f]/20 text-xs">
                            <span class="truncate">${escapeHtml(p.avatar)} ${escapeHtml(p.name)}</span>
                            <button type="button" onclick="TournamentClient.kickToSpectator('${escapeHtml(p.token)}')" class="btn-2d btn-2d-crimson px-2 py-0.5 text-[10px]">Chuyển 👁️</button>
                        </div>
                    `).join('') || '<div class="text-[11px] text-[#6b4f35] italic">Không có thí sinh khác online.</div>'}
                </div>
            </div>
        ` : '';

        // Quick table switcher banner when a player's table finishes while other tables are still playing
        const finishedTableSwitchBarHtml = (canFreeSpec && isPlayerFromFinishedTable) ? `
            <div class="fixed bottom-16 left-1/2 -translate-x-1/2 z-[95] flex flex-col items-center gap-1.5 max-w-[94vw] pointer-events-auto">
                <div class="flat-card-2d px-3.5 py-2 bg-[#fff2be] flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold text-[#1b140f] shadow-[0_4px_0_#1b140f]">
                    <span>🏁 Bàn của bạn đã xong! Còn <b>${activeTablesCount}</b> bàn đang đấu:</span>
                    <div class="flex flex-wrap items-center gap-1">
                        ${activeTablesList.slice(0, 4).map((tb) => `
                            <button type="button" onclick="TournamentClient.watchTable('${escapeHtml(tb.tableId)}')"
                                    class="btn-2d ${currentTableId === tb.tableId ? 'btn-2d-crimson' : 'btn-2d-green'} px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap">
                                👁️ Bàn ${tb.tableIndex} (${tb.aliveCount}/${tb.totalSeats})
                            </button>
                        `).join('')}
                        <button type="button" onclick="TournamentClient.toggleDrawer('tables')" class="btn-2d btn-2d-gold px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap">
                            🪑 Tất cả bàn
                        </button>
                    </div>
                </div>
            </div>
        ` : '';

        const specSwitcherHtml = canFreeSpec ? `
            ${finishedTableSwitchBarHtml}
            <div class="t-spec-emoji-dock" role="group" aria-label="Thả cảm xúc">
                ${['😂', '😱', '🔥', '💀', '👏'].map((em) => `
                    <button type="button" onclick="TournamentClient.sendTableEmoji('${em}')" class="t-spec-emoji-btn" title="Thả ${em}">${em}</button>
                `).join('')}
            </div>
        ` : (isWaitingGroupEnd ? `
            <div class="fixed bottom-3 left-1/2 -translate-x-1/2 z-[95] flex flex-col items-center gap-1.5 max-w-[94vw]">
                <div class="flat-card-2d px-3.5 py-2 bg-[#fff2be] flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold text-[#1b140f]">
                    <span>${me?.eliminated
                        ? '💥 Đã nổ — Chờ vòng tiếp theo'
                        : `🏁 Bàn đã xong (${escapeHtml(t?.winner?.name || 'Đã có người thắng')})`}</span>
                    <button type="button" onclick="TournamentClient.toggleDrawer('tables')" class="btn-2d btn-2d-gold px-2.5 py-1 text-[11px] whitespace-nowrap">
                        🪑 Các Bàn
                    </button>
                </div>
            </div>
        ` : '');

        // Finals Pick'Ems Live Summary Board (shows My Pick'Ems + Top 3 highest picks per category on separate lines)
        const pickEmsByMarket = Array.isArray(snap.pickEmsByMarket) ? snap.pickEmsByMarket : [];
        const betsDrawerHtml = (state.betsDrawerOpen && snap.phase === 'FINALS_PLAY') ? `
            <div class="fixed top-[102px] right-3 z-[97] w-[350px] max-w-[94vw] flat-modal-2d p-3.5 flex flex-col gap-2.5 max-h-[74dvh] overflow-y-auto casino-scroll shadow-[0_6px_0_#1b140f]">
                <div class="flex items-center justify-between border-b-2 border-[#1b140f]/20 pb-1.5">
                    <div>
                        <span class="font-display text-xs sm:text-sm font-extrabold text-[#d14031]">🎯 Bảng Tổng Hợp Pick'Ems Chung Kết</span>
                        <div class="text-[11px] font-bold text-[#5a422b]">
                            Đã vote: <b>${snap.pickEmsVotersCount ?? 0}/${snap.pickEmsEligibleVotersCount ?? snap.totalContestants ?? 0}</b> · Lượt: <b>${snap.finalsTracker?.totalTurns || 0}</b> · Nope: <b>${snap.finalsTracker?.totalNopes || 0}</b>
                        </div>
                    </div>
                    <button type="button" onclick="TournamentClient.toggleDrawer('bets')" class="btn-2d-mini">✕</button>
                </div>

                <!-- 1. Pick'Ems mình đã chọn -->
                <div class="flat-subpanel-2d p-2.5 bg-[#fff2be] flex flex-col gap-1.5">
                    <div class="font-display text-xs font-extrabold text-[#1b140f]">🧾 Pick'Ems Bạn Đã Chọn (${(snap.myBets || []).length})</div>
                    ${(snap.myBets || []).length > 0 ? `
                        <div class="flex flex-col gap-1 max-h-[120px] overflow-y-auto casino-scroll text-xs">
                            ${(snap.myBets || []).map((b) => `
                                <div class="bg-[#fffaf0] border border-[#1b140f]/30 rounded px-2 py-1 flex items-center justify-between gap-2">
                                    <span class="font-extrabold truncate text-[#1b140f]">${escapeHtml(b.label)}</span>
                                    <span class="font-mono text-[11px] font-extrabold text-[#2f6e30] shrink-0">${b.amount} 🪙</span>
                                </div>
                            `).join('')}
                        </div>
                    ` : `
                        <div class="text-[11px] font-bold text-[#6b4f35] italic">
                            ${me?.isFinalist ? '👑 Bạn là thí sinh thi đấu Chung Kết.' : 'Bạn chưa đặt Pick\'Ems nào ở ván này.'}
                        </div>
                    `}
                </div>

                <!-- 2. Top 3 Pick'Ems cao nhất từng hạng mục -->
                <div class="flex flex-col gap-2">
                    <div class="font-display text-xs font-extrabold text-[#1b140f]">🔥 Top 3 Được Pick Nhiều Nhất Mỗi Loại</div>
                    ${pickEmsByMarket.map((mkt) => `
                        <div class="flat-subpanel-2d p-2 bg-[#fffaf0] flex flex-col gap-1">
                            <div class="flex items-center justify-between border-b border-[#1b140f]/15 pb-0.5">
                                <span class="font-display text-xs font-extrabold text-[#d14031]">${escapeHtml(mkt.title)}</span>
                                <span class="font-mono text-[10px] font-extrabold text-[#5a422b] tabular-nums">${mkt.marketVotersCount ?? 0}/${mkt.eligibleVotersCount ?? snap.pickEmsEligibleVotersCount ?? 0} vote</span>
                            </div>
                            ${Array.isArray(mkt.top3) && mkt.top3.length > 0 ? mkt.top3.map((entry, idx) => `
                                <div class="flex items-center justify-between gap-2 text-xs font-bold px-1.5 py-0.5 rounded ${idx === 0 ? 'bg-[#fff2be] text-[#1b140f]' : 'text-[#3a291d]'}">
                                    <span class="truncate font-extrabold">#${idx + 1} ${escapeHtml(entry.lineText)}</span>
                                    <span class="font-mono text-[10px] font-extrabold text-[#5a422b] shrink-0 tabular-nums">${escapeHtml(entry.voteRatioText || `${entry.pickCount}`)} · ${entry.totalChips} 🪙</span>
                                </div>
                            `).join('') : `<div class="text-[11px] italic text-[#6b4f35] px-1">Chưa có lượt pick nào</div>`}
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : '';

        const specChatDrawerHtml = (canFreeSpec && state.specChatOpen) ? `
            <div class="fixed bottom-[76px] left-3 z-[97] w-[300px] max-w-[90vw] flat-modal-2d p-3 flex flex-col gap-2">
                <div class="flex items-center justify-between border-b border-[#1b140f]/20 pb-1">
                    <span class="font-display text-xs font-extrabold">💬 Kênh Khán Giả</span>
                    <button type="button" onclick="TournamentClient.toggleDrawer('specChat')" class="btn-2d-mini">✕</button>
                </div>
                <div class="flex flex-col gap-1 h-[170px] overflow-y-auto casino-scroll pr-1 text-xs">
                    ${state.specChatMessages.map((m) => `
                        <div class="bg-[#fffaf0] border border-[#1b140f]/20 rounded px-2 py-1">
                            <span class="font-extrabold text-[#d14031]">${escapeHtml(m.senderAvatar)} ${escapeHtml(m.senderName)}:</span>
                            <span class="font-semibold">${escapeHtml(m.text)}</span>
                        </div>
                    `).join('') || '<div class="text-[#6b4f35] italic text-center py-6">Chưa có tin nhắn...</div>'}
                </div>
                <form onsubmit="event.preventDefault(); TournamentClient.sendSpecChat();" class="flex items-center gap-1.5">
                    <input id="t-spec-chat-input" type="text" maxlength="160" placeholder="Bình luận..." class="sketch-input flex-1 px-2.5 py-1.5 text-xs">
                    <button type="submit" class="btn-2d btn-2d-crimson px-2.5 py-1.5 text-xs shrink-0">Gửi</button>
                </form>
            </div>
        ` : '';

        hud.innerHTML = `
            ${bannerHtml}
            <div class="fixed top-[54px] left-2.5 right-2.5 z-[93] flex items-center justify-between gap-2 pointer-events-none">
                <div class="flex items-center gap-1.5 pointer-events-auto flex-wrap">
                    <span class="bg-[#1b140f] text-[#ffd266] border-2 border-[#ffd266]/60 px-2.5 py-0.5 rounded-md font-display text-xs font-extrabold whitespace-nowrap">
                        🏆 ${escapeHtml(currentTableLabel)}
                    </span>
                    ${currentSpectatorCount > 0 ? `
                        <span class="bg-[#1b140f] text-[#4ade80] border-2 border-[#4ade80]/70 px-2.5 py-0.5 rounded-md font-mono text-xs font-extrabold whitespace-nowrap inline-flex items-center gap-1 shadow-[0_2px_0_#1b140f]" title="Số người đang xem bàn này">
                            <span>👁️</span><span>${currentSpectatorCount}</span>
                        </span>
                    ` : ''}
                </div>
                <div class="flex items-center gap-1.5 pointer-events-auto flex-wrap justify-end">
                    ${snap.phase === 'FINALS_PLAY' ? `
                        <button type="button" onclick="TournamentClient.toggleDrawer('bets')" class="btn-2d ${state.betsDrawerOpen ? 'btn-2d-crimson' : 'btn-2d-gold'} px-2.5 py-1 text-xs font-extrabold whitespace-nowrap">🎯 Pick'Ems</button>
                    ` : ''}
                    <button type="button" onclick="TournamentClient.toggleDrawer('tables')" class="btn-2d ${state.tablesDrawerOpen ? 'btn-2d-crimson' : 'btn-2d-cream'} px-2.5 py-1 text-xs font-extrabold whitespace-nowrap">🪑 Các Bàn</button>
                    <button type="button" onclick="TournamentClient.toggleDrawer('bxh')" class="btn-2d ${state.bxhDrawerOpen ? 'btn-2d-crimson' : 'btn-2d-gold'} px-2.5 py-1 text-xs font-extrabold whitespace-nowrap">📊 BXH</button>
                    ${snap.isOrganizer ? `<button type="button" onclick="TournamentClient.toggleDrawer('org')" class="btn-2d btn-2d-crimson px-2.5 py-1 text-xs font-extrabold whitespace-nowrap">🎛️ Quản trò</button>` : ''}
                </div>
            </div>
            ${tablesDrawerHtml}
            ${bxhDrawerHtml}
            ${orgDrawerHtml}
            ${specSwitcherHtml}
            ${specChatDrawerHtml}
            ${betsDrawerHtml}
        `;

        if (activeId) {
            const restored = document.getElementById(activeId);
            if (restored && typeof restored.focus === 'function') {
                if (activeVal !== null && 'value' in restored) restored.value = activeVal;
                try { restored.focus({ preventScroll: true }); } catch (_) {}
            }
        }
    }

    // ==================== PUBLIC CLIENT ACTIONS ====================
    const TournamentClient = {
        isActive() { return !!state.active; },
        isInWarmup() { return !!state.inWarmupMatch; },
        isOrganizer() { return Boolean(state.snapshot?.isOrganizer); },

        init() {
            renderLobbyEntryCard();
            checkSavedTournamentSession();
        },

        createTournament() {
            const prof = getProfile();
            const customCodeInp = document.getElementById('t-create-code-input');
            const customCode = customCodeInp ? customCodeInp.value.trim() : '';
            openTournamentSocket({
                type: 'TOURNAMENT_CREATE',
                token: getMyToken(),
                name: prof.name,
                avatar: prof.avatar,
                role: 'player',
                customCode: customCode || undefined,
            });
        },

        joinTournament(forcedCode) {
            const inp = document.getElementById('t-join-code-input');
            const raw = forcedCode || (inp ? inp.value : '');
            const code = String(raw || '').trim();
            if (!code) {
                showToast('Vui lòng nhập mã giải!', true);
                return;
            }
            const prof = getProfile();
            openTournamentSocket({
                type: 'TOURNAMENT_JOIN',
                code,
                token: getMyToken(),
                sessionSecret: getStoredSecret(code),
                name: prof.name,
                avatar: prof.avatar,
                role: 'player',
            });
        },

        dismissRejoin(code) {
            clearSession(code);
            document.getElementById('t-rejoin-banner')?.remove();
        },

        leaveTournament(skipConfirm = false) {
            if (!skipConfirm && typeof openAppConfirm === 'function') {
                openAppConfirm('Bạn có chắc muốn rời giải đấu để về sảnh chính?', () => {
                    TournamentClient.leaveTournament(true);
                });
                return;
            }
            const oldCode = state.code;
            clearSession(oldCode);
            clearPodiumTimers();
            if (typeof SoundFX !== 'undefined' && typeof SoundFX.stopSpecialVictoryMusicAndResumeNormal === 'function') {
                SoundFX.stopSpecialVictoryMusicAndResumeNormal();
            }
            if (typeof VoiceChat !== 'undefined') {
                VoiceChat.leave(true);
            }
            closeSocket(true);
            state.active = false;
            state.inWarmupMatch = false;
            state.snapshot = null;
            state.tableState = null;
            state.code = '';
            state.podiumRevealStep = 0;
            state.podiumCeremonyKey = '';
            state.tablesDrawerOpen = false;
            state.bxhDrawerOpen = false;
            state.orgDrawerOpen = false;
            state.betsDrawerOpen = false;
            state.specChatOpen = false;
            state.specUnread = 0;
            state.specChatMessages = [];
            state.lastHudSig = '';
            state.lobbySetupTab = 'rules';
            state.deckSearchQuery = '';
            state.assignSelectedToken = '';
            state.assignSearchQuery = '';
            state.assignDragToken = '';
            if (typeof window.abortWarmupToTournament === 'function') {
                window.abortWarmupToTournament();
            }
            if (typeof setArenaVisible === 'function') setArenaVisible(false);
            renderAll();
        },

        copyCode() {
            if (!state.code) return;
            navigator.clipboard?.writeText(state.code).catch(() => {});
            showToast(`📋 Đã sao chép mã giải ${state.code}!`);
        },

        updateSetting(key, val) {
            sendWs({ type: 'TOURNAMENT_CONFIG', settings: { [key]: val } });
        },

        refreshLobby() {
            renderOverlayStage();
        },

        refreshHud() {
            state.lastHudSig = '';
            renderHudOnly();
        },

        setLobbySetupTab(tab) {
            state.lobbySetupTab = (tab === 'deck' || tab === 'tables') ? tab : 'rules';
            renderOverlayStage();
        },

        randomizeTables() {
            if (!state.snapshot?.isOrganizer) return;
            state.assignSelectedToken = '';
            sendWs({ type: 'TOURNAMENT_ARRANGE_TABLES', action: 'randomize' });
        },

        resetTablesRandom() {
            if (!state.snapshot?.isOrganizer) return;
            state.assignSelectedToken = '';
            sendWs({ type: 'TOURNAMENT_ARRANGE_TABLES', action: 'reset_random' });
        },

        clearAssignSelection() {
            state.assignSelectedToken = '';
            renderOverlayStage();
        },

        onAssignSearchInput(q) {
            state.assignSearchQuery = String(q || '');
            const grid = document.getElementById('t-assign-tables-scroll');
            if (!grid || !state.snapshot?.lobbyTablePlan) return;
            grid.innerHTML = buildTournamentAssignTablesGridHtml(
                state.snapshot.lobbyTablePlan,
                Boolean(state.snapshot.isOrganizer),
                state.assignSearchQuery
            );
        },

        onClickAssignPlayer(token) {
            if (!state.snapshot?.isOrganizer || !token) return;
            if (!state.assignSelectedToken) {
                state.assignSelectedToken = token;
                renderOverlayStage();
                return;
            }
            if (state.assignSelectedToken === token) {
                state.assignSelectedToken = '';
                renderOverlayStage();
                return;
            }
            const tokenA = state.assignSelectedToken;
            state.assignSelectedToken = '';
            sendWs({ type: 'TOURNAMENT_ARRANGE_TABLES', action: 'swap', tokenA, tokenB: token });
        },

        moveSelectedToTable(tableIndex) {
            if (!state.snapshot?.isOrganizer || !state.assignSelectedToken) return;
            const tok = state.assignSelectedToken;
            state.assignSelectedToken = '';
            sendWs({ type: 'TOURNAMENT_ARRANGE_TABLES', action: 'move', token: tok, targetTableIndex: Number(tableIndex) });
        },

        onDragStartAssign(ev, token) {
            if (!state.snapshot?.isOrganizer || !token) return;
            state.assignDragToken = token;
            try {
                if (ev && ev.dataTransfer) {
                    ev.dataTransfer.effectAllowed = 'move';
                    ev.dataTransfer.setData('text/plain', token);
                }
            } catch (_) {}
        },

        onDragEndAssign() {
            state.assignDragToken = '';
        },

        onDropAssignTable(ev, tableIndex) {
            if (!state.snapshot?.isOrganizer) return;
            if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
            let tok = state.assignDragToken;
            if (!tok) {
                try { tok = ev?.dataTransfer?.getData('text/plain') || ''; } catch (_) {}
            }
            state.assignDragToken = '';
            if (!tok) return;
            state.assignSelectedToken = '';
            sendWs({ type: 'TOURNAMENT_ARRANGE_TABLES', action: 'move', token: tok, targetTableIndex: Number(tableIndex) });
        },

        onDropAssignPlayer(ev, targetToken) {
            if (!state.snapshot?.isOrganizer) return;
            if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
            let tokA = state.assignDragToken;
            if (!tokA) {
                try { tokA = ev?.dataTransfer?.getData('text/plain') || ''; } catch (_) {}
            }
            state.assignDragToken = '';
            if (!tokA || !targetToken || tokA === targetToken) return;
            state.assignSelectedToken = '';
            sendWs({ type: 'TOURNAMENT_ARRANGE_TABLES', action: 'swap', tokenA: tokA, tokenB: targetToken });
        },

        setDeckSizeMode(mode) {
            if (!state.snapshot?.isOrganizer) return;
            const dc = getNormalizedTournamentDeckConfig(state.snapshot);
            dc.deckSizeMode = (mode === 'compact' || mode === 'custom') ? mode : 'full';
            if (dc.deckSizeMode !== 'custom') {
                dc.customCardCounts = null;
            }
            sendWs({ type: 'TOURNAMENT_CONFIG', settings: { deckConfig: dc } });
        },

        setDeckCustomCount(val) {
            if (!state.snapshot?.isOrganizer) return;
            const dc = getNormalizedTournamentDeckConfig(state.snapshot);
            dc.deckSizeMode = 'custom';
            dc.customDeckCount = Math.max(20, Math.min(2000, parseInt(val, 10) || 80));
            dc.customCardCounts = null;
            sendWs({ type: 'TOURNAMENT_CONFIG', settings: { deckConfig: dc } });
        },

        toggleDeckExpansion(key, checked) {
            if (!state.snapshot?.isOrganizer) return;
            const dc = getNormalizedTournamentDeckConfig(state.snapshot);
            dc.expansions[key] = Boolean(checked);
            if (!dc.customCardCounts) {
                // Keep auto-scaled balanced deck synced when toggling expansion
            }
            sendWs({ type: 'TOURNAMENT_CONFIG', settings: { deckConfig: dc } });
        },

        adjustDeckCardCount(cardKey, delta, evt) {
            if (!state.snapshot?.isOrganizer) return;
            const dc = getNormalizedTournamentDeckConfig(state.snapshot);
            const counts = getEffectiveTournamentCardCounts(state.snapshot, dc);
            const maxCards = (typeof MAX_CUSTOM_DECK_CARDS === 'number') ? MAX_CUSTOM_DECK_CARDS : 2000;
            const step = (evt && evt.shiftKey) ? delta * 5 : delta;
            const cur = Math.max(0, parseInt(counts[cardKey], 10) || 0);
            const totalBefore = Object.values(counts).reduce((a, b) => a + (parseInt(b, 10) || 0), 0);
            let nextVal = Math.max(0, cur + step);
            if (nextVal > cur) {
                const roomLeft = Math.max(0, maxCards - totalBefore);
                nextVal = cur + Math.min(nextVal - cur, roomLeft);
            }
            if (nextVal === cur) return;
            counts[cardKey] = nextVal;
            const newTotal = Object.values(counts).reduce((a, b) => a + (parseInt(b, 10) || 0), 0);
            dc.deckSizeMode = 'custom';
            dc.customDeckCount = Math.max(20, Math.min(maxCards, newTotal));
            dc.customCardCounts = counts;
            sendWs({ type: 'TOURNAMENT_CONFIG', settings: { deckConfig: dc } });
        },

        resetDeckCardCounts() {
            if (!state.snapshot?.isOrganizer) return;
            const dc = getNormalizedTournamentDeckConfig(state.snapshot);
            dc.customCardCounts = null;
            sendWs({ type: 'TOURNAMENT_CONFIG', settings: { deckConfig: dc } });
        },

        onDeckSearchInput(q) {
            state.deckSearchQuery = String(q || '');
            const grid = document.getElementById('t-deck-card-grid');
            if (!grid || !state.snapshot) return;
            const dc = getNormalizedTournamentDeckConfig(state.snapshot);
            const counts = getEffectiveTournamentCardCounts(state.snapshot, dc);
            const totalCards = Object.values(counts).reduce((a, b) => a + (parseInt(b, 10) || 0), 0);
            grid.innerHTML = buildTournamentDeckGridRowsHtml(counts, totalCards, Boolean(state.snapshot.isOrganizer), state.deckSearchQuery);
        },

        switchRole(role) {
            sendWs({ type: 'TOURNAMENT_SWITCH_ROLE', role });
        },

        fillBots(targetCount) {
            sendWs({ type: 'TOURNAMENT_FILL_BOTS', value: targetCount, mode: 'target' });
        },

        clearBots() {
            sendWs({ type: 'TOURNAMENT_CLEAR_BOTS' });
        },

        onCatClick() {
            state.clickBuffer += 1;
            if (typeof SoundFX !== 'undefined' && typeof SoundFX.cardSnap === 'function') {
                try { SoundFX.cardSnap(); } catch (_) {}
            }
            const clickCountEl = document.getElementById('t-warmup-my-clicks');
            if (clickCountEl) {
                clickCountEl.textContent = String((state.snapshot?.me?.warmupClicks || 0) + state.clickBuffer);
            }
            if (!state.clickFlushTimer) {
                state.clickFlushTimer = setTimeout(() => {
                    state.clickFlushTimer = null;
                    const delta = state.clickBuffer;
                    state.clickBuffer = 0;
                    if (delta > 0) sendWs({ type: 'TOURNAMENT_CLICKER_BATCH', delta });
                }, 750);
            }
        },

        sendLobbyEmoji(emoji) {
            const now = Date.now();
            if (now - state.lastEmojiSentAt < 950) return;
            state.lastEmojiSentAt = now;
            sendWs({ type: 'TOURNAMENT_EMOJI', emoji, scope: 'lobby' });
        },

        startWarmupBotMatch() {
            state.inWarmupMatch = true;
            renderOverlayStage();
            if (typeof window.startTournamentWarmupBotMatch === 'function') {
                window.startTournamentWarmupBotMatch();
            }
        },

        exitWarmupBackToLobby() {
            state.inWarmupMatch = false;
            if (typeof window.abortWarmupToTournament === 'function') {
                window.abortWarmupToTournament();
            }
            renderAll();
        },

        startOrNextPhase() {
            sendWs({ type: 'TOURNAMENT_START' });
        },

        togglePause() {
            if (!state.snapshot?.isOrganizer) {
                showToast('Chỉ Quản trò mới có thể tạm dừng toàn giải!', true);
                return;
            }
            sendWs({ type: 'TOURNAMENT_PAUSE', paused: !state.snapshot.paused });
        },

        sendBroadcast() {
            const inp = document.getElementById('t-broadcast-input');
            const text = inp ? inp.value.trim() : '';
            if (!text) return;
            inp.value = '';
            sendWs({ type: 'TOURNAMENT_BROADCAST', text });
        },

        kickToSpectator(targetToken) {
            sendWs({ type: 'TOURNAMENT_KICK', targetToken });
        },

        watchTable(tableId) {
            sendWs({ type: 'TOURNAMENT_WATCH_TABLE', tableId });
        },

        voteWildcard(candidateToken) {
            sendWs({ type: 'TOURNAMENT_WILDCARD_VOTE', candidateToken });
        },

        finalizeWildcardNow() {
            sendWs({ type: 'TOURNAMENT_WILDCARD_FINALIZE' });
        },

        selectBetMarket(market) {
            if (market === 'OVER_UNDER') {
                state.betMarket = 'OVER_UNDER_TURNS';
            } else {
                state.betMarket = market;
            }
            state.betChoice = 'OVER';
            renderOverlayStage();
        },

        setBetChoice(choice) {
            state.betChoice = choice;
            renderOverlayStage();
        },

        setBetField(field, val) {
            state[field] = val;
            renderOverlayStage();
        },

        placeBet() {
            sendWs({
                type: 'TOURNAMENT_BET_PLACE',
                market: state.betMarket,
                amount: Number(state.betAmount) || 0,
                targetToken: state.betTargetToken,
                secondaryToken: state.betSecondaryToken,
                choice: state.betChoice,
            });
        },

        cancelBet(betId) {
            sendWs({ type: 'TOURNAMENT_BET_CANCEL', betId });
        },

        toggleDrawer(which) {
            if (which === 'bxh') {
                state.bxhDrawerOpen = !state.bxhDrawerOpen;
                if (state.bxhDrawerOpen) {
                    state.orgDrawerOpen = false;
                    state.tablesDrawerOpen = false;
                    state.betsDrawerOpen = false;
                }
            } else if (which === 'org') {
                state.orgDrawerOpen = !state.orgDrawerOpen;
                if (state.orgDrawerOpen) {
                    state.bxhDrawerOpen = false;
                    state.tablesDrawerOpen = false;
                    state.betsDrawerOpen = false;
                }
            } else if (which === 'tables') {
                state.tablesDrawerOpen = !state.tablesDrawerOpen;
                if (state.tablesDrawerOpen) {
                    state.bxhDrawerOpen = false;
                    state.orgDrawerOpen = false;
                    state.betsDrawerOpen = false;
                }
            } else if (which === 'specChat') {
                state.specChatOpen = !state.specChatOpen;
                if (state.specChatOpen) state.specUnread = 0;
            } else if (which === 'bets') {
                state.betsDrawerOpen = !state.betsDrawerOpen;
                if (state.betsDrawerOpen) {
                    state.bxhDrawerOpen = false;
                    state.orgDrawerOpen = false;
                    state.tablesDrawerOpen = false;
                }
            }
            renderHudOnly();
        },

        sendSpecChat() {
            const inp = document.getElementById('t-spec-chat-input');
            const text = inp ? inp.value.trim() : '';
            if (!text) return;
            inp.value = '';
            sendWs({ type: 'TOURNAMENT_SPEC_CHAT', text });
        },

        sendTableCommand(cmdObj) {
            sendWs({ type: 'TOURNAMENT_TABLE_CMD', cmdObj });
        },

        sendTableChat(text) {
            sendWs({ type: 'TOURNAMENT_TABLE_CHAT', text });
        },

        sendTableEmoji(emoji) {
            const now = Date.now();
            if (now - state.lastEmojiSentAt < 950) return;
            state.lastEmojiSentAt = now;
            sendWs({ type: 'TOURNAMENT_EMOJI', emoji, scope: 'table' });
        },

        copyShareSummary() {
            const res = state.snapshot?.podiumResult;
            if (!res) return;
            const p1 = res.podium[0];
            const text = [
                `🏆 GIẢI ĐẤU MÈO NỔ #${state.code} (${res.participantCount} thí sinh)`,
                `👑 Vô địch: ${p1?.avatar || ''} ${p1?.name || ''} (${p1?.points || 0}đ)`,
                res.awards?.unluckiest ? `💣 Thánh Nhọ: ${res.awards.unluckiest.name} (${res.awards.unluckiest.metric})` : '',
                res.awards?.troublemaker ? `✋ Kẻ Gây Rối: ${res.awards.troublemaker.name} (${res.awards.troublemaker.metric})` : '',
                res.awards?.oracleBettor ? `🎯 Vua Pick'Ems: ${res.awards.oracleBettor.name} (${res.awards.oracleBettor.metric})` : '',
            ].filter(Boolean).join('\n');
            navigator.clipboard?.writeText(text).catch(() => {});
            showToast('📋 Đã sao chép bảng tổng kết giải đấu!');
        },

        async exportData(format) {
            if (!state.code) return;
            try {
                const resp = await fetch(`/api/tournament/${encodeURIComponent(state.code)}/export?format=${encodeURIComponent(format)}`, {
                    headers: {
                        'x-tournament-token': getMyToken(),
                        'x-tournament-secret': state.sessionSecret || getStoredSecret(state.code),
                    },
                });
                if (!resp.ok) {
                    showToast('Không thể xuất dữ liệu giải đấu!', true);
                    return;
                }
                const blob = await resp.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `tournament-${state.code}.${format === 'csv' ? 'csv' : 'json'}`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
            } catch (_) {
                showToast('Lỗi kết nối khi xuất dữ liệu!', true);
            }
        },

        rematch() {
            clearPodiumTimers();
            if (typeof SoundFX !== 'undefined' && typeof SoundFX.stopSpecialVictoryMusicAndResumeNormal === 'function') {
                SoundFX.stopSpecialVictoryMusicAndResumeNormal();
            }
            state.podiumRevealStep = 0;
            state.podiumCeremonyKey = '';
            sendWs({ type: 'TOURNAMENT_REMATCH' });
        },
    };

    window.TournamentClient = TournamentClient;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => TournamentClient.init());
    } else {
        setTimeout(() => TournamentClient.init(), 0);
    }
})();
