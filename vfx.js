// ==================== YU-GI-OH! MASTER DUEL 100% VECTOR HDR VFX ENGINE (NO IMAGE SPRITES) ====================

const wait = (ms) => new Promise(res => setTimeout(res, ms));
let activeFxRunId = 0;
let activeCleanupFn = null;
let hudTypewriterTimer = null;
let hudLingerTimer = null;
let lastWatchedTurn = -1;
let lastWatchedEpoch = 0;

let vfxEnabled = true;
try { vfxEnabled = localStorage.getItem("meono_vfx_enabled") !== "false"; } catch (e) {}
window.isVfxEnabled = () => vfxEnabled;
window.updateVfxToggleBtnUI = function() {
    const btn = document.getElementById("vfx-toggle-btn");
    if (!btn) return;
    btn.innerHTML = `<svg class="w-4 h-4 shrink-0"><use href="#ico-burst"/></svg><span>${vfxEnabled ? "VFX: Bật" : "VFX: Tắt"}</span>`;
    btn.className = vfxEnabled
        ? "hud-menu-item text-[#1b1714]"
        : "hud-menu-item text-[#8a7f74]";
};
window.toggleVFXMode = function() {
    vfxEnabled = !vfxEnabled;
    try { localStorage.setItem("meono_vfx_enabled", vfxEnabled ? "true" : "false"); } catch (e) {}
    window.updateVfxToggleBtnUI();
    const edgeGlow = document.getElementById("arena-field-edge-glow");
    if (edgeGlow) edgeGlow.classList.toggle("hidden", !vfxEnabled);
    if (!vfxEnabled) {
        if (activeCleanupFn) { activeCleanupFn(); activeCleanupFn = null; }
        clearCasterAura();
        hideMasterDuelCardHUD();
        if (typeof ArenaRenderer !== "undefined") {
            if (ArenaRenderer.boardLayer) ArenaRenderer.boardLayer.removeChildren();
            if (ArenaRenderer.handLayer) ArenaRenderer.handLayer.removeChildren();
        }
    }
};

// ==================== 1. ADDITIVE BLOOM PARTICLES & VECTOR VFX FACTORY ====================
const SPRITES = {};
function initSprites() {
    const palette = {
        gold: "#fde047",
        orange: "#f97316",
        red: "#ef4444",
        purple: "#d946ef",
        violet: "#8b5cf6",
        cyan: "#00f2fe",
        green: "#10b981",
        pink: "#f472b6",
        white: "#e2e8f0",
        darkSmoke: "#1e1035"
    };
    Object.entries(palette).forEach(([name, hex]) => {
        const c = document.createElement("canvas");
        c.width = 96; c.height = 96;
        const ctx = c.getContext("2d");
        const g = ctx.createRadialGradient(48, 48, 2, 48, 48, 46);
        if (name === "darkSmoke") {
            g.addColorStop(0, "rgba(18, 16, 26, 0.85)");
            g.addColorStop(0.55, "rgba(30, 16, 53, 0.5)");
            g.addColorStop(1, "rgba(0,0,0,0)");
        } else {
            // Softened white center so rich particles stay colorful without blinding glare
            g.addColorStop(0, "rgba(255,255,255,0.72)");
            g.addColorStop(0.22, hex);
            g.addColorStop(0.58, hex + "55");
            g.addColorStop(1, "rgba(0,0,0,0)");
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 96, 96);
        SPRITES[name] = c;

        if (name !== "darkSmoke") {
            const sc = document.createElement("canvas");
            sc.width = 96; sc.height = 96;
            const sctx = sc.getContext("2d");
            sctx.drawImage(c, 0, 0);
            sctx.fillStyle = "rgba(255,255,255,0.82)";
            sctx.beginPath();
            sctx.moveTo(48, 8); sctx.quadraticCurveTo(51, 45, 88, 48);
            sctx.quadraticCurveTo(51, 51, 48, 88); sctx.quadraticCurveTo(45, 51, 8, 48);
            sctx.quadraticCurveTo(45, 45, 48, 8);
            sctx.closePath();
            sctx.fill();
            SPRITES[name + "_star"] = sc;
        }
    });
}

// 100% Multi-Layer HDR Vector Builders (SVG + Canvas) — Zero External Image Sprites
const VectorVFXFactory = {
    mount(parent, svgMarkup, styleObj = {}) {
        const el = document.createElement("div");
        el.className = "vfx-vector-prop";
        el.innerHTML = svgMarkup;
        Object.assign(el.style, styleObj);
        parent.appendChild(el);
        return el;
    },

    // Tactical corner reticle (NO magic circle) for Attack / Target Lock
    tacticalCrosshairSVG(color = "#ef4444") {
        return `<svg viewBox="0 0 320 320" class="w-full h-full overflow-visible">
            <defs>
                <filter id="vfxGlowTac" x="-25%" y="-25%" width="150%" height="150%">
                    <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            </defs>
            <g filter="url(#vfxGlowTac)" fill="none" stroke-linecap="square">
                <path d="M36,92 L36,36 L92,36" stroke="${color}" stroke-width="6"/>
                <path d="M228,36 L284,36 L284,92" stroke="${color}" stroke-width="6"/>
                <path d="M36,228 L36,284 L92,284" stroke="${color}" stroke-width="6"/>
                <path d="M228,284 L284,284 L284,228" stroke="${color}" stroke-width="6"/>
                <path d="M36,92 L36,36 L92,36 M228,36 L284,36 L284,92 M36,228 L36,284 L92,284 M228,284 L284,284 L284,228" stroke="#fde047" stroke-width="2"/>
                <line x1="12" y1="160" x2="54" y2="160" stroke="#fde047" stroke-width="3"/>
                <line x1="266" y1="160" x2="308" y2="160" stroke="#fde047" stroke-width="3"/>
                <line x1="160" y1="12" x2="160" y2="54" stroke="#fde047" stroke-width="3"/>
                <line x1="160" y1="266" x2="160" y2="308" stroke="#fde047" stroke-width="3"/>
            </g>
        </svg>`;
    },

    // Tapered 3-layer HDR Crescent Sword Slash
    crescentSlashSVG(primary = "#ef4444", secondary = "#fde047") {
        return `<svg viewBox="0 0 600 180" class="w-full h-full overflow-visible">
            <defs>
                <linearGradient id="slGrad" x1="0%" y1="50%" x2="100%" y2="50%">
                    <stop offset="0%" stop-color="${primary}" stop-opacity="0"/>
                    <stop offset="30%" stop-color="${primary}" stop-opacity="0.95"/>
                    <stop offset="65%" stop-color="${secondary}" stop-opacity="1"/>
                    <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
                </linearGradient>
                <filter id="slBloom" x="-15%" y="-40%" width="130%" height="180%">
                    <feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            </defs>
            <path d="M18,108 Q300,12 582,82 Q300,62 18,108 Z" fill="${primary}" opacity="0.34" filter="url(#slBloom)"/>
            <path d="M24,102 Q300,26 576,84 Q300,56 24,102 Z" fill="url(#slGrad)"/>
            <path d="M52,96 Q300,38 552,85 Q300,48 52,96 Z" fill="#fef9c3" opacity="0.72"/>
        </svg>`;
    },

    // Grim Reaper Multi-Layer Scythe for ATTACK_DEAD
    grimScytheSVG() {
        return `<svg viewBox="0 0 520 520" class="w-full h-full overflow-visible">
            <defs>
                <linearGradient id="scytheBlade" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#a7f3d0"/>
                    <stop offset="45%" stop-color="#10b981"/>
                    <stop offset="100%" stop-color="#4c1d95"/>
                </linearGradient>
                <linearGradient id="scytheTrail" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#10b981" stop-opacity="0"/>
                    <stop offset="60%" stop-color="#10b981" stop-opacity="0.65"/>
                    <stop offset="100%" stop-color="#a855f7" stop-opacity="0.9"/>
                </linearGradient>
                <filter id="scytheGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            </defs>
            <g filter="url(#scytheGlow)">
                <path d="M40,390 C120,120 340,35 480,125 C340,70 170,170 75,410 Z" fill="url(#scytheTrail)" opacity="0.55"/>
                <line x1="125" y1="480" x2="365" y2="95" stroke="#1e1b4b" stroke-width="16" stroke-linecap="round"/>
                <line x1="125" y1="480" x2="365" y2="95" stroke="#a855f7" stroke-width="4" stroke-linecap="round"/>
                <path d="M368,92 C295,40 160,65 56,195 C155,118 282,102 342,148 L368,92 Z" fill="url(#scytheBlade)" stroke="#ecfdf5" stroke-width="2.2"/>
                <path d="M356,105 C285,56 170,76 74,185" fill="none" stroke="#d1fae5" stroke-width="2" opacity="0.78"/>
                <circle cx="358" cy="108" r="14" fill="#10b981" stroke="#f5d0fe" stroke-width="3"/>
            </g>
        </svg>`;
    },

    // Sleek Vector Nuclear Warhead with Exhaust Plume
    nuclearWarheadSVG() {
        return `<svg viewBox="0 0 140 280" class="w-full h-full overflow-visible">
            <defs>
                <linearGradient id="whFlame" x1="50%" y1="100%" x2="50%" y2="0%">
                    <stop offset="0%" stop-color="#fef08a" stop-opacity="0.92"/>
                    <stop offset="45%" stop-color="#f97316" stop-opacity="0.85"/>
                    <stop offset="100%" stop-color="#ef4444" stop-opacity="0"/>
                </linearGradient>
                <linearGradient id="whBody" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#1e293b"/>
                    <stop offset="50%" stop-color="#64748b"/>
                    <stop offset="100%" stop-color="#0f172a"/>
                </linearGradient>
            </defs>
            <path d="M52,70 Q70,-35 88,70 Z" fill="url(#whFlame)"/>
            <path d="M60,72 Q70,5 80,72 Z" fill="#fef9c3" opacity="0.78"/>
            <polygon points="46,84 26,60 44,125" fill="#dc2626" stroke="#fde047" stroke-width="1.5"/>
            <polygon points="94,84 114,60 96,125" fill="#dc2626" stroke="#fde047" stroke-width="1.5"/>
            <path d="M46,85 L94,85 L98,195 Q70,262 42,195 Z" fill="url(#whBody)" stroke="#94a3b8" stroke-width="2"/>
            <rect x="45" y="135" width="50" height="14" fill="#facc15"/>
            <rect x="44" y="160" width="52" height="10" fill="#ef4444"/>
            <circle cx="70" cy="195" r="10" fill="#111827" stroke="#facc15" stroke-width="2.5"/>
            <text x="70" y="199" text-anchor="middle" font-size="11" fill="#facc15">☢</text>
        </svg>`;
    },

    // Multi-Layer Vector Nuclear Mushroom Cloud
    mushroomCloudSVG() {
        return `<svg viewBox="0 0 440 440" class="w-full h-full overflow-visible">
            <defs>
                <radialGradient id="mcCap" cx="50%" cy="46%" r="52%">
                    <stop offset="0%" stop-color="#fef08a"/>
                    <stop offset="38%" stop-color="#f97316"/>
                    <stop offset="72%" stop-color="#dc2626"/>
                    <stop offset="100%" stop-color="#450a0a" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="mcStem" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#7f1d1d" stop-opacity="0.2"/>
                    <stop offset="35%" stop-color="#f97316"/>
                    <stop offset="50%" stop-color="#fde047"/>
                    <stop offset="65%" stop-color="#f97316"/>
                    <stop offset="100%" stop-color="#7f1d1d" stop-opacity="0.2"/>
                </linearGradient>
            </defs>
            <ellipse cx="220" cy="390" rx="185" ry="34" fill="#ef4444" opacity="0.48"/>
            <ellipse cx="220" cy="386" rx="125" ry="22" fill="#fb923c" opacity="0.72"/>
            <path d="M168,386 Q192,265 186,195 L254,195 Q248,265 272,386 Z" fill="url(#mcStem)"/>
            <ellipse cx="220" cy="242" rx="110" ry="18" fill="none" stroke="#fde047" stroke-width="4" opacity="0.72"/>
            <ellipse cx="220" cy="205" rx="152" ry="26" fill="none" stroke="#fb923c" stroke-width="5" opacity="0.58"/>
            <circle cx="145" cy="148" r="76" fill="url(#mcCap)"/>
            <circle cx="295" cy="148" r="76" fill="url(#mcCap)"/>
            <circle cx="220" cy="118" r="102" fill="url(#mcCap)"/>
            <ellipse cx="220" cy="138" rx="120" ry="52" fill="#fde047" opacity="0.45"/>
        </svg>`;
    },

    // Multi-Layer Vector Fireball (Normal, Devilcat, or Implosion Vortex)
    plasmaFireballSVG(primary = "#ef4444", secondary = "#fde047", isImplosion = false) {
        return `<svg viewBox="0 0 360 360" class="w-full h-full overflow-visible">
            <defs>
                <radialGradient id="fbG_${isImplosion ? 'imp' : 'std'}" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="${isImplosion ? '#090d16' : '#fef08a'}"/>
                    <stop offset="35%" stop-color="${secondary}"/>
                    <stop offset="72%" stop-color="${primary}"/>
                    <stop offset="100%" stop-color="${primary}" stop-opacity="0"/>
                </radialGradient>
            </defs>
            <circle cx="180" cy="180" r="165" fill="url(#fbG_${isImplosion ? 'imp' : 'std'})" opacity="0.88"/>
            <circle cx="180" cy="180" r="120" fill="none" stroke="${secondary}" stroke-width="4" stroke-dasharray="18 10" opacity="0.8"/>
            <circle cx="180" cy="180" r="78" fill="none" stroke="${primary}" stroke-width="6" opacity="0.9"/>
            ${isImplosion ? `<circle cx="180" cy="180" r="46" fill="#020617" stroke="#c084fc" stroke-width="4"/>` : ""}
        </svg>`;
    },

    // Dual Snapper Dog Jaws SVG (Animated Upper & Lower Fangs for BARKING_KITTEN)
    dogJawsSVG() {
        return `<svg viewBox="0 0 520 420" class="w-full h-full overflow-visible">
            <defs>
                <linearGradient id="jawPink" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#ec4899"/>
                    <stop offset="50%" stop-color="#fde047"/>
                    <stop offset="100%" stop-color="#ec4899"/>
                </linearGradient>
                <filter id="jawGlow" x="-15%" y="-15%" width="130%" height="130%">
                    <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            </defs>
            <g class="jaw-upper" filter="url(#jawGlow)">
                <path d="M40,95 Q260,18 480,95 L455,132 Q260,72 65,132 Z" fill="#831843" stroke="url(#jawPink)" stroke-width="5"/>
                <polygon points="82,126 112,212 142,115" fill="#fffbeb" stroke="#f472b6" stroke-width="3"/>
                <polygon points="158,108 178,162 198,102" fill="#fffbeb" stroke="#f472b6" stroke-width="2"/>
                <polygon points="212,96 232,148 252,93" fill="#fffbeb" stroke="#f472b6" stroke-width="2"/>
                <polygon points="268,93 288,148 308,96" fill="#fffbeb" stroke="#f472b6" stroke-width="2"/>
                <polygon points="322,102 342,162 362,108" fill="#fffbeb" stroke="#f472b6" stroke-width="2"/>
                <polygon points="378,115 408,212 438,126" fill="#fffbeb" stroke="#f472b6" stroke-width="3"/>
            </g>
            <g class="jaw-lower" filter="url(#jawGlow)">
                <path d="M55,325 Q260,395 465,325 L445,292 Q260,348 75,292 Z" fill="#831843" stroke="url(#jawPink)" stroke-width="5"/>
                <polygon points="96,296 125,210 154,306" fill="#fffbeb" stroke="#fde047" stroke-width="3"/>
                <polygon points="170,312 190,262 210,318" fill="#fffbeb" stroke="#fde047" stroke-width="2"/>
                <polygon points="222,320 242,272 262,322" fill="#fffbeb" stroke="#fde047" stroke-width="2"/>
                <polygon points="274,320 294,272 314,320" fill="#fffbeb" stroke="#fde047" stroke-width="2"/>
                <polygon points="324,316 344,264 364,312" fill="#fffbeb" stroke="#fde047" stroke-width="2"/>
                <polygon points="366,306 395,210 424,296" fill="#fffbeb" stroke="#fde047" stroke-width="3"/>
            </g>
        </svg>`;
    },

    // Astronomical Astrolabe Circle — ONLY used for true Magic/Prophecy/Shuffle cards!
    runicAstrolabeSVG(primary = "#a855f7", secondary = "#00f2fe") {
        const ticks = Array.from({ length: 24 }, (_, i) => {
            const a = (i * Math.PI * 2) / 24;
            const r1 = 212, r2 = i % 3 === 0 ? 232 : 222;
            return `<line x1="${250 + Math.cos(a) * r1}" y1="${250 + Math.sin(a) * r1}" x2="${250 + Math.cos(a) * r2}" y2="${250 + Math.sin(a) * r2}" stroke="${secondary}" stroke-width="${i % 3 === 0 ? 3 : 1.5}" opacity="0.85"/>`;
        }).join("");
        return `<svg viewBox="0 0 500 500" class="w-full h-full overflow-visible">
            <circle cx="250" cy="250" r="236" fill="none" stroke="${primary}" stroke-width="3" opacity="0.65"/>
            <circle cx="250" cy="250" r="204" fill="none" stroke="${secondary}" stroke-width="2" stroke-dasharray="14 8" opacity="0.82"/>
            <circle cx="250" cy="250" r="154" fill="none" stroke="${primary}" stroke-width="2.5" opacity="0.72"/>
            <polygon points="250,48 424,350 76,350" fill="none" stroke="${secondary}" stroke-width="2" opacity="0.52"/>
            <polygon points="250,452 424,150 76,150" fill="none" stroke="${primary}" stroke-width="2" opacity="0.52"/>
            ${ticks}
        </svg>`;
    },

    // Interlocking Clockwork Gears (NO magic circle) for REVERSE
    clockworkGearsSVG(primary = "#6366f1", secondary = "#fde047") {
        const makeTeeth = (cx, cy, r, teeth, col) => Array.from({ length: teeth }, (_, i) => {
            const a = (i * Math.PI * 2) / teeth;
            const x1 = cx + Math.cos(a) * (r - 4), y1 = cy + Math.sin(a) * (r - 4);
            const x2 = cx + Math.cos(a) * (r + 16), y2 = cy + Math.sin(a) * (r + 16);
            return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="11" stroke-linecap="butt"/>`;
        }).join("");
        return `<svg viewBox="0 0 420 420" class="w-full h-full overflow-visible">
            <g opacity="0.92">
                ${makeTeeth(210, 210, 146, 16, primary)}
                <circle cx="210" cy="210" r="144" fill="none" stroke="${primary}" stroke-width="12"/>
                <circle cx="210" cy="210" r="112" fill="none" stroke="${secondary}" stroke-width="3"/>
                <line x1="210" y1="68" x2="210" y2="352" stroke="${primary}" stroke-width="8" opacity="0.55"/>
                <line x1="68" y1="210" x2="352" y2="210" stroke="${primary}" stroke-width="8" opacity="0.55"/>
                <path d="M84,118 A154,154 0 0,1 324,104" fill="none" stroke="${secondary}" stroke-width="5" stroke-linecap="round"/>
                <polygon points="334,116 326,88 304,108" fill="${secondary}"/>
                <path d="M336,302 A154,154 0 0,1 96,316" fill="none" stroke="#00f2fe" stroke-width="5" stroke-linecap="round"/>
                <polygon points="86,304 94,332 116,312" fill="#00f2fe"/>
            </g>
        </svg>`;
    },

    // Royal Crown Vector SVG for TOWER_OF_POWER / GODCAT
    crownSVG() {
        return `<svg viewBox="0 0 320 220" class="w-full h-full overflow-visible">
            <defs>
                <linearGradient id="crGold" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#fef08a"/>
                    <stop offset="55%" stop-color="#f59e0b"/>
                    <stop offset="100%" stop-color="#b45309"/>
                </linearGradient>
            </defs>
            <polygon points="42,162 24,58 96,112 160,24 224,112 296,58 278,162" fill="url(#crGold)" stroke="#fef9c3" stroke-width="4" stroke-linejoin="round"/>
            <rect x="40" y="162" width="240" height="26" rx="8" fill="#d97706" stroke="#fde047" stroke-width="3"/>
            <circle cx="160" cy="24" r="10" fill="#00f2fe" stroke="#ffffff" stroke-width="2"/>
            <circle cx="24" cy="58" r="8" fill="#ef4444" stroke="#fde047" stroke-width="2"/>
            <circle cx="296" cy="58" r="8" fill="#ef4444" stroke="#fde047" stroke-width="2"/>
            <polygon points="160,82 178,116 160,148 142,116" fill="#38bdf8" stroke="#ffffff" stroke-width="2"/>
        </svg>`;
    },

    // Hexagonal Plasma Barrier SVG for DEFUSE & ZOMBIE_KITTEN
    hexShieldSVG(color = "#00f2fe") {
        return `<svg viewBox="0 0 360 380" class="w-full h-full overflow-visible">
            <polygon points="180,20 326,102 326,278 180,360 34,278 34,102" fill="${color}" fill-opacity="0.14" stroke="${color}" stroke-width="6"/>
            <polygon points="180,46 302,115 302,265 180,334 58,265 58,115" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.72"/>
            <line x1="180" y1="46" x2="180" y2="334" stroke="${color}" stroke-width="2" opacity="0.45"/>
            <line x1="58" y1="115" x2="302" y2="265" stroke="${color}" stroke-width="2" opacity="0.45"/>
            <line x1="302" y1="115" x2="58" y2="265" stroke="${color}" stroke-width="2" opacity="0.45"/>
        </svg>`;
    },

    // Refraction Prism for CLONE
    refractionPrismSVG() {
        return `<svg viewBox="0 0 320 280" class="w-full h-full overflow-visible">
            <polygon points="160,24 282,238 38,238" fill="#6366f1" fill-opacity="0.22" stroke="#a5b4fc" stroke-width="5"/>
            <polygon points="160,52 254,218 66,218" fill="none" stroke="#00f2fe" stroke-width="2.5" opacity="0.8"/>
            <line x1="10" y1="145" x2="108" y2="145" stroke="#fde047" stroke-width="5"/>
            <line x1="212" y1="145" x2="310" y2="105" stroke="#00f2fe" stroke-width="5"/>
            <line x1="212" y1="152" x2="310" y2="195" stroke="#e879f9" stroke-width="5"/>
        </svg>`;
    },

    // Magnetic Field Arcs for ILL_TAKE_THAT
    magnetArcSVG() {
        return `<svg viewBox="0 0 360 220" class="w-full h-full overflow-visible">
            <path d="M55,150 Q180,15 305,150" fill="none" stroke="#00f2fe" stroke-width="5" stroke-dasharray="14 8"/>
            <path d="M85,150 Q180,55 275,150" fill="none" stroke="#fde047" stroke-width="3.5" stroke-dasharray="10 6"/>
            <path d="M115,150 Q180,95 245,150" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
        </svg>`;
    },

    // Parallel Feral Claw Marks for PAIR / THREE_OF_A_KIND
    clawMarksSVG() {
        return `<svg viewBox="0 0 280 280" class="w-full h-full overflow-visible">
            <path d="M35,55 Q145,115 248,225 Q138,132 35,55 Z" fill="#fde047" stroke="#f97316" stroke-width="3"/>
            <path d="M62,25 Q172,95 262,195 Q162,110 62,25 Z" fill="#fde047" stroke="#f97316" stroke-width="3"/>
            <path d="M18,95 Q122,160 218,255 Q115,172 18,95 Z" fill="#fde047" stroke="#f97316" stroke-width="3"/>
        </svg>`;
    },

    // Hex Sinkhole + X-Chain Seal for BURY
    buryChasmSVG() {
        return `<svg viewBox="0 0 320 320" class="w-full h-full overflow-visible">
            <polygon points="160,26 278,94 278,226 160,294 42,226 42,94" fill="#0f172a" fill-opacity="0.88" stroke="#d97706" stroke-width="6"/>
            <polygon points="160,58 248,108 248,212 160,262 72,212 72,108" fill="none" stroke="#fde047" stroke-width="2.5" stroke-dasharray="10 6"/>
            <line x1="65" y1="65" x2="255" y2="255" stroke="#fde047" stroke-width="5" stroke-dasharray="12 6"/>
            <line x1="255" y1="65" x2="65" y2="255" stroke="#fde047" stroke-width="5" stroke-dasharray="12 6"/>
        </svg>`;
    },

    // Energy Pickaxe Slash for DIG_DEEPER
    pickaxeSweepSVG() {
        return `<svg viewBox="0 0 320 260" class="w-full h-full overflow-visible">
            <path d="M48,185 Q145,25 275,88 Q155,62 62,202 Z" fill="#fde047" stroke="#f59e0b" stroke-width="4"/>
            <line x1="92" y1="225" x2="205" y2="75" stroke="#92400e" stroke-width="11" stroke-linecap="round"/>
            <path d="M135,45 Q215,52 268,125" fill="none" stroke="#fef08a" stroke-width="4" stroke-linecap="round"/>
        </svg>`;
    },

    // Cut-in Vector Crest behind Hero Card (replaces old spriteKey)
    cutInCrestSVG(crestType = "crown", color = "#fde047") {
        if (crestType === "shield") return this.hexShieldSVG(color);
        if (crestType === "slash") return this.crescentSlashSVG(color, "#fde047");
        if (crestType === "crown") return this.crownSVG();
        return this.runicAstrolabeSVG(color, "#fde047");
    },

    // Master Duel Summon Sweeping Aura Arc + Diagonal Brush Streaks behind Borderless Cutout
    masterDuelAuraArcSVG(primary = "#00f2fe", secondary = "#38bdf8") {
        return `<svg viewBox="0 0 960 540" class="w-full h-full overflow-visible">
            <defs>
                <linearGradient id="mdArcBody" x1="15%" y1="90%" x2="88%" y2="12%">
                    <stop offset="0%" stop-color="${primary}" stop-opacity="0"/>
                    <stop offset="28%" stop-color="#0a2540" stop-opacity="0.72"/>
                    <stop offset="56%" stop-color="${primary}" stop-opacity="0.48"/>
                    <stop offset="82%" stop-color="${secondary}" stop-opacity="0.32"/>
                    <stop offset="100%" stop-color="${secondary}" stop-opacity="0"/>
                </linearGradient>
                <linearGradient id="mdArcRim" x1="10%" y1="80%" x2="90%" y2="15%">
                    <stop offset="0%" stop-color="${primary}" stop-opacity="0"/>
                    <stop offset="40%" stop-color="${primary}" stop-opacity="0.95"/>
                    <stop offset="72%" stop-color="#e0f2fe" stop-opacity="0.88"/>
                    <stop offset="100%" stop-color="${secondary}" stop-opacity="0"/>
                </linearGradient>
                <filter id="mdArcGlow" x="-15%" y="-15%" width="130%" height="130%">
                    <feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            </defs>
            <path d="M95,435 C120,165 365,32 695,78 C780,90 850,152 872,272 C808,162 670,136 490,165 C295,196 205,310 198,448 Z" fill="url(#mdArcBody)" filter="url(#mdArcGlow)"/>
            <path d="M135,412 C158,185 380,68 688,108 C762,118 815,165 836,242" fill="none" stroke="url(#mdArcRim)" stroke-width="5" stroke-linecap="round"/>
            <path d="M180,455 C235,280 415,175 725,182" fill="none" stroke="${secondary}" stroke-width="2.5" stroke-dasharray="28 16" opacity="0.65"/>
            <path d="M70,320 L315,75 L342,95 L98,342 Z" fill="${primary}" opacity="0.18"/>
            <path d="M620,445 L895,140 L920,162 L646,465 Z" fill="${secondary}" opacity="0.22"/>
            <ellipse cx="480" cy="275" rx="260" ry="155" fill="${primary}" opacity="0.16" filter="url(#mdArcGlow)"/>
        </svg>`;
    },

    // Fluid Bezier Canvas Energy Dragon (multi-layered spine, fins, whiskers, horns) for GODCAT
    drawVectorDragon(ctx, cx, cy, t, scale = 1, primary = "#fde047", secondary = "#00f2fe") {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);

        const segs = 34;
        const pts = [];
        for (let i = 0; i < segs; i++) {
            const p = i / (segs - 1);
            const ang = p * Math.PI * 2.4 + t * 2.6;
            const rad = 115 + Math.sin(p * Math.PI) * 145;
            pts.push({
                x: Math.cos(ang) * rad,
                y: Math.sin(ang) * rad * 0.56 - (p - 0.5) * 90,
                r: (1 - p * 0.72) * 18
            });
        }

        // Layer 1: Outer Energy Ribbon Glow
        ctx.lineCap = "round";
        ctx.strokeStyle = primary;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 34;
        ctx.beginPath();
        pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();

        // Layer 2: Tapered Scales / Plasma Body
        for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
            ctx.globalAlpha = 0.72;
            ctx.lineWidth = Math.max(3, a.r);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();

            // Dorsal spikes every 3 segments
            if (i % 3 === 1 && i < pts.length - 4) {
                const dx = b.x - a.x, dy = b.y - a.y;
                const nx = -dy, ny = dx;
                const len = Math.hypot(nx, ny) || 1;
                ctx.fillStyle = secondary;
                ctx.globalAlpha = 0.75;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(a.x + (nx / len) * 20, a.y + (ny / len) * 20);
                ctx.lineTo(b.x, b.y);
                ctx.closePath();
                ctx.fill();
            }
        }

        // Layer 3: Dragon Head + Horns + Flowing Whiskers at pts[0]
        const head = pts[0], neck = pts[1];
        const headAng = Math.atan2(head.y - neck.y, head.x - neck.x);
        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(headAng);
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.moveTo(26, 0);
        ctx.lineTo(-10, -16);
        ctx.lineTo(-22, -6);
        ctx.lineTo(-22, 6);
        ctx.lineTo(-10, 16);
        ctx.closePath();
        ctx.fill();
        // Horns
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-8, -10); ctx.quadraticCurveTo(-28, -28, -44, -22);
        ctx.moveTo(-8, 10); ctx.quadraticCurveTo(-28, 28, -44, 22);
        ctx.stroke();
        // Whiskers
        ctx.strokeStyle = "#fef9c3";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(16, -6); ctx.quadraticCurveTo(36, -24, 52, -16 + Math.sin(t * 14) * 6);
        ctx.moveTo(16, 6); ctx.quadraticCurveTo(36, 24, 52, 16 + Math.cos(t * 14) * 6);
        ctx.stroke();
        ctx.restore();

        ctx.restore();
    }
};
window.VectorVFXFactory = VectorVFXFactory;

// ==================== 2. VECTOR ARENA PROP BANK (CRATER / SHIELD / SWORDS / STAR) ====================
const MasterDuelAssetBank = {
    initialized: false,
    runicCircle: null,
    flameCrimson: null,
    flameGold: null,
    flameCyan: null,
    flameViolet: null,
    stoneCrater: null,
    stoneCraterDataUrl: "",
    shieldAura: null,
    shieldAuraDataUrl: "",
    crossedSwords: null,
    crossedSwordsDataUrl: "",
    levelStarDataUrl: "",

    init() {
        if (this.initialized) return;
        this.initialized = true;

        this.runicCircle = this._bakeRunicCircle("#00f2fe", "#38bdf8");
        this.flameCrimson = this._bakePainterlyFlame("#ff2e63", "#fb7185");
        this.flameGold = this._bakePainterlyFlame("#f59e0b", "#fde047");
        this.flameCyan = this._bakePainterlyFlame("#0284c7", "#00f2fe");
        this.flameViolet = this._bakePainterlyFlame("#9333ea", "#e879f9");
        this.stoneCrater = this._bakeStoneCrater();
        this.stoneCraterDataUrl = this.stoneCrater.toDataURL("image/png");
        this.shieldAura = this._bakeShieldAura();
        this.shieldAuraDataUrl = this.shieldAura.toDataURL("image/png");
        this.crossedSwords = this._bakeCrossedSwords();
        this.crossedSwordsDataUrl = this.crossedSwords.toDataURL("image/png");
        this.levelStarDataUrl = this._bakeLevelStar().toDataURL("image/png");
    },

    _bakeRunicCircle(outerCol, innerCol) {
        const S = 512, cx = S / 2, cy = S / 2;
        const c = document.createElement("canvas");
        c.width = S; c.height = S;
        const ctx = c.getContext("2d");

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const drawCircleTriple = (r, w) => {
            ctx.strokeStyle = outerCol + "44";
            ctx.lineWidth = w * 3.4;
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

            ctx.strokeStyle = innerCol;
            ctx.lineWidth = w * 1.45;
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = Math.max(1.2, w * 0.45);
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        };

        drawCircleTriple(232, 3.5);
        drawCircleTriple(196, 2.2);
        drawCircleTriple(154, 2.8);
        drawCircleTriple(92, 1.8);
        ctx.restore();
        return c;
    },

    _bakePainterlyFlame(outerCol, midCol) {
        const W = 144, H = 192;
        const c = document.createElement("canvas");
        c.width = W; c.height = H;
        const ctx = c.getContext("2d");

        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        const baseGlow = ctx.createRadialGradient(W / 2, H * 0.66, 6, W / 2, H * 0.56, W * 0.52);
        baseGlow.addColorStop(0, "#ffffff");
        baseGlow.addColorStop(0.28, midCol);
        baseGlow.addColorStop(0.65, outerCol + "88");
        baseGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = baseGlow;
        ctx.fillRect(0, 0, W, H);

        const drawPlume = (scaleX, scaleY, shiftX, fill) => {
            ctx.save();
            ctx.translate(W / 2 + shiftX, H * 0.88);
            ctx.scale(scaleX, scaleY);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-52, -26, -54, -95, -14, -142);
            ctx.bezierCurveTo(-4, -162, 10, -175, 4, -184);
            ctx.bezierCurveTo(28, -155, 52, -96, 46, -42);
            ctx.bezierCurveTo(42, -14, 22, 0, 0, 0);
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.restore();
        };

        const g1 = ctx.createLinearGradient(0, H, 0, 12);
        g1.addColorStop(0, outerCol + "cc");
        g1.addColorStop(0.55, midCol + "99");
        g1.addColorStop(1, "rgba(255,255,255,0)");
        drawPlume(1.0, 0.96, 0, g1);
        drawPlume(0.84, 0.88, -10, g1);
        drawPlume(0.76, 0.82, 11, g1);

        const g2 = ctx.createLinearGradient(0, H, 0, 42);
        g2.addColorStop(0, "#ffffff");
        g2.addColorStop(0.45, midCol);
        g2.addColorStop(1, "rgba(255,255,255,0)");
        drawPlume(0.56, 0.72, 0, g2);

        const g3 = ctx.createLinearGradient(0, H * 0.9, 0, H * 0.45);
        g3.addColorStop(0, "#ffffff");
        g3.addColorStop(1, "rgba(255,255,255,0)");
        drawPlume(0.32, 0.46, 0, g3);

        ctx.restore();
        return c;
    },

    _bakeStoneCrater() {
        const S = 512, cx = S / 2, cy = S / 2;
        const c = document.createElement("canvas");
        c.width = S; c.height = S;
        const ctx = c.getContext("2d");

        const bowl = ctx.createRadialGradient(cx, cy, 18, cx, cy, 240);
        bowl.addColorStop(0, "rgba(2, 6, 14, 0.94)");
        bowl.addColorStop(0.45, "rgba(18, 22, 34, 0.78)");
        bowl.addColorStop(0.8, "rgba(15, 18, 28, 0.34)");
        bowl.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = bowl;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 242, 186, 0, 0, Math.PI * 2);
        ctx.fill();

        const arms = 14;
        for (let i = 0; i < arms; i++) {
            const a1 = (i / arms) * Math.PI * 2;
            const a2 = ((i + 0.82) / arms) * Math.PI * 2;
            const rIn = 46 + (i % 3) * 16;
            const rOut = 158 + (i % 4) * 26;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn * 0.76);
            ctx.lineTo(cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut * 0.76);
            ctx.lineTo(cx + Math.cos(a2) * (rOut * 0.92), cy + Math.sin(a2) * (rOut * 0.92) * 0.76);
            ctx.lineTo(cx + Math.cos(a2) * (rIn * 1.1), cy + Math.sin(a2) * (rIn * 1.1) * 0.76);
            ctx.closePath();

            const slabGrad = ctx.createLinearGradient(
                cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn * 0.76,
                cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut * 0.76
            );
            slabGrad.addColorStop(0, "rgba(15, 23, 42, 0.92)");
            slabGrad.addColorStop(0.65, "rgba(51, 65, 85, 0.76)");
            slabGrad.addColorStop(1, "rgba(30, 41, 59, 0)");
            ctx.fillStyle = slabGrad;
            ctx.fill();

            ctx.strokeStyle = "rgba(148, 163, 184, 0.42)";
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < arms; i++) {
            const baseA = (i / arms) * Math.PI * 2 + 0.12;
            const maxLen = 148 + (i % 3) * 42;
            const pts = [{ x: cx, y: cy }];
            for (let s = 1; s <= 5; s++) {
                const frac = s / 5;
                const jitter = ((i * 7 + s * 13) % 11 - 5) * 0.045;
                const ang = baseA + jitter;
                pts.push({
                    x: cx + Math.cos(ang) * maxLen * frac,
                    y: cy + Math.sin(ang) * maxLen * frac * 0.76
                });
            }

            ctx.strokeStyle = "rgba(0, 242, 254, 0.42)";
            ctx.lineWidth = 8;
            ctx.lineCap = "round";
            ctx.beginPath();
            pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
            ctx.stroke();

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
            ctx.stroke();
        }

        const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, 88);
        core.addColorStop(0, "#ffffff");
        core.addColorStop(0.32, "rgba(0, 242, 254, 0.85)");
        core.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 88, 66, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        return c;
    },

    _bakeShieldAura() {
        const S = 160, cx = S / 2, cy = S / 2;
        const c = document.createElement("canvas");
        c.width = S; c.height = S;
        const ctx = c.getContext("2d");

        const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, 74);
        aura.addColorStop(0, "rgba(0, 242, 254, 0.72)");
        aura.addColorStop(0.65, "rgba(52, 211, 153, 0.35)");
        aura.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, S, S);

        ctx.beginPath();
        ctx.moveTo(cx, 20);
        ctx.lineTo(cx + 46, 36);
        ctx.quadraticCurveTo(cx + 44, 102, cx, 138);
        ctx.quadraticCurveTo(cx - 44, 102, cx - 46, 36);
        ctx.closePath();

        const fill = ctx.createLinearGradient(0, 20, 0, 140);
        fill.addColorStop(0, "#e0f2fe");
        fill.addColorStop(0.42, "#00f2fe");
        fill.addColorStop(1, "#0284c7");
        ctx.fillStyle = fill;
        ctx.fill();

        ctx.lineWidth = 4;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(cx, 46); ctx.lineTo(cx + 16, 76); ctx.lineTo(cx, 108); ctx.lineTo(cx - 16, 76);
        ctx.closePath();
        ctx.fill();
        return c;
    },

    _bakeCrossedSwords() {
        const S = 160, cx = S / 2, cy = S / 2;
        const c = document.createElement("canvas");
        c.width = S; c.height = S;
        const ctx = c.getContext("2d");

        const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, 74);
        aura.addColorStop(0, "rgba(250, 204, 21, 0.75)");
        aura.addColorStop(0.6, "rgba(239, 68, 68, 0.4)");
        aura.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, S, S);

        const drawBlade = (angle) => {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(angle);
            const g = ctx.createLinearGradient(-8, -58, 8, 32);
            g.addColorStop(0, "#ffffff");
            g.addColorStop(0.45, "#fde047");
            g.addColorStop(1, "#f97316");
            ctx.fillStyle = g;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, -60);
            ctx.lineTo(9, -36);
            ctx.lineTo(6, 26);
            ctx.lineTo(-6, 26);
            ctx.lineTo(-9, -36);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#fbbf24";
            ctx.fillRect(-18, 22, 36, 7);
            ctx.fillStyle = "#78350f";
            ctx.fillRect(-4, 29, 8, 22);
            ctx.fillStyle = "#fde047";
            ctx.beginPath();
            ctx.arc(0, 54, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        };

        drawBlade(Math.PI / 4);
        drawBlade(-Math.PI / 4);
        return c;
    },

    _bakeLevelStar() {
        const S = 96, cx = S / 2, cy = S / 2;
        const c = document.createElement("canvas");
        c.width = S; c.height = S;
        const ctx = c.getContext("2d");

        // Warm golden Master Duel Level Star orb (amber-gold core + crisp pale-gold star)
        const halo = ctx.createRadialGradient(cx, cy, 12, cx, cy, 46);
        halo.addColorStop(0, "rgba(253, 224, 71, 0.55)");
        halo.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, S, S);

        const orb = ctx.createRadialGradient(cx - 8, cy - 10, 4, cx, cy, 38);
        orb.addColorStop(0, "#fef9c3");
        orb.addColorStop(0.35, "#facc15");
        orb.addColorStop(0.82, "#d97706");
        orb.addColorStop(1, "#78350f");
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(cx, cy, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#fef08a";
        ctx.stroke();

        ctx.fillStyle = "#fffbeb";
        ctx.shadowColor = "#fde047";
        ctx.shadowBlur = 6;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? 25 : 10.5;
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        return c;
    }
};
window.MasterDuelAssetBank = MasterDuelAssetBank;

// ==================== RUNTIME BORDERLESS CUTOUT ART BANK (CROPPING + EDGE FLOOD-FILL + SVG STRIPPING) ====================
const CutoutArtBank = {
    cache: {},
    pending: {},
    _prewarmStarted: false,

    _buildCleanSvgCutout(c) {
        if (!c || !c.svg) return null;
        // Strip solid background <rect .../> inside card SVG so vector cats render cleanly borderless
        const stripped = c.svg
            .replace(/<rect[^>]*width=["']100["'][^>]*height=["']80["'][^>]*\/?>/gi, "")
            .replace(/<rect[^>]*height=["']80["'][^>]*width=["']100["'][^>]*\/?>/gi, "")
            .replace(/<svg\b([^>]*)>/i, (_, attrs) => {
                const cleanAttrs = attrs.replace(/\sclass=["'][^"']*["']/i, "");
                return `<svg${cleanAttrs} width="360" height="288">`;
            });
        return {
            dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(stripped)}`,
            isFullBleed: false,
            isVector: true
        };
    },

    _loadImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error("img load error"));
            img.src = url;
        });
    },

    _processImageCutout(img) {
        const iw = img.naturalWidth || img.width || 400;
        const ih = img.naturalHeight || img.height || 560;
        // Crop strictly to central illustration region (excludes top title bar & bottom bracketed rule text)
        const sx = Math.round(iw * 0.075);
        const sy = Math.round(ih * 0.175);
        const sw = Math.max(40, Math.round(iw * 0.85));
        const sh = Math.max(40, Math.round(ih * 0.525));

        const CW = 460;
        const CH = Math.round(CW * (sh / sw));
        const canvas = document.createElement("canvas");
        canvas.width = CW;
        canvas.height = CH;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, CW, CH);

        try {
            const imgData = ctx.getImageData(0, 0, CW, CH);
            const d = imgData.data;
            const total = CW * CH;
            const visited = new Uint8Array(total);
            const cleared = new Uint8Array(total);
            const queue = new Int32Array(total);
            let qHead = 0, qTail = 0;

            const isLightPaper = (idx) => {
                const o = idx * 4;
                const r = d[o], g = d[o + 1], b = d[o + 2];
                const maxC = Math.max(r, g, b);
                const minC = Math.min(r, g, b);
                const luma = 0.299 * r + 0.587 * g + 0.114 * b;
                const sat = maxC - minC;
                return luma >= 184 && sat <= 42;
            };

            const seed = (x, y) => {
                const idx = y * CW + x;
                if (!visited[idx] && isLightPaper(idx)) {
                    visited[idx] = 1;
                    queue[qTail++] = idx;
                }
            };

            for (let x = 0; x < CW; x++) {
                seed(x, 0);
                seed(x, CH - 1);
            }
            for (let y = 1; y < CH - 1; y++) {
                seed(0, y);
                seed(CW - 1, y);
            }

            let clearedCount = 0;
            while (qHead < qTail) {
                const idx = queue[qHead++];
                cleared[idx] = 1;
                d[idx * 4 + 3] = 0;
                clearedCount++;

                const x = idx % CW;
                const y = (idx - x) / CW;
                if (x > 0) {
                    const n = idx - 1;
                    if (!visited[n] && isLightPaper(n)) { visited[n] = 1; queue[qTail++] = n; }
                }
                if (x + 1 < CW) {
                    const n = idx + 1;
                    if (!visited[n] && isLightPaper(n)) { visited[n] = 1; queue[qTail++] = n; }
                }
                if (y > 0) {
                    const n = idx - CW;
                    if (!visited[n] && isLightPaper(n)) { visited[n] = 1; queue[qTail++] = n; }
                }
                if (y + 1 < CH) {
                    const n = idx + CW;
                    if (!visited[n] && isLightPaper(n)) { visited[n] = 1; queue[qTail++] = n; }
                }
            }

            const removedRatio = clearedCount / total;
            if (removedRatio >= 0.06) {
                // Soften 1px-2px anti-aliased fringe along outer ink silhouette to prevent white paper halos
                for (let y = 1; y < CH - 1; y++) {
                    for (let x = 1; x < CW - 1; x++) {
                        const idx = y * CW + x;
                        if (cleared[idx]) continue;
                        const touchesCleared = cleared[idx - 1] || cleared[idx + 1] || cleared[idx - CW] || cleared[idx + CW];
                        if (!touchesCleared) continue;
                        const o = idx * 4;
                        const r = d[o], g = d[o + 1], b = d[o + 2];
                        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
                        const sat = Math.max(r, g, b) - Math.min(r, g, b);
                        if (luma > 152 && sat < 36) {
                            d[o + 3] = Math.round(d[o + 3] * 0.36);
                        }
                    }
                }
                ctx.putImageData(imgData, 0, 0);
                // Fade extreme 3% outer perimeter gently so stray corner border ticks vanish
                ctx.save();
                ctx.globalCompositeOperation = "destination-in";
                const maskGrad = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.36, CW / 2, CH / 2, CW * 0.62);
                maskGrad.addColorStop(0, "rgba(0,0,0,1)");
                maskGrad.addColorStop(0.86, "rgba(0,0,0,1)");
                maskGrad.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = maskGrad;
                ctx.fillRect(0, 0, CW, CH);
                ctx.restore();

                return { dataUrl: canvas.toDataURL("image/png"), isFullBleed: false, isVector: false };
            } else {
                // Full-bleed painted scene: dissolve outer edges smoothly with an organic radial energy vignette
                ctx.save();
                ctx.globalCompositeOperation = "destination-in";
                const rx = CW * 0.5, ry = CH * 0.5;
                ctx.translate(rx, ry);
                ctx.scale(1, ry / rx);
                const rad = ctx.createRadialGradient(0, 0, rx * 0.44, 0, 0, rx * 0.94);
                rad.addColorStop(0, "rgba(0,0,0,1)");
                rad.addColorStop(0.68, "rgba(0,0,0,0.96)");
                rad.addColorStop(0.88, "rgba(0,0,0,0.45)");
                rad.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = rad;
                ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
                ctx.restore();

                return { dataUrl: canvas.toDataURL("image/png"), isFullBleed: true, isVector: false };
            }
        } catch (err) {
            return { dataUrl: img.src, isFullBleed: true, isCroppedFallback: true };
        }
    },

    async getCutout(cardKey) {
        const cleanKey = cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : (cardKey || "DEFUSE");
        if (this.cache[cleanKey]) return this.cache[cleanKey];
        if (this.pending[cleanKey]) return this.pending[cleanKey];

        this.pending[cleanKey] = (async () => {
            const c = (typeof CARD_INFO !== "undefined") ? (CARD_INFO[cleanKey] || CARD_INFO.DEFUSE) : null;
            const imgSrc = (typeof getCardImageSrc === "function") ? getCardImageSrc(cleanKey, 0) : "";
            const fbSrc = (typeof getCardFallbackImageSrc === "function") ? getCardFallbackImageSrc(cleanKey, 0) : "";

            let result = null;
            if (imgSrc) {
                try {
                    const img = await this._loadImage(imgSrc);
                    result = this._processImageCutout(img);
                } catch (_) {
                    if (fbSrc) {
                        try {
                            const fbImg = await this._loadImage(fbSrc);
                            result = this._processImageCutout(fbImg);
                        } catch (__) { /* fall through to SVG */ }
                    }
                }
            }
            if (!result) {
                result = this._buildCleanSvgCutout(c) || {
                    dataUrl: "",
                    isFullBleed: false,
                    isEmoji: true,
                    icon: c ? c.icon : "🃏"
                };
            }
            this.cache[cleanKey] = result;
            delete this.pending[cleanKey];
            return result;
        })();

        return this.pending[cleanKey];
    },

    prewarmAll() {
        if (this._prewarmStarted || typeof CARD_INFO === "undefined") return;
        this._prewarmStarted = true;
        const keys = Object.keys(CARD_INFO);
        let idx = 0;
        const step = () => {
            if (idx >= keys.length) return;
            const k = keys[idx++];
            this.getCutout(k).finally(() => {
                setTimeout(step, 35);
            });
        };
        setTimeout(step, 650);
    }
};
window.CutoutArtBank = CutoutArtBank;

