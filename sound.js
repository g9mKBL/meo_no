// ==================== ENGINE ÂM THANH & JUKEBOX 7 SOUNDTRACKS MÈO NỔ ====================
const BGM_TRACKS = [
    {
        id: "cat_cafe_jazz",
        name: "Quán Mèo Jazz",
        tag: "Swing · 118 BPM",
        stepMs: 254,
        bassType: "triangle",
        chordType: "sine",
        leadType: "triangle",
        drums: "jazz",
        chords: [
            [261.63, 329.63, 392.00, 493.88], // Cmaj7
            [220.00, 261.63, 329.63, 392.00], // Am7
            [293.66, 349.23, 440.00, 523.25], // Dm7
            [196.00, 246.94, 293.66, 349.23]  // G7
        ],
        bass: [130.81, 164.81, 196.00, 146.83, 110.00, 130.81, 164.81, 123.47, 146.83, 174.61, 220.00, 174.61, 98.00, 123.47, 146.83, 110.00],
        melody: [523.25, 0, 659.25, 587.33, 523.25, 0, 440.00, 493.88, 523.25, 587.33, 659.25, 0, 783.99, 659.25, 587.33, 493.88]
    },
    {
        id: "sketchbook_arcade",
        name: "Đấu Trường Mực Vẽ",
        tag: "Indie 8-Bit · 136 BPM",
        stepMs: 220,
        bassType: "square",
        chordType: "triangle",
        leadType: "square",
        drums: "arcade",
        chords: [
            [329.63, 392.00, 493.88], // Em
            [261.63, 329.63, 392.00], // C
            [293.66, 369.99, 440.00], // D
            [246.94, 311.13, 369.99]  // B
        ],
        bass: [164.81, 164.81, 196.00, 246.94, 130.81, 130.81, 164.81, 196.00, 146.83, 146.83, 185.00, 220.00, 123.47, 155.56, 185.00, 146.83],
        melody: [659.25, 783.99, 987.77, 783.99, 659.25, 523.25, 659.25, 0, 587.33, 739.99, 880.00, 739.99, 622.25, 739.99, 987.77, 0]
    },
    {
        id: "spy_bomb_heist",
        name: "Điệp Viên Gỡ Bom",
        tag: "Spy Funk · 124 BPM",
        stepMs: 242,
        bassType: "sawtooth",
        chordType: "triangle",
        leadType: "triangle",
        drums: "funk",
        chords: [
            [220.00, 261.63, 329.63], // Am
            [220.00, 261.63, 311.13], // Am(b5)
            [174.61, 220.00, 261.63], // F
            [164.81, 207.65, 246.94]  // E
        ],
        bass: [110.00, 0, 116.54, 123.47, 130.81, 0, 123.47, 116.54, 110.00, 0, 130.81, 164.81, 164.81, 155.56, 146.83, 130.81],
        melody: [440.00, 0, 523.25, 493.88, 466.16, 440.00, 0, 329.63, 349.23, 0, 440.00, 523.25, 659.25, 622.25, 587.33, 415.30]
    },
    {
        id: "pirate_tavern",
        name: "Quán Rượu Hải Tặc",
        tag: "Tavern Folk · 134 BPM",
        stepMs: 224,
        bassType: "triangle",
        chordType: "sawtooth",
        leadType: "triangle",
        drums: "tavern",
        chords: [
            [293.66, 349.23, 440.00], // Dm
            [261.63, 329.63, 392.00], // C
            [233.08, 293.66, 349.23], // Bb
            [220.00, 277.18, 329.63]  // A
        ],
        bass: [146.83, 220.00, 146.83, 220.00, 130.81, 196.00, 130.81, 196.00, 116.54, 174.61, 116.54, 174.61, 110.00, 164.81, 138.59, 110.00],
        melody: [587.33, 659.25, 698.46, 880.00, 783.99, 698.46, 659.25, 523.25, 587.33, 698.46, 587.33, 523.25, 440.00, 554.37, 659.25, 0]
    },
    {
        id: "explosive_boss",
        name: "Bão Lửa Trùm Cuối",
        tag: "Boss Rush · 150 BPM",
        stepMs: 200,
        bassType: "sawtooth",
        chordType: "sawtooth",
        leadType: "square",
        drums: "boss",
        chords: [
            [164.81, 196.00, 246.94], // Em
            [174.61, 220.00, 261.63], // F
            [196.00, 246.94, 293.66], // G
            [155.56, 185.00, 246.94]  // B/D#
        ],
        bass: [82.41, 164.81, 82.41, 164.81, 87.31, 174.61, 87.31, 174.61, 98.00, 196.00, 98.00, 196.00, 123.47, 123.47, 116.54, 110.00],
        melody: [659.25, 659.25, 783.99, 659.25, 698.46, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 880.00, 987.77, 932.33, 880.00, 739.99]
    },
    {
        id: "lofi_sketch_tea",
        name: "Trà Chiều Sketchbook",
        tag: "Lo-Fi Chill · 90 BPM",
        stepMs: 332,
        bassType: "sine",
        chordType: "sine",
        leadType: "sine",
        drums: "lofi",
        chords: [
            [349.23, 440.00, 523.25, 659.25], // Fmaj7
            [329.63, 392.00, 493.88, 587.33], // Em7
            [293.66, 349.23, 440.00, 523.25], // Dm7
            [261.63, 329.63, 392.00, 493.88]  // Cmaj7
        ],
        bass: [174.61, 0, 174.61, 220.00, 164.81, 0, 164.81, 196.00, 146.83, 0, 146.83, 174.61, 130.81, 0, 196.00, 164.81],
        melody: [659.25, 0, 783.99, 659.25, 587.33, 0, 523.25, 0, 587.33, 659.25, 523.25, 0, 493.88, 0, 523.25, 0]
    },
    {
        id: "electro_circus",
        name: "Rạp Xiếc Mèo Nổ",
        tag: "Electro Swing · 142 BPM",
        stepMs: 211,
        bassType: "triangle",
        chordType: "triangle",
        leadType: "sawtooth",
        drums: "swing",
        chords: [
            [246.94, 293.66, 369.99], // Bm
            [220.00, 277.18, 329.63], // A
            [196.00, 246.94, 293.66], // G
            [185.00, 233.08, 277.18]  // F#
        ],
        bass: [123.47, 185.00, 146.83, 185.00, 110.00, 164.81, 138.59, 164.81, 98.00, 146.83, 123.47, 146.83, 92.50, 138.59, 116.54, 138.59],
        melody: [493.88, 587.33, 739.99, 659.25, 587.33, 554.37, 440.00, 0, 392.00, 493.88, 587.33, 493.88, 466.16, 554.37, 739.99, 659.25]
    }
];

