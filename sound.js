// ==================== ENGINE ÂM THANH MASTER DUEL + BALATRO CASINO ====================
const SoundFX = {
    ctx: null,
    muted: false,
    bgmMuted: false,
    bgmInterval: null,
    bgmStep: 0,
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
    },

    toggleMute() {
        this.muted = !this.muted;
        const btn = document.getElementById("sound-toggle-btn");
        if (btn) {
            btn.innerHTML = this.muted ? "🔇 Âm: Tắt" : "🔊 Âm: Bật";
            btn.className = this.muted
                ? "bg-stone-800 hover:bg-stone-700 px-2.5 py-1 rounded-full font-bold text-gray-400 border border-stone-600 text-[11px] shadow"
                : "bg-amber-600 hover:bg-amber-500 px-2.5 py-1 rounded-full font-bold text-white border border-yellow-300 text-[11px] shadow";
        }
        if (!this.muted) this.balatroPop(4);
    },

    toggleBGM() {
        this.init();
        this.bgmMuted = !this.bgmMuted;
        const btn = document.getElementById("bgm-toggle-btn");
        if (btn) {
            btn.innerHTML = this.bgmMuted ? "🎵 Nhạc: Tắt" : "🎵 Nhạc: Bật";
            btn.className = this.bgmMuted
                ? "bg-stone-800 hover:bg-stone-700 px-2.5 py-1 rounded-full font-bold text-gray-400 border border-stone-600 text-[11px] shadow"
                : "bg-pink-600 hover:bg-pink-500 px-2.5 py-1 rounded-full font-bold text-white border border-pink-300 text-[11px] shadow";
        }
        if (this.bgmMuted) {
            this.stopBGM();
        } else {
            this.startBGM();
        }
    },

    startBGM() {
        if (this.bgmInterval) clearInterval(this.bgmInterval);
        const chords = [
            [349.23, 440.00, 523.25, 659.25],
            [392.00, 493.88, 587.33, 698.46],
            [329.63, 392.00, 493.88, 587.33],
            [220.00, 261.63, 329.63, 392.00]
        ];
        const bassNotes = [174.61, 196.00, 164.81, 110.00];
        const melodyPool = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];

        this.bgmInterval = setInterval(() => {
            if (this.bgmMuted || !this.ctx || this.ctx.state !== "running") return;
            const now = this.ctx.currentTime;
            const step = this.bgmStep % 16;
            const bar = Math.floor(this.bgmStep / 4) % 4;

            if (step % 4 === 0 || step % 4 === 2) {
                chords[bar].forEach((freq) => {
                    const osc = this.ctx.createOscillator();
                    const g = this.ctx.createGain();
                    osc.type = "triangle";
                    osc.frequency.setValueAtTime(freq, now);
                    g.gain.setValueAtTime(0.001, now);
                    g.gain.linearRampToValueAtTime(0.022, now + 0.02);
                    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.35);
                    osc.connect(g);
                    g.connect(this.ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.36);
                });
            }

            if (step % 2 === 0) {
                const bOsc = this.ctx.createOscillator();
                const bGain = this.ctx.createGain();
                bOsc.type = "sine";
                const bFreq = (step % 4 === 2) ? bassNotes[bar] * 1.5 : bassNotes[bar];
                bOsc.frequency.setValueAtTime(bFreq, now);
                bGain.gain.setValueAtTime(0.055, now);
                bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                bOsc.connect(bGain);
                bGain.connect(this.ctx.destination);
                bOsc.start(now);
                bOsc.stop(now + 0.24);
            }

            if (step % 2 === 1 && Math.random() < 0.55) {
                const mOsc = this.ctx.createOscillator();
                const mGain = this.ctx.createGain();
                mOsc.type = "sine";
                const note = melodyPool[(this.bgmStep * 3) % melodyPool.length];
                mOsc.frequency.setValueAtTime(note, now);
                mGain.gain.setValueAtTime(0.018, now);
                mGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
                mOsc.connect(mGain);
                mGain.connect(this.ctx.destination);
                mOsc.start(now);
                mOsc.stop(now + 0.2);
            }

            this.bgmStep++;
        }, 240);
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

    // TIẾNG ĐẬP BÀI "ĐÙNG ĐOÀNG" SẬP MẶT BÀN KIỂU YU-GI-OH! MASTER DUEL
    ygoSlamImpact() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;

        // 1. Sub-bass cú đập cực nặng (110Hz -> 28Hz)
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

        // 2. Crunch sóng xung kích vỡ đá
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

    // Tiếng phóng tia sét điện quang khi rút/triệu hồi bài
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

    // Tiếng thông báo chuyển lượt hoành tráng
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

    // Tiếng tim đập thình thịch cảnh báo Giác Quan Thứ Sáu khi đỉnh bài là Mèo Nổ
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

    // Tiếng phóng sét Cảm Tử Quân / Xiềng Xích Sinh Tử
    lightningStrike() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        this.electricCrack();
        setTimeout(() => this.ygoSlamImpact(), 70);
    },

    // Tiếng mở Kho Báu Đồng Đội / Chọn Lõi Công Nghệ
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
    }
};

window.addEventListener("DOMContentLoaded", () => {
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