// ==================== ĐẢM BẢO HIỂN THỊ SẮC NÉT 100% (NO BLUR / NO SVG BODY FILTER) ====================
function triggerSpaceWarpDistortion() {
    const body = document.getElementById("main-body");
    if (body && body.style.filter) {
        body.style.filter = "";
    }
    const oldFilter = document.getElementById("vfx-optical-filters");
    if (oldFilter) oldFilter.remove();
}
window.triggerSpaceWarpDistortion = triggerSpaceWarpDistortion;

// ==================== 3. LEFT-SIDE CARD HUD (#md-card-hud), CASTER AURA & FLOOR IMPACT ====================
function getMasterDuelCardMeta(cardKey, effectiveType) {
    const urKeys = new Set([
        "BOMB", "NUKE", "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "CATOMIC_BOMB", "DEVILCAT", "TIMEBOMB_KITTEN",
        "DEFUSE", "TIMEBOMB_DEFUSE", "GODCAT", "TOWER_OF_POWER", "ATTACK", "TARGET_ATTACK", "PERSONAL_ATTACK", "ATTACK_DEAD",
        "TRIPLE_SLAP", "SLAP_1X", "NOPE", "YUP", "ANTI_SHUFFLE_NOW", "ANTI_SHUFFLE_ROLLCALL",
        "ALTER_2X_NOW", "ALTER_5X", "SEE_5X", "SEARCH", "FIVE_OF_A_KIND", "ZOMBIE_KITTEN", "BARKING_KITTEN",
        "CLONE", "SUPER_SKIP", "ARMAGEDDON", "RAISING_HECK", "TRAP_BOMB", "CHARITY_CASE"
    ]);
    const rarity = (urKeys.has(cardKey) || urKeys.has(effectiveType)) ? "UR" : "SR";

    let typeLabel = "[SPELL / MA PHÁP]";
    if (["BOMB", "NUKE", "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "CATOMIC_BOMB", "DEVILCAT", "BARKING_KITTEN", "TRAP_BOMB", "TIMEBOMB_KITTEN", "ANTI_SHUFFLE_ROLLCALL"].includes(effectiveType)) {
        typeLabel = "[TRAP / HỦY DIỆT]";
    } else if (["NOPE", "YUP", "ANTI_SHUFFLE_NOW"].includes(effectiveType)) {
        typeLabel = "[COUNTER / PHẢN ĐÒN]";
    } else if (["ATTACK", "TARGET_ATTACK", "PERSONAL_ATTACK", "ATTACK_DEAD", "SLAP_1X", "TRIPLE_SLAP", "TOWER_OF_POWER", "GODCAT", "COIN_TOSS"].includes(effectiveType)) {
        typeLabel = "[XYZ / TẤN CÔNG]";
    } else if (["PAIR", "THREE_OF_A_KIND", "FIVE_OF_A_KIND", "CLONE", "SWAP_TOP_BOTTOM", "FLIP_FLOP", "GARBAGE_COLLECTION", "POTLUCK", "ARMAGEDDON", "STEAL_A_CARD", "DISCARD_FORCE", "CHARITY_CASE", "ANNOY"].includes(effectiveType)) {
        typeLabel = "[FUSION / HỢP THỂ]";
    } else if (["SKIP", "SUPER_SKIP", "REVERSE", "DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "STREAKING_KITTEN", "DRAW_BOTTOM", "SHUFFLE", "AMATEUR_ARCHAEOLOGY"].includes(effectiveType)) {
        typeLabel = "[SYNCHRO / TỐC ĐỘ]";
    } else if (["SEE", "SEE_1X", "SEE_5X", "CREEPY_PEEKY", "SEARCH", "REVEAL_FUTURE", "ALTER_2X_NOW", "ALTER_3X", "ALTER_5X", "SHARE_FUTURE", "CLAIRVOYANCE"].includes(effectiveType)) {
        typeLabel = "[RITUAL / TIÊN TRI]";
    }

    let stars = 5;
    if (["GODCAT", "ARMAGEDDON", "NUKE", "BOMB", "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "CATOMIC_BOMB", "DEVILCAT", "RAISING_HECK", "TIMEBOMB_KITTEN", "ANTI_SHUFFLE_ROLLCALL"].includes(effectiveType) || ["GODCAT", "ARMAGEDDON", "NUKE", "BOMB", "IMPLODING_BOMB", "CATOMIC_BOMB", "DEVILCAT", "TIMEBOMB_KITTEN"].includes(cardKey)) {
        stars = 8;
    } else if (["DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "NOPE", "YUP", "ANTI_SHUFFLE_NOW", "ATTACK", "TARGET_ATTACK", "PERSONAL_ATTACK", "ATTACK_DEAD", "TRIPLE_SLAP", "TOWER_OF_POWER", "FIVE_OF_A_KIND"].includes(effectiveType)) {
        stars = 7;
    } else if (["ALTER_5X", "ALTER_2X_NOW", "SEE_5X", "SEARCH", "CLONE", "SUPER_SKIP", "SLAP_1X", "BARKING_KITTEN", "THREE_OF_A_KIND", "TRAP_BOMB", "GARBAGE_COLLECTION", "CHARITY_CASE", "FLIP_FLOP"].includes(effectiveType)) {
        stars = 6;
    } else if (["CAT_TACO", "CAT_RAINBOW", "CAT_POTATO", "CAT_BEARD", "CAT_MELON", "CAT_FERAL", "STREAKING_KITTEN", "FEED_DEAD", "SEE_1X", "COIN_TOSS"].includes(cardKey) && effectiveType === cardKey) {
        stars = 4;
    }

    return { rarity, typeLabel, stars };
}

function showMasterDuelCardHUD(cardKey, effectiveType, actor) {
    if (!vfxEnabled) return;
    const hud = document.getElementById("md-card-hud");
    if (!hud) return;

    if (hudTypewriterTimer) {
        clearInterval(hudTypewriterTimer);
        hudTypewriterTimer = null;
    }
    if (hudLingerTimer) {
        clearTimeout(hudLingerTimer);
        hudLingerTimer = null;
    }

    const cleanKey = cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : (cardKey || "DEFUSE");
    const c = CARD_INFO[cleanKey] || CARD_INFO.DEFUSE;
    const meta = getMasterDuelCardMeta(cleanKey, effectiveType);

    const nameEl = document.getElementById("md-hud-name");
    const rarityEl = document.getElementById("md-hud-rarity");
    const typeEl = document.getElementById("md-hud-type");
    const actorEl = document.getElementById("md-hud-actor");
    const imgEl = document.getElementById("md-hud-img");
    const fbEl = document.getElementById("md-hud-fallback-art");
    const descEl = document.getElementById("md-hud-desc");

    if (nameEl) nameEl.textContent = `${c.icon || "🃏"} ${c.vnName || cleanKey}`;
    if (rarityEl) {
        rarityEl.textContent = meta.rarity;
        rarityEl.className = `md-rarity-badge ${meta.rarity === "UR" ? "md-rarity-ur" : "md-rarity-sr"}`;
    }
    if (typeEl) typeEl.textContent = meta.typeLabel;
    if (actorEl) actorEl.textContent = `${actor?.avatar || "😼"} ${actor?.name || "Người chơi"}`;

    const imgSrc = (typeof getCardImageSrc === "function") ? getCardImageSrc(cleanKey, 0) : "";
    if (imgEl && fbEl) {
        if (imgSrc) {
            imgEl.classList.remove("hidden");
            fbEl.classList.add("hidden");
            imgEl.onerror = () => {
                const fbSrc = (typeof getCardFallbackImageSrc === "function") ? getCardFallbackImageSrc(cleanKey, 0) : "";
                if (fbSrc && imgEl.dataset.retried !== "1") {
                    imgEl.dataset.retried = "1";
                    imgEl.src = fbSrc;
                } else if (c.svgFallback) {
                    imgEl.onerror = null;
                    imgEl.src = c.svgFallback;
                } else {
                    imgEl.classList.add("hidden");
                    fbEl.classList.remove("hidden");
                    fbEl.className = `md-hud-fallback ${c.bg || "bg-stone-800"}`;
                    fbEl.innerHTML = `<div class="text-4xl mb-1">${c.icon}</div><div class="text-xs font-black text-white uppercase">${c.vnName}</div>`;
                }
            };
            imgEl.dataset.retried = "";
            imgEl.src = imgSrc;
        } else {
            imgEl.classList.add("hidden");
            fbEl.classList.remove("hidden");
            fbEl.className = `md-hud-fallback ${c.bg || "bg-stone-800"}`;
            fbEl.innerHTML = `<div class="text-4xl mb-1">${c.icon}</div><div class="text-xs font-black text-white uppercase">${c.vnName}</div>`;
        }
    }

    hud.classList.remove("hidden", "is-leaving", "is-entering");
    void hud.offsetWidth;
    hud.classList.add("is-entering");

    // Fast snappy typewriter (~450ms total) so player reads full effect comfortably within 1.5s intro
    if (descEl) {
        const fullText = (c.quote || c.vnName || "Kích hoạt hiệu ứng đặc biệt!").trim();
        descEl.textContent = "";
        const charStep = Math.max(3, Math.ceil(fullText.length / 26));
        let idx = 0;
        hudTypewriterTimer = setInterval(() => {
            idx = Math.min(fullText.length, idx + charStep);
            descEl.textContent = fullText.slice(0, idx);
            if (idx >= fullText.length) {
                clearInterval(hudTypewriterTimer);
                hudTypewriterTimer = null;
            }
        }, 16);
    }
}

function hideMasterDuelCardHUD() {
    if (hudTypewriterTimer) {
        clearInterval(hudTypewriterTimer);
        hudTypewriterTimer = null;
    }
    if (hudLingerTimer) {
        clearTimeout(hudLingerTimer);
        hudLingerTimer = null;
    }
    const hud = document.getElementById("md-card-hud");
    if (!hud || hud.classList.contains("hidden")) return;
    hud.classList.remove("is-entering");
    hud.classList.add("is-leaving");
    const hideRunId = activeFxRunId;
    setTimeout(() => {
        if (activeFxRunId === hideRunId && hud.classList.contains("is-leaving")) {
            hud.classList.add("hidden");
            hud.classList.remove("is-leaving");
        }
    }, 250);
}

// Caster Player Aura: subtle table-style edge glow + gentle rising particles (NO spinning magic circle)
let activeCasterParticles = [];
let casterParticleInterval = null;
function clearCasterAura() {
    const auraClasses = [
        "caster-aura-active",
        "caster-aura-magic",
        "caster-aura-slash",
        "caster-aura-nuke",
        "caster-aura-shield",
        "caster-aura-heist",
        "caster-aura-speed",
        "caster-aura-crown"
    ];
    document.querySelectorAll(".caster-aura-active").forEach(el => el.classList.remove(...auraClasses));
    document.querySelectorAll(".hand-caster-glow").forEach(el => el.classList.remove("hand-caster-glow"));
    if (casterParticleInterval) {
        clearInterval(casterParticleInterval);
        casterParticleInterval = null;
    }
    activeCasterParticles.forEach(p => p.remove());
    activeCasterParticles = [];
}

function getCasterAuraVariant(effectiveType) {
    if (["SEE", "SEE_1X", "SEE_5X", "CREEPY_PEEKY", "SEARCH", "ALTER_2X_NOW", "ALTER_3X", "ALTER_5X", "REVEAL_FUTURE", "SHARE_FUTURE", "CLAIRVOYANCE", "FIVE_OF_A_KIND", "CLONE", "AMATEUR_ARCHAEOLOGY"].includes(effectiveType)) {
        return "magic";
    }
    if (["ATTACK", "TARGET_ATTACK", "PERSONAL_ATTACK", "ATTACK_DEAD", "SLAP_1X", "TRIPLE_SLAP", "MARK", "ANNOY"].includes(effectiveType)) {
        return "slash";
    }
    if (["BOMB", "NUKE", "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "CATOMIC_BOMB", "DEVILCAT", "TRAP_BOMB", "TIMEBOMB_KITTEN", "ANTI_SHUFFLE_ROLLCALL", "ANTI_SHUFFLE_NOW", "ARMAGEDDON", "RAISING_HECK", "BARKING_KITTEN", "NOPE"].includes(effectiveType)) {
        return "nuke";
    }
    if (["DEFUSE", "TIMEBOMB_DEFUSE", "ZOMBIE_KITTEN", "YUP"].includes(effectiveType)) {
        return "shield";
    }
    if (["GODCAT", "TOWER_OF_POWER", "COIN_TOSS"].includes(effectiveType)) {
        return "crown";
    }
    if (["SKIP", "SUPER_SKIP", "REVERSE", "FLIP_FLOP", "STREAKING_KITTEN", "DRAW_BOTTOM"].includes(effectiveType)) {
        return "speed";
    }
    return "heist";
}

function spawnCasterRisingParticles(primaryNode, variant) {
    const colorMap = {
        magic: ["#c084fc", "#00f2fe"],
        slash: ["#f87171", "#fde047"],
        nuke: ["#fb923c", "#ef4444"],
        shield: ["#38bdf8", "#34d399"],
        heist: ["#34d399", "#fde047"],
        speed: ["#7dd3fc", "#fde047"],
        crown: ["#fde047", "#f59e0b"]
    };
    const cols = colorMap[variant] || ["#fde047", "#38bdf8"];
    const floorLayer = document.getElementById("arena-floor-fx") || document.body;

    const emitOne = () => {
        if (!primaryNode || !document.body.contains(primaryNode)) return;
        const r = primaryNode.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;

        const pt = document.createElement("div");
        const sz = 4 + Math.random() * 5;
        const col = cols[Math.floor(Math.random() * cols.length)];
        const startX = r.left + 8 + Math.random() * Math.max(20, r.width - 16);
        const startY = r.bottom - 6 - Math.random() * Math.max(12, r.height * 0.45);
        const driftX = (Math.random() - 0.5) * 26;
        const riseY = -(55 + Math.random() * 50);

        pt.className = "caster-rising-particle";
        pt.style.left = `${startX}px`;
        pt.style.top = `${startY}px`;
        pt.style.width = `${sz}px`;
        pt.style.height = `${sz}px`;
        pt.style.background = col;
        pt.style.boxShadow = `0 0 8px ${col}`;
        floorLayer.appendChild(pt);
        activeCasterParticles.push(pt);

        const anim = pt.animate([
            { transform: "translate3d(0, 0, 0) scale(0.5)", opacity: 0 },
            { transform: `translate3d(${driftX * 0.35}px, ${riseY * 0.3}px, 0) scale(1.1)`, opacity: 0.9, offset: 0.25 },
            { transform: `translate3d(${driftX}px, ${riseY}px, 0) scale(0.35)`, opacity: 0 }
        ], { duration: 1250 + Math.random() * 450, easing: "ease-out", fill: "forwards" });

        anim.onfinish = () => {
            pt.remove();
            activeCasterParticles = activeCasterParticles.filter(item => item !== pt);
        };
    };

    for (let i = 0; i < 6; i++) emitOne();
    casterParticleInterval = setInterval(emitOne, 140);
}

function applyCasterAura(actorId, effectiveType) {
    clearCasterAura();
    if (!vfxEnabled || actorId === null || actorId === undefined) return;

    const variant = getCasterAuraVariant(effectiveType);
    const nodeIds = [];
    if (Number(actorId) === 99) {
        nodeIds.push("coop-boss-card");
    } else {
        nodeIds.push(`player-node-${actorId}`);
        if (Number(actorId) === 0) nodeIds.push("coop-p1-panel");
        if (Number(actorId) === 1) nodeIds.push("coop-p2-panel");
    }

    let primaryNode = null;
    nodeIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.add("caster-aura-active", `caster-aura-${variant}`);
            if (!primaryNode) {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) primaryNode = el;
            }
        }
    });

    if (typeof myPlayerId !== "undefined" && Number(actorId) === Number(myPlayerId)) {
        const dock = document.querySelector(".hand-dock") || document.getElementById("hand-area");
        if (dock) {
            dock.classList.add("hand-caster-glow");
            if (!primaryNode) primaryNode = dock;
        }
    }

    if (primaryNode) {
        spawnCasterRisingParticles(primaryNode, variant);
    }
}

function triggerGroundCraterAndAura(effectiveType, themeColor = "#00f2fe") {
    if (!vfxEnabled) return;
    MasterDuelAssetBank.init();
    const floorLayer = document.getElementById("arena-floor-fx");
    if (!floorLayer) return;

    const discardSlot = document.getElementById("discard-slot");
    let tx = window.innerWidth * 0.62;
    let ty = window.innerHeight * 0.48;
    if (discardSlot) {
        const r = discardSlot.getBoundingClientRect();
        if (r.width > 10 && r.height > 10) {
            tx = r.left + r.width / 2;
            ty = r.top + r.height / 2;
        }
    }

    const crater = document.createElement("img");
    crater.src = MasterDuelAssetBank.stoneCraterDataUrl;
    crater.className = "md-ground-crater";
    crater.style.left = `${tx}px`;
    crater.style.top = `${ty}px`;
    crater.style.width = "320px";
    crater.style.height = "250px";
    floorLayer.appendChild(crater);
    setTimeout(() => crater.remove(), 1900);

    const ripple = document.createElement("div");
    ripple.className = "md-discard-ripple";
    ripple.style.left = `${tx}px`;
    ripple.style.top = `${ty}px`;
    ripple.style.borderColor = themeColor;
    floorLayer.appendChild(ripple);
    setTimeout(() => ripple.remove(), 700);

    const defensiveSet = new Set([
        "DEFUSE", "SKIP", "SUPER_SKIP", "REVERSE", "TOWER_OF_POWER", "GODCAT",
        "ZOMBIE_KITTEN", "STREAKING_KITTEN", "BURY", "CLONE", "GARBAGE_COLLECTION", "POTLUCK"
    ]);
    const isShield = defensiveSet.has(effectiveType);
    const auraIcon = document.createElement("img");
    auraIcon.src = isShield ? MasterDuelAssetBank.shieldAuraDataUrl : MasterDuelAssetBank.crossedSwordsDataUrl;
    auraIcon.className = "md-field-aura-icon";
    auraIcon.style.left = `${tx}px`;
    auraIcon.style.top = `${ty - 42}px`;
    auraIcon.style.width = "92px";
    auraIcon.style.height = "92px";
    floorLayer.appendChild(auraIcon);
    setTimeout(() => auraIcon.remove(), 1500);
}

// ==================== PHASE 2: PIXIJS V8 ARENA RENDERER ====================
const ArenaRenderer = {
    app: null,
    ready: false,
    boardLayer: null,
    handLayer: null,
    vfxLayer: null,
    particles: [],
    lastHandKey: "",
    lastBoardKey: "",

    async init() {
        const canvasEl = document.getElementById("pixi-arena");
        if (!canvasEl || canvasEl.tagName !== "CANVAS" || typeof PIXI === "undefined") return;

        canvasEl.addEventListener("webglcontextrestored", () => {
            this.ready = false;
            this.lastHandKey = "";
            this.lastBoardKey = "";
            this.init();
        });

        try {
            const targetRes = window.innerWidth < 900 ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 1.5);
            if (PIXI.Application.prototype.init) {
                const app = new PIXI.Application();
                await app.init({
                    canvas: canvasEl,
                    resizeTo: window,
                    backgroundAlpha: 0,
                    antialias: false,
                    powerPreference: "low-power",
                    resolution: targetRes,
                    autoDensity: true
                });
                this.app = app;
            } else {
                this.app = new PIXI.Application({
                    view: canvasEl,
                    resizeTo: window,
                    backgroundAlpha: 0,
                    antialias: false,
                    powerPreference: "low-power",
                    resolution: targetRes,
                    autoDensity: true
                });
            }

            this.boardLayer = new PIXI.Container();
            this.handLayer = new PIXI.Container();
            this.vfxLayer = new PIXI.Container();
            this.app.stage.addChild(this.boardLayer, this.handLayer, this.vfxLayer);
            this.ready = true;
            this.app.ticker.add(() => this.updateParticles());
            // Zero idle GPU usage: keep ticker paused until particles are actually spawned!
            this.app.ticker.stop();
        } catch (err) {
            this.ready = false;
        }
    },

    calcDynamicOverlapStep(cardCount, cardWidth = 128, maxAvailableWidth = null) {
        if (cardCount <= 1) return cardWidth;
        const avail = maxAvailableWidth || Math.min(window.innerWidth - 64, 1260);
        if (cardCount > 20) {
            return Math.max(18, Math.floor((avail - cardWidth) / (cardCount - 1)));
        }
        return Math.min(cardWidth * 0.72, Math.floor((avail - cardWidth) / (cardCount - 1)));
    },

    syncBoard(state) {
        if (!this.ready || !this.boardLayer || !state) return;
        this.lastBoardKey = `${state.deckCount}|${state.lastPlayedCard || ""}|${state.currentTurn}`;
    },

    syncHand() {},

    spawnParticleBurst(x, y, colorHex = 0xfde047, count = 24) {
        if (!vfxEnabled || !this.ready || !this.vfxLayer || !this.app) return;
        const scaledCount = window.innerWidth < 768 ? Math.max(8, Math.round(count * 0.5)) : count;
        for (let i = 0; i < scaledCount; i++) {
            const g = new PIXI.Graphics();
            if (typeof g.circle === "function") {
                g.circle(0, 0, 3 + Math.random() * 4).fill({ color: colorHex, alpha: 0.9 });
            } else {
                g.beginFill(colorHex, 0.9);
                g.drawCircle(0, 0, 3 + Math.random() * 4);
                g.endFill();
            }
            g.x = x;
            g.y = y;
            const ang = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 9;
            this.vfxLayer.addChild(g);
            this.particles.push({
                node: g,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.5,
                alpha: 1,
                decay: 0.025 + Math.random() * 0.02
            });
        }
        if (this.app.ticker && !this.app.ticker.started) {
            this.app.ticker.start();
        }
    },

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.node.x += p.vx;
            p.node.y += p.vy;
            p.vy += 0.15;
            p.alpha -= p.decay;
            p.node.alpha = Math.max(0, p.alpha);
            if (p.alpha <= 0) {
                p.node.destroy();
                this.particles.splice(i, 1);
            }
        }
        if (this.particles.length === 0 && this.app && this.app.ticker && this.app.ticker.started) {
            this.app.render();
            this.app.ticker.stop();
        }
    }
};
window.ArenaRenderer = ArenaRenderer;