const SoundFX = {
    ctx: null,
    muted: false,
    bgmMuted: false,
    bgmInterval: null,
    bgmStep: 0,
    currentTrackIndex: 0,
    autoShuffleTracks: true,
    barsOnCurrentTrack: 0,
    lastHoveredCard: null,

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume();
        }
        if (!this.bgmInterval && !this.bgmMuted) {
            this.startBGM();
        }
        this.syncTrackUI();
    },

    getCurrentTrack() {
        return BGM_TRACKS[this.currentTrackIndex % BGM_TRACKS.length] || BGM_TRACKS[0];
    },

    selectTrack(indexOrId, forcePlay = true) {
        this.init();
        let idx = 0;
        if (typeof indexOrId === "number") {
            idx = ((indexOrId % BGM_TRACKS.length) + BGM_TRACKS.length) % BGM_TRACKS.length;
        } else {
            const found = BGM_TRACKS.findIndex(t => t.id === indexOrId);
            idx = found >= 0 ? found : 0;
        }
        this.currentTrackIndex = idx;
        this.bgmStep = 0;
        this.barsOnCurrentTrack = 0;
        try {
            localStorage.setItem("meono_bgm_track_v1", BGM_TRACKS[idx].id);
        } catch (e) {}

        if (forcePlay && this.bgmMuted) {
            this.bgmMuted = false;
            this.updateBGMButtonUI();
        }
        if (!this.bgmMuted) {
            this.startBGM();
        }
        this.syncTrackUI();
        if (!this.muted) this.balatroPop(3 + (idx % 5));
    },

    nextTrack() {
        this.selectTrack(this.currentTrackIndex + 1, true);
    },

    prevTrack() {
        this.selectTrack(this.currentTrackIndex - 1, true);
    },

    toggleAutoShuffle() {
        this.autoShuffleTracks = !this.autoShuffleTracks;
        this.syncTrackUI();
        if (!this.muted) this.balatroPop(2);
    },

    updateBGMButtonUI() {
        const btn = document.getElementById("bgm-toggle-btn");
        if (btn) {
            const iconSvg = this.bgmMuted
                ? '<svg class="w-4 h-4 shrink-0"><use href="#ico-mute"/></svg>'
                : '<svg class="w-4 h-4 shrink-0"><use href="#ico-speaker"/></svg>';
            btn.innerHTML = `${iconSvg}<span>${this.bgmMuted ? "Nhạc nền: Tắt" : "Nhạc nền: Bật"}</span>`;
            btn.className = this.bgmMuted
                ? "hud-menu-item text-[#8a7f74]"
                : "hud-menu-item text-[#14110f]";
        }
        const quickBtn = document.getElementById("bgm-quick-mute-btn");
        if (quickBtn) {
            quickBtn.innerHTML = this.bgmMuted
                ? '<svg class="w-5 h-5"><use href="#ico-mute"/></svg>'
                : '<svg class="w-5 h-5"><use href="#ico-speaker"/></svg>';
            quickBtn.classList.toggle("opacity-70", this.bgmMuted);
        }
    },

    syncTrackUI() {
        const track = this.getCurrentTrack();
        const lobbyName = document.getElementById("bgm-track-name-lobby");
        const fullTrackLabel = `${this.currentTrackIndex + 1}/${BGM_TRACKS.length} · ${track.name}`;
        if (lobbyName) {
            lobbyName.innerText = fullTrackLabel;
            lobbyName.title = fullTrackLabel;
        }
        const lobbyTag = document.getElementById("bgm-track-tag-lobby");
        if (lobbyTag) lobbyTag.innerText = track.tag;
        const hudName = document.getElementById("bgm-track-name-hud");
        if (hudName) {
            hudName.innerText = track.name;
            hudName.title = track.name;
        }
        const shuffleBtn = document.getElementById("bgm-shuffle-btn");
        if (shuffleBtn) {
            shuffleBtn.innerText = this.autoShuffleTracks ? "🔀" : "🔁";
            shuffleBtn.title = this.autoShuffleTracks ? "Tự chuyển bài: Bật (bấm để lặp 1 bài)" : "Lặp 1 bài (bấm để tự chuyển bài)";
            shuffleBtn.setAttribute("aria-label", shuffleBtn.title);
            shuffleBtn.classList.toggle("is-active", !!this.autoShuffleTracks);
        }

        const listLobby = document.getElementById("bgm-track-list-lobby");
        if (listLobby) {
            listLobby.innerHTML = BGM_TRACKS.map((t, idx) => {
                const active = idx === this.currentTrackIndex;
                return `
                    <button type="button" onclick="SoundFX.selectTrack(${idx}, true)" class="w-full text-left px-3 py-2 rounded-sm border-2 border-[#14110f] transition flex items-center justify-between gap-2 ${active ? 'bg-[#f6bd41] shadow-[2px_2px_0_#14110f] font-extrabold text-[#14110f]' : 'bg-[#fbf7ef] hover:bg-[#f9e4ad] font-bold text-[#3d352d]'}">
                        <span class="truncate text-xs">${active ? '▶ ' : `${idx + 1}. `}${t.name}</span>
                        <span class="font-mono text-[10px] opacity-80 shrink-0">${t.tag}</span>
                    </button>
                `;
            }).join("");
        }

        const listMenu = document.getElementById("bgm-track-list-menu");
        if (listMenu) {
            listMenu.innerHTML = BGM_TRACKS.map((t, idx) => {
                const active = idx === this.currentTrackIndex;
                return `
                    <button type="button" onclick="SoundFX.selectTrack(${idx}, true)" class="w-full text-left px-2.5 py-1.5 rounded-sm text-xs border-2 transition flex items-center justify-between gap-1.5 ${active ? 'bg-[#f6bd41] border-[#14110f] font-extrabold text-[#14110f]' : 'bg-transparent border-transparent hover:bg-[#f9e4ad] font-bold text-[#3d352d]'}">
                        <span class="truncate">${active ? '▶ ' : `${idx + 1}. `}${t.name}</span>
                        <span class="font-mono text-[9.5px] opacity-75 shrink-0">${t.tag.split('·')[1] || ''}</span>
                    </button>
                `;
            }).join("");
        }
    },

    toggleMute() {
        this.muted = !this.muted;
        const btn = document.getElementById("sound-toggle-btn");
        if (btn) {
            const iconSvg = this.muted
                ? '<svg class="w-4 h-4 shrink-0"><use href="#ico-mute"/></svg>'
                : '<svg class="w-4 h-4 shrink-0"><use href="#ico-speaker"/></svg>';
            btn.innerHTML = `${iconSvg}<span>${this.muted ? "Hiệu ứng âm: Tắt" : "Hiệu ứng âm: Bật"}</span>`;
            btn.className = this.muted
                ? "hud-menu-item text-[#8a7f74]"
                : "hud-menu-item text-[#14110f]";
        }
        if (!this.muted) this.balatroPop(4);
    },

    toggleBGM() {
        this.init();
        this.bgmMuted = !this.bgmMuted;
        this.updateBGMButtonUI();
        if (this.bgmMuted) {
            this.stopBGM();
        } else {
            this.startBGM();
        }
    },

    _playDrumHit(kind, now, style) {
        if (!this.ctx) return;
        if (kind === "kick") {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "sine";
            const startF = style === "boss" ? 135 : (style === "lofi" ? 95 : 115);
            osc.frequency.setValueAtTime(startF, now);
            osc.frequency.exponentialRampToValueAtTime(34, now + 0.13);
            const vol = style === "lofi" ? 0.08 : (style === "boss" ? 0.13 : 0.10);
            g.gain.setValueAtTime(vol, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (kind === "snare" || kind === "hat") {
            const dur = kind === "snare" ? 0.095 : 0.032;
            const bufLen = Math.max(64, Math.floor(this.ctx.sampleRate * dur));
            const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < bufLen; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * (kind === "snare" ? 0.35 : 0.25)));
            }
            const src = this.ctx.createBufferSource();
            src.buffer = buf;
            const flt = this.ctx.createBiquadFilter();
            flt.type = kind === "snare" ? "bandpass" : "highpass";
            flt.frequency.setValueAtTime(kind === "snare" ? 1500 : 6200, now);
            const g = this.ctx.createGain();
            const vol = kind === "snare" ? (style === "lofi" ? 0.045 : 0.075) : 0.032;
            g.gain.setValueAtTime(vol, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);
            src.connect(flt);
            flt.connect(g);
            g.connect(this.ctx.destination);
            src.start(now);
        }
    },

    startBGM() {
        if (this.bgmInterval) clearInterval(this.bgmInterval);
        const track = this.getCurrentTrack();

        this.bgmInterval = setInterval(() => {
            if (this.bgmMuted || !this.ctx || this.ctx.state !== "running") return;
            const activeTrack = this.getCurrentTrack();
            const now = this.ctx.currentTime;
            const step = this.bgmStep % 16;
            const bar = Math.floor(step / 4) % activeTrack.chords.length;

            // 1. Chord Comping
            const playChord = (step % 4 === 0) || (activeTrack.drums === "swing" && step % 4 === 2) || (activeTrack.drums === "funk" && step % 4 === 3);
            if (playChord) {
                const chordNotes = activeTrack.chords[bar];
                chordNotes.forEach((freq) => {
                    const osc = this.ctx.createOscillator();
                    const flt = this.ctx.createBiquadFilter();
                    const g = this.ctx.createGain();
                    osc.type = activeTrack.chordType;
                    osc.frequency.setValueAtTime(freq, now);
                    flt.type = "lowpass";
                    flt.frequency.setValueAtTime(activeTrack.chordType === "sawtooth" ? 1150 : 2100, now);
                    const amp = activeTrack.chordType === "sawtooth" ? 0.012 : 0.018;
                    g.gain.setValueAtTime(0.0008, now);
                    g.gain.linearRampToValueAtTime(amp, now + 0.018);
                    g.gain.exponentialRampToValueAtTime(0.0006, now + (activeTrack.stepMs / 1000) * 1.45);
                    osc.connect(flt);
                    flt.connect(g);
                    g.connect(this.ctx.destination);
                    osc.start(now);
                    osc.stop(now + (activeTrack.stepMs / 1000) * 1.5);
                });
            }

            // 2. Bassline
            const bFreq = activeTrack.bass[step];
            if (bFreq > 0) {
                const bOsc = this.ctx.createOscillator();
                const bFlt = this.ctx.createBiquadFilter();
                const bGain = this.ctx.createGain();
                bOsc.type = activeTrack.bassType;
                bOsc.frequency.setValueAtTime(bFreq, now);
                bFlt.type = "lowpass";
                bFlt.frequency.setValueAtTime(activeTrack.bassType === "square" || activeTrack.bassType === "sawtooth" ? 580 : 900, now);
                const bVol = activeTrack.bassType === "sine" ? 0.075 : 0.045;
                bGain.gain.setValueAtTime(bVol, now);
                bGain.gain.exponentialRampToValueAtTime(0.001, now + (activeTrack.stepMs / 1000) * 0.92);
                bOsc.connect(bFlt);
                bFlt.connect(bGain);
                bGain.connect(this.ctx.destination);
                bOsc.start(now);
                bOsc.stop(now + (activeTrack.stepMs / 1000) * 0.96);
            }

            // 3. Lead Melody with subtle octave variation every alternate phrase
            const mFreq = activeTrack.melody[step];
            if (mFreq > 0) {
                const phrase = Math.floor(this.bgmStep / 16) % 4;
                const pitchMult = (phrase === 3 && step % 4 === 2) ? 1.5 : 1.0;
                const mOsc = this.ctx.createOscillator();
                const mFlt = this.ctx.createBiquadFilter();
                const mGain = this.ctx.createGain();
                mOsc.type = activeTrack.leadType;
                mOsc.frequency.setValueAtTime(mFreq * pitchMult, now);
                mFlt.type = "lowpass";
                mFlt.frequency.setValueAtTime(activeTrack.leadType === "square" || activeTrack.leadType === "sawtooth" ? 1600 : 2800, now);
                const mVol = activeTrack.leadType === "square" || activeTrack.leadType === "sawtooth" ? 0.017 : 0.026;
                mGain.gain.setValueAtTime(0.001, now);
                mGain.gain.linearRampToValueAtTime(mVol, now + 0.012);
                mGain.gain.exponentialRampToValueAtTime(0.0008, now + (activeTrack.stepMs / 1000) * 0.85);
                mOsc.connect(mFlt);
                mFlt.connect(mGain);
                mGain.connect(this.ctx.destination);
                mOsc.start(now);
                mOsc.stop(now + (activeTrack.stepMs / 1000) * 0.9);
            }

            // 4. Drum Pattern per Genre
            const dStyle = activeTrack.drums;
            if (step % 4 === 0 || (dStyle === "boss" && step % 2 === 0) || (dStyle === "funk" && step === 10)) {
                this._playDrumHit("kick", now, dStyle);
            }
            if (step % 4 === 2 || (dStyle === "tavern" && step % 4 === 3)) {
                this._playDrumHit("snare", now, dStyle);
            }
            if (step % 2 === 1 || dStyle === "jazz" || dStyle === "swing") {
                this._playDrumHit("hat", now, dStyle);
            }

            this.bgmStep++;
            if (this.bgmStep % 16 === 0) {
                this.barsOnCurrentTrack++;
                // Auto-rotate to next track every 12 phrases (~40-50s) when Auto-Shuffle is ON
                if (this.autoShuffleTracks && this.barsOnCurrentTrack >= 12) {
                    this.barsOnCurrentTrack = 0;
                    this.currentTrackIndex = (this.currentTrackIndex + 1) % BGM_TRACKS.length;
                    this.bgmStep = 0;
                    this.syncTrackUI();
                    this.startBGM();
                    return;
                }
            }
        }, track.stepMs);
    },

    stopBGM() {
        if (this.bgmInterval) {
            clearInterval(this.bgmInterval);
            this.bgmInterval = null;
        }
    },

    cardHover(cardIndex = 0) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const baseFreq = 320 * Math.pow(1.045, cardIndex % 12);

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.8, now + 0.028);

        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);
    },

    ygoSlamImpact() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;

        const sub = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(125, now);
        sub.frequency.exponentialRampToValueAtTime(26, now + 0.48);
        subGain.gain.setValueAtTime(0.75, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
        sub.connect(subGain);
        subGain.connect(this.ctx.destination);
        sub.start(now);
        sub.stop(now + 0.55);

        const bufferSize = this.ctx.sampleRate * 0.35;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1600, now);
        filter.frequency.exponentialRampToValueAtTime(120, now + 0.32);

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.55, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.ctx.destination);
        noise.start(now);
    },

    electricCrack() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(1800, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.12);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.14);
    },

    turnSwitchBoom() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        [261.63, 392.00, 523.25].forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(f, now + idx * 0.04);
            g.gain.setValueAtTime(0.16, now + idx * 0.04);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + idx * 0.04);
            osc.stop(now + 0.38);
        });
    },

    cardFlipReveal(isDanger = false) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        this.electricCrack();
        setTimeout(() => {
            if (isDanger) {
                this.nukeExplosion();
            } else {
                this.ygoSlamImpact();
                this.balatroPop(5);
            }
        }, 140);
    },

    balatroPop(step = 0) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const scaleSemitones = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
        const semi = scaleSemitones[Math.min(step, scaleSemitones.length - 1)];
        const freq = 349.23 * Math.pow(2, semi / 12);

        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc1.type = "sine";
        osc2.type = "triangle";
        osc1.frequency.setValueAtTime(freq, now);
        osc1.frequency.exponentialRampToValueAtTime(freq * 1.02, now + 0.08);
        osc2.frequency.setValueAtTime(freq * 2, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.28);
        osc2.stop(now + 0.28);
    },

    cardSnap() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const bufferSize = this.ctx.sampleRate * 0.09;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.exponentialRampToValueAtTime(2800, now + 0.08);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
    },

    masterDuelSummon() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const bass = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bass.type = "sawtooth";
        bass.frequency.setValueAtTime(140, now);
        bass.frequency.exponentialRampToValueAtTime(34, now + 0.6);
        bassGain.gain.setValueAtTime(0.42, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        bass.connect(bassGain);
        bassGain.connect(this.ctx.destination);
        bass.start(now);
        bass.stop(now + 0.65);

        [220, 329.63, 440, 659.25, 880].forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = idx % 2 === 0 ? "triangle" : "sine";
            osc.frequency.setValueAtTime(f, now);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.11, now + 0.04);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.7);
        });
    },

    laserSlash(step = 0) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        this.balatroPop(step * 2 + 2);

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(1100 + step * 280, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.2);

        gain.gain.setValueAtTime(0.36, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
    },

    riffleShuffle() {
        if (this.muted) return;
        for (let i = 0; i < 8; i++) {
            setTimeout(() => {
                this.cardHover(i);
                if (i % 2 === 1) this.balatroPop(i);
            }, i * 65);
        }
    },

    nukeExplosion() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        this.ygoSlamImpact();
        const now = this.ctx.currentTime;
        const bufferSize = this.ctx.sampleRate * 1.1;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(850, now);
        filter.frequency.exponentialRampToValueAtTime(45, now + 1.0);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.75, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
    },

    heartbeatPulse() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        [0, 0.22].forEach((offset, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(idx === 0 ? 78 : 64, now + offset);
            osc.frequency.exponentialRampToValueAtTime(32, now + offset + 0.16);
            g.gain.setValueAtTime(idx === 0 ? 0.55 : 0.38, now + offset);
            g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + offset);
            osc.stop(now + offset + 0.19);
        });
    },

    lightningStrike() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        this.electricCrack();
        setTimeout(() => this.ygoSlamImpact(), 70);
    },

    chestFanfare() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        [523.25, 659.25, 783.99, 1046.50].forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(f, now + idx * 0.065);
            g.gain.setValueAtTime(0.18, now + idx * 0.065);
            g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.38);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + idx * 0.065);
            osc.stop(now + idx * 0.065 + 0.4);
        });
    },

    nuclearSiren() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.linearRampToValueAtTime(980, now + 0.34);
        osc.frequency.linearRampToValueAtTime(480, now + 0.68);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.005, now + 0.7);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.72);
    },

    nuclearWhiteoutRing() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        const ringOsc = this.ctx.createOscillator();
        const ringGain = this.ctx.createGain();
        ringOsc.type = "sine";
        ringOsc.frequency.setValueAtTime(3420, now);
        ringOsc.frequency.exponentialRampToValueAtTime(2980, now + 0.95);
        ringGain.gain.setValueAtTime(0.11, now);
        ringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        ringOsc.connect(ringGain);
        ringGain.connect(this.ctx.destination);
        ringOsc.start(now);
        ringOsc.stop(now + 0.98);

        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = "triangle";
        subOsc.frequency.setValueAtTime(68, now);
        subOsc.frequency.exponentialRampToValueAtTime(22, now + 1.15);
        subGain.gain.setValueAtTime(0.65, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
        subOsc.connect(subGain);
        subGain.connect(this.ctx.destination);
        subOsc.start(now);
        subOsc.stop(now + 1.18);
    },

    sonicBarkWoof(step = 0) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const baseFreq = 195 + step * 32;

        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(baseFreq * 1.4, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.24);

        filter.type = "bandpass";
        filter.frequency.setValueAtTime(750 + step * 160, now);
        filter.Q.setValueAtTime(3.5, now);

        g.gain.setValueAtTime(0.45, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

        osc.connect(filter);
        filter.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);

        const sub = this.ctx.createOscillator();
        const subG = this.ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(125, now);
        sub.frequency.exponentialRampToValueAtTime(34, now + 0.3);
        subG.gain.setValueAtTime(0.55, now);
        subG.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        sub.connect(subG);
        subG.connect(this.ctx.destination);
        sub.start(now);
        sub.stop(now + 0.34);
    },

    spectralSoulSwarm() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        [220, 277.18, 329.63, 415.30].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq * 0.85, now + idx * 0.08);
            osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + 0.95);
            g.gain.setValueAtTime(0.09, now + idx * 0.08);
            g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + idx * 0.08);
            osc.stop(now + 1.08);
        });
    },

    sonarPing(isLocked = false) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = isLocked ? "square" : "sine";
        osc.frequency.setValueAtTime(isLocked ? 1480 : 980, now);
        if (isLocked) {
            osc.frequency.setValueAtTime(1760, now + 0.09);
        }
        g.gain.setValueAtTime(isLocked ? 0.25 : 0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + (isLocked ? 0.26 : 0.18));
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + (isLocked ? 0.28 : 0.2));
    },

    crystalChime() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        [587.33, 880, 1174.66, 1760].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + idx * 0.055);
            g.gain.setValueAtTime(0.14, now + idx * 0.055);
            g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.55);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + idx * 0.055);
            osc.stop(now + idx * 0.055 + 0.58);
        });
    },

    windWhoosh(isWarp = false) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const dur = isWarp ? 0.55 : 0.35;
        const bufferSize = Math.floor(this.ctx.sampleRate * dur);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(isWarp ? 320 : 480, now);
        filter.frequency.exponentialRampToValueAtTime(isWarp ? 2400 : 1450, now + dur * 0.65);
        filter.Q.setValueAtTime(2.4, now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.28, now);
        g.gain.exponentialRampToValueAtTime(0.01, now + dur);
        noise.connect(filter);
        filter.connect(g);
        g.connect(this.ctx.destination);
        noise.start(now);
    },

    mechanicalBrakeScreech() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(1650, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.28);
        g.gain.setValueAtTime(0.26, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.32);
    },

    sniperPaintShot() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        this.ygoSlamImpact();
        setTimeout(() => this.balatroPop(6), 60);
    },

    nopeShatterCancel(isYup = false) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        this.ygoSlamImpact();
        if (isYup) {
            setTimeout(() => this.crystalChime(), 80);
        } else {
            setTimeout(() => this.electricCrack(), 50);
        }
    }
};

window.addEventListener("DOMContentLoaded", () => {
    try {
        const savedId = localStorage.getItem("meono_bgm_track_v1");
        if (savedId) {
            const idx = BGM_TRACKS.findIndex(t => t.id === savedId);
            if (idx >= 0) SoundFX.currentTrackIndex = idx;
        }
    } catch (e) {}
    SoundFX.syncTrackUI();
    SoundFX.updateBGMButtonUI();

    document.body.addEventListener("pointerdown", () => SoundFX.init(), { once: true });

    document.body.addEventListener("mouseover", (e) => {
        const cardEl = e.target.closest(".ek-card, .steal-pick-card");
        if (cardEl && cardEl !== SoundFX.lastHoveredCard) {
            SoundFX.lastHoveredCard = cardEl;
            const parent = cardEl.parentElement;
            const idx = parent ? Array.from(parent.children).indexOf(cardEl) : 0;
            SoundFX.cardHover(idx >= 0 ? idx : 0);
        }
    });
});