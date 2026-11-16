// ==================== 22 BESPOKE MULTI-LAYER CINEMATIC VFX SCENES (60FPS - ĐÚNG 100% STORYBOARD) ====================

const wait = (ms) => new Promise(res => setTimeout(res, ms));
let activeFxRunId = 0;
let activeCleanupFn = null;
let lastWatchedTurn = -1;
let lastWatchedEpoch = 0;

// ==================== NƯỚNG SẴN SPRITE HẠT SÁNG, SAO 4 CÁNH & KHÓI VÀO GPU (0MS LAG) ====================
const SPRITES = {};
function initSprites() {
    const palette = {
        gold: "#fde047",
        orange: "#f97316",
        red: "#ef4444",
        purple: "#d946ef",
        violet: "#8b5cf6",
        cyan: "#38bdf8",
        green: "#10b981",
        pink: "#f472b6",
        white: "#ffffff",
        darkSmoke: "#1e1035"
    };
    Object.entries(palette).forEach(([name, hex]) => {
        const c = document.createElement("canvas");
        c.width = 88; c.height = 88;
        const ctx = c.getContext("2d");
        const g = ctx.createRadialGradient(44, 44, 2, 44, 44, 42);
        if (name === "darkSmoke") {
            g.addColorStop(0, hex);
            g.addColorStop(0.6, hex + "aa");
            g.addColorStop(1, "rgba(0,0,0,0)");
        } else {
            g.addColorStop(0, "#ffffff");
            g.addColorStop(0.24, hex);
            g.addColorStop(0.58, hex + "55");
            g.addColorStop(1, "rgba(0,0,0,0)");
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 88, 88);
        SPRITES[name] = c;

        if (name !== "darkSmoke") {
            const sc = document.createElement("canvas");
            sc.width = 88; sc.height = 88;
            const sctx = sc.getContext("2d");
            sctx.drawImage(c, 0, 0);
            sctx.fillStyle = "#ffffff";
            sctx.beginPath();
            sctx.moveTo(44, 2); sctx.quadraticCurveTo(48, 40, 86, 44);
            sctx.quadraticCurveTo(48, 48, 44, 86); sctx.quadraticCurveTo(40, 48, 2, 44);
            sctx.quadraticCurveTo(40, 40, 44, 2);
            sctx.closePath();
            sctx.fill();
            SPRITES[name + "_star"] = sc;
        }
    });
}

window.addEventListener("DOMContentLoaded", () => {
    initSprites();
    if (typeof CARD_INFO !== "undefined") {
        setTimeout(() => {
            Object.values(CARD_INFO).forEach(c => {
                if (c.imgs && c.imgs.length > 0) {
                    c.imgs.forEach(src => {
                        const img = new Image();
                        img.src = src;
                    });
                }
            });
        }, 300);
    }

    setInterval(() => {
        if (typeof G === "undefined" || !G.players || G.players.length === 0 || G.winner) return;
        if (G.matchEpoch !== lastWatchedEpoch) {
            lastWatchedEpoch = G.matchEpoch;
            lastWatchedTurn = G.currentTurn;
            return;
        }
        if (G.currentTurn !== lastWatchedTurn) {
            lastWatchedTurn = G.currentTurn;
            const activeP = getPlayerById(G.currentTurn);
            if (activeP && activeP.alive) {
                spawnTurnChangeCutIn(activeP);
            }
        }
    }, 180);
});

function spawnTurnChangeCutIn(player) {
    if (typeof SoundFX !== "undefined" && SoundFX.turnSwitchBoom) SoundFX.turnSwitchBoom();
    const isMyTurn = (player.id === myPlayerId);

    const banner = document.createElement("div");
    banner.className = "fixed inset-x-0 top-[14%] z-[75] pointer-events-none flex items-center justify-center overflow-hidden";
    banner.innerHTML = `
        <div class="w-full max-w-2xl py-2.5 px-10 bg-gradient-to-r from-transparent ${isMyTurn ? 'via-emerald-700/95' : 'via-red-900/95'} to-transparent border-y-2 border-yellow-300 shadow-[0_10px_40px_rgba(0,0,0,0.85)] flex items-center justify-center gap-4 transform -skew-x-12">
            <span class="text-3xl">${player.avatar}</span>
            <div class="text-center">
                <div class="text-[9px] font-black tracking-[0.3em] text-yellow-200 uppercase">ĐẾN LƯỢT HÀNH ĐỘNG</div>
                <div class="text-xl font-black text-white uppercase tracking-wider">
                    ${isMyTurn ? "👉 LƯỢT CỦA BẠN!" : `🎯 LƯỢT CỦA ${player.name.toUpperCase()}`}
                </div>
            </div>
            <span class="text-3xl">${player.avatar}</span>
        </div>
    `;
    document.body.appendChild(banner);

    banner.animate([
        { transform: "translate3d(-80%, 0, 0) scaleY(0.2)", opacity: 0 },
        { transform: "translate3d(0%, 0, 0) scaleY(1)", opacity: 1, offset: 0.22 },
        { transform: "translate3d(0%, 0, 0) scaleY(1)", opacity: 1, offset: 0.78 },
        { transform: "translate3d(80%, 0, 0) scaleY(0.2)", opacity: 0 }
    ], { duration: 1000, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

    setTimeout(() => banner.remove(), 1020);
}

// ==================== ENGINE CANVAS ĐA LỚP THEO CHỦ ĐỀ (60FPS) ====================
class StoryboardCanvasEngine {
    constructor(container) {
        this.canvas = document.createElement("canvas");
        this.canvas.className = "fixed inset-0 pointer-events-none z-30";
        this.W = window.innerWidth;
        this.H = window.innerHeight;
        this.canvas.width = this.W;
        this.canvas.height = this.H;
        container.appendChild(this.canvas);
        this.ctx = this.canvas.getContext("2d", { alpha: true });

        this.particles = [];
        this.shards = [];
        this.shockwaves = [];
        this.bolts = [];
        this.customDraw = null;
        this.running = true;
        this.startTime = performance.now();
        this.loop();
    }

    burst(x, y, count = 65, spriteKeys = ["gold", "orange", "white"], speedScale = 1.1, gravity = 0.2) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = (2.5 + Math.random() * 19) * speedScale;
            const sKey = spriteKeys[i % spriteKeys.length];
            const useStar = (i % 4 === 0) && SPRITES[sKey + "_star"];
            this.particles.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 2,
                size: useStar ? (28 + Math.random() * 38) : (20 + Math.random() * 38),
                sprite: useStar ? SPRITES[sKey + "_star"] : (SPRITES[sKey] || SPRITES.gold),
                alpha: 1,
                decay: 0.014 + Math.random() * 0.015,
                gravity,
                isStreak: !useStar && sKey !== "darkSmoke" && Math.random() < 0.5
            });
        }
    }

    shatterGlass(x, y, count = 42, colors = ["#ef4444", "#fde047", "#ffffff"]) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 5 + Math.random() * 20;
            const r = 8 + Math.random() * 16;
            const poly = [
                { x: -r, y: -r * 0.6 },
                { x: r, y: -r * 0.3 },
                { x: r * 0.4, y: r },
                { x: -r * 0.7, y: r * 0.5 }
            ];
            this.shards.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 3,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 0.26,
                poly,
                color: colors[i % colors.length],
                alpha: 1,
                decay: 0.015 + Math.random() * 0.012
            });
        }
    }

    shockwave(x, y, maxR = 1350, color = "#fde047", width = 20) {
        this.shockwaves.push({ x, y, r: 15, maxR, color, width, alpha: 1 });
    }

    lightning(x1, y1, x2, y2, color = "#fde047") {
        const pts = [{ x: x1, y: y1 }];
        const steps = 10;
        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            pts.push({
                x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 58,
                y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 58
            });
        }
        pts.push({ x: x2, y: y2 });
        this.bolts.push({ pts, color, width: 4, alpha: 1 });
    }

    loop() {
        if (!this.running) return;
        const ctx = this.ctx;
        const W = this.W, H = this.H;
        const t = (performance.now() - this.startTime) / 1000;

        ctx.clearRect(0, 0, W, H);

        if (this.customDraw) {
            ctx.save();
            this.customDraw(ctx, t, W, H);
            ctx.restore();
        }

        ctx.globalCompositeOperation = "lighter";

        // 1. Shockwaves
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const s = this.shockwaves[i];
            s.r += (s.maxR - s.r) * 0.12;
            s.alpha -= 0.024;
            if (s.alpha <= 0) { this.shockwaves.splice(i, 1); continue; }

            ctx.globalAlpha = s.alpha * 0.35;
            ctx.strokeStyle = s.color;
            ctx.lineWidth = s.width * 2.3 * s.alpha;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.globalAlpha = s.alpha * 0.92;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = Math.max(2, s.width * 0.35 * s.alpha);
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r * 0.98, 0, Math.PI * 2);
            ctx.stroke();
        }

        // 2. Lightning Bolts
        for (let i = this.bolts.length - 1; i >= 0; i--) {
            const b = this.bolts[i];
            b.alpha -= 0.052;
            if (b.alpha <= 0) { this.bolts.splice(i, 1); continue; }

            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.globalAlpha = b.alpha * 0.45;
            ctx.strokeStyle = b.color;
            ctx.lineWidth = b.width * 4;
            ctx.beginPath();
            b.pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
            ctx.stroke();

            ctx.globalAlpha = b.alpha;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = b.width;
            ctx.beginPath();
            b.pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
            ctx.stroke();
        }

        // 3. Glass Shards
        for (let i = this.shards.length - 1; i >= 0; i--) {
            const sh = this.shards[i];
            sh.x += sh.vx;
            sh.y += sh.vy;
            sh.vy += 0.3;
            sh.rot += sh.vRot;
            sh.alpha -= sh.decay;
            if (sh.alpha <= 0) { this.shards.splice(i, 1); continue; }

            ctx.save();
            ctx.translate(sh.x, sh.y);
            ctx.rotate(sh.rot);
            ctx.globalAlpha = sh.alpha;
            ctx.fillStyle = sh.color;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            sh.poly.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // 4. Particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.vx *= 0.97;
            p.alpha -= p.decay;
            if (p.alpha <= 0) { this.particles.splice(i, 1); continue; }

            ctx.globalAlpha = p.alpha;
            const sz = p.size * (0.45 + p.alpha * 0.55);
            if (p.isStreak) {
                const ang = Math.atan2(p.vy, p.vx);
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(ang);
                ctx.drawImage(p.sprite, -sz * 1.4, -sz * 0.35, sz * 2.8, sz * 0.7);
                ctx.restore();
            } else {
                ctx.drawImage(p.sprite, p.x - sz / 2, p.y - sz / 2, sz, sz);
            }
        }

        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;

        requestAnimationFrame(() => this.loop());
    }

    destroy() {
        this.running = false;
        this.particles.length = 0;
        this.shards.length = 0;
        this.shockwaves.length = 0;
        this.bolts.length = 0;
        this.canvas.remove();
    }
}