function getFlexibleVfxTiming(actionType) {
    if (["CATOMIC_BOMB", "NUKE", "BOMB", "IMPLODING_BOMB", "DEVILCAT", "ARMAGEDDON", "TIMEBOMB_KITTEN", "ANTI_SHUFFLE_ROLLCALL"].includes(actionType)) {
        return { group: "DESTRUCTION", totalMs: 4200 };
    }
    if (["SKIP", "SUPER_SKIP", "REVERSE", "DRAW_BOTTOM", "TIMEBOMB_DEFUSE"].includes(actionType)) {
        return { group: "SPEED", totalMs: 2600 };
    }
    if (["SHUFFLE", "FLIP_FLOP", "SEE", "SEE_1X", "SEE_5X", "CREEPY_PEEKY", "SEARCH", "AMATEUR_ARCHAEOLOGY", "ALTER_2X_NOW", "ALTER_3X", "ALTER_5X", "SHARE_FUTURE", "REVEAL_FUTURE", "CLAIRVOYANCE", "FAVOR", "STEAL_A_CARD", "DISCARD_FORCE", "CHARITY_CASE", "PAIR", "THREE_OF_A_KIND", "FIVE_OF_A_KIND", "SWAP_TOP_BOTTOM", "COIN_TOSS"].includes(actionType)) {
        return { group: "MAGIC", totalMs: 3200 };
    }
    return { group: "DESTRUCTION", totalMs: 3400 };
}

window.addEventListener("DOMContentLoaded", () => {
    initSprites();
    MasterDuelAssetBank.init();
    triggerSpaceWarpDistortion();
    ArenaRenderer.init();
    if (typeof window.updateVfxToggleBtnUI === "function") window.updateVfxToggleBtnUI();
    const initEdgeGlow = document.getElementById("arena-field-edge-glow");
    if (initEdgeGlow) initEdgeGlow.classList.toggle("hidden", !vfxEnabled);

    const startDeferredCardPreload = () => {
        if (typeof preloadCloudAssetsWithProgress === "function") {
            preloadCloudAssetsWithProgress();
        }
    };
    if (typeof window.requestIdleCallback === "function") {
        setTimeout(() => window.requestIdleCallback(startDeferredCardPreload, { timeout: 1500 }), 700);
    } else {
        setTimeout(startDeferredCardPreload, 900);
    }

    setInterval(() => {
        if (document.hidden || typeof G === "undefined" || !G.players || G.players.length === 0 || G.winner) return;
        const edgeGlow = document.getElementById("arena-field-edge-glow");
        const me = (typeof getPlayerById === "function") ? getPlayerById(myPlayerId) : null;
        if (edgeGlow) {
            edgeGlow.classList.toggle("hidden", !vfxEnabled);
            edgeGlow.classList.toggle("is-my-turn-glow", !!(vfxEnabled && G.currentTurn === myPlayerId && me && me.alive && !G.winner));
        }

        if (G.matchEpoch !== lastWatchedEpoch) {
            lastWatchedEpoch = G.matchEpoch;
            lastWatchedTurn = G.currentTurn;
            return;
        }
        if (G.currentTurn !== lastWatchedTurn) {
            lastWatchedTurn = G.currentTurn;
            const activeP = getPlayerById(G.currentTurn);
            if (activeP && activeP.alive && activeP.id === myPlayerId) {
                spawnTurnChangeCutIn(activeP);
            }
        }
    }, 260);
});

function spawnTurnChangeCutIn(player) {
    if (!vfxEnabled) return;
    if (typeof SoundFX !== "undefined" && SoundFX.turnSwitchBoom) SoundFX.turnSwitchBoom();
    const isMyTurn = (player.id === myPlayerId);
    const existing = document.getElementById("turn-cutin-toast");
    if (existing) existing.remove();

    const banner = document.createElement("div");
    banner.id = "turn-cutin-toast";
    banner.className = "fixed inset-x-0 top-[68px] sm:top-[76px] z-[75] pointer-events-none flex items-center justify-center px-4";
    banner.innerHTML = `
        <div class="inline-flex items-center gap-2.5 px-5 py-2 rounded-xl border-[2.5px] border-[#1b140f] shadow-[0_4px_0_#1b140f] ${isMyTurn ? 'bg-[#ffd266] text-[#1b140f]' : 'bg-[#f7ecd6] text-[#1b140f]'}">
            <span class="text-xl leading-none">${player.avatar}</span>
            <span class="font-display text-base sm:text-lg font-extrabold tracking-tight">
                ${isMyTurn ? "LƯỢT CỦA BẠN!" : `Lượt của ${player.name}`}
            </span>
        </div>
    `;
    document.body.appendChild(banner);

    banner.animate([
        { transform: "translate3d(0, -14px, 0) scale(0.94)", opacity: 0 },
        { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1, offset: 0.2 },
        { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1, offset: 0.78 },
        { transform: "translate3d(0, -10px, 0) scale(0.96)", opacity: 0 }
    ], { duration: 760, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "forwards" });

    setTimeout(() => { if (banner.parentNode) banner.remove(); }, 780);
}

// ==================== 4. ENGINE CANVAS ĐA LỚP HDR ADDITIVE BLOOM & 2.5s BURNING SHARDS (60FPS) ====================
class StoryboardCanvasEngine {
    constructor(container) {
        this.canvas = document.createElement("canvas");
        this.canvas.className = "fixed inset-0 pointer-events-none z-30";
        this.W = window.innerWidth;
        this.H = window.innerHeight;
        this.floorY = this.H - 22;
        this.canvas.width = this.W;
        this.canvas.height = this.H;
        container.appendChild(this.canvas);
        this.ctx = this.canvas.getContext("2d", { alpha: true });

        this.particles = [];
        this.shards = [];
        this.shockwaves = [];
        this.bolts = [];
        this.volumetricBeams = [];
        this.ribbons = [];
        this.customDraw = null;
        this.running = true;
        this.startTime = performance.now();

        this._onResize = () => {
            this.W = window.innerWidth;
            this.H = window.innerHeight;
            this.floorY = this.H - 22;
            if (this.canvas) {
                this.canvas.width = this.W;
                this.canvas.height = this.H;
            }
        };
        window.addEventListener("resize", this._onResize);

        this.loop();
    }

    drawHDRStroke(ctx, drawPathFn, color = "#00f2fe", width = 6, alpha = 1) {
        if (alpha <= 0.01) return;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.globalAlpha = alpha * 0.24;
        ctx.strokeStyle = color;
        ctx.lineWidth = width * 3.0;
        ctx.beginPath();
        drawPathFn(ctx);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = color;
        ctx.lineWidth = width * 1.3;
        ctx.beginPath();
        drawPathFn(ctx);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.68;
        ctx.strokeStyle = "#fef9c3";
        ctx.lineWidth = Math.max(1.1, width * 0.22);
        ctx.beginPath();
        drawPathFn(ctx);
        ctx.stroke();

        ctx.restore();
    }

    drawVerticalConduit(ctx, x, targetY, width = 44, color = "#ef4444", intensity = 1, t = 0) {
        if (intensity <= 0.01) return;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const pulse = 1 + Math.sin(t * 34) * 0.14;
        const w = width * pulse * intensity;

        const outerG = ctx.createLinearGradient(x - w * 2.3, 0, x + w * 2.3, 0);
        outerG.addColorStop(0, "rgba(0,0,0,0)");
        outerG.addColorStop(0.28, color);
        outerG.addColorStop(0.5, "rgba(255,250,235,0.72)");
        outerG.addColorStop(0.72, color);
        outerG.addColorStop(1, "rgba(0,0,0,0)");

        ctx.globalAlpha = 0.72 * intensity;
        ctx.fillStyle = outerG;
        ctx.fillRect(x - w * 2.3, 0, w * 4.6, targetY);

        ctx.globalAlpha = 0.56 * intensity;
        ctx.fillStyle = "#fef9c3";
        ctx.fillRect(x - w * 0.14, 0, w * 0.28, targetY);

        const sp = SPRITES.gold;
        if (sp) {
            const flareSz = 88 * pulse * intensity;
            ctx.drawImage(sp, x - flareSz / 2, targetY - flareSz / 2, flareSz, flareSz);
        }
        ctx.restore();
    }

    addRibbonSlash(x, y, angle = 0, radius = 190, color = "#d946ef") {
        this.ribbons.push({
            x, y, angle,
            radius,
            arcSpan: 1.5 + Math.random() * 1.1,
            rotSpeed: (Math.random() > 0.5 ? 1 : -1) * (4.5 + Math.random() * 3.5),
            color,
            alpha: 1,
            decay: 0.03
        });
    }

    triggerImpactFlash(container, color = "rgba(255,255,255,0.36)", durationMs = 110) {
        const flash = document.createElement("div");
        flash.className = "fixed inset-0 z-[99] pointer-events-none";
        flash.style.background = color;
        flash.style.mixBlendMode = "screen";
        container.appendChild(flash);
        flash.animate([{ opacity: 0.62 }, { opacity: 0 }], { duration: durationMs, easing: "ease-out", fill: "forwards" });
        setTimeout(() => flash.remove(), durationMs + 30);
    }

    burst(x, y, count = 65, spriteKeys = ["gold", "orange", "white"], speedScale = 1.1, gravity = 0.2) {
        const effCount = window.innerWidth < 768 ? Math.max(12, Math.round(count * 0.5)) : count;
        for (let i = 0; i < effCount; i++) {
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

    shatterGlass(x, y, count = 45, colors = ["#ef4444", "#fde047", "#ffffff"]) {
        const effCount = window.innerWidth < 768 ? Math.max(10, Math.round(count * 0.45)) : count;
        for (let i = 0; i < effCount; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 5.5 + Math.random() * 19;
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
                vy: Math.sin(a) * sp - 5.5,
                g: 0.38,
                restitution: 0.6,
                bounces: 0,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 0.28,
                poly,
                color: colors[i % colors.length],
                alpha: 1,
                decay: 0.011 + Math.random() * 0.009
            });
        }
    }

    // Explosive debris shards that scatter across viewport and burn continuously for 2500ms!
    shatterBurningDebris(x, y, count = 40, burnDurationMs = 2500) {
        const effCount = window.innerWidth < 768 ? Math.max(10, Math.round(count * 0.45)) : count;
        const now = performance.now();
        const burnUntil = now + burnDurationMs;
        const colors = ["#ef4444", "#f97316", "#fde047", "#7c2d12"];
        for (let i = 0; i < effCount; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 7 + Math.random() * 23;
            const r = 9 + Math.random() * 17;
            const poly = [
                { x: -r, y: -r * 0.55 },
                { x: r * 0.85, y: -r * 0.4 },
                { x: r * 0.65, y: r * 0.9 },
                { x: -r * 0.5, y: r * 0.65 }
            ];
            this.shards.push({
                x: x + (Math.random() - 0.5) * 80,
                y: y + (Math.random() - 0.5) * 60,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 8,
                g: 0.34,
                restitution: 0.52,
                bounces: 0,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 0.32,
                poly,
                color: colors[i % colors.length],
                alpha: 1,
                decay: 0.022,
                burnUntil,
                nextFireAt: now + Math.random() * 90
            });
        }
    }

