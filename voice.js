// ==================== REAL-TIME SAME-TABLE VOICE CHAT (WebRTC + WebSocket Signaling) ====================
(function () {
    'use strict';

    const REMOTE_VOL_KEY = 'meono_voice_remote_vol_v1';
    const MIC_VOL_KEY = 'meono_voice_mic_vol_v1';

    function loadSavedVol(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (raw !== null) {
                const n = Number(raw);
                if (!Number.isNaN(n)) return Math.max(0, Math.min(100, Math.round(n))) / 100;
            }
        } catch (_) {}
        return fallback;
    }

    const ICE_CONFIG = {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
        ],
    };

    const st = {
        transportSend: null,
        transportMode: 'offline', // 'offline' | 'room' | 'tournament'
        transportReady: false,
        scope: null,
        myPeerId: null,
        myPlayerId: null,
        canSpeak: true,

        micActive: false,
        micBusy: false,
        localSpeaking: false,
        lastSpeechAt: 0,
        vadTimer: null,

        micStream: null,
        audioCtx: null,
        micSource: null,
        micGainNode: null,
        micAnalyser: null,
        micDest: null,
        processedTrack: null,

        remoteVolume: loadSavedVol(REMOTE_VOL_KEY, 1.0),
        prevRemoteVolume: 1.0,
        remoteMuted: false,

        micVolume: loadSavedVol(MIC_VOL_KEY, 1.0),
        prevMicVolume: 1.0,
        micOutputMuted: false,

        peers: new Map(), // peerId -> PeerEntry
        remoteVadTimer: null,
        pendingAudioRetryHooked: false,
    };

    st.remoteMuted = st.remoteVolume <= 0;
    if (st.remoteVolume > 0) st.prevRemoteVolume = st.remoteVolume;
    st.micOutputMuted = st.micVolume <= 0;
    if (st.micVolume > 0) st.prevMicVolume = st.micVolume;

    function ensureAudioSink() {
        let sink = document.getElementById('voice-audio-sink');
        if (!sink) {
            sink = document.createElement('div');
            sink.id = 'voice-audio-sink';
            sink.className = 'hidden';
            document.body.appendChild(sink);
        }
        return sink;
    }

    function ensureAudioContext(allowCreate = false) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if ((!st.audioCtx || st.audioCtx.state === 'closed') && allowCreate) {
            try {
                st.audioCtx = new AudioCtx();
            } catch (_) {
                return null;
            }
        }
        if (st.audioCtx && st.audioCtx.state === 'suspended') {
            st.audioCtx.resume().catch(() => {});
        }
        return st.audioCtx || null;
    }

    function retryPausedRemoteAudio() {
        for (const peer of st.peers.values()) {
            if (peer.audioEl && peer.audioEl.paused && peer.remoteStream) {
                peer.audioEl.play().catch(() => {});
            }
        }
    }

    function hookGestureAudioRetry() {
        if (st.pendingAudioRetryHooked) return;
        st.pendingAudioRetryHooked = true;
        const fn = () => {
            retryPausedRemoteAudio();
            const ctx = ensureAudioContext(st.peers.size > 0);
            if (ctx) {
                for (const peer of st.peers.values()) {
                    if (peer.remoteStream && !peer.remoteAnalyser) {
                        attachRemoteAnalyser(peer);
                    }
                }
            }
        };
        document.addEventListener('pointerdown', fn, { passive: true });
        document.addEventListener('keydown', fn, { passive: true });
    }

    function sendSignal(payload) {
        if (typeof st.transportSend === 'function') {
            try {
                return Boolean(st.transportSend(payload));
            } catch (_) {
                return false;
            }
        }
        return false;
    }

    function emitVoiceState() {
        if (!st.transportReady || !st.scope) return;
        sendSignal({
            type: 'VOICE_STATE',
            micOn: Boolean(st.canSpeak && st.micActive),
            speaking: Boolean(st.canSpeak && st.micActive && st.localSpeaking),
        });
    }

    function notifyUser(msg) {
        if (typeof showGameNotice === 'function') {
            showGameNotice(msg, 3000);
        }
    }

    function getEffectiveRemoteVol() {
        return st.remoteMuted ? 0 : Math.max(0, Math.min(1, st.remoteVolume));
    }

    function getEffectiveMicGain() {
        return st.micOutputMuted ? 0 : Math.max(0, Math.min(1, st.micVolume));
    }

    function stopRemoteVadLoopIfIdle() {
        let hasAny = false;
        for (const peer of st.peers.values()) {
            if (peer.remoteAnalyser) {
                hasAny = true;
                break;
            }
        }
        if (!hasAny && st.remoteVadTimer) {
            clearInterval(st.remoteVadTimer);
            st.remoteVadTimer = null;
        }
    }

    function startRemoteVadLoop() {
        if (st.remoteVadTimer) return;
        const buf = new Uint8Array(256);
        st.remoteVadTimer = setInterval(() => {
            let changed = false;
            let activeAnalysers = 0;
            const now = Date.now();
            for (const peer of st.peers.values()) {
                if (!peer.remoteAnalyser) continue;
                activeAnalysers++;
                if (!peer.canSpeak || !peer.micOn || st.remoteMuted || st.remoteVolume <= 0) {
                    if (peer.remoteDetectedSpeaking) {
                        peer.remoteDetectedSpeaking = false;
                        changed = true;
                    }
                    continue;
                }
                try {
                    peer.remoteAnalyser.getByteTimeDomainData(buf);
                    let sumSq = 0;
                    let peak = 0;
                    for (let i = 0; i < buf.length; i++) {
                        const v = (buf[i] - 128) / 128;
                        const av = v < 0 ? -v : v;
                        if (av > peak) peak = av;
                        sumSq += v * v;
                    }
                    const rms = Math.sqrt(sumSq / buf.length);
                    const detected = (rms > 0.0065 || peak > 0.022);
                    if (detected) peer.lastRemoteSpeechAt = now;
                    const next = Boolean(detected || (now - (peer.lastRemoteSpeechAt || 0) < 420));
                    if (next !== Boolean(peer.remoteDetectedSpeaking)) {
                        peer.remoteDetectedSpeaking = next;
                        changed = true;
                    }
                } catch (_) {}
            }
            if (activeAnalysers === 0) {
                clearInterval(st.remoteVadTimer);
                st.remoteVadTimer = null;
            }
            if (changed) {
                VoiceChat.syncDom();
            }
        }, 75);
    }

    function attachRemoteAnalyser(peer) {
        if (!peer || !peer.remoteStream || peer.remoteAnalyser) return;
        const audioTracks = peer.remoteStream.getAudioTracks ? peer.remoteStream.getAudioTracks() : [];
        if (audioTracks.length === 0) return;
        const ctx = ensureAudioContext(true);
        if (!ctx) return;
        try {
            const src = ctx.createMediaStreamSource(peer.remoteStream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.4;
            src.connect(analyser);
            peer.remoteSource = src;
            peer.remoteAnalyser = analyser;
            peer.remoteDetectedSpeaking = false;
            peer.lastRemoteSpeechAt = 0;
            startRemoteVadLoop();
        } catch (_) {}
    }

    function cleanupPeer(peerId) {
        const peer = st.peers.get(peerId);
        if (!peer) return;
        st.peers.delete(peerId);
        if (peer.remoteSource) {
            try { peer.remoteSource.disconnect(); } catch (_) {}
            peer.remoteSource = null;
        }
        if (peer.remoteAnalyser) {
            try { peer.remoteAnalyser.disconnect(); } catch (_) {}
            peer.remoteAnalyser = null;
        }
        peer.remoteDetectedSpeaking = false;
        try {
            if (peer.pc) {
                peer.pc.onicecandidate = null;
                peer.pc.ontrack = null;
                peer.pc.onnegotiationneeded = null;
                peer.pc.oniceconnectionstatechange = null;
                peer.pc.close();
            }
        } catch (_) {}
        if (peer.audioEl) {
            try {
                peer.audioEl.pause();
                peer.audioEl.srcObject = null;
                peer.audioEl.remove();
            } catch (_) {}
        }
        stopRemoteVadLoopIfIdle();
    }

    function cleanupAllPeers() {
        for (const peerId of Array.from(st.peers.keys())) {
            cleanupPeer(peerId);
        }
    }

    function isPolitePeer(remotePeerId) {
        return String(st.myPeerId || '') > String(remotePeerId || '');
    }

    async function syncLocalTrackToPeer(peer) {
        if (!peer || !peer.pc) return;
        const wantSend = Boolean(st.canSpeak && st.micActive && st.processedTrack);
        let transceiver = peer.transceiver;
        if (!transceiver) {
            const existing = peer.pc.getTransceivers ? peer.pc.getTransceivers() : [];
            transceiver = existing.find((t) => t.receiver && t.receiver.track && t.receiver.track.kind === 'audio') || existing[0] || null;
            if (transceiver) peer.transceiver = transceiver;
        }
        try {
            if (wantSend) {
                if (transceiver) {
                    if (transceiver.sender) {
                        await transceiver.sender.replaceTrack(st.processedTrack);
                    }
                    if (transceiver.direction !== 'sendrecv') {
                        transceiver.direction = 'sendrecv';
                    }
                } else {
                    peer.transceiver = peer.pc.addTransceiver(st.processedTrack, { direction: 'sendrecv' });
                }
            } else if (transceiver) {
                if (transceiver.sender) {
                    await transceiver.sender.replaceTrack(null);
                }
                if (transceiver.direction !== 'recvonly') {
                    transceiver.direction = 'recvonly';
                }
            }
        } catch (_) {}
    }

    function createPeerConnection(peer) {
        if (peer.pc || !window.RTCPeerConnection || !st.myPeerId) return;
        const pc = new RTCPeerConnection(ICE_CONFIG);
        peer.pc = pc;
        peer.makingOffer = false;
        peer.ignoreOffer = false;
        peer.isSettingRemoteAnswerPending = false;
        peer.pendingIce = [];

        const polite = isPolitePeer(peer.peerId);

        pc.onicecandidate = (ev) => {
            if (ev.candidate && st.scope) {
                sendSignal({
                    type: 'VOICE_SIGNAL',
                    toPeerId: peer.peerId,
                    signal: { candidate: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate },
                });
            }
        };

        pc.ontrack = (ev) => {
            const stream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
            peer.remoteStream = stream;
            if (!peer.audioEl) {
                const audio = document.createElement('audio');
                audio.autoplay = true;
                audio.playsInline = true;
                audio.setAttribute('playsinline', '');
                ensureAudioSink().appendChild(audio);
                peer.audioEl = audio;
            }
            peer.audioEl.srcObject = stream;
            peer.audioEl.volume = getEffectiveRemoteVol();
            peer.audioEl.play().catch(() => {
                hookGestureAudioRetry();
            });
            attachRemoteAnalyser(peer);
            hookGestureAudioRetry();
        };

        pc.onnegotiationneeded = async () => {
            if (!peer.pc || peer.pc !== pc || !st.scope) return;
            try {
                peer.makingOffer = true;
                await pc.setLocalDescription();
                sendSignal({
                    type: 'VOICE_SIGNAL',
                    toPeerId: peer.peerId,
                    signal: { description: pc.localDescription },
                });
            } catch (_) {
            } finally {
                peer.makingOffer = false;
            }
        };

        pc.oniceconnectionstatechange = () => {
            if (!peer.pc || peer.pc !== pc) return;
            if (pc.iceConnectionState === 'failed') {
                try { pc.restartIce?.(); } catch (_) {}
            }
        };

        if (!polite) {
            try {
                if (st.canSpeak && st.micActive && st.processedTrack) {
                    peer.transceiver = pc.addTransceiver(st.processedTrack, { direction: 'sendrecv' });
                } else {
                    peer.transceiver = pc.addTransceiver('audio', { direction: 'recvonly' });
                }
            } catch (_) {}
        } else if (st.canSpeak && st.micActive && st.processedTrack) {
            syncLocalTrackToPeer(peer);
        }
    }

    async function handleSignalMessage(fromPeerId, signal) {
        const peer = st.peers.get(fromPeerId);
        if (!peer || !signal) return;
        if (!peer.pc) createPeerConnection(peer);
        const pc = peer.pc;
        if (!pc) return;

        const polite = isPolitePeer(fromPeerId);

        try {
            if (signal.description) {
                const desc = signal.description;
                const readyForOffer = !peer.makingOffer && (pc.signalingState === 'stable' || peer.isSettingRemoteAnswerPending);
                const offerCollision = desc.type === 'offer' && !readyForOffer;
                peer.ignoreOffer = !polite && offerCollision;
                if (peer.ignoreOffer) return;

                peer.isSettingRemoteAnswerPending = desc.type === 'answer';
                await pc.setRemoteDescription(desc);
                peer.isSettingRemoteAnswerPending = false;

                if (Array.isArray(peer.pendingIce) && peer.pendingIce.length > 0) {
                    const queued = peer.pendingIce.splice(0, peer.pendingIce.length);
                    for (const cand of queued) {
                        try { await pc.addIceCandidate(cand); } catch (_) {}
                    }
                }

                if (desc.type === 'offer') {
                    await syncLocalTrackToPeer(peer);
                    await pc.setLocalDescription();
                    sendSignal({
                        type: 'VOICE_SIGNAL',
                        toPeerId: peer.peerId,
                        signal: { description: pc.localDescription },
                    });
                }
            } else if (signal.candidate) {
                try {
                    if (!pc.remoteDescription) {
                        peer.pendingIce.push(signal.candidate);
                    } else {
                        await pc.addIceCandidate(signal.candidate);
                    }
                } catch (_) {
                    if (!peer.ignoreOffer) { /* ignore benign candidate race */ }
                }
            }
        } catch (_) {
            peer.isSettingRemoteAnswerPending = false;
        }
    }

    function stopLocalMicInternal(emitState = true) {
        if (st.vadTimer) {
            clearInterval(st.vadTimer);
            st.vadTimer = null;
        }
        st.micActive = false;
        st.localSpeaking = false;
        st.lastSpeechAt = 0;

        if (st.micSource) {
            try { st.micSource.disconnect(); } catch (_) {}
            st.micSource = null;
        }
        if (st.micGainNode) {
            try { st.micGainNode.disconnect(); } catch (_) {}
            st.micGainNode = null;
        }
        if (st.micAnalyser) {
            try { st.micAnalyser.disconnect(); } catch (_) {}
            st.micAnalyser = null;
        }
        if (st.micDest) {
            try { st.micDest.disconnect(); } catch (_) {}
            st.micDest = null;
        }
        if (st.micStream) {
            try { st.micStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
            st.micStream = null;
        }
        st.processedTrack = null;

        for (const peer of st.peers.values()) {
            syncLocalTrackToPeer(peer);
        }
        if (emitState) emitVoiceState();
        VoiceChat.syncDom();
    }

    function startVadLoop() {
        if (st.vadTimer) clearInterval(st.vadTimer);
        const buf = new Uint8Array(512);
        st.vadTimer = setInterval(() => {
            if (!st.micActive || !st.micAnalyser) {
                if (st.localSpeaking) {
                    st.localSpeaking = false;
                    emitVoiceState();
                    VoiceChat.syncDom();
                }
                return;
            }
            if (st.audioCtx && st.audioCtx.state === 'suspended') {
                st.audioCtx.resume().catch(() => {});
            }
            if (getEffectiveMicGain() <= 0.01) {
                if (st.localSpeaking) {
                    st.localSpeaking = false;
                    emitVoiceState();
                    VoiceChat.syncDom();
                }
                return;
            }
            st.micAnalyser.getByteTimeDomainData(buf);
            let sumSq = 0;
            let peak = 0;
            for (let i = 0; i < buf.length; i++) {
                const v = (buf[i] - 128) / 128;
                const av = v < 0 ? -v : v;
                if (av > peak) peak = av;
                sumSq += v * v;
            }
            const rms = Math.sqrt(sumSq / buf.length);
            const now = Date.now();
            const detected = (rms > 0.0065 || peak > 0.022);
            if (detected) st.lastSpeechAt = now;
            const nextSpeaking = Boolean(detected || (now - st.lastSpeechAt < 450));
            if (nextSpeaking !== st.localSpeaking) {
                st.localSpeaking = nextSpeaking;
                emitVoiceState();
                VoiceChat.syncDom();
            }
        }, 65);
    }

    async function startLocalMic() {
        if (st.micBusy || st.micActive) return;
        if (!st.canSpeak) {
            notifyUser('👁️ Khán giả chỉ có thể nghe voice bàn đấu, không thể bật mic!');
            return;
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            notifyUser('🎙️ Trình duyệt không hỗ trợ micro!');
            return;
        }
        st.micBusy = true;
        VoiceChat.syncDom();
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                },
                video: false,
            });
            const ctx = ensureAudioContext(true);
            if (!ctx) throw new Error('AudioContext unavailable');
            if (ctx.state === 'suspended') {
                await ctx.resume();
            }

            const source = ctx.createMediaStreamSource(stream);
            const gainNode = ctx.createGain();
            gainNode.gain.setValueAtTime(getEffectiveMicGain(), ctx.currentTime);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 512;
            analyser.smoothingTimeConstant = 0.4;
            const dest = ctx.createMediaStreamDestination();

            source.connect(analyser);
            source.connect(gainNode);
            gainNode.connect(dest);

            const outTrack = dest.stream.getAudioTracks()[0] || null;

            st.micStream = stream;
            st.micSource = source;
            st.micGainNode = gainNode;
            st.micAnalyser = analyser;
            st.micDest = dest;
            st.processedTrack = outTrack;
            st.micActive = true;
            st.localSpeaking = false;

            if (outTrack) {
                stream.getAudioTracks().forEach((rawTrack) => {
                    rawTrack.onended = () => {
                        if (st.micActive) stopLocalMicInternal(true);
                    };
                });
            }

            startVadLoop();
            for (const peer of st.peers.values()) {
                syncLocalTrackToPeer(peer);
            }
            emitVoiceState();
            VoiceChat.syncDom();
        } catch (err) {
            stopLocalMicInternal(false);
            const msg = (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'))
                ? '🎙️ Bạn chưa cấp quyền sử dụng micro!'
                : '🎙️ Không thể truy cập micro trên thiết bị này.';
            notifyUser(msg);
        } finally {
            st.micBusy = false;
            VoiceChat.syncDom();
        }
    }

    function micSvgMarkup(isOn) {
        if (isOn) {
            return '<svg class="voice-mic-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 10.5a7 7 0 0 0 14 0"/><path d="M12 17.5v4"/><path d="M8.5 21.5h7"/></svg>';
        }
        return '<svg class="voice-mic-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 11v-1"/><path d="M5 10v1a7 7 0 0 0 11.43 5.42"/><path d="M15 9.34V5.5a3 3 0 0 0-5.94-.6"/><path d="M9 12.18A3 3 0 0 0 14.36 14"/><path d="M12 18v3.5"/><path d="M8.5 21.5h7"/></svg>';
    }

    function getPlayerBadgeStatus(player) {
        if (!player) return { micOn: false, speaking: false, isSelf: false, isBot: true, locked: false };
        const myId = typeof myPlayerId !== 'undefined' ? myPlayerId : -1;
        const isSpectating = typeof G !== 'undefined' && Boolean(G && G.tournamentSpectating);
        const isSelf = !isSpectating && Number(player.id) === Number(myId);

        if (player.isBot) {
            return { micOn: false, speaking: false, isSelf: false, isBot: true, locked: true };
        }
        if (isSelf) {
            const on = Boolean(st.canSpeak && st.micActive);
            return {
                micOn: on,
                speaking: Boolean(on && st.localSpeaking),
                isSelf: true,
                isBot: false,
                locked: !st.canSpeak,
            };
        }
        for (const peer of st.peers.values()) {
            if (peer.playerId !== null && peer.playerId !== undefined && Number(peer.playerId) === Number(player.id)) {
                const on = Boolean(peer.canSpeak && peer.micOn);
                return {
                    micOn: on,
                    speaking: Boolean(on && (peer.speaking || peer.remoteDetectedSpeaking)),
                    isSelf: false,
                    isBot: false,
                    locked: !peer.canSpeak,
                };
            }
        }
        return { micOn: false, speaking: false, isSelf: false, isBot: false, locked: false };
    }

    const VoiceChat = {
        bindTransport(mode, sendFn, ready) {
            const nextMode = mode || 'offline';
            const nextReady = Boolean(ready && typeof sendFn === 'function');
            const changedTransport = st.transportMode !== nextMode || st.transportSend !== sendFn || st.transportReady !== nextReady;
            st.transportMode = nextMode;
            st.transportSend = typeof sendFn === 'function' ? sendFn : null;
            st.transportReady = nextReady;

            if (!nextReady) {
                cleanupAllPeers();
                st.scope = null;
                st.myPeerId = null;
                st.myPlayerId = null;
                st.canSpeak = true;
                this.syncDom();
                return;
            }
            if (changedTransport || !st.scope) {
                sendSignal({ type: 'VOICE_JOIN' });
            }
        },

        refreshJoin() {
            if (st.transportReady && typeof st.transportSend === 'function') {
                sendSignal({ type: 'VOICE_JOIN' });
            }
        },

        leave(stopMic = true) {
            if (st.transportReady && st.scope) {
                sendSignal({ type: 'VOICE_LEAVE' });
            }
            cleanupAllPeers();
            st.scope = null;
            st.myPeerId = null;
            st.myPlayerId = null;
            st.transportSend = null;
            st.transportReady = false;
            st.transportMode = 'offline';
            st.canSpeak = true;
            if (stopMic) {
                stopLocalMicInternal(false);
            } else {
                this.syncDom();
            }
        },

        handleWsMessage(msg) {
            if (!msg || typeof msg !== 'object') return false;

            if (msg.type === 'VOICE_PEERS') {
                const newScope = msg.scope || null;
                const oldScope = st.scope;
                st.scope = newScope;
                st.myPeerId = msg.myPeerId || null;
                st.myPlayerId = typeof msg.myPlayerId === 'number' ? msg.myPlayerId : null;
                const prevCanSpeak = st.canSpeak;
                st.canSpeak = newScope ? Boolean(msg.canSpeak) : true;

                if (!st.canSpeak && st.micActive) {
                    stopLocalMicInternal(false);
                }

                if (!newScope) {
                    cleanupAllPeers();
                    this.syncDom();
                    return true;
                }

                if (oldScope && oldScope !== newScope) {
                    cleanupAllPeers();
                }

                const incomingList = Array.isArray(msg.peers) ? msg.peers : [];
                const keepIds = new Set(incomingList.map((p) => p.peerId));
                for (const existingId of Array.from(st.peers.keys())) {
                    if (!keepIds.has(existingId)) cleanupPeer(existingId);
                }

                for (const info of incomingList) {
                    if (!info || !info.peerId || info.peerId === st.myPeerId) continue;
                    let peer = st.peers.get(info.peerId);
                    if (!peer) {
                        peer = {
                            peerId: info.peerId,
                            playerId: typeof info.playerId === 'number' ? info.playerId : null,
                            name: info.name || 'Người chơi',
                            avatar: info.avatar || '😺',
                            canSpeak: Boolean(info.canSpeak),
                            micOn: Boolean(info.micOn),
                            speaking: Boolean(info.speaking),
                            pc: null,
                            transceiver: null,
                            audioEl: null,
                            remoteStream: null,
                            makingOffer: false,
                            ignoreOffer: false,
                            isSettingRemoteAnswerPending: false,
                            pendingIce: [],
                        };
                        st.peers.set(info.peerId, peer);
                        createPeerConnection(peer);
                    } else {
                        peer.playerId = typeof info.playerId === 'number' ? info.playerId : peer.playerId;
                        peer.name = info.name || peer.name;
                        peer.avatar = info.avatar || peer.avatar;
                        peer.canSpeak = Boolean(info.canSpeak);
                        peer.micOn = Boolean(info.micOn);
                        peer.speaking = Boolean(info.speaking);
                    }
                }

                if (st.canSpeak && st.micActive && (!prevCanSpeak || oldScope !== newScope || incomingList.length > 0)) {
                    emitVoiceState();
                }
                this.syncDom();
                return true;
            }

            if (msg.type === 'VOICE_PEER_JOINED') {
                if (!st.scope || msg.scope !== st.scope || !msg.peer || !msg.peer.peerId) return true;
                const info = msg.peer;
                if (info.peerId === st.myPeerId) return true;
                let peer = st.peers.get(info.peerId);
                if (!peer) {
                    peer = {
                        peerId: info.peerId,
                        playerId: typeof info.playerId === 'number' ? info.playerId : null,
                        name: info.name || 'Người chơi',
                        avatar: info.avatar || '😺',
                        canSpeak: Boolean(info.canSpeak),
                        micOn: Boolean(info.micOn),
                        speaking: Boolean(info.speaking),
                        pc: null,
                        transceiver: null,
                        audioEl: null,
                        remoteStream: null,
                        makingOffer: false,
                        ignoreOffer: false,
                        isSettingRemoteAnswerPending: false,
                        pendingIce: [],
                    };
                    st.peers.set(info.peerId, peer);
                    createPeerConnection(peer);
                } else {
                    peer.playerId = typeof info.playerId === 'number' ? info.playerId : peer.playerId;
                    peer.canSpeak = Boolean(info.canSpeak);
                    peer.micOn = Boolean(info.micOn);
                    peer.speaking = Boolean(info.speaking);
                }
                if (st.canSpeak && st.micActive) {
                    emitVoiceState();
                }
                this.syncDom();
                return true;
            }

            if (msg.type === 'VOICE_PEER_LEFT') {
                if (msg.peerId) cleanupPeer(msg.peerId);
                this.syncDom();
                return true;
            }

            if (msg.type === 'VOICE_PEER_STATE') {
                if (!st.scope || (msg.scope && msg.scope !== st.scope)) return true;
                const peer = st.peers.get(msg.peerId);
                if (peer) {
                    if (typeof msg.playerId === 'number' || msg.playerId === null) {
                        peer.playerId = msg.playerId;
                    }
                    if (typeof msg.canSpeak === 'boolean') peer.canSpeak = msg.canSpeak;
                    peer.micOn = Boolean(peer.canSpeak && msg.micOn);
                    peer.speaking = Boolean(peer.canSpeak && peer.micOn && msg.speaking);
                    this.syncDom();
                }
                return true;
            }

            if (msg.type === 'VOICE_SIGNAL') {
                if (!st.scope || (msg.scope && msg.scope !== st.scope)) return true;
                handleSignalMessage(msg.fromPeerId, msg.signal);
                return true;
            }

            return false;
        },

        toggleMic() {
            if (st.micBusy) return;
            if (!st.canSpeak) {
                notifyUser('👁️ Khán giả chỉ có thể nghe voice bàn đấu, không thể bật mic!');
                return;
            }
            if (st.micActive) {
                stopLocalMicInternal(true);
            } else {
                startLocalMic();
            }
        },

        setRemoteVolume(pct) {
            const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
            const vol = clamped / 100;
            if (vol > 0) {
                st.prevRemoteVolume = vol;
                st.remoteVolume = vol;
                st.remoteMuted = false;
            } else {
                st.remoteMuted = true;
            }
            const eff = getEffectiveRemoteVol();
            for (const peer of st.peers.values()) {
                if (peer.audioEl) {
                    peer.audioEl.volume = eff;
                    if (eff > 0 && peer.audioEl.paused && peer.remoteStream) {
                        peer.audioEl.play().catch(() => {});
                    }
                }
            }
            try { localStorage.setItem(REMOTE_VOL_KEY, String(clamped)); } catch (_) {}
            this.syncVolumeUI();
        },

        toggleRemoteMute() {
            if (st.remoteMuted || st.remoteVolume <= 0) {
                const restore = Math.max(15, Math.round((st.prevRemoteVolume || 1.0) * 100));
                this.setRemoteVolume(restore);
            } else {
                st.prevRemoteVolume = st.remoteVolume;
                this.setRemoteVolume(0);
            }
        },

        setMicVolume(pct) {
            const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
            const vol = clamped / 100;
            if (vol > 0) {
                st.prevMicVolume = vol;
                st.micVolume = vol;
                st.micOutputMuted = false;
            } else {
                st.micOutputMuted = true;
            }
            if (st.micGainNode && st.audioCtx) {
                st.micGainNode.gain.setTargetAtTime(getEffectiveMicGain(), st.audioCtx.currentTime, 0.015);
            }
            try { localStorage.setItem(MIC_VOL_KEY, String(clamped)); } catch (_) {}
            this.syncVolumeUI();
        },

        toggleMicOutputMute() {
            if (st.micOutputMuted || st.micVolume <= 0) {
                const restore = Math.max(15, Math.round((st.prevMicVolume || 1.0) * 100));
                this.setMicVolume(restore);
            } else {
                st.prevMicVolume = st.micVolume;
                this.setMicVolume(0);
            }
        },

        isSpeaking(player) {
            return Boolean(getPlayerBadgeStatus(player).speaking);
        },

        getLocalStream() {
            if (st.micDest && st.micDest.stream) return st.micDest.stream;
            return st.micStream || null;
        },

        getBadgeHtml(player) {
            const info = getPlayerBadgeStatus(player);
            const cls = [
                'opp-voice-mic-badge',
                info.micOn ? 'is-mic-on' : 'is-muted',
                info.speaking ? 'is-speaking' : '',
                info.isSelf ? 'is-self-mic' : '',
                info.locked ? 'is-locked' : '',
            ].filter(Boolean).join(' ');
            const clickAttr = info.isSelf && !info.locked
                ? ' onclick="event.stopPropagation(); VoiceChat.toggleMic();" role="button" tabindex="0"'
                : '';
            const title = info.isSelf
                ? (info.micOn ? 'Mic đang bật · Bấm để tắt' : 'Mic đang tắt · Bấm để bật')
                : (info.micOn ? 'Đang bật mic' : 'Đang tắt mic');
            return `<span class="${cls}" data-voice-player-id="${player.id}" data-mic-state="${info.micOn ? 'on' : 'off'}" title="${title}"${clickAttr}>${micSvgMarkup(info.micOn)}</span>`;
        },

        syncVolumeUI() {
            const rPct = st.remoteMuted ? 0 : Math.round(st.remoteVolume * 100);
            const mPct = st.micOutputMuted ? 0 : Math.round(st.micVolume * 100);

            const rSlider = document.getElementById('voice-remote-slider');
            if (rSlider && document.activeElement !== rSlider) rSlider.value = String(rPct);
            const rVal = document.getElementById('voice-remote-val');
            if (rVal) rVal.textContent = `${rPct}%`;
            const rBtn = document.getElementById('voice-remote-mute-btn');
            if (rBtn) {
                rBtn.classList.toggle('opacity-55', rPct === 0);
                rBtn.textContent = rPct === 0 ? '🔇' : '🎧';
            }

            const mSlider = document.getElementById('voice-mic-slider');
            if (mSlider && document.activeElement !== mSlider) mSlider.value = String(mPct);
            const mVal = document.getElementById('voice-mic-val');
            if (mVal) mVal.textContent = `${mPct}%`;
            const mBtn = document.getElementById('voice-mic-mute-btn');
            if (mBtn) {
                mBtn.classList.toggle('opacity-55', mPct === 0);
                mBtn.textContent = mPct === 0 ? '🚫' : '🎙️';
            }
        },

        syncDom() {
            const myBtn = document.getElementById('my-voice-mic-btn');
            const isSpecLocked = Boolean(
                !st.canSpeak ||
                (typeof G !== 'undefined' && G && G.tournamentSpectating)
            );
            const micOnNow = Boolean(!isSpecLocked && st.micActive);
            const speakingNow = Boolean(micOnNow && st.localSpeaking);

            if (myBtn) {
                myBtn.classList.toggle('is-mic-on', micOnNow);
                myBtn.classList.toggle('is-speaking', speakingNow);
                myBtn.classList.toggle('is-muted', !micOnNow);
                myBtn.classList.toggle('is-spectator-locked', isSpecLocked);
                myBtn.setAttribute('aria-pressed', micOnNow ? 'true' : 'false');
                myBtn.title = isSpecLocked
                    ? 'Khán giả chỉ có thể nghe voice bàn đấu'
                    : (micOnNow ? 'Mic đang bật · Bấm để tắt' : 'Mic đang tắt · Bấm để bật');
                const icoWrap = myBtn.querySelector('.my-voice-mic-ico');
                if (icoWrap) {
                    const desired = micOnNow ? 'on' : 'off';
                    if (icoWrap.dataset.state !== desired) {
                        icoWrap.dataset.state = desired;
                        icoWrap.innerHTML = micSvgMarkup(micOnNow);
                    }
                }
            }

            if (typeof G !== 'undefined' && G && Array.isArray(G.players)) {
                const statusById = new Map();
                for (let i = 0; i < G.players.length; i++) {
                    const p = G.players[i];
                    if (p) statusById.set(Number(p.id), getPlayerBadgeStatus(p));
                }

                document.querySelectorAll('.opp-voice-mic-badge[data-voice-player-id]').forEach((badgeEl) => {
                    const pid = Number(badgeEl.dataset.voicePlayerId);
                    const info = statusById.get(pid);
                    if (!info) return;
                    badgeEl.classList.toggle('is-mic-on', info.micOn);
                    badgeEl.classList.toggle('is-muted', !info.micOn);
                    badgeEl.classList.toggle('is-speaking', info.speaking);
                    badgeEl.classList.toggle('is-locked', info.locked);
                    const desired = info.micOn ? 'on' : 'off';
                    if (badgeEl.dataset.micState !== desired) {
                        badgeEl.dataset.micState = desired;
                        badgeEl.innerHTML = micSvgMarkup(info.micOn);
                    }
                });

                document.querySelectorAll('.opp-medallion[data-player-id]').forEach((medEl) => {
                    const pid = Number(medEl.dataset.playerId);
                    const info = statusById.get(pid);
                    if (!info) return;
                    medEl.classList.toggle('is-voice-speaking', info.speaking);
                    medEl.classList.toggle('is-voice-mic-on', info.micOn);
                });

                document.querySelectorAll('.lobby-seat-compact-row[data-roster-player-id]').forEach((rowEl) => {
                    const pid = Number(rowEl.dataset.rosterPlayerId);
                    const info = statusById.get(pid);
                    if (!info) return;
                    rowEl.classList.toggle('is-voice-speaking', info.speaking);
                });
            }

            this.syncVolumeUI();
        },
    };

    window.VoiceChat = VoiceChat;
    window.addEventListener('DOMContentLoaded', () => {
        VoiceChat.syncDom();
    });
})();