function makeCardVisualHTML(cardKey, w = 185, h = 266) {
    const c = CARD_INFO[cardKey] || CARD_INFO.DEFUSE;
    const imgSrc = getCardImageSrc(cardKey, 0);
    return `
        <div style="width:${w}px; height:${h}px;" class="rounded-2xl overflow-hidden border-4 border-yellow-300 bg-stone-900 shadow-[0_20px_55px_rgba(0,0,0,0.95)] relative shrink-0 select-none">
            ${imgSrc
                ? `<img src="${imgSrc}" class="w-full h-full object-fill bg-white" />`
                : `<div class="w-full h-full ${c.bg} flex flex-col items-center justify-center p-4 text-center">
                       <div class="text-5xl mb-2">${c.icon}</div>
                       <div class="text-sm font-black text-white uppercase">${c.vnName}</div>
                   </div>`
            }
            <div class="absolute bottom-0 inset-x-0 bg-black/90 text-white text-xs font-black py-1.5 text-center truncate border-t border-yellow-400/50">
                ${c.icon} ${c.vnName}
            </div>
        </div>
    `;
}

function makeCardBackHTML(w = 106, h = 152, label = "") {
    return `
        <div style="width:${w}px; height:${h}px;" class="rounded-xl bg-gradient-to-b from-red-600 via-red-800 to-stone-950 border-2 border-yellow-300 shadow-2xl flex flex-col items-center justify-center p-2 shrink-0 select-none">
            <div class="w-11 h-11 rounded-full bg-black/60 border-2 border-yellow-400 flex items-center justify-center text-xl">💣</div>
            ${label ? `<div class="text-[9px] font-black text-yellow-200 mt-1.5 uppercase tracking-wider text-center">${label}</div>` : ''}
        </div>
    `;
}