    shatterStoneChunks(x, y, count = 24, glowColor = "#00f2fe") {
        for (let i = 0; i < count; i++) {
            const a = -Math.PI + Math.random() * Math.PI * 2;
            const sp = 4 + Math.random() * 14;
            const r = 6 + Math.random() * 12;
            const poly = [
                { x: -r, y: -r * 0.5 },
                { x: r * 0.6, y: -r },
                { x: r, y: r * 0.4 },
                { x: -r * 0.3, y: r }
            ];
            this.shards.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: -Math.abs(Math.sin(a) * sp) - 4,
                g: 0.46,
                restitution: 0.48,
                bounces: 0,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 0.24,
                poly,
                color: i % 3 === 0 ? glowColor : "#475569",
                alpha: 1,
                decay: 0.014 + Math.random() * 0.008
            });
        }
    }

    addVolumetricBeams(x, y, count = 16, color = "#fde047", maxLen = 1100, duration = 1.0) {
        for (let i = 0; i < count; i++) {
            const baseAngle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
            this.volumetricBeams.push({
                x, y,
                angle: baseAngle,
                rotSpeed: (Math.random() - 0.5) * 0.35,
                len: maxLen * (0.65 + Math.random() * 0.45),
                spread: 0.045 + Math.random() * 0.055,
                color,
                alpha: 0.88,
                decay: 1 / (duration * 60)
            });
        }
    }

    shockwave(x, y, maxR = 1350, color = "#fde047", width = 20, chromatic = true) {
        this.shockwaves.push({ x, y, r: 15, maxR, color, width, alpha: 1, chromatic });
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
        const floorY = this.floorY || (H - 22);
        const now = performance.now();
        const t = (now - this.startTime) / 1000;

        ctx.clearRect(0, 0, W, H);

        if (this.customDraw) {
            ctx.save();
            this.customDraw(ctx, t, W, H);
            ctx.restore();
        }

        ctx.globalCompositeOperation = "lighter";

        for (let i = this.volumetricBeams.length - 1; i >= 0; i--) {
            const bm = this.volumetricBeams[i];
            bm.angle += bm.rotSpeed * 0.016;
            bm.alpha -= bm.decay;
            if (bm.alpha <= 0) { this.volumetricBeams.splice(i, 1); continue; }

            const x1 = bm.x + Math.cos(bm.angle - bm.spread) * bm.len;
            const y1 = bm.y + Math.sin(bm.angle - bm.spread) * bm.len;
            const x2 = bm.x + Math.cos(bm.angle + bm.spread) * bm.len;
            const y2 = bm.y + Math.sin(bm.angle + bm.spread) * bm.len;

            const grad = ctx.createRadialGradient(bm.x, bm.y, 8, bm.x, bm.y, bm.len);
            grad.addColorStop(0, "#ffffff");
            grad.addColorStop(0.28, bm.color);
            grad.addColorStop(1, "rgba(0,0,0,0)");

            ctx.save();
            ctx.globalAlpha = bm.alpha * 0.45;
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(bm.x, bm.y);
            ctx.lineTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        for (let i = this.ribbons.length - 1; i >= 0; i--) {
            const rb = this.ribbons[i];
            rb.angle += rb.rotSpeed * 0.016;
            rb.radius += 5.5;
            rb.alpha -= rb.decay;
            if (rb.alpha <= 0) { this.ribbons.splice(i, 1); continue; }

            ctx.save();
            ctx.globalAlpha = rb.alpha * 0.75;
            ctx.strokeStyle = rb.color;
            ctx.lineWidth = 10 * rb.alpha;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(rb.x, rb.y, rb.radius, rb.angle, rb.angle + rb.arcSpan);
            ctx.stroke();

            ctx.globalAlpha = rb.alpha * 0.68;
            ctx.strokeStyle = "#fef9c3";
            ctx.lineWidth = Math.max(1.2, 2.0 * rb.alpha);
            ctx.beginPath();
            ctx.arc(rb.x, rb.y, rb.radius, rb.angle + 0.08, rb.angle + rb.arcSpan - 0.08);
            ctx.stroke();
            ctx.restore();
        }

        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const s = this.shockwaves[i];
            s.r += (s.maxR - s.r) * 0.12;
            s.alpha -= 0.024;
            if (s.alpha <= 0) { this.shockwaves.splice(i, 1); continue; }

            if (s.chromatic) {
                ctx.globalAlpha = s.alpha * 0.42;
                ctx.strokeStyle = "#ef4444";
                ctx.lineWidth = s.width * 0.7 * s.alpha;
                ctx.beginPath();
                ctx.arc(s.x - 6, s.y, s.r * 1.015, 0, Math.PI * 2);
                ctx.stroke();

                ctx.strokeStyle = "#00f2fe";
                ctx.beginPath();
                ctx.arc(s.x + 6, s.y, s.r * 0.965, 0, Math.PI * 2);
                ctx.stroke();
            }

            ctx.globalAlpha = s.alpha * 0.48;
            ctx.strokeStyle = s.color;
            ctx.lineWidth = s.width * 1.8 * s.alpha;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.globalAlpha = s.alpha * 0.62;
            ctx.strokeStyle = "#fef9c3";
            ctx.lineWidth = Math.max(1.2, s.width * 0.18 * s.alpha);
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r * 0.985, 0, Math.PI * 2);
            ctx.stroke();
        }

        for (let i = this.bolts.length - 1; i >= 0; i--) {
            const b = this.bolts[i];
            b.alpha -= 0.052;
            if (b.alpha <= 0) { this.bolts.splice(i, 1); continue; }

            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.globalAlpha = b.alpha * 0.55;
            ctx.strokeStyle = b.color;
            ctx.lineWidth = b.width * 3.0;
            ctx.beginPath();
            b.pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
            ctx.stroke();

            ctx.globalAlpha = b.alpha * 0.72;
            ctx.strokeStyle = "#fef9c3";
            ctx.lineWidth = Math.max(1.2, b.width * 0.55);
            ctx.beginPath();
            b.pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
            ctx.stroke();
        }

        for (let i = this.shards.length - 1; i >= 0; i--) {
            const sh = this.shards[i];
            sh.x += sh.vx;
            sh.y += sh.vy;
            sh.vy += (sh.g !== undefined ? sh.g : 0.38);

            // Keep burning shards inside viewport bounds horizontally
            if (sh.burnUntil) {
                if (sh.x < 16) { sh.x = 16; sh.vx = Math.abs(sh.vx) * 0.65; }
                else if (sh.x > W - 16) { sh.x = W - 16; sh.vx = -Math.abs(sh.vx) * 0.65; }
            }

            if (sh.y >= floorY) {
                sh.y = floorY;
                sh.vy = -Math.abs(sh.vy) * (sh.restitution !== undefined ? sh.restitution : 0.6);
                sh.vx *= 0.8;
                sh.vRot *= 0.82;
                if (Math.abs(sh.vy) < 1.2) {
                    sh.vy = 0;
                    sh.vRot = 0;
                }
                sh.bounces = (sh.bounces || 0) + 1;
            }

            sh.rot += sh.vRot;

            const isStillBurning = sh.burnUntil && now < sh.burnUntil;
            if (isStillBurning) {
                // Emit continuous flame & smoke plumes while burning for 2.5s
                if (now >= sh.nextFireAt) {
                    sh.nextFireAt = now + 75 + Math.random() * 65;
                    const useFlame = Math.random() < 0.72;
                    this.particles.push({
                        x: sh.x + (Math.random() - 0.5) * 14,
                        y: sh.y - 4,
                        vx: (Math.random() - 0.5) * 1.8,
                        vy: -2.2 - Math.random() * 2.8,
                        size: useFlame ? (34 + Math.random() * 26) : (26 + Math.random() * 22),
                        sprite: useFlame
                            ? (Math.random() < 0.5 ? (MasterDuelAssetBank.flameCrimson || SPRITES.red) : (MasterDuelAssetBank.flameGold || SPRITES.orange))
                            : SPRITES.darkSmoke,
                        alpha: 0.92,
                        decay: 0.036 + Math.random() * 0.02,
                        gravity: -0.05,
                        isStreak: false,
                        isFlameSprite: useFlame && !!(MasterDuelAssetBank.flameCrimson)
                    });
                }
            } else {
                sh.alpha -= sh.decay;
                if (sh.alpha <= 0) { this.shards.splice(i, 1); continue; }
            }

            ctx.save();
            ctx.translate(sh.x, sh.y);
            ctx.rotate(sh.rot);
            ctx.globalAlpha = sh.alpha;
            ctx.fillStyle = sh.color;
            ctx.strokeStyle = isStillBurning ? "#fde047" : "#ffffff";
            ctx.lineWidth = isStillBurning ? 2.2 : 1.5;
            ctx.beginPath();
            sh.poly.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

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
            if (p.isFlameSprite) {
                ctx.drawImage(p.sprite, p.x - sz * 0.45, p.y - sz * 0.85, sz * 0.9, sz * 1.25);
            } else if (p.isStreak) {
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
        if (this._onResize) {
            window.removeEventListener("resize", this._onResize);
            this._onResize = null;
        }
        this.particles.length = 0;
        this.shards.length = 0;
        this.shockwaves.length = 0;
        this.bolts.length = 0;
        this.volumetricBeams.length = 0;
        this.ribbons.length = 0;
        this.canvas.remove();
    }
}
const HighEndVFXCanvas = StoryboardCanvasEngine;
window.HighEndVFXCanvas = HighEndVFXCanvas;