function spawnBalatroBadge(container, x, y, text, bgColor = "#dc2626", duration = 1250) {
    const badge = document.createElement("div");
    badge.className = "fixed z-50 pointer-events-none font-black text-white px-7 py-2.5 rounded-2xl border-4 border-white shadow-2xl uppercase tracking-wider text-lg md:text-2xl";
    badge.style.left = `${x}px`;
    badge.style.top = `${y}px`;
    badge.style.backgroundColor = bgColor;
    badge.innerText = text;
    container.appendChild(badge);

    badge.animate([
        { transform: "translate3d(-50%, -50%, 0) scale(0.2) rotate(-12deg)", opacity: 0 },
        { transform: "translate3d(-50%, -95%, 0) scale(1.28) rotate(4deg)", opacity: 1, offset: 0.25 },
        { transform: "translate3d(-50%, -85%, 0) scale(1) rotate(-2deg)", opacity: 1, offset: 0.78 },
        { transform: "translate3d(-50%, -125%, 0) scale(0.85) rotate(0deg)", opacity: 0 }
    ], { duration, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

    setTimeout(() => badge.remove(), duration + 30);
}

// ==================== LẬT BÀI 3D KHI RÚT BÀI ====================
async function animateDrawCardWith3DFlip(drawData) {
    const { playerId, cardKey } = drawData;
    const isMe = (Number(playerId) === Number(myPlayerId));
    const isBomb = cardKey && (cardKey.includes("BOMB") || cardKey === "DEVILCAT");
    const drawerObj = getPlayerById(playerId);
    const drawerName = (drawerObj && drawerObj.name) ? drawerObj.name : "Đối thủ";
    const remoteNodeId = (Number(playerId) === 99 && document.getElementById("coop-boss-card"))
        ? "coop-boss-card"
        : `player-node-${playerId}`;

    if (!isMe && !isBomb) {
        animatePhysicalCardFlight("draw-btn", remoteNodeId, null, true);
        return;
    }

    const deckEl = document.getElementById("draw-btn");
    const targetEl = isMe ? document.getElementById("hand-area") : document.getElementById(remoteNodeId);
    if (!deckEl || !targetEl) return;

    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();

    const r1 = deckEl.getBoundingClientRect();
    const r2 = targetEl.getBoundingClientRect();
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;

    const overlay = document.createElement("div");
    overlay.className = "fixed inset-0 bg-black/82 z-[9500] flex items-center justify-center pointer-events-none overflow-hidden";
    document.body.appendChild(overlay);

    const fx = new StoryboardCanvasEngine(overlay);
    const c = CARD_INFO[cardKey] || CARD_INFO.DEFUSE;
    const revealTitle = isBomb
        ? (isMe ? `💥 BÁO ĐỘNG: BẠN RÚT TRÚNG ${c.vnName}!` : `💥 ${drawerName.toUpperCase()} RÚT TRÚNG ${c.vnName}!`)
        : `✨ RÚT ĐƯỢC: ${c.vnName}`;

    const cardHolder = document.createElement("div");
    cardHolder.className = "fixed z-50 flex flex-col items-center pointer-events-none";
    cardHolder.style.left = "0px";
    cardHolder.style.top = "0px";
    cardHolder.innerHTML = `
        <div class="draw-card-3d-box w-[225px] h-[324px] rounded-2xl relative">
            <div class="draw-back-face w-full h-full">${makeCardBackHTML(225, 324, "CHỒNG BÀI")}</div>
            <div style="display: none;" class="draw-front-face w-full h-full">${makeCardVisualHTML(cardKey, 225, 324)}</div>
        </div>
        <div class="draw-reveal-tag mt-5 ygo-boss-banner px-9 py-2 font-black text-base md:text-xl ${isBomb ? 'text-red-300' : 'text-yellow-300'} uppercase tracking-wider shadow-2xl opacity-0">
            ${revealTitle}
        </div>
    `;
    overlay.appendChild(cardHolder);

    const cardBox = cardHolder.querySelector(".draw-card-3d-box");
    const backFace = cardHolder.querySelector(".draw-back-face");
    const frontFace = cardHolder.querySelector(".draw-front-face");
    const tagEl = cardHolder.querySelector(".draw-reveal-tag");

    const startX = r1.left + r1.width / 2 - 112;
    const startY = r1.top + r1.height / 2 - 162;
    const destCenterX = centerX - 112;
    const destCenterY = centerY - 178;

    await cardHolder.animate([
        { transform: `translate3d(${startX}px, ${startY}px, 0) scale(0.45) rotate(-18deg)` },
        { transform: `translate3d(${destCenterX}px, ${destCenterY - 45}px, 0) scale(1.3) rotate(5deg)` }
    ], { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;

    await cardBox.animate([
        { transform: "perspective(1000px) rotateY(0deg)" },
        { transform: "perspective(1000px) rotateY(90deg) scale(1.15)" }
    ], { duration: 120, easing: "ease-in", fill: "forwards" }).finished;

    backFace.style.display = "none";
    frontFace.style.display = "block";

    cardHolder.animate([
        { transform: `translate3d(${destCenterX}px, ${destCenterY - 45}px, 0) scale(1.3) rotate(5deg)` },
        { transform: `translate3d(${destCenterX}px, ${destCenterY}px, 0) scale(1.06) rotate(0deg)` }
    ], { duration: 165, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

    await cardBox.animate([
        { transform: "perspective(1000px) rotateY(-90deg) scale(1.35)" },
        { transform: "perspective(1000px) rotateY(0deg) scale(1)" }
    ], { duration: 165, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" }).finished;

    if (typeof SoundFX !== "undefined") SoundFX.cardFlipReveal(isBomb);

    if (isBomb) {
        triggerScreenExplosionEffect();
        fx.shockwave(centerX, centerY, 1500, "#ef4444", 26);
        fx.shatterGlass(centerX, centerY, 45, ["#ef4444", "#fde047", "#ffffff"]);
        fx.burst(centerX, centerY, 140, ["red", "orange", "gold", "white"], 1.5);
    } else {
        fx.shockwave(centerX, centerY, 550, "#fde047", 10);
        fx.burst(centerX, centerY, 42, ["gold", "cyan", "white"], 0.85, 0.08);
    }

    tagEl.animate([
        { opacity: 0, transform: "translateY(14px) scale(0.8) skewX(-14deg)" },
        { opacity: 1, transform: "translateY(0px) scale(1) skewX(-14deg)" }
    ], { duration: 200, fill: "forwards" });

    await wait(isBomb ? 1050 : 800);

    const endX = r2.left + r2.width / 2 - 112;
    const endY = r2.top + r2.height / 2 - 120;
    overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" });

    await cardHolder.animate([
        { transform: `translate3d(${destCenterX}px, ${destCenterY}px, 0) scale(1.06)` },
        { transform: `translate3d(${endX}px, ${endY}px, 0) scale(0.42)` }
    ], { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;

    fx.destroy();
    overlay.remove();
}

function animatePhysicalCardFlight(fromElId, toElId, cardKey = null, isFaceDown = false) {
    const fromEl = document.getElementById(fromElId);
    const toEl = document.getElementById(toElId);
    if (!fromEl || !toEl) return;

    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();

    const r1 = fromEl.getBoundingClientRect();
    const r2 = toEl.getBoundingClientRect();

    const flyer = document.createElement("div");
    flyer.className = "fixed z-[9500] pointer-events-none";
    flyer.style.left = "0px";
    flyer.style.top = "0px";
    flyer.innerHTML = (isFaceDown || !cardKey) ? makeCardBackHTML(104, 150) : makeCardVisualHTML(cardKey, 104, 150);
    document.body.appendChild(flyer);

    const startX = r1.left + r1.width / 2 - 52;
    const startY = r1.top + r1.height / 2 - 75;
    const endX = r2.left + r2.width / 2 - 52;
    const endY = r2.top + r2.height / 2 - 75;

    const anim = flyer.animate([
        { transform: `translate3d(${startX}px, ${startY}px, 0) scale(0.85) rotate(-14deg)`, opacity: 1 },
        { transform: `translate3d(${(startX + endX) / 2}px, ${Math.min(startY, endY) - 55}px, 0) scale(1.18) rotate(8deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate3d(${endX}px, ${endY}px, 0) scale(0.48) rotate(12deg)`, opacity: 0.1 }
    ], { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });

    anim.onfinish = () => {
        flyer.remove();
        if (typeof SoundFX !== "undefined") SoundFX.balatroPop(1);
    };
}

// ==================== 22 KỊCH BẢN ĐỘC LẬP ĐẦY ĐỦ LAYER THEO ĐÚNG STORYBOARD ĐÃ DUYỆT ====================
async function playCardUniqueFX(fxData) {
    const myRunId = ++activeFxRunId;
    if (activeCleanupFn) {
        activeCleanupFn();
        activeCleanupFn = null;
    }

    const { actionType, cardKey, actorId, targetId } = fxData;
    const effectiveType = actionType || cardKey;
    const c = CARD_INFO[cardKey] || CARD_INFO.DEFUSE;
    const actor = getPlayerById(actorId) || { name: "Người chơi", avatar: "😼" };
    const target = (targetId !== null && targetId !== undefined) ? getPlayerById(targetId) : null;

    const stage = document.getElementById("fx-stage");
    stage.innerHTML = "";

    const backdrop = document.createElement("div");
    backdrop.className = "fixed inset-0 bg-black/84 flex items-center justify-center pointer-events-none overflow-hidden";
    stage.appendChild(backdrop);

    const fx = new StoryboardCanvasEngine(backdrop);
    activeCleanupFn = () => {
        fx.destroy();
        stage.innerHTML = "";
    };
    const isStale = () => myRunId !== activeFxRunId;

    const W = window.innerWidth, H = window.innerHeight;
    const cx = W / 2, cy = H / 2;

    const header = document.createElement("div");
    header.className = "fixed top-[6%] z-50 ygo-boss-banner px-10 py-2 text-center pointer-events-none";
    header.innerHTML = `
        <div class="text-[10px] font-black text-yellow-300 tracking-[0.28em] uppercase">${actor.avatar} ${actor.name} THI TRIỂN</div>
        <div class="text-xl md:text-2xl font-black text-white uppercase tracking-wider">${c.icon} ${c.vnName}</div>
    `;
    backdrop.appendChild(header);

    // =========================================================================
    // 1. ATTACK & TARGET_ATTACK: CHÉM LIÊN HOÀN 7 NHÁT -> KHỰNG LẠI TÍCH TỤ (TENSION PAUSE) -> NỔ VỠ 45 MẢNH KÍNH!
    // =========================================================================
    if (effectiveType === "ATTACK" || effectiveType === "TARGET_ATTACK") {
        const victim = target || actor;

        // Layer 1: Vòng tâm ngắm đỏ dưới chân mục tiêu + Khung mục tiêu có lớp kính
        const vBox = document.createElement("div");
        vBox.className = "fixed z-35 w-[250px] h-[290px] rounded-3xl bg-gradient-to-b from-stone-800 via-stone-900 to-black border-4 border-red-500 flex flex-col items-center justify-center p-5 shadow-[0_0_75px_rgba(239,68,68,0.7)]";
        vBox.style.left = `${cx - 125}px`;
        vBox.style.top = `${cy - 145}px`;
        vBox.innerHTML = `
            <svg viewBox="0 0 300 300" class="absolute -inset-16 w-[380px] h-[380px] svg-magic-circle opacity-65 pointer-events-none">
                <circle cx="150" cy="150" r="140" fill="none" stroke="#ef4444" stroke-width="3" stroke-dasharray="20,10"/>
                <circle cx="150" cy="150" r="105" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="10,8"/>
            </svg>
            <svg class="v-cracks absolute inset-0 w-full h-full opacity-0 pointer-events-none" viewBox="0 0 200 200">
                <path d="M100,100 L10,5 M100,100 L195,20 M100,100 L190,190 M100,100 L10,185 M55,50 L5,85 M145,65 L198,110" stroke="#fde047" stroke-width="5" fill="none"/>
            </svg>
            <div class="text-8xl mb-3 relative z-10">${victim.avatar}</div>
            <div class="text-2xl font-black text-white relative z-10">${victim.name}</div>
            <div class="text-xs font-black text-red-400 mt-1 uppercase tracking-widest relative z-10">TARGET LOCKED</div>
        `;
        backdrop.appendChild(vBox);

        // Layer 2 (Nhịp 1 - 0.75s): 7 nhát kiếm ánh sáng chém xéo liên hoàn, mỗi nhát để lại 1 đường chỉ sáng cắt ngang màn hình
        const scars = [];
        const angles = [-28, 34, -62, 56, -12, 72, -42];
        for (let i = 0; i < 7; i++) {
            if (isStale()) return;
            if (typeof SoundFX !== "undefined") SoundFX.laserSlash(i % 3);

            const scar = document.createElement("div");
            scar.className = "fixed z-45 pointer-events-none flex items-center justify-center";
            scar.style.left = `${cx - 750}px`;
            scar.style.top = `${cy - 20 + (i - 3) * 24}px`;
            scar.style.width = "1500px";
            scar.style.height = "42px";
            scar.innerHTML = `
                <svg viewBox="0 0 1000 32" class="w-full h-full overflow-visible">
                    <path d="M0,16 Q500,2 1000,16 Q500,30 0,16 Z" fill="#ffffff" stroke="${i % 2 === 0 ? '#ef4444' : '#fde047'}" stroke-width="4.5"/>
                </svg>
            `;
            backdrop.appendChild(scar);
            scars.push({ el: scar, ang: angles[i] });

            scar.animate([
                { transform: `rotate(${angles[i]}deg) scaleX(0.02)`, opacity: 1 },
                { transform: `rotate(${angles[i]}deg) scaleX(1.15)`, opacity: 1 }
            ], { duration: 100, fill: "forwards" });

            fx.burst(cx + (Math.random() - 0.5) * 110, cy + (Math.random() - 0.5) * 110, 14, ["red", "gold", "white"], 0.65);
            vBox.animate([
                { transform: "translate3d(0,0,0)" },
                { transform: `translate3d(${(i % 2 === 0 ? 14 : -14)}px, ${(i % 2 === 0 ? -9 : 9)}px, 0)` },
                { transform: "translate3d(0,0,0)" }
            ], { duration: 90 });

            await wait(105);
        }

        // Layer 3 (Nhịp 2 - 0.6s): KHOẢNH KHẮC TĨNH LẶNG (TENSION PAUSE) — Vết kiếm phình to rực sáng & kính rạn nứt!
        const cracks = vBox.querySelector(".v-cracks");
        if (cracks) cracks.style.opacity = "1";
        scars.forEach(({ el, ang }) => {
            el.animate([
                { transform: `rotate(${ang}deg) scaleY(1)` },
                { transform: `rotate(${ang}deg) scaleY(2.8)` }
            ], { duration: 600, easing: "ease-in", fill: "forwards" });
        });
        vBox.animate([{ transform: "scale(1)" }, { transform: "scale(1.1)" }], { duration: 600, fill: "forwards" });

        await wait(620);
        if (isStale()) return;

        // Layer 4 (Nhịp 3 - 1.1s): ĐẠI BÙNG NỔ — Vỡ tung 48 mảnh kính + 3 tầng sóng xung kích đỏ + bão sét!
        scars.forEach(({ el }) => el.remove());
        if (typeof SoundFX !== "undefined") SoundFX.nukeExplosion();
        triggerScreenExplosionEffect();

        vBox.animate([
            { transform: "scale(1.2)", filter: "brightness(2.6)" },
            { transform: "scale(0.84) rotate(-8deg)", filter: "brightness(1)", offset: 0.35 },
            { transform: "scale(1) rotate(0deg)" }
        ], { duration: 540, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

        fx.shockwave(cx, cy, 1600, "#ef4444", 28);
        fx.shockwave(cx, cy, 1050, "#fde047", 18);
        fx.shatterGlass(cx, cy, 48, ["#ef4444", "#fde047", "#ffffff"]);
        fx.burst(cx, cy, 150, ["red", "orange", "gold", "white"], 1.55);
        for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            fx.lightning(cx, cy, cx + Math.cos(a) * 800, cy + Math.sin(a) * 520, "#ef4444");
        }
        spawnBalatroBadge(backdrop, cx, cy - 185, `💥 TRẢM! ${victim.name.toUpperCase()} GÁNH ${G.turnsToTake} LƯỢT!`, "#dc2626");
        await wait(1100);
    }

    // =========================================================================
    // 2. PERSONAL_ATTACK (TỰ TẤN CÔNG 3X): GƯƠNG PHA LÊ PHẢN XẠ 3 TIA SÉT VÀO CHÍNH NGƯỜI ĐÁNH
    // =========================================================================
    else if (effectiveType === "PERSONAL_ATTACK") {
        const leftCardX = cx - 260, mirrorX = cx + 160;

        const heroCard = document.createElement("div");
        heroCard.className = "fixed z-40";
        heroCard.style.left = `${leftCardX - 85}px`;
        heroCard.style.top = `${cy - 122}px`;
        heroCard.innerHTML = makeCardVisualHTML("PERSONAL_ATTACK", 170, 244);
        backdrop.appendChild(heroCard);

        const mirror = document.createElement("div");
        mirror.className = "fixed z-40 w-[230px] h-[290px] rounded-full bg-gradient-to-br from-cyan-300/35 via-slate-100/25 to-indigo-950/75 border-8 border-amber-400 flex flex-col items-center justify-center shadow-[0_0_70px_#38bdf8]";
        mirror.style.left = `${mirrorX - 115}px`;
        mirror.style.top = `${cy - 145}px`;
        mirror.innerHTML = `
            <div class="text-7xl">${actor.avatar}</div>
            <div class="text-sm font-black text-cyan-200 mt-2 uppercase tracking-widest">GƯƠNG PHẢN CHIẾU</div>
        `;
        backdrop.appendChild(mirror);

        for (let i = 0; i < 3; i++) {
            await wait(380);
            if (isStale()) return;
            if (typeof SoundFX !== "undefined") SoundFX.laserSlash(i);
            // Tia sét bắn từ lá bài sang Gương rồi dội ngược về phía người đánh!
            fx.lightning(leftCardX + 70, cy, mirrorX, cy, "#38bdf8");
            fx.lightning(mirrorX, cy, leftCardX, cy + (i - 1) * 50, "#fde047");
            fx.shockwave(mirrorX, cy, 550, "#38bdf8", 14);
            fx.shockwave(leftCardX, cy, 650, "#f59e0b", 16);
            fx.burst(leftCardX, cy, 48, ["gold", "orange", "cyan", "white"], 1.1);
            mirror.animate([{ transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 220 });
            spawnBalatroBadge(backdrop, leftCardX, cy - 175, `🤳 PHẢN ĐÒN LƯỢT #${i + 1}!`, "#d97706", 750);
        }
        await wait(800);
    }

    // =========================================================================
    // 3. ATTACK_DEAD (TẤN CÔNG VONG HỒN): LINH HỒN TRỒI LÊN HỘI TỤ THÀNH ĐẦU LÂU ÁM MỤC TIÊU
    // =========================================================================
    else if (effectiveType === "ATTACK_DEAD") {
        const victim = target || actor;

        // Lớp 1: Sương mù nghĩa địa xanh-tím dưới đáy màn hình
        fx.customDraw = (ctx, t) => {
            const g = ctx.createLinearGradient(0, H, 0, cy);
            g.addColorStop(0, "rgba(16, 185, 129, 0.38)");
            g.addColorStop(0.5, "rgba(139, 92, 246, 0.18)");
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g;
            ctx.fillRect(0, cy, W, H - cy);
        };

        // Lớp 2: Khung mục tiêu bên phải
        const vBox = document.createElement("div");
        vBox.className = "fixed z-35 w-[235px] h-[275px] rounded-3xl bg-stone-950 border-4 border-emerald-500 flex flex-col items-center justify-center p-4 shadow-[0_0_75px_#10b981]";
        vBox.style.left = `${cx + 120}px`;
        vBox.style.top = `${cy - 137}px`;
        vBox.innerHTML = `<div class="text-7xl">${victim.avatar}</div><div class="text-xl font-black text-white mt-2">${victim.name}</div>`;
        backdrop.appendChild(vBox);

        // Lớp 3: 6 Luồng Linh Hồn Ma Trơi bay từ dưới vực lên tụ hợp ở giữa rồi lao xuyên qua mục tiêu!
        for (let w = 0; w < 6; w++) {
            const soul = document.createElement("div");
            soul.className = "fixed z-45 w-20 h-20 rounded-full bg-gradient-to-br from-emerald-300 via-teal-500 to-purple-900 border-2 border-white shadow-[0_0_40px_#10b981] flex items-center justify-center text-4xl";
            soul.style.left = "0px";
            soul.style.top = "0px";
            soul.innerHTML = "👻";
            backdrop.appendChild(soul);

            const sx = cx - 420 + w * 70;
            soul.animate([
                { transform: `translate3d(${sx}px, ${H + 60}px, 0) scale(0.3)`, opacity: 0 },
                { transform: `translate3d(${cx - 120}px, ${cy + (w - 2.5) * 45}px, 0) scale(1.25)`, opacity: 1, offset: 0.48 },
                { transform: `translate3d(${cx + 235}px, ${cy}px, 0) scale(0.5)`, opacity: 0 }
            ], { duration: 1150, delay: w * 110, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
        }

        await wait(1200);
        if (isStale()) return;
        if (typeof SoundFX !== "undefined") SoundFX.nukeExplosion();
        triggerScreenExplosionEffect();
        fx.shockwave(cx + 235, cy, 1500, "#10b981", 26);
        fx.shatterGlass(cx + 235, cy, 40, ["#10b981", "#a855f7", "#ffffff"]);
        fx.burst(cx + 235, cy, 145, ["green", "purple", "violet", "white"], 1.5);
        spawnBalatroBadge(backdrop, cx, cy - 180, `👻 VONG HỒN BÁO OÁN: PHẠT ${G.turnsToTake} LƯỢT!`, "#047857");
        await wait(1050);
    }

    // =========================================================================
    // 4. CATOMIC_BOMB (BOM NGUYÊN TỬ): CÒI BÁO ĐỘNG -> ĐẦU ĐẠN RƠI -> CHỚP TRẮNG XÓA 100% MÀN HÌNH -> MÂY NẤM HẠT NHÂN & MÈO NỔ TRỒI LÊN!
    // =========================================================================
    else if (effectiveType === "CATOMIC_BOMB") {
        const siren = document.createElement("div");
        siren.className = "fixed inset-0 bg-red-600/30 animate-pulse z-20 pointer-events-none";
        backdrop.appendChild(siren);

        const targetReticle = document.createElement("div");
        targetReticle.className = "fixed z-25 pointer-events-none";
        targetReticle.style.left = `${cx - 220}px`;
        targetReticle.style.top = `${cy - 220}px`;
        targetReticle.innerHTML = `
            <svg viewBox="0 0 300 300" class="w-[440px] h-[440px] svg-magic-circle">
                <circle cx="150" cy="150" r="140" fill="none" stroke="#ef4444" stroke-width="5" stroke-dasharray="24,12"/>
                <circle cx="150" cy="150" r="90" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="12,8"/>
            </svg>
        `;
        backdrop.appendChild(targetReticle);

        const warhead = document.createElement("div");
        warhead.className = "fixed z-45 flex flex-col items-center";
        warhead.style.left = `${cx - 60}px`;
        warhead.style.top = "0px";
        warhead.innerHTML = `
            <svg viewBox="0 0 120 200" class="w-[120px] h-[200px]">
                <polygon points="30,10 90,10 75,55 45,55" fill="#facc15" stroke="#000" stroke-width="4"/>
                <path d="M35,55 L85,55 Q95,120 60,185 Q25,120 35,55 Z" fill="#dc2626" stroke="#ffffff" stroke-width="4"/>
                <circle cx="60" cy="105" r="22" fill="#facc15" stroke="#000" stroke-width="3"/>
            </svg>
        `;
        backdrop.appendChild(warhead);

        await warhead.animate([
            { transform: "translate3d(0, -250px, 0) scale(0.8)" },
            { transform: `translate3d(0, ${cy - 100}px, 0) scale(1.25)` }
        ], { duration: 680, easing: "cubic-bezier(0.55, 0.055, 0.675, 0.19)", fill: "forwards" }).finished;

        if (isStale()) return;
        warhead.remove();
        targetReticle.remove();
        if (typeof SoundFX !== "undefined") SoundFX.nukeExplosion();
        triggerScreenExplosionEffect();

        // CHỚP TRẮNG XÓA 100% MÀN HÌNH (BLINDING WHITEOUT!)
        const whiteout = document.createElement("div");
        whiteout.className = "fixed inset-0 bg-white z-[9999] pointer-events-none";
        document.body.appendChild(whiteout);
        whiteout.animate([
            { opacity: 1 },
            { opacity: 1, offset: 0.45 },
            { opacity: 0 }
        ], { duration: 950, easing: "ease-out", fill: "forwards" });
        setTimeout(() => whiteout.remove(), 980);

        // Cột khói Nấm Hạt Nhân 95 lớp + 2 vành mây ngưng tụ
        const mushroom = Array.from({ length: 95 }, (_, idx) => ({
            isCap: idx < 55,
            angle: (idx / 55) * Math.PI * 2,
            r: Math.random() * 250,
            yOff: idx < 55 ? (-170 - Math.random() * 95) : (150 - (idx - 55) * 8),
            size: 90 + Math.random() * 115,
            sprite: SPRITES[idx % 3 === 0 ? "red" : (idx % 2 === 0 ? "orange" : "gold")]
        }));

        fx.customDraw = (ctx, t) => {
            const grow = Math.min(1, t / 1.35);
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            mushroom.forEach(mp => {
                const px = cx + (mp.isCap ? Math.cos(mp.angle + t * 0.5) * mp.r * grow : (Math.sin(t * 3 + mp.yOff) * 28));
                const py = cy + mp.yOff * grow;
                const sz = mp.size * grow;
                ctx.globalAlpha = 0.55;
                ctx.drawImage(mp.sprite, px - sz / 2, py - sz / 2, sz, sz);
            });
            // Vành mây ngưng tụ trắng quanh thân nấm
            ctx.strokeStyle = "rgba(255,255,255,0.65)";
            ctx.lineWidth = 10 * grow;
            ctx.beginPath();
            ctx.ellipse(cx, cy - 35 * grow, 280 * grow, 48 * grow, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        };

        fx.shockwave(cx, cy, 1750, "#ef4444", 32);
        fx.shockwave(cx, cy, 1200, "#fde047", 20);
        fx.burst(cx, cy, 165, ["red", "orange", "gold", "white"], 1.65);

        const bombRow = document.createElement("div");
        bombRow.className = "fixed z-50 flex gap-4";
        bombRow.style.top = `${cy + 40}px`;
        backdrop.appendChild(bombRow);
        for (let b = 0; b < 3; b++) {
            const bCard = document.createElement("div");
            bCard.innerHTML = makeCardVisualHTML("BOMB", 130, 186);
            bombRow.appendChild(bCard);
            bCard.animate([
                { transform: "translate3d(0, 180px, 0) scale(0.4)", opacity: 0 },
                { transform: "translate3d(0, 0px, 0) scale(1.06)", opacity: 1 }
            ], { duration: 650, delay: 240 + b * 140, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
        }

        spawnBalatroBadge(backdrop, cx, cy - 190, "☢️ BOM NGUYÊN TỬ: MÈO NỔ TRỒI LÊN ĐỈNH BÀI!", "#dc2626", 1800);
        await wait(2100);
    }

    // =========================================================================
    // 5. ARMAGEDDON (NGÀY TẬN THẾ): MÀN HÌNH XÉ ĐÔI THIỆN (GODCAT) VS ÁC (DEVILCAT) VA CHẠM NHAU
    // =========================================================================
    else if (effectiveType === "ARMAGEDDON") {
        fx.customDraw = (ctx, t) => {
            // Nửa trái: Hào quang Hoàng Kim Thần Thánh
            const gLeft = ctx.createLinearGradient(0, 0, cx, H);
            gLeft.addColorStop(0, "rgba(250, 204, 21, 0.55)");
            gLeft.addColorStop(1, "rgba(250, 204, 21, 0.05)");
            ctx.fillStyle = gLeft;
            ctx.fillRect(0, 0, cx, H);

            // Nửa phải: Lửa Hắc Ám Địa Ngục
            const gRight = ctx.createLinearGradient(W, 0, cx, H);
            gRight.addColorStop(0, "rgba(220, 38, 38, 0.6)");
            gRight.addColorStop(1, "rgba(220, 38, 38, 0.05)");
            ctx.fillStyle = gRight;
            ctx.fillRect(cx, 0, cx, H);

            // Đường khe nứt năng lượng phân đôi màn hình ở giữa
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 4 + Math.sin(t * 25) * 2;
            ctx.beginPath();
            ctx.moveTo(cx, 0);
            ctx.lineTo(cx, H);
            ctx.stroke();
        };

        const godEl = document.createElement("div");
        godEl.className = "fixed z-45";
        godEl.style.left = `${cx - 310}px`;
        godEl.style.top = `${cy - 135}px`;
        godEl.innerHTML = makeCardVisualHTML("GODCAT", 185, 266);
        backdrop.appendChild(godEl);

        const devilEl = document.createElement("div");
        devilEl.className = "fixed z-45";
        devilEl.style.left = `${cx + 125}px`;
        devilEl.style.top = `${cy - 135}px`;
        devilEl.innerHTML = makeCardVisualHTML("DEVILCAT", 185, 266);
        backdrop.appendChild(devilEl);

        godEl.animate([
            { transform: "translate3d(-320px, 0, 0) scale(0.7)" },
            { transform: "translate3d(55px, 0, 0) scale(1.14) rotate(-6deg)", offset: 0.5 },
            { transform: "translate3d(0px, 0, 0) scale(1)" }
        ], { duration: 1100, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

        devilEl.animate([
            { transform: "translate3d(320px, 0, 0) scale(0.7)" },
            { transform: "translate3d(-55px, 0, 0) scale(1.14) rotate(6deg)", offset: 0.5 },
            { transform: "translate3d(0px, 0, 0) scale(1)" }
        ], { duration: 1100, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

        await wait(550);
        if (isStale()) return;
        triggerScreenExplosionEffect();
        fx.lightning(cx, 0, cx, H, "#fde047");
        fx.shockwave(cx, cy, 1550, "#fde047", 24);
        fx.burst(cx, cy, 145, ["gold", "red", "orange", "white"], 1.5);
        spawnBalatroBadge(backdrop, cx, cy - 190, "☄️ ĐẠI CHIẾN THIỆN ÁC: GODCAT VS DEVILCAT!", "#ea580c", 1500);
        await wait(1550);
    }

    // =========================================================================
    // 6. BARKING_KITTEN (MÈO SỦA): VÒNG SÓNG ÂM EQUALIZER 48 THANH & SÓNG NGANG OSCILLOSCOPE
    // =========================================================================
    else if (effectiveType === "BARKING_KITTEN") {
        const cCenter = document.createElement("div");
        cCenter.className = "fixed z-45";
        cCenter.style.left = `${cx - 90}px`;
        cCenter.style.top = `${cy - 130}px`;
        cCenter.innerHTML = makeCardVisualHTML("BARKING_KITTEN", 180, 260);
        backdrop.appendChild(cCenter);

        fx.customDraw = (ctx, t) => {
            ctx.save();
            // 1. Sóng âm ngang Oscilloscope chạy suốt chiều ngang màn hình
            ctx.strokeStyle = "rgba(244, 114, 182, 0.55)";
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            for (let x = 0; x <= W; x += 18) {
                const y = cy + Math.sin(x * 0.025 + t * 22) * Math.sin(t * 8) * 95;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // 2. Vòng Spectrum Equalizer 48 thanh quanh lá bài
            ctx.strokeStyle = "#ec4899";
            const bars = 48;
            for (let i = 0; i < bars; i++) {
                const a = (i / bars) * Math.PI * 2 + t * 1.8;
                const len = 45 + Math.abs(Math.sin(t * 18 + i * 0.65)) * 155;
                ctx.lineWidth = 6.5;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(a) * 145, cy + Math.sin(a) * 145);
                ctx.lineTo(cx + Math.cos(a) * (145 + len), cy + Math.sin(a) * (145 + len));
                ctx.stroke();
            }
            ctx.restore();
        };

        for (let w = 0; w < 3; w++) {
            if (isStale()) return;
            if (typeof SoundFX !== "undefined") SoundFX.balatroPop(w * 3 + 3);
            triggerScreenExplosionEffect();
            fx.shockwave(cx, cy, 1500, w % 2 === 0 ? "#ec4899" : "#fde047", 24);
            spawnBalatroBadge(backdrop, cx + (w - 1) * 170, cy - 185, "🐶 WOOF! WOOF! SÓNG ÂM KÍCH NỔ!", "#db2777", 750);
            await wait(480);
        }
        await wait(650);
    }

    // =========================================================================
    // 7. SHUFFLE (XÀO BÀI): VÒNG CỔ NGỮ VÀNG + TÁCH 2 TỤ + ĐAN CHÉO RIFFLE + VÒM CẦU VỒNG CASINO BRIDGE
    // =========================================================================
    else if (effectiveType === "SHUFFLE") {
        if (typeof SoundFX !== "undefined") SoundFX.riffleShuffle();

        const ring = document.createElement("div");
        ring.className = "fixed inset-0 z-25 flex items-center justify-center pointer-events-none";
        ring.innerHTML = `
            <svg viewBox="0 0 400 400" class="w-[660px] h-[660px] svg-magic-circle opacity-80">
                <circle cx="200" cy="200" r="185" fill="none" stroke="#fde047" stroke-width="3.5" stroke-dasharray="18,10"/>
                <circle cx="200" cy="200" r="145" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="10,8"/>
                <polygon points="200,20 355,290 45,290" fill="none" stroke="#fde047" stroke-width="2" opacity="0.6"/>
                <polygon points="200,380 355,110 45,110" fill="none" stroke="#fde047" stroke-width="2" opacity="0.6"/>
            </svg>
        `;
        backdrop.appendChild(ring);

        const total = 20;
        const cards = [];
        for (let i = 0; i < total; i++) {
            const el = document.createElement("div");
            el.className = "fixed z-40";
            el.style.left = `${cx - 53}px`;
            el.style.top = `${cy - 76}px`;
            el.innerHTML = makeCardBackHTML(106, 152);
            backdrop.appendChild(el);
            cards.push(el);

            const isLeft = i % 2 === 0;
            const sideX = isLeft ? -260 : 260;
            const offY = (Math.floor(i / 2) - 4.5) * 5;
            el.animate([
                { transform: "translate3d(0,0,0) rotate(0deg)" },
                { transform: `translate3d(${sideX}px, ${offY}px, 0) rotate(${isLeft ? -12 : 12}deg)` }
            ], { duration: 340, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
        }

        await wait(370);
        if (isStale()) return;

        cards.forEach((el, i) => {
            const isLeft = i % 2 === 0;
            const sideX = isLeft ? -260 : 260;
            setTimeout(() => {
                if (typeof SoundFX !== "undefined" && i % 2 === 0) SoundFX.cardHover(i);
                el.animate([
                    { transform: `translate3d(${sideX}px, 0, 0) rotate(${isLeft ? -12 : 12}deg)` },
                    { transform: `translate3d(${isLeft ? -42 : 42}px, -55px, 0) rotate(${isLeft ? 18 : -18}deg)`, offset: 0.5 },
                    { transform: `translate3d(0px, ${-i * 1.8}px, 0) rotate(0deg)` }
                ], { duration: 350, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
            }, i * 35);
        });

        await wait(total * 35 + 310);
        if (isStale()) return;

        if (typeof SoundFX !== "undefined") SoundFX.riffleShuffle();
        cards.forEach((el, i) => {
            const norm = (i / (total - 1)) - 0.5;
            const arcX = norm * 680;
            const arcY = -Math.cos(norm * Math.PI) * 190 + 55;
            const arcRot = norm * 75;

            el.animate([
                { transform: `translate3d(0px, ${-i * 1.8}px, 0) rotate(0deg)` },
                { transform: `translate3d(${arcX}px, ${arcY}px, 0) rotate(${arcRot}deg) scale(1.06)`, offset: 0.48 },
                { transform: `translate3d(0px, ${-i * 1.5}px, 0) rotate(0deg) scale(1)` }
            ], { duration: 880, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
        });

        await wait(460);
        if (isStale()) return;
        fx.shockwave(cx, cy, 650, "#fde047", 10);
        fx.burst(cx, cy, 45, ["gold", "white"], 0.85, 0.06);
        await wait(460);
    }

    // =========================================================================
    // 8. DRAW_BOTTOM (RÚT ĐÁY): CHỒNG BÀI 3D NGHIÊNG LÊN + LUỒNG BĂNG XANH RÚT PHẮT LÁ CUỐI DƯỚI ĐÁY
    // =========================================================================
    else if (effectiveType === "DRAW_BOTTOM") {
        const ring = document.createElement("div");
        ring.className = "fixed inset-0 z-25 flex items-center justify-center pointer-events-none";
        ring.innerHTML = `
            <svg viewBox="0 0 400 400" class="w-[580px] h-[580px] svg-magic-circle opacity-75">
                <circle cx="200" cy="200" r="175" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-dasharray="18,10"/>
            </svg>
        `;
        backdrop.appendChild(ring);

        const stackWrap = document.createElement("div");
        stackWrap.className = "fixed inset-0 z-40 flex items-center justify-center pointer-events-none";
        backdrop.appendChild(stackWrap);

        // Ла bài dưới đáy nằm dưới cùng
        const botCard = document.createElement("div");
        botCard.className = "fixed z-38 ring-4 ring-cyan-300 rounded-xl shadow-[0_0_45px_#38bdf8]";
        botCard.style.transform = "translate3d(0px, 42px, 0)";
        botCard.innerHTML = makeCardBackHTML(125, 180, "⬇️ LÁ DƯỚI ĐÁY");
        stackWrap.appendChild(botCard);

        // 6 tầng bài phía trên nhấc nhẹ lên để lộ đáy
        const upperCards = [];
        for (let i = 0; i < 6; i++) {
            const up = document.createElement("div");
            up.className = "fixed z-42";
            up.style.transform = `translate3d(0px, ${24 - i * 11}px, 0)`;
            up.innerHTML = makeCardBackHTML(125, 180, i === 5 ? "CHỒNG BÀI" : "");
            stackWrap.appendChild(up);
            upperCards.push(up);

            up.animate([
                { transform: `translate3d(0px, ${24 - i * 11}px, 0)` },
                { transform: `translate3d(-15px, ${-10 - i * 13}px, 0) rotate(-4deg)`, offset: 0.35 },
                { transform: `translate3d(0px, ${24 - i * 11}px, 0) rotate(0deg)` }
            ], { duration: 1450, easing: "ease-in-out", fill: "forwards" });
        }

        await wait(320);
        if (isStale()) return;
        if (typeof SoundFX !== "undefined") SoundFX.balatroPop(5);
        fx.burst(cx, cy + 45, 48, ["cyan", "white", "gold"], 0.9, 0.05);

        await botCard.animate([
            { transform: "translate3d(0px, 42px, 0) scale(1)" },
            { transform: "translate3d(260px, 42px, 0) rotate(14deg) scale(1.22)", offset: 0.55 },
            { transform: "translate3d(0px, 260px, 0) scale(0.85)" }
        ], { duration: 1350, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;
    }

    // =========================================================================
    // 9. SWAP_TOP_BOTTOM (TRÁO ĐẦU ĐUÔI): QUỸ ĐẠO ÂM DƯƠNG VÀNG - XANH HOÁN ĐỔI LÁ ĐỈNH & LÁ ĐÁY
    // =========================================================================
    else if (effectiveType === "SWAP_TOP_BOTTOM") {
        fx.customDraw = (ctx, t) => {
            ctx.strokeStyle = "rgba(250, 204, 21, 0.5)";
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 8]);
            ctx.beginPath();
            ctx.ellipse(cx, cy, 260, 135, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        };

        const stackWrap = document.createElement("div");
        stackWrap.className = "fixed inset-0 z-40 flex items-center justify-center pointer-events-none";
        backdrop.appendChild(stackWrap);

        for (let i = 0; i < 4; i++) {
            const mid = document.createElement("div");
            mid.className = "fixed z-38";
            mid.style.transform = `translate3d(0px, ${(i - 1.5) * 8}px, 0)`;
            mid.innerHTML = makeCardBackHTML(120, 172, "GIỮA BỘ BÀI");
            stackWrap.appendChild(mid);
        }

        const topC = document.createElement("div");
        topC.className = "fixed z-45 ring-4 ring-yellow-300 rounded-xl shadow-[0_0_40px_#fde047]";
        topC.innerHTML = makeCardBackHTML(125, 180, "⬆️ LÁ ĐỈNH");
        const botC = document.createElement("div");
        botC.className = "fixed z-45 ring-4 ring-teal-300 rounded-xl shadow-[0_0_40px_#2dd4bf]";
        botC.innerHTML = makeCardBackHTML(125, 180, "⬇️ LÁ ĐÁY");
        stackWrap.appendChild(topC);
        stackWrap.appendChild(botC);

        topC.animate([
            { transform: "translate3d(0px, -110px, 0)" },
            { transform: "translate3d(-260px, 0px, 0) rotate(-18deg) scale(1.18)", offset: 0.5 },
            { transform: "translate3d(0px, 110px, 0) rotate(0deg) scale(1)" }
        ], { duration: 1550, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

        botC.animate([
            { transform: "translate3d(0px, 110px, 0)" },
            { transform: "translate3d(260px, 0px, 0) rotate(18deg) scale(1.18)", offset: 0.5 },
            { transform: "translate3d(0px, -110px, 0) rotate(0deg) scale(1)" }
        ], { duration: 1550, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

        await wait(780);
        if (isStale()) return;
        fx.shockwave(cx, cy, 720, "#2dd4bf", 12);
        fx.burst(cx, cy, 48, ["cyan", "gold", "white"], 0.9, 0.06);
        await wait(850);
    }

    // =========================================================================
    // 10. RAISING_HECK (TRIỆU HỒI ĐỊA NGỤC): LỬA ĐỊA NGỤC NỨT DƯỚI ĐÁY NÂNG LÁ ĐÁY LÊN NGỰ TRỊ TRÊN ĐỈNH
    // =========================================================================
    else if (effectiveType === "RAISING_HECK") {
        // Khe lửa địa ngục đỏ rực dưới chân bộ bài
        fx.customDraw = (ctx, t) => {
            const g = ctx.createRadialGradient(cx, cy + 120, 10, cx, cy + 120, 260);
            g.addColorStop(0, "rgba(239, 68, 68, 0.75)");
            g.addColorStop(0.5, "rgba(249, 115, 22, 0.35)");
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(cx, cy + 120, 260, 75, 0, 0, Math.PI * 2);
            ctx.fill();
        };

        const stackWrap = document.createElement("div");
        stackWrap.className = "fixed inset-0 z-40 flex items-center justify-center pointer-events-none";
        backdrop.appendChild(stackWrap);

        for (let i = 0; i < 4; i++) {
            const mid = document.createElement("div");
            mid.className = "fixed z-38";
            mid.style.transform = `translate3d(0px, ${(i - 1.5) * 9}px, 0)`;
            mid.innerHTML = makeCardBackHTML(122, 176, "CHỒNG BÀI");
            stackWrap.appendChild(mid);
        }

        const heckCard = document.createElement("div");
        heckCard.className = "fixed z-45 ring-4 ring-red-500 rounded-xl shadow-[0_0_55px_#ef4444]";
        heckCard.innerHTML = makeCardBackHTML(128, 184, "🔥 LÁ ĐỊA NGỤC");
        stackWrap.appendChild(heckCard);

        fx.burst(cx, cy + 110, 75, ["red", "orange", "gold"], 1.0, -0.22);

        await heckCard.animate([
            { transform: "translate3d(0px, 125px, 0) scale(0.85)" },
            { transform: "translate3d(230px, -60px, 0) scale(1.32) rotate(14deg)", offset: 0.55 },
            { transform: "translate3d(0px, -32px, 0) scale(1.1) rotate(0deg)" }
        ], { duration: 1550, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" }).finished;

        if (isStale()) return;
        fx.shockwave(cx, cy - 32, 750, "#ef4444", 16);
        await wait(350);
    }

    // =========================================================================
    // 11. BURY (CHÔN GIẤU): VÒNG XOÁY CÁT LÚN & DẢI PHONG ẤN CHỮ X NHẤN CHÌM LÁ BÀI VÀO LÒNG BỘ BÀI
    // =========================================================================
    else if (effectiveType === "BURY") {
        const vortex = document.createElement("div");
        vortex.className = "fixed inset-0 z-35 flex items-center justify-center pointer-events-none";
        vortex.innerHTML = `
            <svg viewBox="0 0 400 400" class="w-[560px] h-[560px] svg-magic-circle">
                <circle cx="200" cy="200" r="165" fill="rgba(28, 25, 23, 0.85)" stroke="#d97706" stroke-width="5" stroke-dasharray="22,12"/>
                <circle cx="200" cy="200" r="110" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="12,8"/>
            </svg>
        `;
        backdrop.appendChild(vortex);

        const buryCard = document.createElement("div");
        buryCard.className = "fixed z-45 relative";
        buryCard.innerHTML = `
            ${makeCardBackHTML(130, 186, "🕳️ CHÔN GIẤU")}
            <svg viewBox="0 0 130 186" class="absolute inset-0 w-full h-full pointer-events-none">
                <line x1="0" y1="0" x2="130" y2="186" stroke="#fde047" stroke-width="6"/>
                <line x1="130" y1="0" x2="0" y2="186" stroke="#fde047" stroke-width="6"/>
            </svg>
        `;
        backdrop.appendChild(buryCard);

        await buryCard.animate([
            { transform: "translate3d(0px, -110px, 0) scale(1.22)", opacity: 1 },
            { transform: "translate3d(0px, -20px, 0) scale(1.05) rotate(-8deg)", opacity: 1, offset: 0.45 },
            { transform: "translate3d(0px, 40px, 0) scale(0.2) rotate(180deg)", opacity: 0 }
        ], { duration: 1550, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;

        if (isStale()) return;
        fx.shockwave(cx, cy, 520, "#d97706", 12);
        await wait(300);
    }

    // =========================================================================
    // 12. DIG_DEEPER (ĐÀO SÂU): GẠT MỞ LÁ TẦNG 1 ĐỂ LỘ LÁ TẦNG 2 TỎA HÀO QUANG KHO BÁU
    // =========================================================================
    else if (effectiveType === "DIG_DEEPER") {
        const stackWrap = document.createElement("div");
        stackWrap.className = "fixed inset-0 z-40 flex items-center justify-center pointer-events-none";
        backdrop.appendChild(stackWrap);

        const layer2 = document.createElement("div");
        layer2.className = "fixed z-42 ring-4 ring-yellow-300 rounded-xl shadow-[0_0_55px_#fde047]";
        layer2.innerHTML = makeCardBackHTML(128, 184, "⛏️ LÁ TẦNG #2");

        const layer1 = document.createElement("div");
        layer1.className = "fixed z-45";
        layer1.innerHTML = makeCardBackHTML(128, 184, "LÁ ĐỈNH #1");

        stackWrap.appendChild(layer2);
        stackWrap.appendChild(layer1);

        layer1.animate([
            { transform: "translate3d(0,0,0)" },
            { transform: "translate3d(-230px, -25px, 0) rotate(-18deg)" }
        ], { duration: 950, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });

        await wait(320);
        if (isStale()) return;
        fx.burst(cx, cy, 55, ["gold", "orange", "white"], 0.95, 0.08);

        await layer2.animate([
            { transform: "scale(0.95)" },
            { transform: "translate3d(60px, -15px, 0) scale(1.2)" }
        ], { duration: 950, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" }).finished;

        await wait(450);
    }

    // =========================================================================
    // 13. SKIP & SUPER_SKIP: LƯỚT GIÓ TỐC ĐỘ KÈM 3 BÓNG TÀN ẢNH (AFTERIMAGES)
    // =========================================================================
    else if (effectiveType === "SKIP" || effectiveType === "SUPER_SKIP") {
        const isSuper = effectiveType === "SUPER_SKIP";
        if (typeof SoundFX !== "undefined") SoundFX.balatroPop(isSuper ? 7 : 4);

        // Đường gió tốc độ trên Canvas
        const lines = Array.from({ length: 45 }, () => ({
            x: Math.random() * W,
            y: Math.random() * H,
            len: 110 + Math.random() * 200,
            sp: 36 + Math.random() * 30,
            color: isSuper ? "#fde047" : "#38bdf8"
        }));
        fx.customDraw = (ctx) => {
            ctx.lineWidth = 3;
            ctx.lineCap = "round";
            lines.forEach(l => {
                l.x += l.sp;
                if (l.x > W + 200) l.x = -200;
                ctx.strokeStyle = l.color;
                ctx.beginPath();
                ctx.moveTo(l.x, l.y);
                ctx.lineTo(l.x - l.len, l.y);
                ctx.stroke();
            });
        };

        // 3 Bóng tàn ảnh nối đuôi nhau lướt qua màn hình
        for (let clone = 2; clone >= 0; clone--) {
            const cardEl = document.createElement("div");
            cardEl.className = "fixed z-45";
            cardEl.style.left = `${cx - 90}px`;
            cardEl.style.top = `${cy - 130}px`;
            cardEl.style.opacity = clone === 0 ? "1" : (clone === 1 ? "0.45" : "0.2");
            cardEl.innerHTML = makeCardVisualHTML(cardKey, 180, 260);
            backdrop.appendChild(cardEl);

            cardEl.animate([
                { transform: "translate3d(-700px, 0, 0) skewX(-20deg) scale(0.85)" },
                { transform: `translate3d(${-clone * 65}px, 0, 0) skewX(-5deg) scale(1.08)`, offset: 0.42 },
                { transform: `translate3d(${45 - clone * 65}px, 0, 0) skewX(-2deg) scale(1.08)`, offset: 0.68 },
                { transform: "translate3d(780px, 0, 0) skewX(-24deg) scale(0.85)" }
            ], { duration: isSuper ? 1750 : 1450, delay: clone * 55, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
        }

        await wait(isSuper ? 1800 : 1500);
    }

    // =========================================================================
    // 14. REVERSE (ĐẢO CHIỀU): BÁNH RĂNG THỜI GIAN ĐANG QUAY THUẬN -> PHANH GẤP NỔ TIA LỬA -> QUAY NGƯỢC 180°
    // =========================================================================
    else if (effectiveType === "REVERSE") {
        const wheel = document.createElement("div");
        wheel.className = "fixed inset-0 z-35 flex items-center justify-center pointer-events-none";
        wheel.innerHTML = `
            <svg viewBox="0 0 400 400" id="rev-ring" class="w-[660px] h-[660px]">
                <circle cx="200" cy="200" r="180" fill="none" stroke="#6366f1" stroke-width="10" stroke-dasharray="145,70"/>
                <circle cx="200" cy="200" r="135" fill="none" stroke="#fde047" stroke-width="6" stroke-dasharray="90,55"/>
                <polygon points="200,8 228,40 172,40" fill="#fde047"/>
                <polygon points="200,392 228,360 172,360" fill="#6366f1"/>
            </svg>
        `;
        backdrop.appendChild(wheel);

        const cBox = document.createElement("div");
        cBox.className = "fixed z-45";
        cBox.style.left = `${cx - 88}px`;
        cBox.style.top = `${cy - 126}px`;
        cBox.innerHTML = makeCardVisualHTML("REVERSE", 176, 252);
        backdrop.appendChild(cBox);

        wheel.querySelector("#rev-ring").animate([
            { transform: "rotate(0deg) scale(0.65)" },
            { transform: "rotate(165deg) scale(1.06)", offset: 0.38 },
            { transform: "rotate(160deg) scale(1.12)", offset: 0.5 },
            { transform: "rotate(-360deg) scale(1)" }
        ], { duration: 1850, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

        await wait(720);
        if (isStale()) return;
        // Phanh gấp tóe tia lửa vàng
        fx.shockwave(cx, cy, 750, "#6366f1", 14);
        fx.burst(cx, cy, 45, ["gold", "violet", "white"], 0.95);
        await wait(1150);
    }

    // =========================================================================
    // 15. TOWER_OF_POWER (THÁP QUYỀN LỰC): CỘT SÁNG HOÀNG GIA + VƯƠNG MIỆN VÀNG + 6 KHIÊN BÀI 3D XOAY BẢO VỆ
    // =========================================================================
    else if (effectiveType === "TOWER_OF_POWER") {
        const pillar = document.createElement("div");
        pillar.className = "fixed inset-y-0 w-[340px] bg-gradient-to-r from-transparent via-yellow-400/45 to-transparent pointer-events-none z-25";
        pillar.style.left = `${cx - 170}px`;
        backdrop.appendChild(pillar);

        const crown = document.createElement("div");
        crown.className = "fixed z-45";
        crown.style.left = `${cx - 110}px`;
        crown.style.top = `${cy - 95}px`;
        crown.innerHTML = `
            <svg viewBox="0 0 200 160" class="w-[220px] h-[180px]">
                <polygon points="15,135 35,35 75,85 100,20 125,85 165,35 185,135" fill="#facc15" stroke="#ffffff" stroke-width="5"/>
                <rect x="15" y="135" width="170" height="18" rx="6" fill="#ca8a04" stroke="#ffffff" stroke-width="3"/>
            </svg>
        `;
        backdrop.appendChild(crown);

        const shields = [];
        for (let i = 0; i < 6; i++) {
            const sEl = document.createElement("div");
            sEl.className = "fixed z-40";
            sEl.style.left = `${cx - 48}px`;
            sEl.style.top = `${cy - 68}px`;
            sEl.innerHTML = makeCardBackHTML(96, 136, `KHIÊN #${i + 1}`);
            backdrop.appendChild(sEl);
            shields.push(sEl);
        }

        fx.customDraw = (ctx, t) => {
            shields.forEach((el, i) => {
                const a = t * 2.8 + (i * Math.PI * 2) / 6;
                const rx = Math.cos(a) * 270;
                const ry = Math.sin(a) * 125;
                const sc = 0.82 + (Math.sin(a) + 1) * 0.22;
                el.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(${sc})`;
                el.style.zIndex = Math.sin(a) > 0 ? "48" : "36";
            });
        };

        fx.shockwave(cx, cy, 850, "#fde047", 14);
        fx.burst(cx, cy, 55, ["gold", "white"], 1.0, 0.06);
        await wait(2200);
    }

    // =========================================================================
    // 16. FIVE_OF_A_KIND (BỘ 5 LÁ KHÁC NHAU): NGÔI SAO NGŨ GIÁC 5 ĐỈNH + 5 LÁ BÀI MÈO MỞ CỔNG KHAY BÀI
    // =========================================================================
    else if (effectiveType === "FIVE_OF_A_KIND") {
        const pentagram = document.createElement("div");
        pentagram.className = "fixed inset-0 z-35 flex items-center justify-center pointer-events-none";
        pentagram.innerHTML = `
            <svg viewBox="0 0 400 400" class="w-[740px] h-[740px] svg-magic-circle">
                <circle cx="200" cy="200" r="180" fill="none" stroke="#e879f9" stroke-width="4"/>
                <polygon points="200,20 305,350 30,145 370,145 95,350" fill="none" stroke="#fde047" stroke-width="4"/>
            </svg>
        `;
        backdrop.appendChild(pentagram);

        const catKeys = ["CAT_TACO", "CAT_RAINBOW", "CAT_POTATO", "CAT_BEARD", "CAT_MELON"];
        catKeys.forEach((k, idx) => {
            const a = (idx * Math.PI * 2) / 5 - Math.PI / 2;
            const px = cx + Math.cos(a) * 250;
            const py = cy + Math.sin(a) * 220;
            const cNode = document.createElement("div");
            cNode.className = "fixed z-45";
            cNode.style.left = `${px - 50}px`;
            cNode.style.top = `${py - 72}px`;
            cNode.innerHTML = makeCardVisualHTML(k, 100, 144);
            backdrop.appendChild(cNode);
            cNode.animate([
                { transform: "scale(0.2)", opacity: 0 },
                { transform: "scale(1.08)", opacity: 1 }
            ], { duration: 450, delay: idx * 120, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
        });

        await wait(750);
        if (isStale()) return;
        fx.shockwave(cx, cy, 1100, "#e879f9", 18);
        fx.burst(cx, cy, 85, ["purple", "gold", "cyan", "white"], 1.15);
        await wait(1450);
    }

    // =========================================================================
    // 17. MARK (ĐÁNH DẤU) & CURSE_CAT_BUTT (MÔNG MÈO MÙ BÀI)
    // =========================================================================
    else if ((effectiveType === "MARK" || effectiveType === "CURSE_CAT_BUTT") && target) {
        const isMark = effectiveType === "MARK";
        const vBox = document.createElement("div");
        vBox.className = `fixed z-35 w-[240px] h-[280px] rounded-3xl bg-stone-900 border-4 ${isMark ? 'border-orange-500' : 'border-purple-500'} flex flex-col items-center justify-center p-5 shadow-2xl`;
        vBox.style.left = `${cx - 120}px`;
        vBox.style.top = `${cy - 140}px`;
        vBox.innerHTML = `
            <div class="text-8xl mb-2">${target.avatar}</div>
            <div class="text-2xl font-black text-white">${target.name}</div>
        `;
        backdrop.appendChild(vBox);

        if (isMark) {
            const scope = document.createElement("div");
            scope.className = "fixed z-45 pointer-events-none";
            scope.style.left = `${cx - 150}px`;
            scope.style.top = `${cy - 150}px`;
            scope.innerHTML = `
                <svg viewBox="0 0 200 200" class="w-[300px] h-[300px]">
                    <circle cx="100" cy="100" r="82" fill="none" stroke="#ef4444" stroke-width="4"/>
                    <circle cx="100" cy="100" r="40" fill="none" stroke="#fde047" stroke-width="2.5" stroke-dasharray="6,4"/>
                    <line x1="0" y1="100" x2="200" y2="100" stroke="#ef4444" stroke-width="3"/>
                    <line x1="100" y1="0" x2="100" y2="200" stroke="#ef4444" stroke-width="3"/>
                </svg>
            `;
            backdrop.appendChild(scope);

            await scope.animate([
                { transform: "translate3d(-180px, -90px, 0) scale(1.5)" },
                { transform: "translate3d(140px, 70px, 0) scale(1.2)", offset: 0.45 },
                { transform: "translate3d(0px, 0px, 0) scale(0.9)" }
            ], { duration: 920, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;

            if (isStale()) return;
            if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
            fx.shockwave(cx, cy, 750, "#f97316", 16);
            fx.burst(cx, cy, 85, ["orange", "gold", "red"], 1.15);
            spawnBalatroBadge(backdrop, cx, cy - 175, "🎯 ĐÃ BẮN SƠN LỘ BÀI!", "#ea580c", 1100);
            await wait(1100);
        } else {
            fx.burst(cx, cy, 75, ["darkSmoke", "purple", "violet"], 0.75, -0.05);
            const row = document.createElement("div");
            row.className = "fixed z-45 flex gap-3";
            row.style.top = `${cy + 30}px`;
            backdrop.appendChild(row);
            for (let i = 0; i < 4; i++) {
                const cEl = document.createElement("div");
                cEl.innerHTML = makeCardBackHTML(96, 138, "❓ MÙ BÀI");
                row.appendChild(cEl);
                cEl.animate([
                    { transform: "perspective(600px) rotateY(180deg) scale(0.6)" },
                    { transform: "perspective(600px) rotateY(0deg) scale(1)" }
                ], { duration: 550, delay: 200 + i * 120, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
            }
            await wait(2050);
        }
    }

    // =========================================================================
    // 18. PAIR / THREE_OF_A_KIND / FAVOR / ILL_TAKE_THAT / GARBAGE_COLLECTION / POTLUCK / GRAVE_ROBBER / FEED_DEAD
    // =========================================================================
    else {
        if (target) {
            const leftX = cx - 260, rightX = cx + 260;

            const actorBox = document.createElement("div");
            actorBox.className = "fixed z-35 w-[190px] h-[230px] rounded-3xl bg-stone-900 border-4 border-emerald-400 flex flex-col items-center justify-center p-4 shadow-2xl";
            actorBox.style.left = `${leftX - 95}px`;
            actorBox.style.top = `${cy - 115}px`;
            actorBox.innerHTML = `<div class="text-6xl">${actor.avatar}</div><div class="text-lg font-black text-white mt-2">${actor.name}</div>`;
            backdrop.appendChild(actorBox);

            const victimBox = document.createElement("div");
            victimBox.className = "fixed z-35 w-[190px] h-[230px] rounded-3xl bg-stone-900 border-4 border-amber-400 flex flex-col items-center justify-center p-4 shadow-2xl";
            victimBox.style.left = `${rightX - 95}px`;
            victimBox.style.top = `${cy - 115}px`;
            victimBox.innerHTML = `
                <div class="text-6xl">${target.avatar}</div>
                <div class="text-lg font-black text-white mt-2">${target.name}</div>
                ${(effectiveType === "PAIR" || effectiveType === "THREE_OF_A_KIND") ? `
                    <svg viewBox="0 0 200 200" class="absolute inset-0 w-full h-full pointer-events-none">
                        <path d="M25,40 Q100,90 180,155 M50,20 Q115,80 185,130 M15,75 Q90,120 165,180" stroke="#fde047" stroke-width="6" stroke-linecap="round" fill="none"/>
                    </svg>
                ` : ''}
            `;
            backdrop.appendChild(victimBox);

            if (effectiveType === "PAIR" || effectiveType === "THREE_OF_A_KIND") {
                const count = effectiveType === "THREE_OF_A_KIND" ? 3 : 2;
                for (let i = 0; i < count; i++) {
                    const mCard = document.createElement("div");
                    mCard.className = "fixed z-45";
                    mCard.style.left = `${cx - 55}px`;
                    mCard.style.top = `${cy - 80}px`;
                    mCard.innerHTML = makeCardVisualHTML(cardKey, 110, 160);
                    backdrop.appendChild(mCard);
                    const startOff = (i - (count - 1) / 2) * 155;
                    mCard.animate([
                        { transform: `translate3d(${startOff}px, -40px, 0) scale(0.85)` },
                        { transform: "translate3d(0px, 0px, 0) scale(1.2)", offset: 0.7 },
                        { transform: "translate3d(0px, 0px, 0) scale(0)", opacity: 0 }
                    ], { duration: 760, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
                }
                await wait(760);
                if (isStale()) return;
                fx.shockwave(cx, cy, 680, "#fde047", 14);
                fx.burst(cx, cy, 45, ["gold", "white"], 0.9);
            }

            const stolen = document.createElement("div");
            stolen.className = "fixed z-45";
            stolen.style.left = "0px";
            stolen.style.top = "0px";
            stolen.innerHTML = makeCardBackHTML(112, 162, effectiveType === "FAVOR" ? "TẶNG BÀI" : "LẤY BÀI");
            backdrop.appendChild(stolen);

            await stolen.animate([
                { transform: `translate3d(${rightX - 56}px, ${cy - 81}px, 0) scale(0.6) rotate(0deg)` },
                { transform: `translate3d(${cx - 56}px, ${cy - 175}px, 0) scale(1.28) rotate(-180deg)`, offset: 0.5 },
                { transform: `translate3d(${leftX - 56}px, ${cy - 81}px, 0) scale(0.85) rotate(-360deg)` }
            ], { duration: 1020, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;

            if (isStale()) return;
            if (typeof SoundFX !== "undefined") SoundFX.balatroPop(7);
            fx.shockwave(leftX, cy, 520, "#10b981", 12);
            fx.burst(leftX, cy, 42, ["green", "gold", "white"], 0.85);
            await wait(520);
        } else {
            // GARBAGE_COLLECTION / POTLUCK / GRAVE_ROBBER / FEED_DEAD: Mỗi người chơi phóng 1 lá bài về giữa bàn
            G.players.forEach((pl, idx) => {
                const pNode = document.getElementById(`player-node-${pl.id}`);
                if (!pNode) return;
                const r = pNode.getBoundingClientRect();
                const flyer = document.createElement("div");
                flyer.className = "fixed z-40";
                flyer.style.left = "0px";
                flyer.style.top = "0px";
                flyer.innerHTML = makeCardBackHTML(104, 150);
                backdrop.appendChild(flyer);
                flyer.animate([
                    { transform: `translate3d(${r.left + 40}px, ${r.top + 20}px, 0) scale(0.55)` },
                    { transform: `translate3d(${cx - 52}px, ${cy - 75}px, 0) rotate(${idx * 35}deg) scale(1.08)` }
                ], { duration: 1050, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
            });
            await wait(1080);
            if (isStale()) return;
            fx.shockwave(cx, cy, 750, "#10b981", 14);
            fx.burst(cx, cy, 55, ["green", "gold", "white"], 0.95);
            await wait(750);
        }
    }

    if (!isStale() && activeCleanupFn) {
        activeCleanupFn();
        activeCleanupFn = null;
    }
}

function spawnFloatingEmoji(emoji, senderName) {
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(3);
    const el = document.createElement("div");
    el.className = "floating-emoji flex flex-col items-center";
    el.style.left = (25 + Math.random() * 50) + "%";
    el.style.bottom = "28%";
    el.innerHTML = `<span class="text-5xl drop-shadow-lg">${emoji}</span><span class="text-[10px] bg-black/80 text-yellow-300 font-bold px-2.5 py-0.5 rounded-full mt-1">${senderName}</span>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2200);
}

function sendEmoji(emoji) {
    const meObj = getPlayerById(myPlayerId);
    const myName = meObj ? meObj.name : "Người chơi";
    spawnFloatingEmoji(emoji, myName);
    conn.send({ type: "EMOJI", emoji, senderName: myName });
}

function animateCoopSupportFlight(fromId, toId, cardKey) {
    const fromSlotId = Number(fromId) === 0 ? "coop-p1-panel" : "coop-p2-panel";
    const toSlotId = Number(toId) === 0 ? "coop-p1-panel" : "coop-p2-panel";
    const fallbackFrom = document.getElementById(fromSlotId) ? fromSlotId : "hand-area";
    const fallbackTo = document.getElementById(toSlotId) ? toSlotId : "center-log";
    animatePhysicalCardFlight(fallbackFrom, fallbackTo, cardKey, false);
}

function spawnTeamPingEffect(pingType, senderName = "Đồng đội") {
    if (typeof SoundFX !== "undefined") SoundFX.balatroPop(pingType === "HELP" ? 6 : 4);
    const pingMeta = {
        HELP: { icon: "🆘", text: "CỨU TAO! (Xin Defuse / Skip)", cls: "from-red-700 via-rose-700 to-red-900 border-yellow-300" },
        TOP_BOMB: { icon: "⚠️💀", text: "ĐỈNH LÀ BOM! Đừng rút bừa!", cls: "from-amber-600 via-yellow-600 to-orange-700 border-white text-black" },
        BURST_DMG: { icon: "🔥", text: "DỒN SÁT THƯƠNG! Xả bài Mèo!", cls: "from-orange-600 via-red-600 to-amber-700 border-yellow-200" },
        CLOWN: { icon: "🤡", text: "CHÚA HỀ BÓP TEAM!", cls: "from-fuchsia-700 via-purple-700 to-pink-700 border-pink-200" }
    };
    const meta = pingMeta[pingType] || pingMeta.CLOWN;
    const toast = document.createElement("div");
    toast.className = "fixed top-[18%] left-1/2 -translate-x-1/2 z-[96] pointer-events-none";
    toast.innerHTML = `
        <div class="bg-gradient-to-r ${meta.cls} border-2 px-5 py-2 rounded-2xl shadow-[0_12px_35px_rgba(0,0,0,0.9)] flex items-center gap-2.5 text-white">
            <span class="text-2xl">${meta.icon}</span>
            <div class="text-left leading-tight">
                <div class="text-[9.5px] font-black uppercase tracking-wider opacity-90">📻 RADIO PING • ${senderName}</div>
                <div class="text-sm font-black uppercase">${meta.text}</div>
            </div>
        </div>
    `;
    document.body.appendChild(toast);
    toast.animate([
        { transform: "translate(-50%, 16px) scale(0.75)", opacity: 0 },
        { transform: "translate(-50%, 0px) scale(1.06)", opacity: 1, offset: 0.18 },
        { transform: "translate(-50%, 0px) scale(1)", opacity: 1, offset: 0.8 },
        { transform: "translate(-50%, -22px) scale(0.95)", opacity: 0 }
    ], { duration: 2200, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
    setTimeout(() => toast.remove(), 2250);
}

function triggerScreenExplosionEffect() {
    const body = document.getElementById("main-body");
    body.classList.remove("shake-boom");
    void body.offsetWidth;
    body.classList.add("shake-boom");
}

function fireWinnerConfetti() {
    if (typeof SoundFX !== "undefined") {
        [0, 2, 4, 7, 9, 12].forEach((s, i) => setTimeout(() => SoundFX.balatroPop(s), i * 110));
    }
    if (typeof confetti === "function") {
        confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } });
        setTimeout(() => confetti({ particleCount: 120, spread: 115, origin: { y: 0.5 } }), 400);
    }
}

function spawnRoguelikeBannerFX(icon = "⚡", title = "LÕI CÔNG NGHỆ KÍCH HOẠT!", subtitle = "", theme = "gold") {
    if (typeof SoundFX !== "undefined") {
        if (theme === "lightning" || theme === "mutator") SoundFX.lightningStrike();
        else SoundFX.chestFanfare();
    }
    const themeMap = {
        gold: "from-amber-600 via-yellow-600 to-orange-700 border-yellow-200 text-white",
        diamond: "from-purple-700 via-indigo-700 to-cyan-600 border-cyan-200 text-white",
        lightning: "from-sky-600 via-blue-700 to-indigo-900 border-yellow-300 text-white",
        mutator: "from-red-900 via-rose-800 to-stone-950 border-red-400 text-rose-100"
    };
    const cls = themeMap[theme] || themeMap.gold;
    const banner = document.createElement("div");
    banner.className = "fixed top-[24%] left-1/2 -translate-x-1/2 z-[97] pointer-events-none";
    banner.innerHTML = `
        <div class="bg-gradient-to-r ${cls} border-2 px-6 py-2.5 rounded-2xl shadow-[0_14px_45px_rgba(0,0,0,0.95)] flex items-center gap-3">
            <span class="text-3xl">${icon}</span>
            <div class="text-left leading-tight">
                <div class="text-xs md:text-sm font-black uppercase tracking-wider">${title}</div>
                ${subtitle ? `<div class="text-[11px] font-bold opacity-95 mt-0.5">${subtitle}</div>` : ""}
            </div>
        </div>
    `;
    document.body.appendChild(banner);
    banner.animate([
        { transform: "translate(-50%, 18px) scale(0.75)", opacity: 0 },
        { transform: "translate(-50%, 0px) scale(1.06)", opacity: 1, offset: 0.16 },
        { transform: "translate(-50%, 0px) scale(1)", opacity: 1, offset: 0.82 },
        { transform: "translate(-50%, -20px) scale(0.94)", opacity: 0 }
    ], { duration: 2450, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
    setTimeout(() => banner.remove(), 2500);
}