function makeCardVisualHTML(cardKey, w = 185, h = 266) {
    const cleanKey = cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : (cardKey || "DEFUSE");
    const c = CARD_INFO[cleanKey] || CARD_INFO.DEFUSE;
    const imgSrc = getCardImageSrc(cleanKey, 0);
    const fallbackSrc = (typeof getCardFallbackImageSrc === "function") ? getCardFallbackImageSrc(cleanKey, 0) : null;
    const svgSrc = c.svgFallback || "";
    const onErrorAttr = fallbackSrc
        ? `onerror="if(!this.dataset.retried){this.dataset.retried='1';this.src='${fallbackSrc}';}else if('${svgSrc}'){this.onerror=null;this.src='${svgSrc}';}"`
        : (svgSrc ? `onerror="this.onerror=null;this.src='${svgSrc}';"` : "");
    return `
        <div style="width:${w}px; height:${h}px;" class="rounded-2xl overflow-hidden border-4 border-yellow-300 bg-stone-900 shadow-[0_20px_55px_rgba(0,0,0,0.9)] relative shrink-0 select-none">
            ${imgSrc
                ? `<img src="${imgSrc}" ${onErrorAttr} class="w-full h-full object-fill bg-white" style="image-rendering:-webkit-optimize-contrast; image-rendering:high-quality;" />`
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
    badge.className = "fixed z-50 pointer-events-none font-black text-white px-7 py-2.5 rounded-2xl border-4 border-white shadow-2xl uppercase tracking-wider text-lg md:text-2xl text-center max-w-[90vw]";
    badge.style.left = `${x}px`;
    badge.style.top = `${y}px`;
    badge.style.backgroundColor = bgColor;
    badge.innerText = text;
    container.appendChild(badge);

    badge.animate([
        { transform: "translate3d(-50%, -50%, 0) scale(0.2) rotate(-12deg)", opacity: 0 },
        { transform: "translate3d(-50%, -95%, 0) scale(1.25) rotate(4deg)", opacity: 1, offset: 0.25 },
        { transform: "translate3d(-50%, -85%, 0) scale(1) rotate(-2deg)", opacity: 1, offset: 0.78 },
        { transform: "translate3d(-50%, -125%, 0) scale(0.85) rotate(0deg)", opacity: 0 }
    ], { duration, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

    setTimeout(() => badge.remove(), duration + 30);
}

// ==================== TARGET SPLIT HELPER (QUADS / BISECT ON ATTACK IMPACT) ====================
function spawnTargetSplitEffect(backdrop, fx, victim, x, y, mode = "quad") {
    const w = 240, h = 280;
    const cardHtml = `
        <div class="w-[240px] h-[280px] rounded-3xl bg-gradient-to-b from-stone-800 via-stone-900 to-black border-4 border-red-500 flex flex-col items-center justify-center p-5 shadow-[0_0_55px_rgba(239,68,68,0.85)]">
            <div class="text-8xl mb-3">${victim.avatar}</div>
            <div class="text-2xl font-black text-white truncate max-w-full">${victim.name}</div>
            <div class="text-xs font-black text-red-300 mt-1 uppercase tracking-widest">TARGET HIT!</div>
        </div>
    `;

    const pieces = mode === "bisect"
        ? [
            {
                clip: "polygon(0 0, 100% 0, 100% 34%, 0 68%)",
                dx: -95, dy: -65, rot: -18
            },
            {
                clip: "polygon(0 68%, 100% 34%, 100% 100%, 0 100%)",
                dx: 95, dy: 75, rot: 22
            }
        ]
        : [
            {
                clip: "polygon(0 0, 52% 0, 48% 50%, 0 54%)",
                dx: -115, dy: -90, rot: -24
            },
            {
                clip: "polygon(52% 0, 100% 0, 100% 48%, 48% 50%)",
                dx: 120, dy: -80, rot: 26
            },
            {
                clip: "polygon(0 54%, 48% 50%, 54% 100%, 0 100%)",
                dx: -105, dy: 95, rot: -20
            },
            {
                clip: "polygon(48% 50%, 100% 48%, 100% 100%, 54% 100%)",
                dx: 118, dy: 105, rot: 24
            }
        ];

    pieces.forEach(p => {
        const shard = document.createElement("div");
        shard.className = "md-target-split-shard";
        shard.style.left = `${x - w / 2}px`;
        shard.style.top = `${y - h / 2}px`;
        shard.style.width = `${w}px`;
        shard.style.height = `${h}px`;
        shard.style.clipPath = p.clip;
        shard.innerHTML = cardHtml;
        backdrop.appendChild(shard);

        shard.animate([
            { transform: "translate3d(0,0,0) rotate(0deg) scale(1.06)", opacity: 1 },
            { transform: `translate3d(${p.dx * 0.55}px, ${p.dy * 0.55}px, 0) rotate(${p.rot * 0.6}deg) scale(1.02)`, opacity: 1, offset: 0.32 },
            { transform: `translate3d(${p.dx}px, ${p.dy}px, 0) rotate(${p.rot}deg) scale(0.75)`, opacity: 0 }
        ], { duration: 880, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

        setTimeout(() => shard.remove(), 910);
    });

    // Briefly shake victim node in the top opponent bar if visible
    const realNode = document.getElementById(`player-node-${victim.id}`);
    if (realNode) {
        realNode.animate([
            { transform: "translate3d(-8px, -4px, 0) rotate(-4deg)", filter: "brightness(1.8)" },
            { transform: "translate3d(8px, 4px, 0) rotate(4deg)" },
            { transform: "translate3d(0, 0, 0) rotate(0deg)", filter: "brightness(1)" }
        ], { duration: 420 });
    }
}

// ==================== 3.1s MASTER DUEL BORDERLESS CUTOUT CARD INTRO SHOWCASE (2X DURATION) ====================
async function spawnCardIntroShowcase(backdrop, fx, cleanKey, effectiveType, actor, themeColor, isStaleFn, holdMs = 3100, secondaryColor = "#38bdf8", preloadedCutoutPromise = null) {
    if (isStaleFn()) return;
    MasterDuelAssetBank.init();

    const c = CARD_INFO[cleanKey] || CARD_INFO.DEFUSE;
    const meta = getMasterDuelCardMeta(cleanKey, effectiveType);
    const W = window.innerWidth, H = window.innerHeight;
    const cx = W / 2, cy = H / 2;

    // Resolve borderless cutout immediately (already preloaded during Phase 1 VFX, with instant fallback)
    const cutoutPromise = preloadedCutoutPromise || CutoutArtBank.getCutout(cleanKey);
    const cutout = CutoutArtBank.cache[cleanKey] || await Promise.race([
        cutoutPromise,
        wait(40).then(() => CutoutArtBank.cache[cleanKey] || CutoutArtBank._buildCleanSvgCutout(c) || { dataUrl: "", isEmoji: true, icon: c.icon })
    ]);
    if (isStaleFn()) return;

    if (typeof SoundFX !== "undefined" && typeof SoundFX.masterDuelSummon === "function") {
        SoundFX.masterDuelSummon();
    } else if (typeof SoundFX !== "undefined" && typeof SoundFX.cardSnap === "function") {
        SoundFX.cardSnap();
    }

    fx.addVolumetricBeams(cx, cy - 38, 12, themeColor, Math.max(W, H) * 0.5, 0.92);
    fx.shockwave(cx, cy - 38, Math.min(W, H) * 0.72, themeColor, 12, false);

    // Layer 0: Subtle translucent tint vignette keeping Royal Casino table recognizable behind aura
    const stage = document.createElement("div");
    stage.className = "md-cutin-stage fixed inset-0 z-[50] pointer-events-none flex flex-col items-center justify-center overflow-hidden";
    backdrop.appendChild(stage);

    // Layer 1: Sweeping Master Duel Energy Arc SVG behind cutout character
    const arcEl = VectorVFXFactory.mount(stage, VectorVFXFactory.masterDuelAuraArcSVG(themeColor, secondaryColor), {
        left: "50%",
        top: "43%",
        width: "min(960px, 108vw)",
        height: "min(540px, 64vh)",
        zIndex: "51"
    });
    arcEl.animate([
        { transform: "translate(-50%, -50%) scale(0.72) rotate(-6deg)", opacity: 0 },
        { transform: "translate(-50%, -50%) scale(1.03) rotate(0deg)", opacity: 0.94, offset: 0.08 },
        { transform: "translate(-50%, -50%) scale(1.07) rotate(2deg)", opacity: 0.9, offset: 0.92 },
        { transform: "translate(-50%, -50%) scale(1.16) rotate(4deg)", opacity: 0 }
    ], { duration: holdMs, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

    // Layer 2: Diagonal Floating Glowing Crystal / Feather Shards across the center stage
    const shardNodes = [];
    const shardCount = 18;
    for (let i = 0; i < shardCount; i++) {
        const sh = document.createElement("div");
        sh.className = "md-cutin-shard";
        const startX = 18 + Math.random() * 64;
        const startY = 30 + Math.random() * 44;
        const sz = 7 + Math.random() * 14;
        const col = i % 3 === 0 ? "#ffffff" : (i % 2 === 0 ? themeColor : secondaryColor);
        sh.style.left = `${startX}%`;
        sh.style.top = `${startY}%`;
        sh.style.width = `${sz}px`;
        sh.style.height = `${sz * 1.65}px`;
        sh.style.background = `linear-gradient(135deg, #ffffff 0%, ${col} 62%, transparent 100%)`;
        sh.style.boxShadow = `0 0 12px ${col}`;
        stage.appendChild(sh);
        shardNodes.push(sh);

        const dx = (Math.random() > 0.3 ? 1 : -1) * (35 + Math.random() * 90);
        const dy = -(75 + Math.random() * 135);
        const rot = -35 + Math.random() * 70;
        sh.animate([
            { transform: `translate3d(0, 20px, 0) rotate(${rot}deg) scale(0.3)`, opacity: 0 },
            { transform: `translate3d(${dx * 0.35}px, ${dy * 0.35}px, 0) rotate(${rot + 12}deg) scale(1)`, opacity: 0.92, offset: 0.25 },
            { transform: `translate3d(${dx}px, ${dy}px, 0) rotate(${rot + 28}deg) scale(0.45)`, opacity: 0 }
        ], { duration: holdMs * (0.72 + Math.random() * 0.28), delay: i * 28, easing: "ease-out", fill: "forwards" });
    }

    // Layer 3: Borderless Frameless Cutout Artwork popping forward at center
    const artWrap = document.createElement("div");
    artWrap.className = "fixed left-1/2 top-[41%] z-[53] pointer-events-none flex items-center justify-center";
    if (cutout && cutout.dataUrl) {
        const extraClass = cutout.isFullBleed ? "is-fullbleed-cutout" : "";
        artWrap.innerHTML = `<img src="${cutout.dataUrl}" alt="${c.vnName}" class="md-cutin-cutout-img ${extraClass}" style="filter: drop-shadow(0 0 18px ${themeColor}bb) drop-shadow(0 18px 34px rgba(0,0,0,0.92));" />`;
    } else {
        artWrap.innerHTML = `<div class="text-[120px] md:text-[156px] leading-none select-none" style="filter: drop-shadow(0 0 28px ${themeColor});">${c.icon || "🃏"}</div>`;
    }
    stage.appendChild(artWrap);

    artWrap.animate([
        { transform: "translate(-50%, -44%) scale(0.46)", opacity: 0 },
        { transform: "translate(-50%, -52%) scale(1.09)", opacity: 1, offset: 0.08 },
        { transform: "translate(-50%, -50%) scale(1.02)", opacity: 1, offset: 0.92 },
        { transform: "translate(-50%, -52%) scale(1.12)", opacity: 0 }
    ], { duration: holdMs, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

    // Layer 4: Master Duel Bottom Nameplate (Golden Stars + Bold Italic Glowing Card Name + Metallic Beveled Quote Plate)
    const starCount = Math.max(4, Math.min(8, meta.stars || 5));
    const starsHTML = Array.from({ length: starCount }, (_, idx) =>
        `<img src="${MasterDuelAssetBank.levelStarDataUrl}" alt="★" class="md-cutin-star w-5 h-5 md:w-7 md:h-7 inline-block" style="animation-delay:${idx * 34}ms" />`
    ).join("");

    const quoteText = (c.quote || "Kích hoạt hiệu ứng đặc biệt!").trim();
    const nameplate = document.createElement("div");
    nameplate.className = "fixed inset-x-0 bottom-[8%] md:bottom-[10%] z-[55] pointer-events-none flex flex-col items-center justify-center px-3";
    nameplate.innerHTML = `
        <div class="flex items-center justify-center gap-1 md:gap-1.5 mb-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
            ${starsHTML}
        </div>
        <div class="md-cutin-title-strip w-full max-w-[min(860px,96vw)] py-1.5 md:py-2 px-6 flex items-center justify-center text-center" style="--md-accent:${themeColor};">
            <div class="md-cutin-title-text" style="text-shadow: 0 2px 10px rgba(0,0,0,0.98), 0 0 18px ${themeColor}aa;">
                ${c.vnName}
            </div>
        </div>
        <div class="md-cutin-desc-plate mt-1 px-7 md:px-10 py-1.5 md:py-2 max-w-[min(640px,92vw)] text-center" style="--md-accent:${themeColor};">
            <div class="text-[11.5px] md:text-[13.5px] font-bold text-slate-100 leading-snug tracking-wide line-clamp-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                ${quoteText}
            </div>
        </div>
    `;
    stage.appendChild(nameplate);

    nameplate.animate([
        { transform: "translate3d(-36px, 14px, 0) scaleY(0.75)", opacity: 0 },
        { transform: "translate3d(0, 0, 0) scaleY(1)", opacity: 1, offset: 0.08 },
        { transform: "translate3d(0, 0, 0) scaleY(1)", opacity: 1, offset: 0.92 },
        { transform: "translate3d(28px, 6px, 0) scaleY(0.85)", opacity: 0 }
    ], { duration: holdMs, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

    await wait(holdMs);
    stage.remove();
}

// ==================== LẬT BÀI 3D KHI RÚT BÀI (BRIGHT AMBIENT BLOOM - KHÔNG TỐI ĐEN) ====================
async function animateDrawCardWith3DFlip(drawData) {
    const { playerId, cardKey } = drawData;
    const isMe = (Number(playerId) === Number(myPlayerId));
    const isBomb = cardKey && (cardKey.includes("BOMB") || cardKey === "DEVILCAT");
    const drawerObj = getPlayerById(playerId);
    const drawerName = (drawerObj && drawerObj.name) ? drawerObj.name : "Đối thủ";
    const remoteNodeId = (Number(playerId) === 99 && document.getElementById("coop-boss-card"))
        ? "coop-boss-card"
        : `player-node-${playerId}`;

    if (!vfxEnabled) {
        if (!isMe && !isBomb) return;
        const deckElMin = document.getElementById("draw-btn");
        const targetElMin = isMe ? document.getElementById("hand-area") : document.getElementById(remoteNodeId);
        if (!deckElMin || !targetElMin) return;
        if (typeof SoundFX !== "undefined") SoundFX.cardSnap();
        const r1m = deckElMin.getBoundingClientRect();
        const r2m = targetElMin.getBoundingClientRect();
        const minW = window.innerWidth < 640 ? 112 : 148;
        const minH = window.innerWidth < 640 ? 161 : 213;
        const cleanKeyMin = cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : (cardKey || "DEFUSE");
        const flyerMin = document.createElement("div");
        flyerMin.className = "fixed z-[64] pointer-events-none";
        flyerMin.style.left = "0px";
        flyerMin.style.top = "0px";
        flyerMin.innerHTML = isBomb ? makeCardVisualHTML(cleanKeyMin, minW, minH) : makeCardBackHTML(minW, minH, "RÚT BÀI");
        document.body.appendChild(flyerMin);
        const sx = r1m.left + r1m.width / 2 - minW / 2;
        const sy = r1m.top + r1m.height / 2 - minH / 2;
        const ex = r2m.left + r2m.width / 2 - minW / 2;
        const ey = r2m.top + r2m.height / 2 - minH / 2;
        try {
            await flyerMin.animate([
                { transform: `translate3d(${sx}px, ${sy}px, 0) scale(0.75)`, opacity: 0.95 },
                { transform: `translate3d(${ex}px, ${ey}px, 0) scale(0.55)`, opacity: 0.15 }
            ], { duration: 340, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;
        } finally {
            flyerMin.remove();
        }
        return;
    }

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
    overlay.className = "fixed inset-0 z-[64] flex items-center justify-center pointer-events-none overflow-hidden";
    overlay.style.background = isBomb
        ? "radial-gradient(circle at 50% 48%, rgba(239, 68, 68, 0.34) 0%, rgba(249, 115, 22, 0.14) 44%, transparent 78%)"
        : "radial-gradient(circle at 50% 48%, rgba(0, 242, 254, 0.28) 0%, rgba(250, 204, 21, 0.12) 44%, transparent 78%)";
    document.body.appendChild(overlay);

    const fx = new StoryboardCanvasEngine(overlay);
    const cleanKey = cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : (cardKey || "DEFUSE");
    const c = CARD_INFO[cleanKey] || CARD_INFO.DEFUSE;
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
            <div style="display: none;" class="draw-front-face w-full h-full">${makeCardVisualHTML(cleanKey, 225, 324)}</div>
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
        const blast = VectorVFXFactory.mount(overlay, VectorVFXFactory.plasmaFireballSVG("#ef4444", "#fde047", false), {
            left: "50%", top: "50%", width: "min(560px, 80vw)", height: "min(560px, 80vw)",
            transform: "translate(-50%, -50%)", zIndex: "36"
        });
        blast.animate([
            { transform: "translate(-50%, -50%) scale(0.32) rotate(0deg)", opacity: 0.95 },
            { transform: "translate(-50%, -50%) scale(1.12) rotate(45deg)", opacity: 0.96, offset: 0.45 },
            { transform: "translate(-50%, -50%) scale(1.28) rotate(90deg)", opacity: 0 }
        ], { duration: 1100, fill: "forwards" });
        fx.addVolumetricBeams(centerX, centerY, 16, "#ef4444", 1150, 0.85);
        fx.shockwave(centerX, centerY, 1500, "#ef4444", 26, true);
        fx.shatterBurningDebris(centerX, centerY, 26, 1300);
        fx.burst(centerX, centerY, 130, ["red", "orange", "gold", "white"], 1.5);
    } else {
        fx.shockwave(centerX, centerY, 550, "#00f2fe", 10, false);
        fx.burst(centerX, centerY, 42, ["gold", "cyan", "white"], 0.85, 0.08);
    }

    tagEl.animate([
        { opacity: 0, transform: "translateY(14px) scale(0.8) skewX(-14deg)" },
        { opacity: 1, transform: "translateY(0px) scale(1) skewX(-14deg)" }
    ], { duration: 200, fill: "forwards" });

    await wait(isBomb ? 1150 : 800);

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
    if (!vfxEnabled) return;
    const fromEl = document.getElementById(fromElId);
    const toEl = document.getElementById(toElId);
    if (!fromEl || !toEl) return;

    if (typeof SoundFX !== "undefined") SoundFX.cardSnap();

    const r1 = fromEl.getBoundingClientRect();
    const r2 = toEl.getBoundingClientRect();

    const flyer = document.createElement("div");
    flyer.className = "fixed z-[64] pointer-events-none";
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

// ==================== 5. CUT-IN & ĐẬP BÀI XUỐNG KHAY (#discard-slot) ====================
function getPlayerNodeCenter(playerId) {
    if (playerId === null || playerId === undefined) return null;
    const nodeId = (Number(playerId) === 99 && document.getElementById("coop-boss-card"))
        ? "coop-boss-card"
        : `player-node-${playerId}`;
    const el = document.getElementById(nodeId);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 && r.height <= 0) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function getDiscardTargetCenter() {
    const slot = document.getElementById("discard-slot");
    if (slot) {
        const r = slot.getBoundingClientRect();
        if (r.width > 10 && r.height > 10) {
            return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }
    }
    return { x: window.innerWidth * 0.62, y: window.innerHeight * 0.48 };
}

async function spawnMasterDuelCutIn(backdrop, fx, cleanKey, headline, subline, themeColor = "#00f2fe", levelStars = 7, crestType = "crown", isStaleFn = () => false) {
    if (isStaleFn()) return;
    MasterDuelAssetBank.init();

    const W = window.innerWidth;
    const H = window.innerHeight;
    const cx = W / 2;
    const cy = H / 2;

    if (typeof SoundFX !== "undefined" && typeof SoundFX.masterDuelSummon === "function") {
        SoundFX.masterDuelSummon();
    }
    fx.triggerImpactFlash(backdrop, "rgba(255, 240, 195, 0.36)", 110);
    fx.addVolumetricBeams(cx, cy, 16, themeColor, Math.max(W, H) * 0.65, 0.85);
    fx.shockwave(cx, cy, Math.max(W, H) * 0.65, themeColor, 20, true);

    const slashBar1 = document.createElement("div");
    slashBar1.className = "md-cutin-slash-bar";
    slashBar1.style.top = "36%";
    slashBar1.style.height = "132px";
    slashBar1.style.background = `linear-gradient(90deg, transparent 0%, ${themeColor}bb 35%, rgba(255,250,220,0.85) 50%, ${themeColor}bb 65%, transparent 100%)`;
    slashBar1.style.boxShadow = `0 0 32px ${themeColor}`;
    backdrop.appendChild(slashBar1);

    const slashBar2 = document.createElement("div");
    slashBar2.className = "md-cutin-slash-bar";
    slashBar2.style.top = "52%";
    slashBar2.style.height = "38px";
    slashBar2.style.background = "linear-gradient(90deg, transparent 0%, #fde047cc 35%, rgba(255,250,220,0.85) 50%, #fde047cc 65%, transparent 100%)";
    backdrop.appendChild(slashBar2);

    slashBar1.animate([
        { transform: "translate3d(-35%, 0, 0) rotate(-11deg) scaleY(0.2)", opacity: 0 },
        { transform: "translate3d(0%, 0, 0) rotate(-11deg) scaleY(1.08)", opacity: 0.92, offset: 0.18 },
        { transform: "translate3d(10%, 0, 0) rotate(-11deg) scaleY(1)", opacity: 0.82, offset: 0.75 },
        { transform: "translate3d(38%, 0, 0) rotate(-11deg) scaleY(0.1)", opacity: 0 }
    ], { duration: 920, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

    slashBar2.animate([
        { transform: "translate3d(35%, 0, 0) rotate(-11deg) scaleY(0.2)", opacity: 0 },
        { transform: "translate3d(0%, 0, 0) rotate(-11deg) scaleY(1)", opacity: 0.88, offset: 0.22 },
        { transform: "translate3d(-32%, 0, 0) rotate(-11deg) scaleY(0.15)", opacity: 0 }
    ], { duration: 920, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

    // 100% Vector Crest SVG behind crisp Hero Card
    const spiritEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.cutInCrestSVG(crestType, themeColor), {
        left: "50%",
        top: "44%",
        width: "min(540px, 76vw)",
        height: "min(540px, 76vw)",
        zIndex: "42"
    });

    spiritEl.animate([
        { transform: "translate(-50%, -50%) scale(0.45) rotate(-8deg)", opacity: 0 },
        { transform: "translate(-50%, -50%) scale(1.05) rotate(2deg)", opacity: 0.92, offset: 0.24 },
        { transform: "translate(-50%, -50%) scale(1.14) rotate(6deg)", opacity: 0 }
    ], { duration: 960, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });

    const cardH = Math.round(Math.min(410, Math.max(240, H * 0.50)));
    const cardW = Math.round(cardH * 0.71);
    const heroWrap = document.createElement("div");
    heroWrap.className = "fixed z-[46] pointer-events-none flex flex-col items-center justify-center";
    heroWrap.style.left = "50%";
    heroWrap.style.top = "44%";
    heroWrap.innerHTML = `
        <div class="rounded-2xl" style="transform: perspective(1100px) rotateY(-6deg) rotateX(4deg); box-shadow: 0 0 38px ${themeColor}, 0 22px 55px rgba(0,0,0,0.85);">
            ${makeCardVisualHTML(cleanKey, cardW, cardH)}
        </div>
    `;
    backdrop.appendChild(heroWrap);

    heroWrap.animate([
        { transform: "translate(-50%, -50%) scale(0.32) rotate(-10deg)", opacity: 0 },
        { transform: "translate(-50%, -52%) scale(1.06) rotate(2deg)", opacity: 1, offset: 0.22 },
        { transform: "translate(-50%, -50%) scale(1) rotate(0deg)", opacity: 1, offset: 0.78 },
        { transform: "translate(-50%, -50%) scale(1.12) rotate(0deg)", opacity: 0 }
    ], { duration: 960, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

    const starCount = Math.max(3, Math.min(8, levelStars));
    const starsHTML = Array.from({ length: starCount }, () =>
        `<img src="${MasterDuelAssetBank.levelStarDataUrl}" alt="★" class="w-5 h-5 md:w-6 md:h-6 inline-block drop-shadow-[0_0_8px_rgba(250,204,21,0.9)]" />`
    ).join("");

    const banner = document.createElement("div");
    banner.className = "md-cutin-banner fixed inset-x-0 z-[50] pointer-events-none py-2.5 px-6 flex flex-col items-center justify-center text-center";
    banner.style.top = "72%";
    banner.innerHTML = `
        <div class="flex items-center gap-1 mb-1">${starsHTML}</div>
        <div class="text-xl md:text-3xl font-black text-white uppercase tracking-wider drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">${headline}</div>
        ${subline ? `<div class="text-xs md:text-sm font-extrabold uppercase tracking-[0.16em] text-yellow-300 mt-0.5">${subline}</div>` : ""}
    `;
    backdrop.appendChild(banner);

    banner.animate([
        { transform: "translate3d(-35%, -50%, 0) scaleY(0.4)", opacity: 0 },
        { transform: "translate3d(0%, -50%, 0) scaleY(1)", opacity: 1, offset: 0.2 },
        { transform: "translate3d(0%, -50%, 0) scaleY(1)", opacity: 1, offset: 0.8 },
        { transform: "translate3d(30%, -50%, 0) scaleY(0.5)", opacity: 0 }
    ], { duration: 960, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

    await wait(960);
    slashBar1.remove();
    slashBar2.remove();
    spiritEl.remove();
    heroWrap.remove();
    banner.remove();
}

async function slamCardToDiscard(backdrop, fx, cleanKey, effectiveType, themeColor = "#00f2fe", isHeavyImpact = false, isStaleFn = () => false, startPoint = null) {
    if (isStaleFn()) return;
    const target = getDiscardTargetCenter();
    const startX = (startPoint && Number.isFinite(startPoint.x)) ? startPoint.x : window.innerWidth * 0.5;
    const startY = (startPoint && Number.isFinite(startPoint.y)) ? startPoint.y : window.innerHeight * 0.42;

    const flyer = document.createElement("div");
    flyer.className = "fixed z-[55] pointer-events-none";
    flyer.style.left = "0px";
    flyer.style.top = "0px";
    flyer.innerHTML = makeCardVisualHTML(cleanKey, 160, 230);
    backdrop.appendChild(flyer);

    await flyer.animate([
        { transform: `translate3d(${startX - 80}px, ${startY - 115}px, 0) scale(1.06) rotate(-6deg)`, opacity: 1 },
        { transform: `translate3d(${target.x - 80}px, ${target.y - 145}px, 0) scale(1.32) rotate(4deg)`, opacity: 1, offset: 0.42 },
        { transform: `translate3d(${target.x - 80}px, ${target.y - 115}px, 0) scale(0.76) rotate(0deg)`, opacity: 1 }
    ], { duration: 290, easing: "cubic-bezier(0.55, 0.06, 0.68, 0.19)", fill: "forwards" }).finished;

    flyer.remove();
    if (isStaleFn()) return;

    if (typeof SoundFX !== "undefined" && typeof SoundFX.ygoSlamImpact === "function") {
        SoundFX.ygoSlamImpact();
    }
    if (isHeavyImpact) {
        triggerScreenExplosionEffect();
    }

    triggerGroundCraterAndAura(effectiveType, themeColor);
    fx.shatterStoneChunks(target.x, target.y, isHeavyImpact ? 30 : 18, themeColor);
    fx.shockwave(target.x, target.y, isHeavyImpact ? 980 : 620, themeColor, isHeavyImpact ? 22 : 14, isHeavyImpact);
    fx.burst(target.x, target.y, isHeavyImpact ? 88 : 48, ["cyan", "gold", "white"], isHeavyImpact ? 1.25 : 0.9, 0.22);

    const discardSlot = document.getElementById("discard-slot");
    if (discardSlot) {
        discardSlot.classList.remove("discard-anim");
        void discardSlot.offsetWidth;
        discardSlot.classList.add("discard-anim");
    }

    await wait(340);
}

// ==================== 6. ENGINE VFX ĐỘC BẢN TỪNG LÁ BÀI (BESPOKE STORYBOARDS + GENERATED ASSETS) ====================
async function playCardUniqueFX(fxData) {
    const myRunId = ++activeFxRunId;
    if (activeCleanupFn) {
        activeCleanupFn();
        activeCleanupFn = null;
    }

    MasterDuelAssetBank.init();
    triggerSpaceWarpDistortion();

    const { actionType, cardKey, actorId, targetId } = fxData || {};
    const effectiveType = actionType || cardKey || "DEFUSE";
    const rawCardKey = cardKey || effectiveType;
    const cleanCardKey = rawCardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : rawCardKey;
    const c = CARD_INFO[cleanCardKey] || CARD_INFO.DEFUSE;
    const actor = getPlayerById(actorId) || { id: 0, name: "Người chơi", avatar: "😼" };
    const target = (targetId !== null && targetId !== undefined) ? getPlayerById(targetId) : null;

    // Theme color selection tailored to each card
    let themeColor = "#00f2fe";
    let secondaryColor = "#38bdf8";
    if (["ATTACK", "TARGET_ATTACK", "SLAP_1X", "TRIPLE_SLAP", "BOMB", "NUKE", "CATOMIC_BOMB", "DEVILCAT", "RAISING_HECK", "NOPE", "TRAP_BOMB", "TIMEBOMB_KITTEN", "ANTI_SHUFFLE_ROLLCALL"].includes(effectiveType)) {
        themeColor = "#ef4444"; secondaryColor = "#fde047";
    } else if (["ATTACK_DEAD", "ZOMBIE_KITTEN", "TIMEBOMB_DEFUSE"].includes(effectiveType)) {
        themeColor = "#10b981"; secondaryColor = "#a855f7";
    } else if (["SEE", "SEE_1X", "SEE_5X", "CREEPY_PEEKY", "SEARCH", "ALTER_2X_NOW", "ALTER_3X", "ALTER_5X", "REVEAL_FUTURE", "SHARE_FUTURE", "CURSE_CAT_BUTT", "ANNOY", "FIVE_OF_A_KIND", "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "AMATEUR_ARCHAEOLOGY"].includes(effectiveType)) {
        themeColor = "#a855f7"; secondaryColor = "#00f2fe";
    } else if (["GODCAT", "TOWER_OF_POWER", "SHUFFLE", "FLIP_FLOP", "DIG_DEEPER", "ARMAGEDDON", "COIN_TOSS", "ANTI_SHUFFLE_NOW"].includes(effectiveType)) {
        themeColor = "#fde047"; secondaryColor = "#f97316";
    } else if (["BARKING_KITTEN"].includes(effectiveType)) {
        themeColor = "#ec4899"; secondaryColor = "#fde047";
    } else if (["PAIR", "THREE_OF_A_KIND", "FAVOR", "STEAL_A_CARD", "DISCARD_FORCE", "CHARITY_CASE", "ILL_TAKE_THAT", "GARBAGE_COLLECTION", "POTLUCK", "GRAVE_ROBBER", "FEED_DEAD"].includes(effectiveType)) {
        themeColor = "#10b981"; secondaryColor = "#fde047";
    }

    const stage = document.getElementById("fx-stage");
    stage.innerHTML = "";

    if (!vfxEnabled) {
        const Wmin = window.innerWidth;
        const Hmin = window.innerHeight;
        const minW = Wmin < 640 ? 118 : 164;
        const minH = Math.round(minW * 1.44);
        const cxMin = Wmin / 2;
        const cyMin = Hmin / 2;
        const cardWrap = document.createElement("div");
        cardWrap.className = "fixed z-[65] pointer-events-none";
        cardWrap.style.left = "0px";
        cardWrap.style.top = "0px";
        cardWrap.innerHTML = makeCardVisualHTML(cleanCardKey, minW, minH);
        stage.appendChild(cardWrap);

        activeCleanupFn = () => {
            stage.innerHTML = "";
        };
        const isStaleMin = () => myRunId !== activeFxRunId;
        if (typeof SoundFX !== "undefined" && typeof SoundFX.cardSnap === "function") {
            SoundFX.cardSnap();
        }
        try {
            const startX = cxMin - minW / 2;
            const startY = cyMin - minH / 2;
            await cardWrap.animate([
                { transform: `translate3d(${startX}px, ${startY + 24}px, 0) scale(0.68)`, opacity: 0 },
                { transform: `translate3d(${startX}px, ${startY}px, 0) scale(1.04)`, opacity: 1 }
            ], { duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;

            if (isStaleMin()) return;
            await wait(180);
            if (isStaleMin()) return;

            const target = getDiscardTargetCenter();
            const endX = target.x - minW / 2;
            const endY = target.y - minH / 2;
            await cardWrap.animate([
                { transform: `translate3d(${startX}px, ${startY}px, 0) scale(1.04)`, opacity: 1 },
                { transform: `translate3d(${endX}px, ${endY}px, 0) scale(0.76)`, opacity: 0.95 }
            ], { duration: 220, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }).finished;

            if (!isStaleMin()) {
                const discardSlot = document.getElementById("discard-slot");
                if (discardSlot) {
                    discardSlot.classList.remove("discard-anim");
                    void discardSlot.offsetWidth;
                    discardSlot.classList.add("discard-anim");
                }
            }
        } finally {
            if (!isStaleMin()) {
                stage.innerHTML = "";
                activeCleanupFn = null;
            }
        }
        return;
    }

    // Bright Ambient Bloom backdrop — preserves full visibility of the Royal Casino table underneath!
    const backdrop = document.createElement("div");
    backdrop.className = "fixed inset-0 flex items-center justify-center pointer-events-none overflow-hidden";
    backdrop.style.background = `radial-gradient(circle at 50% 48%, ${themeColor}24 0%, ${secondaryColor}12 44%, transparent 78%)`;
    stage.appendChild(backdrop);

    const fx = new StoryboardCanvasEngine(backdrop);

    // 1. Caster Aura + Right Card HUD + On-Stage Active Card Visible Throughout Entire Animation
    applyCasterAura(actorId, effectiveType);
    showMasterDuelCardHUD(cleanCardKey, effectiveType, actor);

    const W = window.innerWidth;
    const H = window.innerHeight;
    const cx = W / 2;
    const cy = H / 2;

    const activeCardW = W < 768 ? 114 : 152;
    const activeCardH = Math.round(activeCardW * 1.44);
    const activeCardLeft = W >= 1024
        ? Math.min(W - 280 - activeCardW, Math.round(cx + Math.max(135, W * 0.14)))
        : Math.min(W - activeCardW - 14, Math.round(cx + Math.min(220, Math.max(105, W * 0.20))));
    const activeCardTop = Math.max(118, Math.round(H * 0.25));

    const activeCardEl = document.createElement("div");
    activeCardEl.className = "fixed z-[62] pointer-events-none flex flex-col items-center";
    activeCardEl.style.left = `${activeCardLeft}px`;
    activeCardEl.style.top = `${activeCardTop}px`;
    activeCardEl.innerHTML = `
        <div class="rounded-2xl" style="box-shadow: 0 0 30px ${themeColor}cc, 0 18px 42px rgba(0,0,0,0.92);">
            ${makeCardVisualHTML(cleanCardKey, activeCardW, activeCardH)}
        </div>
        <div class="md-stage-active-card-tag">
            <div class="text-[10px] md:text-[11px] font-black text-amber-200 truncate">${actor.avatar || "😼"} ${actor.name || "Người chơi"}</div>
        </div>
    `;
    backdrop.appendChild(activeCardEl);
    activeCardEl.animate([
        { transform: "translate3d(24px, -18px, 0) scale(0.35) rotate(-10deg)", opacity: 0 },
        { transform: "translate3d(0px, 0px, 0) scale(1.07) rotate(2deg)", opacity: 1, offset: 0.65 },
        { transform: "translate3d(0px, 0px, 0) scale(1) rotate(0deg)", opacity: 1 }
    ], { duration: 240, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

    activeCleanupFn = () => {
        fx.destroy();
        stage.innerHTML = "";
        clearCasterAura();
        hideMasterDuelCardHUD();
    };
    const isStale = () => myRunId !== activeFxRunId;

    let completedNaturally = false;

    try {
        let slamColor = themeColor;
        let slamHeavy = false;

        // ==================== PHASE 1: BESPOKE MULTI-LAYER HDR VECTOR VFX ====================

        // 1. ATTACK / TARGET_ATTACK / SLAP_1X / TRIPLE_SLAP: TACTICAL LOCK BRACKETS + CRESCENT VECTOR SLASHES!
        if (["ATTACK", "TARGET_ATTACK", "SLAP_1X", "TRIPLE_SLAP"].includes(effectiveType)) {
            const victim = target || actor;

            const vBox = document.createElement("div");
            vBox.className = "fixed z-[35] w-[240px] h-[280px] rounded-3xl bg-gradient-to-b from-stone-800 via-stone-900 to-black border-4 border-red-500 flex flex-col items-center justify-center p-5 shadow-[0_0_75px_rgba(239,68,68,0.78)]";
            vBox.style.left = `${cx - 120}px`;
            vBox.style.top = `${cy - 140}px`;
            vBox.innerHTML = `
                <div class="text-8xl mb-3 relative z-10">${victim.avatar}</div>
                <div class="text-2xl font-black text-white relative z-10 truncate max-w-full">${victim.name}</div>
                <div class="text-xs font-black text-red-400 mt-1 uppercase tracking-widest relative z-10">🎯 TARGET LOCKED</div>
            `;
            backdrop.appendChild(vBox);

            // Tactical corner crosshair reticle (NO magic circle)
            const reticle = VectorVFXFactory.mount(backdrop, VectorVFXFactory.tacticalCrosshairSVG("#ef4444"), {
                left: "50%", top: "50%", width: "360px", height: "360px",
                transform: "translate(-50%, -50%)", zIndex: "36", opacity: "0.9"
            });
            reticle.animate([
                { transform: "translate(-50%, -50%) scale(1.45) rotate(12deg)", opacity: 0 },
                { transform: "translate(-50%, -50%) scale(1) rotate(0deg)", opacity: 0.92 }
            ], { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });

            const angles = [-26, 32, -58, 52, -12, 68, -40];
            const scarSprites = [];

            for (let i = 0; i < 7; i++) {
                if (isStale()) return;
                if (typeof SoundFX !== "undefined") SoundFX.laserSlash(i % 3);

                const slashEl = VectorVFXFactory.mount(
                    backdrop,
                    VectorVFXFactory.crescentSlashSVG(i % 2 === 0 ? "#ef4444" : "#f97316", "#fde047"),
                    { left: "50%", top: "50%", width: "min(860px, 98vw)", height: "180px", zIndex: "45" }
                );
                scarSprites.push({ el: slashEl, ang: angles[i] });

                slashEl.animate([
                    { transform: `translate(-50%, -50%) rotate(${angles[i]}deg) scaleX(0.25) scaleY(0.55)`, opacity: 1 },
                    { transform: `translate(-50%, -50%) rotate(${angles[i]}deg) scaleX(1.08) scaleY(1)`, opacity: 0.92 }
                ], { duration: 110, fill: "forwards" });

                const rad = (angles[i] * Math.PI) / 180;
                fx.addRibbonSlash(cx, cy, rad, 120 + i * 20, i % 2 === 0 ? "#ef4444" : "#fde047");
                fx.burst(cx + (Math.random() - 0.5) * 110, cy + (Math.random() - 0.5) * 110, 18, ["red", "gold", "white"], 0.75);
                vBox.animate([
                    { transform: "translate3d(0,0,0)" },
                    { transform: `translate3d(${(i % 2 === 0 ? 15 : -15)}px, ${(i % 2 === 0 ? -9 : 9)}px, 0)` },
                    { transform: "translate3d(0,0,0)" }
                ], { duration: 90 });

                await wait(100);
            }

            // Tension Pause (0.48s)
            scarSprites.forEach(({ el, ang }) => {
                el.animate([
                    { transform: `translate(-50%, -50%) rotate(${ang}deg) scale(1.06)`, filter: "brightness(1)" },
                    { transform: `translate(-50%, -50%) rotate(${ang}deg) scale(1.18)`, filter: "brightness(1.45)" }
                ], { duration: 480, easing: "ease-in", fill: "forwards" });
            });
            vBox.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }], { duration: 480, fill: "forwards" });
            await wait(500);
            if (isStale()) return;

            scarSprites.forEach(({ el }) => el.remove());
            reticle.remove();
            vBox.remove();

            if (typeof SoundFX !== "undefined") SoundFX.nukeExplosion();
            triggerScreenExplosionEffect();
            fx.triggerImpactFlash(backdrop, "rgba(254, 226, 226, 0.42)", 130);

            spawnTargetSplitEffect(backdrop, fx, victim, cx, cy, "quad");

            const bigSlashA = VectorVFXFactory.mount(backdrop, VectorVFXFactory.crescentSlashSVG("#ef4444", "#fde047"), {
                left: "50%", top: "50%", width: "min(960px, 105vw)", height: "210px", zIndex: "48"
            });
            const bigSlashB = VectorVFXFactory.mount(backdrop, VectorVFXFactory.crescentSlashSVG("#fde047", "#ef4444"), {
                left: "50%", top: "50%", width: "min(960px, 105vw)", height: "210px", zIndex: "48"
            });
            bigSlashA.animate([
                { transform: "translate(-50%, -50%) rotate(-32deg) scale(0.5)", opacity: 1 },
                { transform: "translate(-50%, -50%) rotate(-24deg) scale(1.16)", opacity: 0 }
            ], { duration: 640, fill: "forwards" });
            bigSlashB.animate([
                { transform: "translate(-50%, -50%) rotate(32deg) scale(0.5)", opacity: 1 },
                { transform: "translate(-50%, -50%) rotate(24deg) scale(1.16)", opacity: 0 }
            ], { duration: 640, fill: "forwards" });

            fx.addVolumetricBeams(cx, cy, 16, "#ef4444", Math.max(W, H) * 0.72, 0.85);
            fx.shockwave(cx, cy, 1520, "#ef4444", 24, true);
            fx.shockwave(cx, cy, 1020, "#fde047", 16, true);
            fx.shatterGlass(cx, cy, 52, ["#ef4444", "#fde047", "#ffffff"]);
            fx.burst(cx, cy, 155, ["red", "orange", "gold", "white"], 1.6);
            for (let k = 0; k < 6; k++) {
                const a = (k * Math.PI) / 3;
                fx.lightning(cx, cy, cx + Math.cos(a) * 760, cy + Math.sin(a) * 480, "#ef4444");
            }
            const turnsLabel = (typeof G !== "undefined" && G.turnsToTake) ? G.turnsToTake : 2;
            const slapBadgeText = effectiveType === "SLAP_1X"
                ? `👋 TÁT! ${victim.name.toUpperCase()} GÁNH ${turnsLabel} LƯỢT!`
                : (effectiveType === "TRIPLE_SLAP"
                    ? `👋🔥 TAM TÁT 3X! ${victim.name.toUpperCase()} GÁNH ${turnsLabel} LƯỢT!`
                    : `⚡ TRẢM! ${victim.name.toUpperCase()} GÁNH ${turnsLabel} LƯỢT!`);
            spawnBalatroBadge(backdrop, cx, cy - 185, slapBadgeText, "#dc2626");
            setTimeout(() => { bigSlashA.remove(); bigSlashB.remove(); }, 640);
            slamColor = themeColor;
            slamHeavy = true;
        }

        // 2. PERSONAL_ATTACK (TỰ TẤN CÔNG 3X): GƯƠNG PHA LÊ PHẢN CHIẾU 3 TIA SÉT DỘI NGƯỢC VÀO CHÍNH NGƯỜI ĐÁNH
        else if (effectiveType === "PERSONAL_ATTACK") {
            const leftCardX = cx - Math.min(250, W * 0.22);
            const mirrorX = cx + Math.min(180, W * 0.17);

            const heroCard = document.createElement("div");
            heroCard.className = "fixed z-40";
            heroCard.style.left = `${leftCardX - 85}px`;
            heroCard.style.top = `${cy - 122}px`;
            heroCard.innerHTML = makeCardVisualHTML("PERSONAL_ATTACK", 170, 244);
            backdrop.appendChild(heroCard);

            const mirror = document.createElement("div");
            mirror.className = "fixed z-40 w-[220px] h-[275px] rounded-full bg-gradient-to-br from-cyan-300/40 via-slate-100/30 to-indigo-950/80 border-8 border-amber-400 flex flex-col items-center justify-center shadow-[0_0_70px_#38bdf8]";
            mirror.style.left = `${mirrorX - 110}px`;
            mirror.style.top = `${cy - 137}px`;
            mirror.innerHTML = `
                <div class="text-7xl">${actor.avatar}</div>
                <div class="text-sm font-black text-cyan-200 mt-2 uppercase tracking-widest">GƯƠNG PHẢN CHIẾU</div>
            `;
            backdrop.appendChild(mirror);

            for (let i = 0; i < 3; i++) {
                await wait(300);
                if (isStale()) return;
                if (typeof SoundFX !== "undefined") SoundFX.laserSlash(i);
                fx.lightning(leftCardX + 70, cy, mirrorX, cy, "#38bdf8");
                fx.lightning(mirrorX, cy, leftCardX, cy + (i - 1) * 50, "#fde047");
                fx.shockwave(mirrorX, cy, 520, "#38bdf8", 12, true);
                fx.shockwave(leftCardX, cy, 620, "#f59e0b", 14, true);
                fx.burst(leftCardX, cy, 48, ["gold", "orange", "cyan", "white"], 1.1);
                mirror.animate([{ transform: "scale(1.14)" }, { transform: "scale(1)" }], { duration: 220 });
                heroCard.animate([
                    { transform: "translate3d(-10px, 0, 0) rotate(-6deg)" },
                    { transform: "translate3d(10px, 0, 0) rotate(6deg)" },
                    { transform: "translate3d(0, 0, 0)" }
                ], { duration: 240 });
                spawnBalatroBadge(backdrop, leftCardX, cy - 175, `🤳 PHẢN ĐÒN LƯỢT #${i + 1}!`, "#d97706", 750);
            }
            await wait(240);
            heroCard.remove();
            mirror.remove();
            slamColor = "#f59e0b";
            slamHeavy = true;
        }

        // 3. ATTACK_DEAD (CÕI ÂM TRẢM): SƯƠNG MÙ LINH HỒN + LƯỠI LIỀM VECTOR TỬ THẦN CHÉM ĐÔI MỤC TIÊU!
        else if (effectiveType === "ATTACK_DEAD") {
            const victim = target || actor;
            if (typeof SoundFX !== "undefined" && typeof SoundFX.spectralSoulSwarm === "function") {
                SoundFX.spectralSoulSwarm();
            }

            fx.customDraw = (ctx) => {
                const g = ctx.createLinearGradient(0, H, 0, cy * 0.7);
                g.addColorStop(0, "rgba(16, 185, 129, 0.36)");
                g.addColorStop(0.5, "rgba(139, 92, 246, 0.18)");
                g.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = g;
                ctx.fillRect(0, cy * 0.7, W, H - cy * 0.7);
            };

            const vBox = document.createElement("div");
            vBox.className = "fixed z-[35] w-[240px] h-[280px] rounded-3xl bg-stone-950 border-4 border-emerald-400 flex flex-col items-center justify-center p-4 shadow-[0_0_75px_#10b981]";
            vBox.style.left = `${cx - 120}px`;
            vBox.style.top = `${cy - 140}px`;
            vBox.innerHTML = `<div class="text-8xl mb-2">${victim.avatar}</div><div class="text-2xl font-black text-white truncate max-w-full">${victim.name}</div><div class="text-xs font-black text-emerald-300 mt-1">👻 MỤC TIÊU CÕI ÂM</div>`;
            backdrop.appendChild(vBox);

            for (let w = 0; w < 6; w++) {
                const soul = document.createElement("div");
                soul.className = "fixed z-40 w-16 h-16 rounded-full bg-gradient-to-br from-emerald-300 via-teal-500 to-purple-900 border-2 border-white shadow-[0_0_32px_#10b981] flex items-center justify-center text-3xl";
                soul.style.left = "0px";
                soul.style.top = "0px";
                soul.innerHTML = "👻";
                backdrop.appendChild(soul);
                const sx = cx - 420 + w * 145;
                soul.animate([
                    { transform: `translate3d(${sx}px, ${H + 50}px, 0) scale(0.4)`, opacity: 0 },
                    { transform: `translate3d(${cx + (w - 2.5) * 55}px, ${cy + 20}px, 0) scale(1.2)`, opacity: 0.95, offset: 0.55 },
                    { transform: `translate3d(${cx - 32}px, ${cy - 32}px, 0) scale(0.4)`, opacity: 0 }
                ], { duration: 850, delay: w * 70, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
                setTimeout(() => soul.remove(), 1300);
            }

            await wait(740);
            if (isStale()) return;

            const scytheEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.grimScytheSVG(), {
                left: "50%", top: "48%", width: "min(680px, 88vw)", height: "min(680px, 88vw)", zIndex: "49"
            });
            scytheEl.animate([
                { transform: "translate(-50%, -62%) rotate(-52deg) scale(0.65)", opacity: 0.95 },
                { transform: "translate(-50%, -50%) rotate(16deg) scale(1.14)", opacity: 1, offset: 0.38 },
                { transform: "translate(-50%, -48%) rotate(28deg) scale(1.22)", opacity: 0 }
            ], { duration: 900, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

            await wait(240);
            if (isStale()) return;
            vBox.remove();
            if (typeof SoundFX !== "undefined") SoundFX.nukeExplosion();
            triggerScreenExplosionEffect();
            fx.triggerImpactFlash(backdrop, "rgba(16, 185, 129, 0.45)", 140);

            spawnTargetSplitEffect(backdrop, fx, victim, cx, cy, "bisect");

            fx.shockwave(cx, cy, 1480, "#10b981", 22, true);
            fx.shockwave(cx, cy, 1020, "#a855f7", 16, true);
            fx.shatterGlass(cx, cy, 42, ["#10b981", "#a855f7", "#ffffff"]);
            fx.burst(cx, cy, 150, ["green", "purple", "violet", "white"], 1.55);
            const deadTurns = (typeof G !== "undefined" && G.turnsToTake) ? G.turnsToTake : 3;
            spawnBalatroBadge(backdrop, cx, cy - 190, `👻 CÕI ÂM TRẢM! PHẠT ${deadTurns} LƯỢT!`, "#047857");
            setTimeout(() => scytheEl.remove(), 660);
            fx.customDraw = null;
            slamColor = "#10b981";
            slamHeavy = true;
        }

        // 4. CATOMIC_BOMB & ANTI_SHUFFLE_ROLLCALL: CẢNH BÁO RADAR + TÊN LỬA HẠT NHÂN RƠI -> ĐƯA MÈO NỔ LÊN ĐỈNH!
        else if (effectiveType === "CATOMIC_BOMB" || effectiveType === "ANTI_SHUFFLE_ROLLCALL") {
            if (typeof SoundFX !== "undefined" && typeof SoundFX.nuclearSiren === "function") {
                SoundFX.nuclearSiren();
            }

            const siren = document.createElement("div");
            siren.className = "fixed inset-0 bg-red-600/20 animate-pulse z-20 pointer-events-none";
            backdrop.appendChild(siren);

            // Canvas vector radiation hazard reticle (NO magic circle!)
            fx.customDraw = (ctx, t) => {
                ctx.save();
                ctx.translate(cx, cy + 25);
                ctx.rotate(t * 2.1);
                for (let k = 0; k < 3; k++) {
                    const a0 = (k * Math.PI * 2) / 3;
                    ctx.fillStyle = "rgba(250, 204, 21, 0.36)";
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.arc(0, 0, 175, a0, a0 + 0.88);
                    ctx.closePath();
                    ctx.fill();
                }
                fx.drawHDRStroke(ctx, (c2) => c2.arc(0, 0, 185, 0, Math.PI * 2), "#ef4444", 3.5, 0.8);
                ctx.restore();
            };

            const warhead = VectorVFXFactory.mount(backdrop, VectorVFXFactory.nuclearWarheadSVG(), {
                left: "50%", top: "0px", width: "136px", height: "272px", zIndex: "46"
            });

            await warhead.animate([
                { transform: "translate(-50%, -320px) scale(0.75) rotate(-14deg)" },
                { transform: `translate(-50%, ${cy - 155}px) scale(1.22) rotate(-8deg)` }
            ], { duration: 880, easing: "cubic-bezier(0.55, 0.055, 0.675, 0.19)", fill: "forwards" }).finished;

            if (isStale()) return;
            warhead.remove();
            fx.customDraw = null;
            siren.remove();

            if (typeof SoundFX !== "undefined") {
                if (typeof SoundFX.nuclearWhiteoutRing === "function") SoundFX.nuclearWhiteoutRing();
                SoundFX.nukeExplosion();
            }
            triggerScreenExplosionEffect();
            // Warm amber-gold blast flash instead of blinding full whiteout
            fx.triggerImpactFlash(backdrop, "rgba(255, 224, 150, 0.54)", 240);

            const infernoEdge = document.createElement("div");
            infernoEdge.className = "vfx-full-inferno-overlay";
            backdrop.appendChild(infernoEdge);

            const mushroomEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.mushroomCloudSVG(), {
                left: "50%", top: "48%", width: "min(680px, 92vw)", height: "min(680px, 92vw)", zIndex: "39"
            });
            mushroomEl.animate([
                { transform: "translate(-50%, -38%) scale(0.32)", opacity: 0.95 },
                { transform: "translate(-50%, -50%) scale(1.06)", opacity: 1, offset: 0.25 },
                { transform: "translate(-50%, -52%) scale(1.16)", opacity: 0.94, offset: 0.78 },
                { transform: "translate(-50%, -55%) scale(1.24)", opacity: 0 }
            ], { duration: 2500, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

            fx.addVolumetricBeams(cx, cy, 20, "#ff2e63", Math.max(W, H) * 0.85, 1.4);
            fx.shockwave(cx, cy, Math.max(W, H) * 0.92, "#ef4444", 28, true);
            fx.shockwave(cx, cy, Math.max(W, H) * 0.68, "#fde047", 20, true);
            fx.burst(cx, cy, 180, ["red", "orange", "gold", "white"], 1.75);
            fx.shatterBurningDebris(cx, cy, 48, 2500);

            setTimeout(() => {
                if (isStale()) return;
                triggerScreenExplosionEffect();
                fx.shockwave(cx, cy, Math.max(W, H) * 0.78, "#f97316", 18, true);
                fx.burst(cx, cy, 90, ["orange", "gold", "red", "white"], 1.4);
            }, 680);

            const bombRow = document.createElement("div");
            bombRow.className = "fixed z-50 flex gap-4";
            bombRow.style.top = `${cy + 45}px`;
            backdrop.appendChild(bombRow);
            for (let b = 0; b < 3; b++) {
                const bCard = document.createElement("div");
                bCard.innerHTML = makeCardVisualHTML("BOMB", 128, 182);
                bombRow.appendChild(bCard);
                bCard.animate([
                    { transform: "translate3d(0, 180px, 0) scale(0.4)", opacity: 0 },
                    { transform: "translate3d(0, 0px, 0) scale(1.06)", opacity: 1 }
                ], { duration: 720, delay: 380 + b * 150, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
            }

            const atomicMsg = effectiveType === "ANTI_SHUFFLE_ROLLCALL"
                ? "📣🚫 ĐIỂM DANH MÈO NỔ: BOM LÊN ĐỈNH & CẤM XÀO BÀI!"
                : "☢️ BOM NGUYÊN TỬ: TOÀN BỘ MÈO NỔ TRỒI LÊN ĐỈNH!";
            spawnBalatroBadge(backdrop, cx, cy - 200, atomicMsg, "#dc2626", 1500);
            await wait(1150);
            bombRow.remove();
            mushroomEl.remove();
            infernoEdge.remove();
            slamColor = "#ef4444";
            slamHeavy = true;
        }

        // 5. BOMB / NUKE / IMPLODING_BOMB / DEVILCAT / TRAP_BOMB / TIMEBOMB_KITTEN: NỔ CẦU PLASMA VECTOR!
        else if (["BOMB", "NUKE", "IMPLODING_BOMB", "IMPLODING_BOMB_FACEUP", "DEVILCAT", "TRAP_BOMB", "TIMEBOMB_KITTEN"].includes(effectiveType)) {
            const isImplosion = effectiveType.includes("IMPLODING");
            if (isImplosion) {
                if (typeof SoundFX !== "undefined") SoundFX.crystalChime();
                // Inward gravitational implosion phase
                fx.customDraw = (ctx, t) => {
                    const r = Math.max(18, 220 - t * 440);
                    fx.drawHDRStroke(ctx, (c2) => c2.arc(cx, cy, r, 0, Math.PI * 2), "#a855f7", 4, 0.9);
                    fx.drawHDRStroke(ctx, (c2) => c2.arc(cx, cy, r * 0.55, 0, Math.PI * 2), "#38bdf8", 2.5, 0.85);
                };
                await wait(440);
                if (isStale()) return;
                fx.customDraw = null;
            }

            if (typeof SoundFX !== "undefined") SoundFX.nukeExplosion();
            triggerScreenExplosionEffect();
            fx.triggerImpactFlash(backdrop, isImplosion ? "rgba(216, 180, 254, 0.45)" : "rgba(255, 215, 160, 0.48)", 200);

            const infernoEdge = document.createElement("div");
            infernoEdge.className = "vfx-full-inferno-overlay";
            backdrop.appendChild(infernoEdge);

            const blastEl = VectorVFXFactory.mount(
                backdrop,
                VectorVFXFactory.plasmaFireballSVG(themeColor, secondaryColor, isImplosion),
                { left: "50%", top: "50%", width: "min(640px, 90vw)", height: "min(640px, 90vw)", zIndex: "39" }
            );
            blastEl.animate([
                { transform: "translate(-50%, -46%) scale(0.25) rotate(0deg)", opacity: 1 },
                { transform: "translate(-50%, -50%) scale(1.12) rotate(35deg)", opacity: 1, offset: 0.3 },
                { transform: "translate(-50%, -52%) scale(1.22) rotate(75deg)", opacity: 0 }
            ], { duration: 2050, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });

            fx.addVolumetricBeams(cx, cy, 18, themeColor, Math.max(W, H) * 0.78, 1.3);
            fx.shockwave(cx, cy, Math.max(W, H) * 0.85, themeColor, 24, true);
            fx.shockwave(cx, cy, Math.max(W, H) * 0.6, secondaryColor, 18, true);
            fx.burst(cx, cy, 165, ["red", "orange", "gold", "white"], 1.65);
            fx.shatterBurningDebris(cx, cy, 42, 2500);

            spawnBalatroBadge(backdrop, cx, cy - 185, `💥 ${c.vnName.toUpperCase()} BÙNG NỔ DỮ DỘI!`, "#dc2626", 1350);
            await wait(950);
            blastEl.remove();
            infernoEdge.remove();
            slamColor = themeColor;
            slamHeavy = true;
        }

        // 6. ARMAGEDDON (NGÀY TẬN THẾ): MÀN HÌNH XÉ ĐÔI -> GODCAT VS DEVILCAT VA CHẠM BÙNG NỔ TORUS + 2.5s MẢNH CHÁY!
        else if (effectiveType === "ARMAGEDDON") {
            fx.customDraw = (ctx, t) => {
                const gLeft = ctx.createLinearGradient(0, 0, cx, H);
                gLeft.addColorStop(0, "rgba(250, 204, 21, 0.38)");
                gLeft.addColorStop(1, "rgba(250, 204, 21, 0.04)");
                ctx.fillStyle = gLeft;
                ctx.fillRect(0, 0, cx, H);

                const gRight = ctx.createLinearGradient(W, 0, cx, H);
                gRight.addColorStop(0, "rgba(220, 38, 38, 0.42)");
                gRight.addColorStop(1, "rgba(220, 38, 38, 0.04)");
                ctx.fillStyle = gRight;
                ctx.fillRect(cx, 0, cx, H);

                fx.drawHDRStroke(ctx, (c2) => {
                    c2.moveTo(cx + Math.sin(t * 25) * 6, 0);
                    c2.lineTo(cx - Math.cos(t * 32) * 8, cy);
                    c2.lineTo(cx + Math.sin(t * 28) * 6, H);
                }, "#fde047", 4, 0.9);
            };

            const godEl = document.createElement("div");
            godEl.className = "fixed z-[45]";
            godEl.style.left = `${cx - 310}px`;
            godEl.style.top = `${cy - 135}px`;
            godEl.innerHTML = makeCardVisualHTML("GODCAT", 180, 258);
            backdrop.appendChild(godEl);

            const devilEl = document.createElement("div");
            devilEl.className = "fixed z-[45]";
            devilEl.style.left = `${cx + 130}px`;
            devilEl.style.top = `${cy - 135}px`;
            devilEl.innerHTML = makeCardVisualHTML("DEVILCAT", 180, 258);
            backdrop.appendChild(devilEl);

            godEl.animate([
                { transform: "translate3d(-320px, 0, 0) scale(0.75)" },
                { transform: "translate3d(135px, 0, 0) scale(1.16) rotate(8deg)", offset: 0.55 },
                { transform: "translate3d(25px, 0, 0) scale(1)" }
            ], { duration: 1000, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

            devilEl.animate([
                { transform: "translate3d(320px, 0, 0) scale(0.75)" },
                { transform: "translate3d(-135px, 0, 0) scale(1.16) rotate(-8deg)", offset: 0.55 },
                { transform: "translate3d(-25px, 0, 0) scale(1)" }
            ], { duration: 1000, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

            await wait(540);
            if (isStale()) return;

            if (typeof SoundFX !== "undefined") SoundFX.nukeExplosion();
            triggerScreenExplosionEffect();
            fx.triggerImpactFlash(backdrop, "rgba(255, 224, 160, 0.5)", 220);

            const infernoEdge = document.createElement("div");
            infernoEdge.className = "vfx-full-inferno-overlay";
            backdrop.appendChild(infernoEdge);

            const armBlast = VectorVFXFactory.mount(backdrop, VectorVFXFactory.plasmaFireballSVG("#ef4444", "#fde047", false), {
                left: "50%", top: "50%", width: "min(680px, 94vw)", height: "min(680px, 94vw)", zIndex: "40"
            });
            armBlast.animate([
                { transform: "translate(-50%, -44%) scale(0.3)", opacity: 1 },
                { transform: "translate(-50%, -50%) scale(1.14)", opacity: 1, offset: 0.35 },
                { transform: "translate(-50%, -52%) scale(1.22)", opacity: 0 }
            ], { duration: 2100, fill: "forwards" });

            fx.lightning(cx, 0, cx, H, "#fde047");
            fx.addVolumetricBeams(cx, cy, 18, "#fde047", Math.max(W, H) * 0.8, 1.2);
            fx.shockwave(cx, cy, 1580, "#fde047", 24, true);
            fx.shockwave(cx, cy, 1180, "#ef4444", 18, true);
            fx.burst(cx, cy, 160, ["gold", "red", "orange", "white"], 1.65);
            fx.shatterBurningDebris(cx, cy, 42, 2500);

            spawnBalatroBadge(backdrop, cx, cy - 195, "☄️ NGÀY TẬN THẾ: GODCAT VS DEVILCAT BÙNG NỔ!", "#ea580c", 1350);
            await wait(950);
            godEl.remove();
            devilEl.remove();
            armBlast.remove();
            infernoEdge.remove();
            fx.customDraw = null;
            slamColor = "#f97316";
            slamHeavy = true;
        }

        // 7. BARKING_KITTEN (MÈO SỦA): EQUALIZER 48 THANH + HÀM RĂNG CHÓ VECTOR 2 HÀM CẮN CẮP 3 LẦN ĐỒNG BỘ!
        else if (effectiveType === "BARKING_KITTEN") {
            const cCenter = document.createElement("div");
            cCenter.className = "fixed z-[38]";
            cCenter.style.left = `${cx - 86}px`;
            cCenter.style.top = `${cy - 124}px`;
            cCenter.innerHTML = makeCardVisualHTML("BARKING_KITTEN", 172, 248);
            backdrop.appendChild(cCenter);

            fx.customDraw = (ctx, t) => {
                ctx.save();
                ctx.globalCompositeOperation = "lighter";
                fx.drawHDRStroke(ctx, (c2) => {
                    for (let x = 0; x <= W; x += 16) {
                        const y = cy + Math.sin(x * 0.025 + t * 22) * Math.sin(t * 8) * 100;
                        if (x === 0) c2.moveTo(x, y); else c2.lineTo(x, y);
                    }
                }, "#f472b6", 3, 0.85);

                const bars = 48;
                for (let i = 0; i < bars; i++) {
                    const a = (i / bars) * Math.PI * 2 + t * 1.8;
                    const len = 45 + Math.abs(Math.sin(t * 18 + i * 0.65)) * 155;
                    ctx.strokeStyle = i % 2 === 0 ? "#ec4899" : "#fde047";
                    ctx.lineWidth = 6;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(cx + Math.cos(a) * 145, cy + Math.sin(a) * 145);
                    ctx.lineTo(cx + Math.cos(a) * (145 + len), cy + Math.sin(a) * (145 + len));
                    ctx.stroke();
                }
                ctx.restore();
            };

            const jawsEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.dogJawsSVG(), {
                left: "50%", top: "50%", width: "min(620px, 86vw)", height: "min(500px, 72vw)", zIndex: "47"
            });
            const jawUpper = jawsEl.querySelector(".jaw-upper");
            const jawLower = jawsEl.querySelector(".jaw-lower");

            for (let w = 0; w < 3; w++) {
                if (isStale()) return;
                if (typeof SoundFX !== "undefined") {
                    if (typeof SoundFX.sonicBarkWoof === "function") SoundFX.sonicBarkWoof(w);
                    else SoundFX.balatroPop(w * 3 + 3);
                }
                triggerScreenExplosionEffect();
                jawsEl.animate([
                    { transform: "translate(-50%, -50%) scale(0.78)", opacity: 0.85 },
                    { transform: "translate(-50%, -50%) scale(1.14)", opacity: 1, offset: 0.35 },
                    { transform: "translate(-50%, -50%) scale(0.95)", opacity: 0.9 }
                ], { duration: 420, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

                if (jawUpper && jawLower) {
                    jawUpper.animate([
                        { transform: "translateY(-48px)" },
                        { transform: "translateY(14px)", offset: 0.35 },
                        { transform: "translateY(-16px)" }
                    ], { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
                    jawLower.animate([
                        { transform: "translateY(48px)" },
                        { transform: "translateY(-14px)", offset: 0.35 },
                        { transform: "translateY(16px)" }
                    ], { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
                }

                fx.shockwave(cx, cy, 1400, w % 2 === 0 ? "#ec4899" : "#fde047", 20, true);
                fx.burst(cx, cy, 64, ["pink", "gold", "white"], 1.35);
                spawnBalatroBadge(backdrop, cx + (w - 1) * 165, cy - 185, "🐶 WOOF! CẮP!", "#db2777", 750);
                await wait(460);
            }
            jawsEl.remove();
            cCenter.remove();
            fx.customDraw = null;
            slamColor = "#ec4899";
            slamHeavy = true;
        }

        // 8. SHUFFLE (XÀO BÀI): VÒNG CỔ NGỮ ASTROLABE VECTOR + TÁCH 2 TỤ 20 LÁ + RIFFLE + CẦU VỒNG CASINO!
        else if (effectiveType === "SHUFFLE") {
            if (typeof SoundFX !== "undefined") SoundFX.riffleShuffle();

            const ringEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.runicAstrolabeSVG("#fde047", "#38bdf8"), {
                left: "50%", top: "50%", width: "min(620px, 82vw)", height: "min(620px, 82vw)", zIndex: "26"
            });
            ringEl.animate([
                { transform: "translate(-50%, -50%) scale(0.45) rotate(0deg)", opacity: 0 },
                { transform: "translate(-50%, -50%) scale(1) rotate(90deg)", opacity: 0.9, offset: 0.25 },
                { transform: "translate(-50%, -50%) scale(1.06) rotate(240deg)", opacity: 0.85, offset: 0.82 },
                { transform: "translate(-50%, -50%) scale(1.16) rotate(300deg)", opacity: 0 }
            ], { duration: 1900, fill: "forwards" });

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

            await wait(360);
            if (isStale()) return;

            cards.forEach((el, i) => {
                const isLeft = i % 2 === 0;
                const sideX = isLeft ? -260 : 260;
                setTimeout(() => {
                    if (isStale()) return;
                    if (typeof SoundFX !== "undefined" && i % 2 === 0) SoundFX.cardHover(i);
                    el.animate([
                        { transform: `translate3d(${sideX}px, 0, 0) rotate(${isLeft ? -12 : 12}deg)` },
                        { transform: `translate3d(${isLeft ? -42 : 42}px, -55px, 0) rotate(${isLeft ? 18 : -18}deg)`, offset: 0.5 },
                        { transform: `translate3d(0px, ${-i * 1.8}px, 0) rotate(0deg)` }
                    ], { duration: 350, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
                }, i * 35);
            });

            await wait(total * 35 + 300);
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
                ], { duration: 860, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
            });

            await wait(440);
            if (isStale()) return;
            fx.shockwave(cx, cy, 760, "#fde047", 14, true);
            fx.burst(cx, cy, 68, ["gold", "cyan", "white"], 0.95, 0.06);
            await wait(420);
            ringEl.remove();
            cards.forEach(el => el.remove());
            slamColor = "#fde047";
            slamHeavy = false;
        }

        // 9. SEE / SEE_1X / SEE_5X / CREEPY_PEEKY / SEARCH / ALTER_2X_NOW / ALTER_3X / ALTER_5X / REVEAL_FUTURE / SHARE_FUTURE
        else if (["SEE", "SEE_1X", "SEE_5X", "CREEPY_PEEKY", "SEARCH", "ALTER_2X_NOW", "ALTER_3X", "ALTER_5X", "REVEAL_FUTURE", "SHARE_FUTURE"].includes(effectiveType)) {
            if (typeof SoundFX !== "undefined" && typeof SoundFX.crystalChime === "function") {
                SoundFX.crystalChime();
            }

            const isAlter = effectiveType.startsWith("ALTER") || effectiveType === "SHARE_FUTURE" || effectiveType === "SEARCH";
            const isEyeShare = effectiveType === "REVEAL_FUTURE" || effectiveType === "SHARE_FUTURE" || effectiveType === "CREEPY_PEEKY";
            const count = (effectiveType === "SEE_5X" || effectiveType === "ALTER_5X" || effectiveType === "SEARCH") ? 5 : (effectiveType === "SEE_1X" ? 1 : (effectiveType === "ALTER_2X_NOW" ? 2 : (effectiveType === "CREEPY_PEEKY" ? 4 : 3)));

            const circleEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.runicAstrolabeSVG(themeColor, "#00f2fe"), {
                left: "50%", top: "50%", width: "min(680px, 88vw)", height: "min(680px, 88vw)", zIndex: "26"
            });
            circleEl.animate([
                { transform: "translate(-50%, -50%) scale(0.38) rotate(0deg)", opacity: 0 },
                { transform: "translate(-50%, -50%) scale(1.04) rotate(85deg)", opacity: 0.92, offset: 0.25 },
                { transform: "translate(-50%, -50%) scale(1.1) rotate(220deg)", opacity: 0.85, offset: 0.82 },
                { transform: "translate(-50%, -50%) scale(1.22) rotate(280deg)", opacity: 0 }
            ], { duration: 1900, fill: "forwards" });

            const deckEl = document.getElementById("draw-btn");
            const dRect = deckEl ? deckEl.getBoundingClientRect() : null;
            const deckX = dRect ? dRect.left + dRect.width / 2 : cx - 180;
            const deckY = dRect ? dRect.top + dRect.height / 2 : cy;

            const starNodes = Array.from({ length: count }, (_, i) => {
                const spread = (i - (count - 1) / 2);
                return {
                    x: cx + spread * Math.min(148, (W * 0.72) / count),
                    y: cy - 35 + Math.abs(spread) * 26
                };
            });

            fx.customDraw = (ctx, t) => {
                ctx.save();
                ctx.globalCompositeOperation = "lighter";
                fx.drawHDRStroke(ctx, (c2) => {
                    starNodes.forEach((pt, idx) => {
                        if (idx === 0) c2.moveTo(pt.x, pt.y);
                        else c2.lineTo(pt.x, pt.y);
                    });
                }, "#00f2fe", 4, 0.9);

                fx.drawHDRStroke(ctx, (c2) => {
                    c2.moveTo(cx, cy - 35);
                    c2.quadraticCurveTo((cx + deckX) / 2, Math.min(cy, deckY) - 110, deckX, deckY);
                }, themeColor, 3.8, 0.82);

                if (isEyeShare) {
                    fx.drawHDRStroke(ctx, (c2) => {
                        c2.ellipse(cx, cy - 175, 58, 22, 0, 0, Math.PI * 2);
                    }, "#fde047", 3, 0.85);
                }

                starNodes.forEach((pt, idx) => {
                    const pulse = 1 + Math.sin(t * 9 + idx) * 0.2;
                    const sp = SPRITES.cyan_star || SPRITES.white_star;
                    if (sp) ctx.drawImage(sp, pt.x - 30 * pulse, pt.y - 30 * pulse, 60 * pulse, 60 * pulse);
                });
                ctx.restore();
            };

            const cardEls = [];
            starNodes.forEach((pt, i) => {
                const cardEl = document.createElement("div");
                cardEl.className = "fixed z-[45] pointer-events-none";
                cardEl.style.left = `${pt.x - 56}px`;
                cardEl.style.top = `${pt.y - 80}px`;
                const backLabel = effectiveType === "CREEPY_PEEKY" ? "👁️‍🗨️ BÀI ĐỐI THỦ" : `ĐỈNH #${i + 1}`;
                cardEl.innerHTML = i === Math.floor(count / 2)
                    ? makeCardVisualHTML(cleanCardKey, 112, 160)
                    : makeCardBackHTML(112, 160, backLabel);
                backdrop.appendChild(cardEl);
                cardEls.push({ el: cardEl, pt });

                cardEl.animate([
                    { transform: "translate3d(0, 75px, 0) scale(0.4)", opacity: 0 },
                    { transform: "translate3d(0, 0px, 0) scale(1.06)", opacity: 1 }
                ], { duration: 480, delay: i * 90, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
            });

            await wait(760);
            if (isStale()) return;

            if (isAlter && cardEls.length >= 2) {
                const shift = starNodes[starNodes.length - 1].x - starNodes[0].x;
                cardEls[0].el.animate([
                    { transform: "translate3d(0, 0, 0) scale(1.06)" },
                    { transform: `translate3d(${shift * 0.5}px, -75px, 0) scale(1.16) rotate(8deg)`, offset: 0.5 },
                    { transform: `translate3d(${shift}px, 0px, 0) scale(1.06) rotate(0deg)` }
                ], { duration: 660, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

                cardEls[cardEls.length - 1].el.animate([
                    { transform: "translate3d(0, 0, 0) scale(1.06)" },
                    { transform: `translate3d(${-shift * 0.5}px, 75px, 0) scale(1.16) rotate(-8deg)`, offset: 0.5 },
                    { transform: `translate3d(${-shift}px, 0px, 0) scale(1.06) rotate(0deg)` }
                ], { duration: 660, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
                fx.shockwave(cx, cy - 35, 960, "#a855f7", 16, true);
                if (effectiveType === "SEARCH") spawnBalatroBadge(backdrop, cx, cy - 175, "🔎 TÌM KIẾM 5 LÁ ĐẦU!", "#0284c7", 820);
                else if (effectiveType === "ALTER_2X_NOW") spawnBalatroBadge(backdrop, cx, cy - 175, "⏳⚡ SỬA TƯƠNG LAI 2X (NOW)!", "#a21caf", 820);
                await wait(660);
            } else {
                fx.addVolumetricBeams(cx, cy - 35, 14, themeColor, 900, 0.85);
                fx.shockwave(cx, cy - 35, 980, themeColor, 16, true);
                fx.burst(cx, cy - 35, 80, ["purple", "cyan", "gold", "white"], 1.15);
                if (effectiveType === "CREEPY_PEEKY") spawnBalatroBadge(backdrop, cx, cy - 175, "👁️‍🗨️ NHÌN TRỘM BÀI ĐỐI THỦ!", "#d97706", 820);
                else if (effectiveType === "SEE_1X") spawnBalatroBadge(backdrop, cx, cy - 175, "👁️ XEM TƯƠNG LAI 1X!", "#db2777", 820);
                await wait(220);
            }

            if (isStale()) return;
            cardEls.forEach(item => item.el.remove());
            circleEl.remove();
            fx.customDraw = null;
            slamColor = themeColor;
            slamHeavy = false;
        }

        // 10. CLAIRVOYANCE (THẤU THỊ RADAR): THUẦN RADAR SONAR VECTOR 3 VÒNG + CHỮ THẬP + TIA QUÉT (KHÔNG VÒNG MA PHÁP!)
        else if (effectiveType === "CLAIRVOYANCE") {
            const deckEl = document.getElementById("draw-btn");
            const dRect = deckEl ? deckEl.getBoundingClientRect() : null;
            const tx = dRect ? dRect.left + dRect.width / 2 : cx;
            const ty = dRect ? dRect.top + dRect.height / 2 : cy;

            let scanAng = 0;
            fx.customDraw = (ctx, t) => {
                scanAng = t * 5.4;
                ctx.save();
                ctx.globalCompositeOperation = "lighter";
                [120, 230, 360].forEach((r, idx) => {
                    fx.drawHDRStroke(ctx, (c2) => c2.arc(tx, ty, r, 0, Math.PI * 2), idx % 2 === 0 ? "#00f2fe" : "#d946ef", 2.8, 0.65);
                });
                // Radar crosshairs
                fx.drawHDRStroke(ctx, (c2) => {
                    c2.moveTo(tx - 375, ty); c2.lineTo(tx + 375, ty);
                    c2.moveTo(tx, ty - 375); c2.lineTo(tx, ty + 375);
                }, "#00f2fe", 1.8, 0.48);

                const grad = ctx.createRadialGradient(tx, ty, 8, tx, ty, 360);
                grad.addColorStop(0, "rgba(0, 242, 254, 0.6)");
                grad.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.moveTo(tx, ty);
                ctx.arc(tx, ty, 360, scanAng, scanAng + 0.72);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            };

            for (let p = 0; p < 3; p++) {
                if (isStale()) return;
                if (typeof SoundFX !== "undefined" && typeof SoundFX.sonarPing === "function") {
                    SoundFX.sonarPing(p === 2);
                }
                fx.shockwave(tx, ty, 920, p === 2 ? "#ef4444" : "#00f2fe", 14, true);
                if (p === 2) {
                    fx.burst(tx, ty, 72, ["cyan", "red", "white"], 1.15);
                    spawnBalatroBadge(backdrop, tx, Math.max(95, ty - 145), "📡 ĐÃ KHÓA TỌA ĐỘ MÈO NỔ!", "#db2777", 1050);
                } else {
                    await wait(380);
                }
            }
            fx.customDraw = null;
            slamColor = "#00f2fe";
            slamHeavy = false;
        }

        // 11. DRAW_BOTTOM (RÚT ĐÁY): 6 TẦNG BÀI NHẤC BỔNG + LUỒNG KHÍ CYAN (KHÔNG VÒNG MA PHÁP!)
        else if (effectiveType === "DRAW_BOTTOM") {
            fx.customDraw = (ctx, t) => {
                ctx.save();
                ctx.globalCompositeOperation = "lighter";
                for (let k = -1; k <= 1; k++) {
                    fx.drawHDRStroke(ctx, (c2) => {
                        const y = cy + 46 + k * 14;
                        c2.moveTo(cx - 190, y);
                        c2.quadraticCurveTo(cx, y + Math.sin(t * 14 + k) * 14, cx + 210, y - 10);
                    }, "#00f2fe", 3, 0.72);
                }
                ctx.restore();
            };

            const stackWrap = document.createElement("div");
            stackWrap.className = "fixed inset-0 z-40 flex items-center justify-center pointer-events-none";
            backdrop.appendChild(stackWrap);

            const botCard = document.createElement("div");
            botCard.className = "fixed z-[38] ring-4 ring-cyan-300 rounded-xl shadow-[0_0_45px_#38bdf8]";
            botCard.style.transform = "translate3d(0px, 42px, 0)";
            botCard.innerHTML = makeCardBackHTML(125, 180, "⬇️ LÁ DƯỚI ĐÁY");
            stackWrap.appendChild(botCard);

            for (let i = 0; i < 6; i++) {
                const up = document.createElement("div");
                up.className = "fixed z-[42]";
                up.style.transform = `translate3d(0px, ${24 - i * 11}px, 0)`;
                up.innerHTML = makeCardBackHTML(125, 180, i === 5 ? "CHỒNG BÀI" : "");
                stackWrap.appendChild(up);
                up.animate([
                    { transform: `translate3d(0px, ${24 - i * 11}px, 0)` },
                    { transform: `translate3d(-16px, ${-16 - i * 13}px, 0) rotate(-4deg)`, offset: 0.35 },
                    { transform: `translate3d(0px, ${24 - i * 11}px, 0) rotate(0deg)` }
                ], { duration: 1300, easing: "ease-in-out", fill: "forwards" });
            }

            await wait(290);
            if (isStale()) return;
            if (typeof SoundFX !== "undefined") SoundFX.balatroPop(5);
            fx.shockwave(cx, cy + 45, 720, "#00f2fe", 14, true);
            fx.burst(cx, cy + 45, 55, ["cyan", "white", "gold"], 0.95, 0.05);

            await botCard.animate([
                { transform: "translate3d(0px, 42px, 0) scale(1)" },
                { transform: "translate3d(260px, 28px, 0) rotate(14deg) scale(1.24)", offset: 0.55 },
                { transform: "translate3d(0px, 240px, 0) scale(0.85)" }
            ], { duration: 1100, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;

            stackWrap.remove();
            fx.customDraw = null;
            slamColor = "#00f2fe";
            slamHeavy = false;
        }

        // 12. SWAP_TOP_BOTTOM & FLIP_FLOP: HOÁN ĐỔI ĐỈNH-ĐÁY HOẶC LẬT ĐẢO NGƯỢC TOÀN BỘ CHỒNG BÀI!
        else if (effectiveType === "SWAP_TOP_BOTTOM" || effectiveType === "FLIP_FLOP") {
            const isFlipFlop = (effectiveType === "FLIP_FLOP");
            fx.customDraw = (ctx) => {
                fx.drawHDRStroke(ctx, (c2) => {
                    c2.ellipse(cx, cy, 260, 135, 0, 0, Math.PI * 2);
                }, isFlipFlop ? "#84cc16" : "#fde047", 3.5, 0.72);
            };

            const stackWrap = document.createElement("div");
            stackWrap.className = "fixed inset-0 z-40 flex items-center justify-center pointer-events-none";
            backdrop.appendChild(stackWrap);

            if (isFlipFlop) {
                for (let i = 0; i < 6; i++) {
                    const layer = document.createElement("div");
                    layer.className = "fixed z-[42] rounded-xl";
                    layer.innerHTML = makeCardBackHTML(124, 178, i === 5 ? "🔄 LẬT BÀI" : "");
                    stackWrap.appendChild(layer);
                    const yOff = (i - 2.5) * 14;
                    layer.animate([
                        { transform: `translate3d(0px, ${yOff}px, 0) rotate(0deg) scale(1)` },
                        { transform: `translate3d(0px, ${-yOff * 0.4}px, 0) rotate(90deg) scale(1.16)`, offset: 0.5 },
                        { transform: `translate3d(0px, ${-yOff}px, 0) rotate(180deg) scale(1)` }
                    ], { duration: 1250, delay: i * 45, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
                }
                await wait(620);
                if (isStale()) return;
                if (typeof SoundFX !== "undefined") SoundFX.crystalChime();
                fx.shockwave(cx, cy, 820, "#84cc16", 14, true);
                fx.burst(cx, cy, 65, ["green", "gold", "white"], 1.0, 0.06);
                spawnBalatroBadge(backdrop, cx, cy - 175, "🐟🔄 ĐẢO NGƯỢC TOÀN BỘ CHỒNG BÀI!", "#65a30d", 950);
                await wait(680);
            } else {
                for (let i = 0; i < 4; i++) {
                    const mid = document.createElement("div");
                    mid.className = "fixed z-[38]";
                    mid.style.transform = `translate3d(0px, ${(i - 1.5) * 8}px, 0)`;
                    mid.innerHTML = makeCardBackHTML(120, 172, "GIỮA BỘ BÀI");
                    stackWrap.appendChild(mid);
                }

                const topC = document.createElement("div");
                topC.className = "fixed z-[45] ring-4 ring-yellow-300 rounded-xl shadow-[0_0_40px_#fde047]";
                topC.innerHTML = makeCardBackHTML(125, 180, "⬆️ LÁ ĐỈNH");
                const botC = document.createElement("div");
                botC.className = "fixed z-[45] ring-4 ring-teal-300 rounded-xl shadow-[0_0_40px_#2dd4bf]";
                botC.innerHTML = makeCardBackHTML(125, 180, "⬇️ LÁ ĐÁY");
                stackWrap.appendChild(topC);
                stackWrap.appendChild(botC);

                topC.animate([
                    { transform: "translate3d(0px, -110px, 0)" },
                    { transform: "translate3d(-260px, 0px, 0) rotate(-18deg) scale(1.18)", offset: 0.5 },
                    { transform: "translate3d(0px, 110px, 0) rotate(0deg) scale(1)" }
                ], { duration: 1400, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

                botC.animate([
                    { transform: "translate3d(0px, 110px, 0)" },
                    { transform: "translate3d(260px, 0px, 0) rotate(18deg) scale(1.18)", offset: 0.5 },
                    { transform: "translate3d(0px, -110px, 0) rotate(0deg) scale(1)" }
                ], { duration: 1400, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

                await wait(700);
                if (isStale()) return;
                if (typeof SoundFX !== "undefined") SoundFX.crystalChime();
                fx.shockwave(cx, cy, 800, "#2dd4bf", 14, true);
                fx.burst(cx, cy, 62, ["cyan", "gold", "white"], 1.0, 0.06);
                await wait(720);
            }
            stackWrap.remove();
            fx.customDraw = null;
            slamColor = isFlipFlop ? "#84cc16" : "#2dd4bf";
            slamHeavy = false;
        }

        // 13. RAISING_HECK (TRIỆU HỒI ĐỊA NGỤC): KHE LỬA ĐỊA NGỤC CANVAS + CỘT LỬA VECTOR ĐẨY LÁ ĐÁY LÊN ĐỈNH!
        else if (effectiveType === "RAISING_HECK") {
            fx.customDraw = (ctx, t) => {
                ctx.save();
                const g = ctx.createRadialGradient(cx, cy + 125, 10, cx, cy + 125, 290);
                g.addColorStop(0, "rgba(239, 68, 68, 0.75)");
                g.addColorStop(0.5, "rgba(249, 115, 22, 0.36)");
                g.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.ellipse(cx, cy + 125, 290, 82, 0, 0, Math.PI * 2);
                ctx.fill();

                // Rising vector magma ribbons
                ctx.globalCompositeOperation = "lighter";
                for (let k = -2; k <= 2; k++) {
                    fx.drawHDRStroke(ctx, (c2) => {
                        const sx = cx + k * 42;
                        c2.moveTo(sx, cy + 145);
                        c2.quadraticCurveTo(sx + Math.sin(t * 14 + k) * 28, cy + 20, sx + k * 14, cy - 135);
                    }, k % 2 === 0 ? "#ef4444" : "#f97316", 3.5, 0.78);
                }
                ctx.restore();
            };

            const stackWrap = document.createElement("div");
            stackWrap.className = "fixed inset-0 z-40 flex items-center justify-center pointer-events-none";
            backdrop.appendChild(stackWrap);

            for (let i = 0; i < 4; i++) {
                const mid = document.createElement("div");
                mid.className = "fixed z-[38]";
                mid.style.transform = `translate3d(0px, ${(i - 1.5) * 9}px, 0)`;
                mid.innerHTML = makeCardBackHTML(122, 176, "CHỒNG BÀI");
                stackWrap.appendChild(mid);
            }

            const heckCard = document.createElement("div");
            heckCard.className = "fixed z-[45] ring-4 ring-red-500 rounded-xl shadow-[0_0_55px_#ef4444]";
            heckCard.innerHTML = makeCardBackHTML(128, 184, "🔥 LÁ ĐỊA NGỤC");
            stackWrap.appendChild(heckCard);

            if (typeof SoundFX !== "undefined") SoundFX.ygoSlamImpact();
            fx.burst(cx, cy + 110, 95, ["red", "orange", "gold"], 1.15, -0.24);

            await heckCard.animate([
                { transform: "translate3d(0px, 125px, 0) scale(0.85)" },
                { transform: "translate3d(235px, -65px, 0) scale(1.34) rotate(14deg)", offset: 0.55 },
                { transform: "translate3d(0px, -36px, 0) scale(1.12) rotate(0deg)" }
            ], { duration: 1400, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" }).finished;

            if (isStale()) return;
            fx.shockwave(cx, cy - 36, 800, "#ef4444", 16, true);
            stackWrap.remove();
            fx.customDraw = null;
            slamColor = "#ef4444";
            slamHeavy = true;
        }

        // 14. BURY (CHÔN GIẤU): HỐ ĐEN LỤC GIÁC VECTOR + PHONG ẤN X NHẤN CHÌM LÁ BÀI (KHÔNG VÒNG MA PHÁP!)
        else if (effectiveType === "BURY" || effectiveType === "AMATEUR_ARCHAEOLOGY") {
            const chasmEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.buryChasmSVG(), {
                left: "50%", top: "50%", width: "360px", height: "360px", zIndex: "35"
            });
            chasmEl.animate([
                { transform: "translate(-50%, -50%) scale(0.3) rotate(-18deg)", opacity: 0 },
                { transform: "translate(-50%, -50%) scale(1.06) rotate(0deg)", opacity: 0.96, offset: 0.3 },
                { transform: "translate(-50%, -50%) scale(0.88) rotate(18deg)", opacity: 0 }
            ], { duration: 1400, fill: "forwards" });

            const isArch = (effectiveType === "AMATEUR_ARCHAEOLOGY");
            const buryCard = document.createElement("div");
            buryCard.className = "fixed z-[45] relative";
            buryCard.innerHTML = `
                ${makeCardBackHTML(130, 186, isArch ? "🏺 KHẢO CỔ BÀI" : "🕳️ CHÔN GIẤU")}
                <svg viewBox="0 0 130 186" class="absolute inset-0 w-full h-full pointer-events-none">
                    <line x1="0" y1="0" x2="130" y2="186" stroke="#fde047" stroke-width="6"/>
                    <line x1="130" y1="0" x2="0" y2="186" stroke="#fde047" stroke-width="6"/>
                </svg>
            `;
            backdrop.appendChild(buryCard);

            await buryCard.animate([
                { transform: "translate3d(0px, -110px, 0) scale(1.22)", opacity: 1 },
                { transform: "translate3d(0px, -20px, 0) scale(1.05) rotate(-8deg)", opacity: 1, offset: 0.45 },
                { transform: "translate3d(0px, 40px, 0) scale(0.18) rotate(90deg)", opacity: 0 }
            ], { duration: 1340, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;

            if (isStale()) return;
            fx.shockwave(cx, cy, 620, "#d97706", 14, true);
            if (isArch) spawnBalatroBadge(backdrop, cx, cy - 165, "🏺 KHẢO CỔ: NHÉT BÀI VÀO CHỒNG RÚT!", "#92400e", 950);
            chasmEl.remove();
            buryCard.remove();
            slamColor = "#d97706";
            slamHeavy = false;
        }

        // 15. DIG_DEEPER (ĐÀO SÂU): LƯỠI CUỐC VECTOR GẠT MỞ TẦNG 1 LỘ LÁ KHO BÁU TẦNG #2!
        else if (effectiveType === "DIG_DEEPER") {
            const stackWrap = document.createElement("div");
            stackWrap.className = "fixed inset-0 z-40 flex items-center justify-center pointer-events-none";
            backdrop.appendChild(stackWrap);

            const layer2 = document.createElement("div");
            layer2.className = "fixed z-[42] ring-4 ring-yellow-300 rounded-xl shadow-[0_0_55px_#fde047]";
            layer2.innerHTML = makeCardBackHTML(128, 184, "⛏️ LÁ TẦNG #2");

            const layer1 = document.createElement("div");
            layer1.className = "fixed z-[45]";
            layer1.innerHTML = makeCardBackHTML(128, 184, "LÁ ĐỈNH #1");

            stackWrap.appendChild(layer2);
            stackWrap.appendChild(layer1);

            const pickEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.pickaxeSweepSVG(), {
                left: "50%", top: "48%", width: "320px", height: "260px", zIndex: "48"
            });
            pickEl.animate([
                { transform: "translate(-20%, -65%) rotate(32deg) scale(0.75)", opacity: 0.9 },
                { transform: "translate(-78%, -42%) rotate(-24deg) scale(1.12)", opacity: 1, offset: 0.45 },
                { transform: "translate(-105%, -35%) rotate(-40deg) scale(0.9)", opacity: 0 }
            ], { duration: 780, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });

            layer1.animate([
                { transform: "translate3d(0,0,0)" },
                { transform: "translate3d(-235px, -25px, 0) rotate(-18deg)" }
            ], { duration: 840, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });

            await wait(300);
            if (isStale()) return;
            fx.addVolumetricBeams(cx, cy, 12, "#fde047", 750, 0.85);
            fx.burst(cx, cy, 62, ["gold", "orange", "white"], 1.0, 0.08);

            await layer2.animate([
                { transform: "scale(0.95)" },
                { transform: "translate3d(60px, -15px, 0) scale(1.24)" }
            ], { duration: 840, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" }).finished;

            pickEl.remove();
            stackWrap.remove();
            slamColor = "#fde047";
            slamHeavy = false;
        }

        // 16. SKIP & SUPER_SKIP: 45 SPEEDLINES + 3 TÀN ẢNH + NÓN SÓNG SIÊU THANH MACH CONE (SUPER_SKIP)
        else if (effectiveType === "SKIP" || effectiveType === "SUPER_SKIP") {
            const isSuper = effectiveType === "SUPER_SKIP";
            if (typeof SoundFX !== "undefined") {
                if (typeof SoundFX.windWhoosh === "function") SoundFX.windWhoosh(isSuper);
                SoundFX.balatroPop(isSuper ? 7 : 4);
            }

            const lines = Array.from({ length: 45 }, () => ({
                x: Math.random() * W,
                y: Math.random() * H,
                len: 120 + Math.random() * 210,
                sp: 38 + Math.random() * 32,
                color: isSuper ? "#fde047" : "#38bdf8"
            }));
            fx.customDraw = (ctx, t) => {
                ctx.save();
                ctx.globalCompositeOperation = "lighter";
                ctx.lineWidth = 3;
                ctx.lineCap = "round";
                lines.forEach(l => {
                    l.x += l.sp;
                    if (l.x > W + 220) l.x = -220;
                    ctx.strokeStyle = l.color;
                    ctx.beginPath();
                    ctx.moveTo(l.x, l.y);
                    ctx.lineTo(l.x - l.len, l.y);
                    ctx.stroke();
                });
                if (isSuper) {
                    const coneX = (t * W * 1.15) % (W + 300) - 120;
                    fx.drawHDRStroke(ctx, (c2) => {
                        c2.moveTo(coneX + 110, cy);
                        c2.lineTo(coneX - 180, cy - 170);
                        c2.moveTo(coneX + 110, cy);
                        c2.lineTo(coneX - 180, cy + 170);
                    }, "#fde047", 4, 0.85);
                }
                ctx.restore();
            };

            const cloneEls = [];
            for (let clone = 2; clone >= 0; clone--) {
                const cardEl = document.createElement("div");
                cardEl.className = "fixed z-[45]";
                cardEl.style.left = `${cx - 90}px`;
                cardEl.style.top = `${cy - 130}px`;
                cardEl.style.opacity = clone === 0 ? "1" : (clone === 1 ? "0.48" : "0.22");
                cardEl.innerHTML = makeCardVisualHTML(cleanCardKey, 180, 260);
                backdrop.appendChild(cardEl);
                cloneEls.push(cardEl);

                cardEl.animate([
                    { transform: "translate3d(-700px, 0, 0) skewX(-20deg) scale(0.85)" },
                    { transform: `translate3d(${-clone * 65}px, 0, 0) skewX(-5deg) scale(1.08)`, offset: 0.42 },
                    { transform: `translate3d(${45 - clone * 65}px, 0, 0) skewX(-2deg) scale(1.08)`, offset: 0.68 },
                    { transform: "translate3d(780px, 0, 0) skewX(-24deg) scale(0.85)" }
                ], { duration: isSuper ? 1400 : 1150, delay: clone * 55, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
            }

            await wait(isSuper ? 1400 : 1150);
            cloneEls.forEach(el => el.remove());
            fx.customDraw = null;
            slamColor = isSuper ? "#fde047" : "#38bdf8";
            slamHeavy = isSuper;
        }

        // 17. REVERSE (ĐẢO CHIỀU): BÁNH RĂNG CƠ KHÍ VECTOR QUAY THUẬN -> PHANH TÓE LỬA -> ĐẢO NGƯỢC -360° (KHÔNG VÒNG MA PHÁP!)
        else if (effectiveType === "REVERSE") {
            const gear = VectorVFXFactory.mount(backdrop, VectorVFXFactory.clockworkGearsSVG("#6366f1", "#fde047"), {
                left: "50%", top: "50%", width: "min(520px, 78vw)", height: "min(520px, 78vw)", zIndex: "34"
            });

            const cBox = document.createElement("div");
            cBox.className = "fixed z-[45]";
            cBox.style.left = `${cx - 88}px`;
            cBox.style.top = `${cy - 126}px`;
            cBox.innerHTML = makeCardVisualHTML("REVERSE", 176, 252);
            backdrop.appendChild(cBox);

            gear.animate([
                { transform: "translate(-50%, -50%) rotate(0deg) scale(0.68)", opacity: 0.85 },
                { transform: "translate(-50%, -50%) rotate(165deg) scale(1.08)", opacity: 1, offset: 0.38 },
                { transform: "translate(-50%, -50%) rotate(158deg) scale(1.14)", opacity: 1, offset: 0.5 },
                { transform: "translate(-50%, -50%) rotate(-360deg) scale(1)", opacity: 0.15 }
            ], { duration: 1500, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

            await wait(640);
            if (isStale()) return;
            if (typeof SoundFX !== "undefined" && typeof SoundFX.mechanicalBrakeScreech === "function") {
                SoundFX.mechanicalBrakeScreech();
            }
            fx.shockwave(cx, cy, 800, "#6366f1", 16, true);
            fx.burst(cx, cy, 62, ["gold", "violet", "cyan", "white"], 1.05);
            await wait(860);
            gear.remove();
            cBox.remove();
            slamColor = "#6366f1";
            slamHeavy = false;
        }

        // 18. COIN_TOSS: ĐỒNG XU HOÀNG KIM XOAY 3D TUNG LÊN TRỜI!
        else if (effectiveType === "COIN_TOSS") {
            if (typeof SoundFX !== "undefined") SoundFX.crystalChime();
            const coinEl = document.createElement("div");
            coinEl.className = "fixed z-[45] w-[144px] h-[144px] rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-600 border-4 border-white shadow-[0_0_55px_#fde047] flex items-center justify-center text-7xl";
            coinEl.style.left = `${cx - 72}px`;
            coinEl.style.top = `${cy - 72}px`;
            coinEl.innerText = "🪙";
            backdrop.appendChild(coinEl);

            await coinEl.animate([
                { transform: "perspective(800px) translateY(70px) rotateX(0deg) scale(0.75)", opacity: 0.9 },
                { transform: "perspective(800px) translateY(-135px) rotateX(540deg) scale(1.28)", opacity: 1, offset: 0.5 },
                { transform: "perspective(800px) translateY(0px) rotateX(1080deg) scale(1.02)", opacity: 1 }
            ], { duration: 920, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" }).finished;

            if (isStale()) return;
            fx.shockwave(cx, cy, 820, "#fde047", 14, true);
            fx.burst(cx, cy, 72, ["gold", "cyan", "white"], 1.15, 0.06);
            spawnBalatroBadge(backdrop, cx, cy - 170, "🪙 TUNG ĐỒNG XU MỞ MÀN!", "#b45309", 950);
            await wait(320);
            coinEl.remove();
            slamColor = "#fde047";
            slamHeavy = false;
        }

        // 18B. TOWER_OF_POWER / GODCAT: VƯƠNG MIỆN HOÀNG KIM + RỒNG BEZIER FLUID CANVAS!
        else if (effectiveType === "TOWER_OF_POWER" || effectiveType === "GODCAT") {
            const isGodcat = effectiveType === "GODCAT";

            const pillar = document.createElement("div");
            pillar.className = "fixed inset-y-0 w-[320px] bg-gradient-to-r from-transparent via-yellow-400/32 to-transparent pointer-events-none z-[25]";
            pillar.style.left = `${cx - 160}px`;
            backdrop.appendChild(pillar);

            const crownEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.crownSVG(), {
                left: "50%", top: "30%", width: "260px", height: "180px", zIndex: "42"
            });
            crownEl.animate([
                { transform: "translate(-50%, -60%) scale(0.35)", opacity: 0 },
                { transform: "translate(-50%, -50%) scale(1.06)", opacity: 1, offset: 0.3 },
                { transform: "translate(-50%, -50%) scale(1)", opacity: 0.92 }
            ], { duration: 900, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

            if (isGodcat) {
                if (typeof SoundFX !== "undefined" && typeof SoundFX.masterDuelSummon === "function") SoundFX.masterDuelSummon();
                fx.customDraw = (ctx, t) => {
                    VectorVFXFactory.drawVectorDragon(ctx, cx, cy, t, 1.05, "#fde047", "#00f2fe");
                };
                fx.addVolumetricBeams(cx, cy, 16, "#fde047", 950, 0.9);
                fx.shockwave(cx, cy, 980, "#fde047", 18, true);
                fx.burst(cx, cy, 85, ["gold", "cyan", "white"], 1.15, 0.05);
                spawnBalatroBadge(backdrop, cx, cy - 170, "✨ QUYỀN NĂNG THẦN MÈO!", "#d97706", 920);
                await wait(980);
                fx.customDraw = null;
            } else {
                const shields = [];
                for (let i = 0; i < 6; i++) {
                    const sEl = document.createElement("div");
                    sEl.className = "fixed z-[45]";
                    sEl.style.left = `${cx - 48}px`;
                    sEl.style.top = `${cy - 68}px`;
                    sEl.innerHTML = makeCardBackHTML(96, 136, `KHIÊN #${i + 1}`);
                    backdrop.appendChild(sEl);
                    shields.push(sEl);
                }

                fx.customDraw = (ctx, t) => {
                    shields.forEach((el, i) => {
                        const a = t * 2.8 + (i * Math.PI * 2) / 6;
                        const rx = Math.cos(a) * 265;
                        const ry = Math.sin(a) * 120;
                        const sc = 0.82 + (Math.sin(a) + 1) * 0.22;
                        el.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(${sc})`;
                        el.style.zIndex = Math.sin(a) > 0 ? "48" : "36";
                    });
                };

                fx.shockwave(cx, cy, 880, "#fde047", 14, true);
                fx.burst(cx, cy, 72, ["gold", "cyan", "white"], 1.1, 0.06);
                await wait(1150);
                shields.forEach(s => s.remove());
                fx.customDraw = null;
            }

            crownEl.remove();
            pillar.remove();
            slamColor = "#fde047";
            slamHeavy = true;
        }

        // 19. FIVE_OF_A_KIND (BỘ 5 LÁ KHÁC NHAU): VÒNG NGŨ TINH ASTROLABE + ĐƯỜNG SAO 5 CÁNH + RỒNG NĂNG LƯỢNG CANVAS!
        else if (effectiveType === "FIVE_OF_A_KIND") {
            const pentagram = VectorVFXFactory.mount(backdrop, VectorVFXFactory.runicAstrolabeSVG("#a855f7", "#fde047"), {
                left: "50%", top: "50%", width: "min(640px, 86vw)", height: "min(640px, 86vw)", zIndex: "34"
            });

            const catKeys = ["CAT_TACO", "CAT_RAINBOW", "CAT_POTATO", "CAT_BEARD", "CAT_MELON"];
            const nodes = [];
            const pts = [];
            catKeys.forEach((k, idx) => {
                const a = (idx * Math.PI * 2) / 5 - Math.PI / 2;
                const px = cx + Math.cos(a) * 235;
                const py = cy + Math.sin(a) * 200;
                pts.push({ x: px, y: py });
                const cNode = document.createElement("div");
                cNode.className = "fixed z-[45]";
                cNode.style.left = `${px - 50}px`;
                cNode.style.top = `${py - 72}px`;
                cNode.innerHTML = makeCardVisualHTML(k, 100, 144);
                backdrop.appendChild(cNode);
                nodes.push(cNode);
                cNode.animate([
                    { transform: "scale(0.2)", opacity: 0 },
                    { transform: "scale(1.08)", opacity: 1 }
                ], { duration: 450, delay: idx * 100, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
            });

            // 5-point star order: 0 -> 2 -> 4 -> 1 -> 3 -> 0
            const starOrder = [0, 2, 4, 1, 3, 0];
            let showDragon = false;
            fx.customDraw = (ctx, t) => {
                ctx.save();
                ctx.globalCompositeOperation = "lighter";
                fx.drawHDRStroke(ctx, (c2) => {
                    starOrder.forEach((idx, step) => {
                        const p = pts[idx];
                        if (step === 0) c2.moveTo(p.x, p.y);
                        else c2.lineTo(p.x, p.y);
                    });
                }, "#e879f9", 3.5, 0.85);
                if (showDragon) {
                    VectorVFXFactory.drawVectorDragon(ctx, cx, cy, t, 0.92, "#e879f9", "#fde047");
                }
                ctx.restore();
            };

            await wait(660);
            if (isStale()) return;
            if (typeof SoundFX !== "undefined") SoundFX.crystalChime();
            showDragon = true;

            fx.shockwave(cx, cy, 1120, "#e879f9", 18, true);
            fx.burst(cx, cy, 105, ["purple", "gold", "cyan", "white"], 1.25);
            await wait(680);
            nodes.forEach(n => n.remove());
            pentagram.remove();
            fx.customDraw = null;
            slamColor = "#a855f7";
            slamHeavy = true;
        }

        // 20. MARK / CURSE_CAT_BUTT / ANNOY: NGẮM BẮN SƠN LỘ BÀI / MÙ BÀI / KHÓA BÀI!
        else if (["MARK", "CURSE_CAT_BUTT", "ANNOY"].includes(effectiveType) && (target || actor)) {
            const victim = target || actor;
            const isMark = (effectiveType === "MARK");
            const isAnnoy = (effectiveType === "ANNOY");

            const vBox = document.createElement("div");
            vBox.className = `fixed z-[35] w-[240px] h-[280px] rounded-3xl bg-stone-900 border-4 ${isMark ? 'border-orange-500' : 'border-purple-500'} flex flex-col items-center justify-center p-5 shadow-2xl`;
            vBox.style.left = `${cx - 120}px`;
            vBox.style.top = `${cy - 140}px`;
            vBox.innerHTML = `
                <div class="text-8xl mb-2">${victim.avatar}</div>
                <div class="text-2xl font-black text-white truncate max-w-full">${victim.name}</div>
            `;
            backdrop.appendChild(vBox);

            if (isMark) {
                const scope = document.createElement("div");
                scope.className = "fixed z-[45] pointer-events-none";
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
                ], { duration: 840, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;

                if (isStale()) return;
                if (typeof SoundFX !== "undefined" && typeof SoundFX.sniperPaintShot === "function") SoundFX.sniperPaintShot();
                fx.shockwave(cx, cy, 800, "#f97316", 16, true);
                fx.burst(cx, cy, 92, ["orange", "gold", "red", "white"], 1.2);
                spawnBalatroBadge(backdrop, cx, cy - 175, "🎯 ĐÃ BẮN SƠN LỘ BÀI!", "#ea580c", 1000);
                scope.remove();
            } else if (isAnnoy) {
                const lockEl = document.createElement("div");
                lockEl.className = "fixed z-[45] text-8xl drop-shadow-[0_0_24px_#a855f7]";
                lockEl.style.left = `${cx - 48}px`;
                lockEl.style.top = `${cy - 48}px`;
                lockEl.innerText = "🔒";
                backdrop.appendChild(lockEl);

                await lockEl.animate([
                    { transform: "translateY(-130px) scale(1.8)", opacity: 0 },
                    { transform: "translateY(0px) scale(0.95)", opacity: 1, offset: 0.45 },
                    { transform: "translateY(0px) scale(1.12)", opacity: 1 }
                ], { duration: 680, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" }).finished;

                if (isStale()) return;
                if (typeof SoundFX !== "undefined") SoundFX.balatroPop(5);
                fx.shockwave(cx, cy, 760, "#9333ea", 16, true);
                fx.burst(cx, cy, 72, ["purple", "violet", "white"], 1.1);
                spawnBalatroBadge(backdrop, cx, cy - 175, "😈🔒 QUẤY RỐI: KHÓA 1 LÁ TRÊN TAY!", "#7e22ce", 960);
                await wait(320);
                lockEl.remove();
            } else {
                fx.burst(cx, cy, 85, ["darkSmoke", "purple", "violet"], 0.78, -0.05);
                const row = document.createElement("div");
                row.className = "fixed z-[45] flex gap-3";
                row.style.top = `${cy + 30}px`;
                backdrop.appendChild(row);
                for (let i = 0; i < 4; i++) {
                    const cEl = document.createElement("div");
                    cEl.innerHTML = makeCardBackHTML(96, 138, "❓ MÙ BÀI");
                    row.appendChild(cEl);
                    cEl.animate([
                        { transform: "perspective(600px) rotateY(180deg) scale(0.6)" },
                        { transform: "perspective(600px) rotateY(0deg) scale(1)" }
                    ], { duration: 540, delay: 150 + i * 105, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
                }
                await wait(1000);
                row.remove();
            }
            vBox.remove();
            slamColor = isMark ? "#f97316" : "#a855f7";
            slamHeavy = false;
        }

        // 21. DEFUSE / TIMEBOMB_DEFUSE / ZOMBIE_KITTEN: KHIÊN LỤC GIÁC VECTOR + SÓNG ECG!
        else if (effectiveType === "DEFUSE" || effectiveType === "TIMEBOMB_DEFUSE" || effectiveType === "ZOMBIE_KITTEN") {
            const isZombie = effectiveType === "ZOMBIE_KITTEN";
            if (typeof SoundFX !== "undefined") SoundFX.crystalChime();
            const shieldCol = isZombie ? "#10b981" : "#00f2fe";

            const shieldEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.hexShieldSVG(shieldCol), {
                left: "50%", top: "48%", width: "min(440px, 76vw)", height: "min(460px, 78vw)", zIndex: "42"
            });
            shieldEl.animate([
                { transform: "translate(-50%, -50%) scale(0.38)", opacity: 0 },
                { transform: "translate(-50%, -50%) scale(1.06)", opacity: 0.96, offset: 0.35 },
                { transform: "translate(-50%, -50%) scale(1.16)", opacity: 0 }
            ], { duration: 1100, fill: "forwards" });

            if (isZombie) {
                fx.customDraw = (ctx, t) => {
                    ctx.save();
                    ctx.globalCompositeOperation = "lighter";
                    fx.drawHDRStroke(ctx, (c2) => {
                        const baseY = cy + 30;
                        for (let x = cx - 280; x <= cx + 280; x += 8) {
                            const norm = (x - (cx - 280)) / 560;
                            const phase = (norm * 2.5 - t * 1.8) % 1;
                            const beat = (phase > 0.42 && phase < 0.56) ? Math.sin((phase - 0.42) * 44) * 58 : 0;
                            if (x === cx - 280) c2.moveTo(x, baseY - beat);
                            else c2.lineTo(x, baseY - beat);
                        }
                    }, "#10b981", 3.5, 0.88);
                    ctx.restore();
                };
            }

            fx.addVolumetricBeams(cx, cy, 16, shieldCol, 900, 0.9);
            fx.shockwave(cx, cy, 1020, shieldCol, 18, true);
            fx.burst(cx, cy, 96, isZombie ? ["green", "gold", "white"] : ["cyan", "gold", "white"], 1.25);
            const shieldMsg = isZombie
                ? "🧟 HỒI SINH MÈO ZOMBIE!"
                : (effectiveType === "TIMEBOMB_DEFUSE" ? "✂️⚡ GỠ TIMEBOMB THÀNH CÔNG!" : "🛡️ GỠ BOM THÀNH CÔNG!");
            spawnBalatroBadge(backdrop, cx, cy - 165, shieldMsg, isZombie ? "#059669" : "#0284c7", 860);
            await wait(700);
            shieldEl.remove();
            fx.customDraw = null;

            slamColor = shieldCol;
            slamHeavy = true;
        }

        // 22. NOPE / YUP / ANTI_SHUFFLE_NOW: HAI LƯỠI KIẾM VECTOR CHÉM VỠ KÍNH!
        else if (effectiveType === "NOPE" || effectiveType === "YUP" || effectiveType === "ANTI_SHUFFLE_NOW") {
            const isYup = effectiveType === "YUP";
            const isAntiShuffleNow = effectiveType === "ANTI_SHUFFLE_NOW";
            if (typeof SoundFX !== "undefined" && typeof SoundFX.nopeShatterCancel === "function") {
                SoundFX.nopeShatterCancel(isYup);
            }
            triggerScreenExplosionEffect();
            const slashCol = isYup ? "#00f2fe" : (isAntiShuffleNow ? "#f59e0b" : "#ff2e63");
            fx.triggerImpactFlash(backdrop, isYup ? "rgba(0, 242, 254, 0.36)" : "rgba(255, 46, 99, 0.36)", 140);

            const sA = VectorVFXFactory.mount(backdrop, VectorVFXFactory.crescentSlashSVG(slashCol, "#fde047"), {
                left: "50%", top: "50%", width: "min(920px, 104vw)", height: "190px", zIndex: "45"
            });
            const sB = VectorVFXFactory.mount(backdrop, VectorVFXFactory.crescentSlashSVG(isYup ? "#fde047" : "#ef4444", slashCol), {
                left: "50%", top: "50%", width: "min(920px, 104vw)", height: "190px", zIndex: "45"
            });
            sA.animate([
                { transform: "translate(-50%, -50%) rotate(-34deg) scale(0.45)", opacity: 1 },
                { transform: "translate(-50%, -50%) rotate(-28deg) scale(1.14)", opacity: 0 }
            ], { duration: 640, fill: "forwards" });
            sB.animate([
                { transform: "translate(-50%, -50%) rotate(34deg) scale(0.45)", opacity: 1 },
                { transform: "translate(-50%, -50%) rotate(28deg) scale(1.14)", opacity: 0 }
            ], { duration: 640, fill: "forwards" });

            fx.shockwave(cx, cy, 1220, slashCol, 20, true);
            fx.shatterGlass(cx, cy, 48, isYup ? ["#00f2fe", "#fde047", "#ffffff"] : ["#ff2e63", "#f97316", "#ffffff"]);
            fx.burst(cx, cy, 105, isYup ? ["cyan", "gold", "white"] : ["red", "orange", "white"], 1.45);
            const nopeBadge = isYup
                ? "🔥 YUP! PHẢN CÔNG!"
                : (isAntiShuffleNow ? "🌽🚫 NGÔ PHA LÊ: CHẶN ĐỨNG XÀO BÀI!" : "🛑 NOPE! VÔ HIỆU HÓA!");
            spawnBalatroBadge(backdrop, cx, cy - 165, nopeBadge, isYup ? "#0284c7" : (isAntiShuffleNow ? "#d97706" : "#dc2626"), 820);
            await wait(640);
            sA.remove();
            sB.remove();

            slamColor = slashCol;
            slamHeavy = true;
        }

        // 23. CLONE (NHÂN BẢN): LĂNG KÍNH PHÂN TÁCH VECTOR TÁCH 1 THÀNH 2 (KHÔNG VÒNG MA PHÁP!)
        else if (effectiveType === "CLONE") {
            const prismEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.refractionPrismSVG(), {
                left: "50%", top: "50%", width: "340px", height: "290px", zIndex: "32"
            });
            prismEl.animate([
                { transform: "translate(-50%, -50%) scale(0.45)", opacity: 0 },
                { transform: "translate(-50%, -50%) scale(1.04)", opacity: 0.94, offset: 0.28 },
                { transform: "translate(-50%, -50%) scale(1.1)", opacity: 0 }
            ], { duration: 960, fill: "forwards" });

            const leftC = document.createElement("div");
            leftC.className = "fixed z-[45]";
            leftC.style.left = `${cx - 80}px`; leftC.style.top = `${cy - 115}px`;
            leftC.innerHTML = makeCardVisualHTML("CLONE", 160, 230);
            const rightC = leftC.cloneNode(true);
            backdrop.appendChild(leftC);
            backdrop.appendChild(rightC);

            leftC.animate([
                { transform: "translate3d(0,0,0) scale(0.9)" },
                { transform: "translate3d(-155px, 0, 0) scale(1.06) rotate(-8deg)", offset: 0.55 },
                { transform: "translate3d(0,0,0) scale(1)" }
            ], { duration: 920, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
            rightC.animate([
                { transform: "translate3d(0,0,0) scale(0.9)" },
                { transform: "translate3d(155px, 0, 0) scale(1.06) rotate(8deg)", offset: 0.55 },
                { transform: "translate3d(0,0,0) scale(1)" }
            ], { duration: 920, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });

            fx.shockwave(cx, cy, 820, "#6366f1", 14, true);
            fx.burst(cx, cy, 72, ["cyan", "purple", "white"], 1.15);
            await wait(940);
            leftC.remove(); rightC.remove(); prismEl.remove();
            slamColor = "#6366f1";
            slamHeavy = false;
        }

        // 24. PAIR / THREE_OF_A_KIND / FAVOR / ILL_TAKE_THAT / GARBAGE_COLLECTION / POTLUCK / GRAVE_ROBBER / FEED_DEAD / STREAKING_KITTEN
        else {
            if (target) {
                const leftX = cx - Math.min(260, W * 0.24);
                const rightX = cx + Math.min(260, W * 0.24);

                const actorBox = document.createElement("div");
                actorBox.className = "fixed z-[35] w-[190px] h-[230px] rounded-3xl bg-stone-900 border-4 border-emerald-400 flex flex-col items-center justify-center p-4 shadow-2xl";
                actorBox.style.left = `${leftX - 95}px`;
                actorBox.style.top = `${cy - 115}px`;
                actorBox.innerHTML = `<div class="text-6xl">${actor.avatar}</div><div class="text-lg font-black text-white mt-2 truncate max-w-full">${actor.name}</div>`;
                backdrop.appendChild(actorBox);

                const victimBox = document.createElement("div");
                victimBox.className = "fixed z-[35] w-[190px] h-[230px] rounded-3xl bg-stone-900 border-4 border-amber-400 flex flex-col items-center justify-center p-4 shadow-2xl";
                victimBox.style.left = `${rightX - 95}px`;
                victimBox.style.top = `${cy - 115}px`;
                victimBox.innerHTML = `<div class="text-6xl">${target.avatar}</div><div class="text-lg font-black text-white mt-2 truncate max-w-full">${target.name}</div>`;
                backdrop.appendChild(victimBox);

                if (effectiveType === "PAIR" || effectiveType === "THREE_OF_A_KIND") {
                    const count = effectiveType === "THREE_OF_A_KIND" ? 3 : 2;
                    for (let i = 0; i < count; i++) {
                        const mCard = document.createElement("div");
                        mCard.className = "fixed z-[45]";
                        mCard.style.left = `${cx - 55}px`;
                        mCard.style.top = `${cy - 80}px`;
                        mCard.innerHTML = makeCardVisualHTML(cleanCardKey, 110, 160);
                        backdrop.appendChild(mCard);
                        const startOff = (i - (count - 1) / 2) * 155;
                        mCard.animate([
                            { transform: `translate3d(${startOff}px, -40px, 0) scale(0.85)` },
                            { transform: "translate3d(0px, 0px, 0) scale(1.2)", offset: 0.7 },
                            { transform: "translate3d(0px, 0px, 0) scale(0)", opacity: 0 }
                        ], { duration: 700, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" });
                        setTimeout(() => mCard.remove(), 730);
                    }
                    await wait(640);
                    if (isStale()) return;

                    const clawEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.clawMarksSVG(), {
                        left: `${rightX}px`, top: `${cy}px`, width: "260px", height: "260px", zIndex: "46"
                    });
                    clawEl.animate([
                        { transform: "translate(-50%, -50%) scale(0.35)", opacity: 1 },
                        { transform: "translate(-50%, -50%) scale(1.12)", opacity: 0 }
                    ], { duration: 520, fill: "forwards" });
                    fx.shockwave(cx, cy, 700, "#fde047", 14, true);
                    fx.burst(cx, cy, 55, ["gold", "white"], 1.0);
                    setTimeout(() => clawEl.remove(), 550);
                } else if (effectiveType === "ILL_TAKE_THAT") {
                    const magEl = VectorVFXFactory.mount(backdrop, VectorVFXFactory.magnetArcSVG(), {
                        left: "50%", top: `${cy - 10}px`, width: "min(480px, 72vw)", height: "220px", zIndex: "42"
                    });
                    magEl.animate([
                        { transform: "translate(-50%, -50%) scale(0.6)", opacity: 0 },
                        { transform: "translate(-50%, -50%) scale(1.06)", opacity: 0.95, offset: 0.35 },
                        { transform: "translate(-50%, -50%) scale(1)", opacity: 0 }
                    ], { duration: 920, fill: "forwards" });
                    setTimeout(() => magEl.remove(), 950);
                } else if (effectiveType === "FAVOR" || effectiveType === "DISCARD_FORCE" || effectiveType === "STEAL_A_CARD") {
                    fx.customDraw = (ctx) => {
                        fx.drawHDRStroke(ctx, (c2) => {
                            c2.moveTo(rightX, cy);
                            c2.quadraticCurveTo(cx, cy - 165, leftX, cy);
                        }, effectiveType === "DISCARD_FORCE" ? "#fb7185" : "#f472b6", 3.5, 0.85);
                    };
                }

                const stolen = document.createElement("div");
                stolen.className = "fixed z-[45]";
                stolen.style.left = "0px";
                stolen.style.top = "0px";
                stolen.innerHTML = makeCardBackHTML(112, 162, effectiveType === "FAVOR" ? "TẶNG BÀI" : (effectiveType === "DISCARD_FORCE" ? "BỎ BÀI!" : "LẤY BÀI"));
                backdrop.appendChild(stolen);

                await stolen.animate([
                    { transform: `translate3d(${rightX - 56}px, ${cy - 81}px, 0) scale(0.6) rotate(0deg)` },
                    { transform: `translate3d(${cx - 56}px, ${cy - 175}px, 0) scale(1.28) rotate(-180deg)`, offset: 0.5 },
                    { transform: `translate3d(${leftX - 56}px, ${cy - 81}px, 0) scale(0.85) rotate(-360deg)` }
                ], { duration: 900, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished;

                if (isStale()) return;
                if (typeof SoundFX !== "undefined") SoundFX.balatroPop(7);
                fx.shockwave(leftX, cy, 550, effectiveType === "DISCARD_FORCE" ? "#be123c" : "#10b981", 14, true);
                fx.burst(leftX, cy, 48, ["green", "gold", "white"], 0.9);
                if (effectiveType === "DISCARD_FORCE") {
                    spawnBalatroBadge(backdrop, cx, cy - 170, "🗑️ ÉP BỎ 1 LÁ BÀI!", "#be123c", 780);
                } else if (effectiveType === "STEAL_A_CARD") {
                    spawnBalatroBadge(backdrop, cx, cy - 170, "🥷 TRỘM 1 LÁ BÀI!", "#047857", 780);
                }
                stolen.remove();
                actorBox.remove();
                victimBox.remove();
                fx.customDraw = null;
                slamColor = effectiveType === "DISCARD_FORCE" ? "#be123c" : "#10b981";
                slamHeavy = false;
            } else {
                // GARBAGE_COLLECTION / POTLUCK / GRAVE_ROBBER / FEED_DEAD / STREAKING_KITTEN / CHARITY_CASE
                if (effectiveType === "STREAKING_KITTEN") {
                    fx.customDraw = (ctx, t) => {
                        ctx.save();
                        ctx.globalCompositeOperation = "lighter";
                        for (let k = -1; k <= 1; k++) {
                            fx.drawHDRStroke(ctx, (c2) => {
                                const y = cy + k * 28;
                                c2.moveTo(cx - 260, y);
                                c2.quadraticCurveTo(cx, y + Math.sin(t * 16 + k) * 32, cx + 260, y);
                            }, k === 0 ? "#fde047" : "#ec4899", 3.2, 0.82);
                        }
                        ctx.restore();
                    };
                }

                const isCharity = (effectiveType === "CHARITY_CASE");
                const flyers = [];
                if (typeof G !== "undefined" && Array.isArray(G.players)) {
                    const deckElC = document.getElementById("draw-btn");
                    const dRectC = deckElC ? deckElC.getBoundingClientRect() : { left: cx - 52, top: cy - 75 };
                    G.players.forEach((pl, idx) => {
                        const pNode = document.getElementById(`player-node-${pl.id}`);
                        const r = pNode ? pNode.getBoundingClientRect() : { left: cx + (idx - 1) * 140, top: 80 };
                        const flyer = document.createElement("div");
                        flyer.className = "fixed z-40";
                        flyer.style.left = "0px";
                        flyer.style.top = "0px";
                        flyer.innerHTML = makeCardBackHTML(104, 150, isCharity ? "🎁 TỪ THIỆN" : "");
                        backdrop.appendChild(flyer);
                        flyers.push(flyer);
                        if (isCharity) {
                            const angle = (idx / Math.max(1, G.players.length)) * Math.PI * 2;
                            const tx = cx - 52 + Math.cos(angle) * 160;
                            const ty = cy - 75 + Math.sin(angle) * 95;
                            flyer.animate([
                                { transform: `translate3d(${dRectC.left}px, ${dRectC.top}px, 0) scale(0.55)` },
                                { transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${idx * 18}deg) scale(1.06)` }
                            ], { duration: 860, delay: idx * 70, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
                        } else {
                            flyer.animate([
                                { transform: `translate3d(${r.left + 30}px, ${r.top + 15}px, 0) scale(0.55)` },
                                { transform: `translate3d(${cx - 52}px, ${cy - 75}px, 0) rotate(${idx * 35}deg) scale(1.08)` }
                            ], { duration: 880, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
                        }
                    });
                }
                if (isCharity) spawnBalatroBadge(backdrop, cx, cy - 175, "🎁 LÒNG TỐT HAO TÀI: RÚT THEO SỐ NGƯỜI!", "#059669", 950);
                await wait(880);
                if (isStale()) return;
                fx.shockwave(cx, cy, 800, themeColor, 14, true);
                fx.burst(cx, cy, 65, ["green", "gold", "white"], 1.05);
                flyers.forEach(f => f.remove());
                fx.customDraw = null;
                slamColor = themeColor;
                slamHeavy = false;
            }
        }

        if (isStale()) return;

        // ==================== PHASE 2: SLAM FLOATING ACTIVE CARD TO DISCARD PILE ====================
        const cardRect = activeCardEl ? activeCardEl.getBoundingClientRect() : null;
        const slamStart = cardRect
            ? { x: cardRect.left + cardRect.width / 2, y: cardRect.top + activeCardH / 2 }
            : null;
        if (activeCardEl) activeCardEl.remove();

        await slamCardToDiscard(backdrop, fx, cleanCardKey, effectiveType, slamColor, slamHeavy, isStale, slamStart);

        completedNaturally = true;
    } finally {
        if (!isStale()) {
            // Destroy canvas/backdrop cleanly on stage, and keep left-side HUD lingering briefly so players can finish reading
            fx.destroy();
            stage.innerHTML = "";
            clearCasterAura();
            activeCleanupFn = null;

            if (completedNaturally) {
                const lingerRunId = myRunId;
                hudLingerTimer = setTimeout(() => {
                    if (activeFxRunId === lingerRunId) {
                        hideMasterDuelCardHUD();
                    }
                }, 1500);
            } else {
                hideMasterDuelCardHUD();
            }
        }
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
    if (!vfxEnabled) return;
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
    if (!vfxEnabled) return;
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