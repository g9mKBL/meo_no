// ==================== ĐẠI NÃO SIÊU AI 400 IQ (ĐẾM BÀI + ĐỌC HÀNH VI + BẪY NOPE CHÍ MẠNG + 10 NHÂN CÁCH ĐỘNG) ====================

let botIQLevel = 400; // Mặc định 400 IQ (Có thể kéo thanh trượt từ 100 -> 400 IQ)

let botMemory = {
    knownTopCardIsBomb: false,
    knownSafeTopCards: 0,
    knownQueue: [],          // Thứ tự các lá bài trên đỉnh bộ bài mà Bot đã biết hoặc suy luận ra
    lastPeekedByPlayerId: null, // Ghi nhớ ai vừa dùng Xem/Sửa Tương Lai để bắt bài hành vi!
    defusesUsedCount: {}     // Đếm số lần mỗi người chơi đã mất Defuse
};

// 10 NHÂN CÁCH ĐỘNG: Mỗi ván mới các Bot sẽ bốc ngẫu nhiên tính cách khác nhau!
const DYNAMIC_PERSONA_POOL = [
    {
        title: "Kẻ Gài Bẫy Tâm Lý",
        style: "trap_master",
        desc: "Chuyên gia dùng Sửa Tương Lai đặt Mèo Nổ lên đỉnh rồi đánh Skip/Attack để ám sát người kế tiếp, luôn giả vờ ngây thơ."
    },
    {
        title: "Sát Thủ Đếm Bài",
        style: "card_counter",
        desc: "Nhớ từng lá Gỡ Bom và Nope đã đánh ra, chỉ tung Bộ Ba đòi đúng lá chí mạng khi đối thủ sơ hở."
    },
    {
        title: "Trùm Phản Đòn Nope",
        style: "nope_sniper",
        desc: "Cực kỳ kiên nhẫn om lá Nope trên tay, chờ lúc đối thủ định Skip/Attack né Mèo Nổ mới tung Nope chặn đường sống!"
    },
    {
        title: "Đạo Chích Lột Đồ",
        style: "heist_king",
        desc: "Ưu tiên tích trữ Mèo Hoang, Thần Mèo để đánh Đôi / Bộ Ba / Bộ 5 lột sạch bài phòng thủ của Khoa và Chuyên."
    },
    {
        title: "Kẻ Đâm Sau Lưng",
        style: "backstabber",
        desc: "Ngoài miệng khen ngợi nhưng luôn nhắm Tấn Công Chỉ Định, Mù Bài và Của Tao Nhé vào người đang ít bài thoát hiểm nhất."
    },
    {
        title: "Kiện Tướng Phòng Thủ",
        style: "fortress",
        desc: "Luôn tính xác suất nổ từng phần trăm, ưu tiên đội Tháp Quyền Lực và gom Gỡ Bom, không bao giờ rút bài mù quáng."
    },
    {
        title: "Kẻ Thao Túng Thời Gian",
        style: "chrono_lord",
        desc: "Thích dùng Đảo Chiều, Tráo Đầu Đuôi, Đào Sâu và Triệu Hồi Địa Ngục để làm đảo lộn hoàn toàn tính toán của cả bàn."
    },
    {
        title: "Chuyên Gia Hủy Diệt",
        style: "apocalypse",
        desc: "Đam mê kích hoạt Bom Nguyên Tử, Ngày Tận Thế và Mèo Sủa để ép cả bàn vào thế sinh tử."
    }
];

function updateBotIQSlider(val) {
    botIQLevel = parseInt(val, 10) || 400;
    const badge = document.getElementById("bot-iq-badge");
    const desc = document.getElementById("bot-iq-desc");
    if (!badge || !desc) return;

    if (botIQLevel === 100) {
        badge.innerText = "🌱 100 IQ • Tập Sự Ngây Thơ";
        badge.className = "bg-emerald-600 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full border border-emerald-200";
        desc.innerText = "Bot đánh giải trí nhẹ nhàng, đôi khi quên bài trên đỉnh và ít khi dùng Nope chặn hiểm.";
    } else if (botIQLevel === 200) {
        badge.innerText = "⚡ 200 IQ • Cao Thủ Sòng Bài";
        badge.className = "bg-blue-600 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full border border-blue-200";
        desc.innerText = "Bot biết tính xác suất bom, biết soi bài trước khi rút và cướp bài hợp lý.";
    } else if (botIQLevel === 300) {
        badge.innerText = "👑 300 IQ • Đại Kiện Tướng";
        badge.className = "bg-purple-600 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full border border-purple-200";
        desc.innerText = "Bot nhớ toàn bộ chuỗi bài trên đỉnh, biết xếp bẫy Sửa Tương Lai và đòi chuẩn xác Defuse bằng Bộ Ba.";
    } else {
        badge.innerText = "🔥 400 IQ • Quỷ Quyệt Tối Thượng";
        badge.className = "bg-gradient-to-r from-red-600 to-amber-500 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full border border-yellow-200 shadow";
        desc.innerText = "Đếm từng lá bài, đọc hành vi khi bạn soi bài rồi bỏ lượt, gài bom đúng số lượt rút và giữ Nope chặn đường sống!";
    }
}

// Gán nhân cách ngẫu nhiên mới toanh cho từng Bot ở mỗi ván đấu
function randomizeBotPersonasForNewMatch(players) {
    const shuffled = DYNAMIC_PERSONA_POOL.slice().sort(() => Math.random() - 0.5);
    let idx = 0;
    players.forEach(p => {
        if (p.isBot) {
            const chosen = shuffled[idx % shuffled.length];
            idx++;
            p.personaTitle = chosen.title;
            p.personaStyle = chosen.style;
            p.persona = `${chosen.title} (${chosen.desc})`;
            p.chat = `Ván này tao hệ [${chosen.title}] nhé!`;
        }
    });
}

// ĐỌC HÀNH VI NGƯỜI CHƠI (BEHAVIORAL DEDUCTION):
// Nếu Khoa/Chuyên vừa Xem/Sửa Tương Lai xong mà lập tức đánh Skip/Attack/Reverse/Draw_Bottom -> Bot biết ngay đỉnh bài có Bom!
function botRecordPlayerAction(actor, actionType) {
    if (!actor) return;
    if (["SEE", "SEE_5X", "ALTER_3X", "ALTER_5X", "SHARE_FUTURE"].includes(actionType)) {
        botMemory.lastPeekedByPlayerId = actor.id;
    } else if (["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "REVERSE", "DRAW_BOTTOM"].includes(actionType)) {
        if (botMemory.lastPeekedByPlayerId === actor.id && botIQLevel >= 300) {
            // Người chơi vừa soi bài xong đã vội vàng né lượt rút -> Chắc chắn đỉnh bài có Mèo Nổ!
            botMemory.knownTopCardIsBomb = true;
            botMemory.knownSafeTopCards = 0;
        }
        botMemory.lastPeekedByPlayerId = null;
    } else if (actionType === "DRAW") {
        botMemory.lastPeekedByPlayerId = null;
    }
}

// Chọn mục tiêu tối ưu nhất cho Bot
function pickBestTargetForBot(bot, requireNonEmpty = true, forAttack = false) {
    const targets = G.players.filter(x => {
        if (!x.alive || x.id === bot.id) return false;
        if (!requireNonEmpty) return true;
        return x.hand.length > 0 || (x.hasCrown && x.crownStash.length > 0);
    });
    if (targets.length === 0) return null;

    targets.sort((a, b) => {
        if (forAttack) {
            // Nếu là Tấn Công Chỉ Định / Đấu Trí: Nhắm vào người ít bài thoát hiểm nhất hoặc đã mất Defuse!
            const aUsedDef = botMemory.defusesUsedCount[a.id] || 0;
            const bUsedDef = botMemory.defusesUsedCount[b.id] || 0;
            if (bUsedDef !== aUsedDef) return bUsedDef - aUsedDef;
            if (a.hand.length !== b.hand.length) return a.hand.length - b.hand.length;
        } else {
            // Nếu là Cướp Bài: Nhắm vào người đang lộ bài xịn hoặc cầm nhiều bài nhất (ưu tiên không có Vương miện)
            const aCrown = (a.hasCrown && a.crownStash.length > 0) ? 1 : 0;
            const bCrown = (b.hasCrown && b.crownStash.length > 0) ? 1 : 0;
            if (aCrown !== bCrown) return aCrown - bCrown;
            if (a.markedCard && !b.markedCard) return -1;
            if (!a.markedCard && b.markedCard) return 1;
            if (b.hand.length !== a.hand.length) return b.hand.length - a.hand.length;
        }
        return !a.isBot ? -1 : 1; // Ưu tiên chăm sóc Khoa & Chuyên!
    });
    return targets[0];
}

// Chọn lá bài giá trị nhất để đòi khi đánh Bộ Ba
function pickBestCardToDemand(bot, target) {
    if (target && target.markedCard && !["BOMB", "DEVILCAT", "IMPLODING_BOMB"].includes(target.markedCard)) {
        return target.markedCard;
    }
    const priorities = ["GODCAT", "DEFUSE", "ZOMBIE_KITTEN", "SUPER_SKIP", "TARGET_ATTACK", "ATTACK_DEAD", "NOPE", "ATTACK", "SEE_5X", "ALTER_5X"];
    if (botIQLevel >= 300 && target) {
        for (const key of priorities) {
            if (target.hand.includes(key)) return key;
        }
    }
    return "DEFUSE";
}

function pickBestCardFromDiscardPile(bot) {
    if (!G.discardPile || G.discardPile.length === 0) return null;
    const priorityOrder = ["DEFUSE", "ZOMBIE_KITTEN", "SUPER_SKIP", "ATTACK_DEAD", "TARGET_ATTACK", "ATTACK", "NOPE", "CATOMIC_BOMB", "ARMAGEDDON", "SEE_5X", "ALTER_5X"];
    for (const key of priorityOrder) {
        if (G.discardPile.includes(key)) return key;
    }
    return G.discardPile[G.discardPile.length - 1];
}

// Chọn lá bài khôn ngoan nhất khi Bot phải nộp bài (Thu Gom Rác / Góp Gạo / Cúng Cô Hồn / Xin Xỏ)
function chooseSmartCardToContribute(bot, mode = "GARBAGE_COLLECTION") {
    if (!bot || bot.hand.length === 0) return 0;

    // 1. Nếu là THU GOM RÁC (Garbage Collection) hoặc GÓP GẠO (Potluck) mà Bot đang ôm BOMB (nhờ Streaking Kitten):
    // Quăng ngay quả BOMB đó vào chồng bài để vừa nhẹ nợ vừa bẫy cả bàn!
    if (mode === "GARBAGE_COLLECTION" || mode === "POTLUCK") {
        const bombIdx = bot.hand.findIndex(k => k === "BOMB" || k === "DEVILCAT");
        if (bombIdx !== -1) return bombIdx;
    }

    // 2. Tìm lá Mèo lẻ (chỉ có 1 lá, không phải WildCat) vô dụng nhất để thí
    const singletonCatIdx = bot.hand.findIndex(k => {
        const c = CARD_INFO[k];
        if (!c || !c.isCat || c.isWildCat) return false;
        return bot.hand.filter(x => x === k).length === 1;
    });
    if (singletonCatIdx !== -1) return singletonCatIdx;

    // 3. Tìm các lá ít quan trọng hơn (không bao giờ tự nộp Defuse, Zombie, Godcat, Streaking Kitten, Bomb)
    const expendableOrder = ["MARK", "REVEAL_FUTURE", "SHARE_FUTURE", "POTLUCK", "GARBAGE_COLLECTION", "FAVOR", "SHUFFLE", "SEE", "CURSE_CAT_BUTT", "SWAP_TOP_BOTTOM"];
    for (const expKey of expendableOrder) {
        const idx = bot.hand.indexOf(expKey);
        if (idx !== -1) return idx;
    }

    const safeIdx = bot.hand.findIndex(k => !["DEFUSE", "ZOMBIE_KITTEN", "GODCAT", "STREAKING_KITTEN", "BOMB", "DEVILCAT", "SUPER_SKIP", "NOPE"].includes(k));
    if (safeIdx !== -1) return safeIdx;

    const nonFatalIdx = bot.hand.findIndex(k => !["STREAKING_KITTEN", "BOMB", "DEVILCAT", "DEFUSE", "ZOMBIE_KITTEN"].includes(k));
    return nonFatalIdx !== -1 ? nonFatalIdx : 0;
}

// Tính toán vị trí nhét Mèo Nổ hiểm độc nhất khi Bot vừa Gỡ Bom
function chooseSmartBombInsertPosition(bot, bombKey) {
    // Nếu Bot vẫn còn lượt phải rút tiếp (đang bị Attack >= 2 lượt): Nhét xuống đáy hoặc vị trí sau số lượt phải rút!
    if (G.turnsToTake > 1) {
        if (botIQLevel >= 300 && hostDeck.length >= G.turnsToTake) {
            // Nhét ngay dưới số lá mà Bot sắp phải rút để người kế tiếp dính trưởng!
            const targetIdxFromTop = G.turnsToTake - 1;
            const insertPos = Math.max(0, hostDeck.length - targetIdxFromTop);
            hostDeck.splice(insertPos, 0, bombKey);
            bot.chat = `Tao tính đủ ${G.turnsToTake - 1} lá an cho tao rồi, quả bom nằm ngay dưới chờ mày đấy! 😈`;
            return;
        }
        hostDeck.unshift(bombKey);
        bot.chat = "Nhét xuống đáy rút hết lượt Attack đã, tí tao xử tụi mày sau!";
        return;
    }

    // Khi Bot kết thúc lượt (G.turnsToTake === 1):
    const nextId = getNextAlivePlayerId(G.currentTurn);
    const nextPlayer = G.players[nextId];

    // Ở mức 300-400 IQ: Đặt ngay trên ĐỈNH (hoặc vị trí số 2 nếu muốn lừa người kế tiếp chủ quan)
    if (botIQLevel >= 300 && nextPlayer && !nextPlayer.isBot && Math.random() < 0.3 && hostDeck.length >= 2) {
        // Đòn tâm lý: Đặt ở vị trí số 2 từ trên xuống để họ tưởng lá đầu an toàn rồi chủ quan ở lượt kế!
        hostDeck.splice(hostDeck.length - 1, 0, bombKey);
        if (botMemory.knownQueue.length >= 1) botMemory.knownQueue.splice(1, 0, bombKey);
        bot.chat = `Tao đặt ngay trên đỉnh đấy ${nextPlayer.name}, giỏi thì rút đi! 😏`;
    } else {
        hostDeck.push(bombKey);
        botMemory.knownTopCardIsBomb = true;
        botMemory.knownSafeTopCards = 0;
        botMemory.knownQueue.unshift(bombKey);
        bot.chat = `Quà tặng đặc biệt ngay trên đỉnh bộ bài cho ${nextPlayer ? nextPlayer.name : 'người tiếp theo'}! 😈`;
    }
}

// QUYẾT ĐỊNH DÙNG NOPE SIÊU XẢO QUYỆT (LETHAL NOPE TRAP)
function shouldBotPlayNope(bot, actor, actionType, targetObj, currentNopeCount) {
    if (botIQLevel <= 100 && Math.random() < 0.55) return false; // 100 IQ phản xạ chậm

    const nextPlayerId = getNextAlivePlayerId(G.currentTurn);
    const topKnown = botMemory.knownQueue.length > 0 ? botMemory.knownQueue[0] : null;
    const isTopDeadly = G.topIsFaceUpImploding || botMemory.knownTopCardIsBomb || (topKnown && (topKnown.includes("BOMB") || topKnown === "DEVILCAT"));
    const bombsInDeck = hostDeck.filter(k => k === "BOMB" || k === "DEVILCAT" || k.includes("IMPLODING_BOMB")).length;
    const bombProb = hostDeck.length > 0 ? (bombsInDeck / hostDeck.length) : 0;

    // TRƯỜNG HỢP 1: Chiêu đang có hiệu lực (nopeCount chẵn -> Bot đánh Nope để HỦY chiêu của đối thủ)
    if (currentNopeCount % 2 === 0) {
        if (bot.id === actor.id) return false;

        // 1A. BẪY NOPE CHÍ MẠNG (400 IQ): Đỉnh bài đang là BOM (hoặc xác suất bom >= 50%), mà người đang đi lượt định đánh SKIP / ATTACK / REVERSE / DRAW_BOTTOM /SHUFFLE / ALTER để trốn!
        if (botIQLevel >= 300 && (isTopDeadly || bombProb >= 0.5) && actor.id === G.currentTurn) {
            if (["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "REVERSE", "DRAW_BOTTOM", "SHUFFLE", "ALTER_3X", "ALTER_5X", "SWAP_TOP_BOTTOM", "BURY", "DIG_DEEPER", "RAISING_HECK"].includes(actionType)) {
                bot.chat = `Định chạy trốn quả Mèo Nổ trên đỉnh hả ${actor.name}? Ăn NOPE rồi bốc bom đi cưng! 💀`;
                return true;
            }
        }

        // 1B. Đối thủ đánh Attack / Target Attack đẩy lượt rút sang mình
        const isAttackingMe = (["ATTACK", "ATTACK_DEAD"].includes(actionType) && nextPlayerId === bot.id) ||
                              (actionType === "TARGET_ATTACK" && targetObj && targetObj.id === bot.id);
        if (isAttackingMe && (isTopDeadly || bombProb >= 0.22 || !bot.hand.includes("DEFUSE"))) {
            bot.chat = `Đừng hòng đẩy锅 sang cho tao ${actor.name}! NOPE! 🛑`;
            return true;
        }

        // 1C. Đối thủ đánh Bộ Ba (đòi đích danh Defuse/Godcat) hoặc Mù Bài / Của Tao Nhé / Ngày Tận Thế vào mình
        const isTargetingMe = targetObj && targetObj.id === bot.id;
        if (isTargetingMe && ["THREE_OF_A_KIND", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "ARMAGEDDON"].includes(actionType)) {
            bot.chat = `Mơ đi mà đụng vào bài của tao nhé ${actor.name}! NOPE! 🛑`;
            return true;
        }
        if (isTargetingMe && ["PAIR", "FAVOR"].includes(actionType) && (bot.hand.length <= 3 || !bot.hasCrown)) {
            if (botIQLevel >= 300 || Math.random() < 0.65) {
                bot.chat = `Cất cái tay đạo chích lại ngay ${actor.name}! NOPE!`;
                return true;
            }
        }

        // 1D. Đối thủ đánh Bộ 5 lá đào mộ hoặc Catomic Bomb khi mình ngồi ngay sau
        if (actionType === "FIVE_OF_A_KIND" && !actor.isBot) {
            bot.chat = `Không có chuyện đào mộ lấy lại Gỡ Bom đâu ${actor.name}! NOPE!`;
            return true;
        }
        if (actionType === "CATOMIC_BOMB" && nextPlayerId === bot.id) {
            bot.chat = `Định rải Bom Nguyên Tử lên đầu tao à? NOPE thẳng mặt!`;
            return true;
        }
    }
    // TRƯỜNG HỢP 2: Chiêu của chính Bot vừa bị đối thủ Nope (nopeCount lẻ -> Bot đánh Nope chồng lên tạo YUP!)
    else {
        if (bot.id === actor.id && botIQLevel >= 200) {
            if (isTopDeadly || G.turnsToTake > 1 || ["THREE_OF_A_KIND", "FIVE_OF_A_KIND", "SUPER_SKIP", "TARGET_ATTACK", "ATTACK_DEAD"].includes(actionType)) {
                bot.chat = `NOPE CHỒNG NOPE = YUP! Chiêu của tao vẫn nổ nhé! 🔥`;
                return true;
            }
        }
    }

    return false;
}

async function callLLMBrain(systemPrompt, userPrompt) {
    const apiKey = document.getElementById("ai-key-input")?.value.trim();

    if (apiKey && apiKey.startsWith("AIza")) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 1600);
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: systemPrompt }] },
                    contents: [{ parts: [{ text: userPrompt }] }],
                    generationConfig: { responseMimeType: "application/json", temperature: 0.75 }
                }),
                signal: controller.signal
            });
            clearTimeout(timeoutId);
            if (res.ok) {
                const data = await res.json();
                const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
                if (text) return JSON.parse(text);
            }
        } catch (err) {}
    }

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1600);
        const res = await fetch("https://text.pollinations.ai/openai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: "openai",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ],
                response_format: { type: "json_object" },
                temperature: 0.75
            }),
            signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (res.ok) {
            const data = await res.json();
            const content = data.choices?.[0]?.message?.content;
            if (content) return JSON.parse(content);
        }
    } catch (err) {}

    return null;
}

function getLegalActionsForBot(bot) {
    const actions = [];
    const seenKeys = new Set();

    if (canPlayFiveDifferentCats(bot.hand) && G.discardPile && G.discardPile.length > 0) {
        const firstCat = bot.hand.find(k => CARD_INFO[k] && CARD_INFO[k].isCat);
        if (firstCat) {
            actions.push({
                code: `FIVE:${firstCat}`,
                desc: `Đánh Bộ 5 Lá Mèo Khác Nhau -> Lấy lại 1 lá từ Khay Bài Đã Đánh.`
            });
        }
    }

    const hasTargetWithCards = G.players.some(x => x.alive && x.id !== bot.id && (x.hand.length > 0 || (x.hasCrown && x.crownStash.length > 0)));
    const deadPlayersCount = G.players.filter(x => !x.alive).length;

    bot.hand.forEach(cardKey => {
        if (seenKeys.has(cardKey)) return;
        seenKeys.add(cardKey);

        const c = CARD_INFO[cardKey];
        if (!c) return;

        if (["DEFUSE", "ZOMBIE_KITTEN", "NOPE", "STREAKING_KITTEN", "BOMB", "DEVILCAT"].includes(cardKey)) {
            return;
        }
        if (cardKey === "CLONE" && !G.lastActionCard) return;
        if (cardKey === "BURY" && bot.takeThatFrom !== null) return;
        if (["ATTACK_DEAD", "GRAVE_ROBBER", "FEED_DEAD"].includes(cardKey) && deadPlayersCount === 0) return;

        // Nếu Bot cầm GODCAT (Thần Mèo): Có thể biến hình thành các siêu thẻ bài!
        if (cardKey === "GODCAT") {
            ["SUPER_SKIP", "TARGET_ATTACK", "ALTER_5X", "CATOMIC_BOMB", "FAVOR"].forEach(mKey => {
                actions.push({
                    code: `GODMORPH:${mKey}`,
                    desc: `Dùng Thần Mèo (Godcat) hóa thành ${CARD_INFO[mKey].vnName}!`
                });
            });
        }

        if (c.isCat) {
            const maxCombo = getCatComboMaxCount(bot.hand, cardKey);
            if (maxCombo >= 2 && hasTargetWithCards) {
                actions.push({
                    code: `PAIR:${cardKey}`,
                    desc: `Đánh Đôi ${c.vnName} -> Cướp ngẫu nhiên 1 lá từ đối thủ.`
                });
            }
            if (maxCombo >= 3 && hasTargetWithCards) {
                actions.push({
                    code: `TRIPLE:${cardKey}`,
                    desc: `Đánh Bộ Ba ${c.vnName} -> Đòi đích danh 1 lá bài từ đối thủ.`
                });
            }
        } else {
            if (["FAVOR", "MARK"].includes(cardKey) && !hasTargetWithCards) return;
            actions.push({
                code: `SINGLE:${cardKey}`,
                desc: `Đánh lá ${c.vnName} (${cardKey}): ${c.quote}`
            });
        }
    });

    actions.push({
        code: "DRAW",
        desc: "Kết thúc lượt và Rút 1 lá bài từ đỉnh chồng bài."
    });

    return actions;
}

// BỘ NÃO PHÂN TÍCH NƯỚC ĐI 400 IQ
function computeGrandmasterMove(p, legalActions) {
    const validCodes = legalActions.map(a => a.code);
    const stealTarget = pickBestTargetForBot(p, true, false) || pickBestTargetForBot(p, false, false);
    const attackTarget = pickBestTargetForBot(p, false, true) || stealTarget;
    const hasDefuse = p.hand.includes("DEFUSE") || p.hand.includes("ZOMBIE_KITTEN") || p.hand.includes("GODCAT");

    const bombsInDeck = hostDeck.filter(k => k === "BOMB" || k === "DEVILCAT" || k.includes("IMPLODING_BOMB")).length;
    const bombProb = hostDeck.length > 0 ? Math.round((bombsInDeck / hostDeck.length) * 100) : 0;

    // Ở mức 100 IQ: Đôi khi đánh ngẫu nhiên cho vui
    if (botIQLevel === 100 && Math.random() < 0.45) {
        return { code: "DRAW", targetId: null, demandedKey: null, reason: "Cứ rút đại xem nhân phẩm thế nào!" };
    }

    const topKnownCard = botMemory.knownQueue.length > 0 ? botMemory.knownQueue[0] : null;
    const isTopGuaranteedBomb = G.topIsFaceUpImploding || botMemory.knownTopCardIsBomb || (topKnownCard && (topKnownCard.includes("BOMB") || topKnownCard === "DEVILCAT"));
    const isTopGuaranteedSafe = !isTopGuaranteedBomb && (botMemory.knownSafeTopCards > 0 || (topKnownCard && !topKnownCard.includes("BOMB") && topKnownCard !== "DEVILCAT"));

    // 1. ĐỘI VƯƠNG MIỆN BẢO VỆ NGAY LẬP TỨC
    if (validCodes.includes("SINGLE:TOWER_OF_POWER")) {
        return { code: "SINGLE:TOWER_OF_POWER", targetId: null, demandedKey: null, reason: "Đội Tháp Quyền Lực lên đầu chống đạo chích!" };
    }

    // 2. NẾU CÓ MÈO SỦA (BARKING KITTEN) -> Đánh ngay không tốn lượt để kích nổ đối thủ!
    if (validCodes.includes("SINGLE:BARKING_KITTEN")) {
        return { code: "SINGLE:BARKING_KITTEN", targetId: attackTarget?.id ?? null, demandedKey: null, reason: "Gâu Gâu! Kích nổ Mèo Sủa dò tìm nạn nhân!" };
    }

    // 3. NẾU ĐỦ BỘ 5 LÁ MÈO VÀ TRONG MỘ CÓ DEFUSE / ZOMBIE / SUPER_SKIP / ATTACK -> Thu hồi ngay!
    const fiveMove = validCodes.find(c => c.startsWith("FIVE:"));
    const bestGraveCard = pickBestCardFromDiscardPile(p);
    if (fiveMove && bestGraveCard && ["DEFUSE", "ZOMBIE_KITTEN", "SUPER_SKIP", "ATTACK_DEAD", "TARGET_ATTACK", "NOPE"].includes(bestGraveCard)) {
        return { code: fiveMove, targetId: null, demandedKey: bestGraveCard, reason: `Đánh Bộ 5 lá đào mộ thu hồi ${CARD_INFO[bestGraveCard]?.vnName}!` };
    }

    // 4. NẾU ĐỦ BỘ 3 LÁ MÈO -> Chỉ định lột thẳng DEFUSE / GODCAT của Khoa hoặc Chuyên!
    const tripleMove = validCodes.find(c => c.startsWith("TRIPLE:"));
    if (tripleMove && stealTarget) {
        const dKey = pickBestCardToDemand(p, stealTarget);
        return { code: tripleMove, targetId: stealTarget.id, demandedKey: dKey, reason: `Đánh Bộ Ba lột đích danh lá ${CARD_INFO[dKey]?.vnName} của ${stealTarget.name}!` };
    }

    // 5. KHI BIẾT CHẮC ĐỈNH BÀI LÀ MÈO NỔ (100% NGUY HIỂM):
    if (isTopGuaranteedBomb) {
        // Ưu tiên 1: Nếu đang bị dồn nhiều lượt (turnsToTake > 1), dùng lá xóa sạch/chuyển toàn bộ lượt!
        const multiEscapes = ["SINGLE:SUPER_SKIP", "SINGLE:ATTACK_DEAD", "SINGLE:TARGET_ATTACK", "SINGLE:ATTACK", "GODMORPH:SUPER_SKIP", "GODMORPH:TARGET_ATTACK"];
        for (const esc of multiEscapes) {
            if (validCodes.includes(esc)) {
                return { code: esc, targetId: attackTarget?.id ?? null, demandedKey: null, reason: "Đỉnh bài đang có Mèo Nổ! Chuyển quả bom này sang cho đối thủ gánh!" };
            }
        }
        // Ưu tiên 2: Nếu chỉ cần qua 1 lượt:
        const singleEscapes = ["SINGLE:SKIP", "SINGLE:REVERSE", "SINGLE:DRAW_BOTTOM", "SINGLE:RAISING_HECK", "SINGLE:DIG_DEEPER", "SINGLE:BURY", "SINGLE:ARMAGEDDON", "SINGLE:CATOMIC_BOMB"];
        for (const esc of singleEscapes) {
            if (validCodes.includes(esc)) {
                return { code: esc, targetId: attackTarget?.id ?? null, demandedKey: "SELF", reason: "Né quả Mèo Nổ ngay trên đỉnh bộ bài!" };
            }
        }
        // Ưu tiên 3: Phá đỉnh bài bằng Tráo Đầu Đuôi / Sửa Tương Lai / Xào Bài / Thu Gom Rác
        const deckResets = ["SINGLE:SWAP_TOP_BOTTOM", "SINGLE:ALTER_5X", "SINGLE:ALTER_3X", "SINGLE:SHARE_FUTURE", "SINGLE:SHUFFLE", "SINGLE:GARBAGE_COLLECTION", "SINGLE:GRAVE_ROBBER"];
        for (const dr of deckResets) {
            if (validCodes.includes(dr)) {
                return { code: dr, targetId: null, demandedKey: null, reason: "Đỉnh bài có Bom, phải tráo hoặc xào bay quả Bom đi ngay!" };
            }
        }
    }

    // 6. KHI BIẾT CHẮC ĐỈNH BÀI AN TOÀN 100%:
    // Tuyệt đối tiết kiệm Skip/Attack! Chỉ đánh bài cướp bóc (Favor / Pair) hoặc gắn bẫy nếu có, rồi Rút luôn!
    if (isTopGuaranteedSafe) {
        if (validCodes.includes("SINGLE:FAVOR") && stealTarget) {
            return { code: "SINGLE:FAVOR", targetId: stealTarget.id, demandedKey: null, reason: "Xin nhẹ 1 lá bài trước khi rút lá an toàn trên đỉnh!" };
        }
        const pairMove = validCodes.find(c => c.startsWith("PAIR:"));
        if (pairMove && stealTarget && getCatComboMaxCount(p.hand, pairMove.split(":")[1]) === 2) {
            return { code: pairMove, targetId: stealTarget.id, demandedKey: null, reason: "Đánh Đôi cướp 1 lá bài của đối thủ rồi rút đỉnh bài an toàn!" };
        }
        return { code: "DRAW", targetId: null, demandedKey: null, reason: "Đã đọc vị lá trên cùng an toàn 100%, giữ bài phòng thủ và Rút luôn!" };
    }

    // 7. NẾU ĐANG ÔM BOM TRÊN TAY (DO STREAKING KITTEN) MÀ CÓ THU GOM RÁC (GARBAGE COLLECTION) -> Tống quả bom vào bộ bài ngay!
    if ((p.hand.includes("BOMB") || p.hand.includes("DEVILCAT")) && validCodes.includes("SINGLE:GARBAGE_COLLECTION")) {
        return { code: "SINGLE:GARBAGE_COLLECTION", targetId: null, demandedKey: null, reason: "Dùng Thu Gom Rác âm thầm trả quả Mèo Nổ trên tay vào lại chồng bài!" };
    }

    // 8. CƯỚP BÀI LÀM GIÀU (FAVOR / PAIR / MARK)
    if (validCodes.includes("SINGLE:FAVOR") && stealTarget) {
        return { code: "SINGLE:FAVOR", targetId: stealTarget.id, demandedKey: null, reason: `Ép ${stealTarget.name} phải cống nạp 1 lá bài!` };
    }
    const pairMove = validCodes.find(c => c.startsWith("PAIR:"));
    if (pairMove && stealTarget && (!hasDefuse || p.hand.length <= 6 || p.personaStyle === "heist_king" || Math.random() < 0.75)) {
        return { code: pairMove, targetId: stealTarget.id, demandedKey: null, reason: `Đánh Đôi cướp bài của ${stealTarget.name}!` };
    }

    // 9. KHI XÁC SUẤT BOM CAO (>= 20%) HOẶC CHƯA CÓ DEFUSE HOẶC BỊ ATTACK -> SOI BÀI TRƯỚC KHI RÚT!
    if (bombProb >= 20 || !hasDefuse || G.turnsToTake > 1 || p.personaStyle === "trap_master") {
        const scouts = ["SINGLE:CLAIRVOYANCE", "SINGLE:SEE_5X", "SINGLE:SEE", "SINGLE:ALTER_5X", "SINGLE:ALTER_3X", "SINGLE:SHARE_FUTURE", "SINGLE:REVEAL_FUTURE"];
        for (const sc of scouts) {
            if (validCodes.includes(sc)) {
                return { code: sc, targetId: null, demandedKey: null, reason: `Xác suất bom ${bombProb}%, soi đỉnh bài để tính đường gài bẫy!` };
            }
        }
    }

    // 10. NẾU BỊ ATTACK (PHẢI RÚT >= 2 LƯỢT) HOẶC XÁC SUẤT BOM RẤT CAO (>= 35%) HOẶC KHÔNG CÓ DEFUSE -> TUNG BÀI NÉ LƯỢT!
    if (G.turnsToTake > 1 || (!hasDefuse && bombProb >= 22) || bombProb >= 36) {
        const escapes = ["SINGLE:SUPER_SKIP", "SINGLE:ATTACK_DEAD", "SINGLE:TARGET_ATTACK", "SINGLE:ATTACK", "SINGLE:DIG_DEEPER", "SINGLE:DRAW_BOTTOM", "SINGLE:RAISING_HECK", "SINGLE:BURY", "SINGLE:SKIP", "SINGLE:REVERSE", "SINGLE:ARMAGEDDON", "SINGLE:CATOMIC_BOMB"];
        for (const esc of escapes) {
            if (validCodes.includes(esc)) {
                return { code: esc, targetId: attackTarget?.id ?? null, demandedKey: "SELF", reason: "Tình thế nguy hiểm, tung tuyệt chiêu né lượt rút và dồn ép đối thủ!" };
            }
        }
    }

    // 11. ĐÁNH CÁC LÁ QUẤY RỐI ĐỐI THỦ (MARK / CURSE / ILL_TAKE_THAT)
    const harass = ["SINGLE:MARK", "SINGLE:CURSE_CAT_BUTT", "SINGLE:ILL_TAKE_THAT"];
    for (const hr of harass) {
        if (validCodes.includes(hr) && attackTarget && Math.random() < 0.7) {
            return { code: hr, targetId: attackTarget.id, demandedKey: null, reason: `Gắn hiệu ứng xấu làm tê liệt ${attackTarget.name}!` };
        }
    }

    return { code: "DRAW", targetId: null, demandedKey: null, reason: `Xác suất bom chỉ ${bombProb}% và đang nắm đằng chuôi, tự tin rút bài!` };
}

// ==================== LOGIC LƯỢT ĐI CỦA BOT ====================
async function botTurnLogic() {
    if (G.winner || G.pendingNope || G.waitingFavor || G.waitingInsert || G.waitingAlter || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute) return;
    const p = G.players[G.currentTurn];
    if (!p || !p.alive || !p.isBot) return;

    const capturedEpoch = G.matchEpoch;
    const capturedTurnId = p.id;

    p.thinking = true;
    syncState();

    const legalActions = getLegalActionsForBot(p);
    const gmMove = computeGrandmasterMove(p, legalActions);

    const livingOpponents = G.players.filter(x => x.alive && x.id !== p.id).map(x => ({
        id: x.id,
        name: x.name,
        cardCount: x.hand.length,
        exposedCard: x.markedCard || "Không"
    }));

    const systemPrompt = `Bạn là Kiện Tướng Mèo Nổ ${botIQLevel} IQ tên "${p.name}", nhân cách ván này: "${p.persona}". Bạn đang đấu với Khoa (nam) và Chuyên (nữ).
Nước đi tối ưu đã tính toán: "${gmMove.code}" (Lý do: ${gmMove.reason}).
Hãy phát biểu 1 câu chat thật sắc sảo, xảo quyệt, hài hước (dưới 14 từ) đúng với tính cách và nước đi đó!
Trả lời JSON:
{
  "chosenActionCode": "${gmMove.code}",
  "targetId": ${gmMove.targetId !== null ? gmMove.targetId : 0},
  "demandedCardKey": "${gmMove.demandedKey || "DEFUSE"}",
  "chat": "Câu nói xảo quyệt của bạn"
}`;

    const userPrompt = `Còn ${hostDeck.length} lá trong bộ bài, phải rút ${G.turnsToTake} lượt. Đối thủ: ${JSON.stringify(livingOpponents)}.`;

    const [aiDecision] = await Promise.all([
        callLLMBrain(systemPrompt, userPrompt),
        new Promise(r => setTimeout(r, 1450))
    ]);

    p.thinking = false;

    if (G.matchEpoch !== capturedEpoch || G.winner || G.currentTurn !== capturedTurnId || !p.alive ||
        G.pendingNope || G.waitingFavor || G.waitingInsert || G.waitingAlter || G.waitingStealPick || G.waitingDiscardPick || G.waitingSpecialDecision || G.waitingMassContribute) {
        return;
    }

    let selectedCode = gmMove.code;
    if (aiDecision && aiDecision.chat) {
        p.chat = aiDecision.chat;
        p.customAIChatUsed = true;
    } else {
        p.chat = gmMove.reason;
        p.customAIChatUsed = true;
    }

    if (selectedCode === "DRAW") {
        executeDraw(p, false);
        return;
    }

    const [modeStr, rawKey] = selectedCode.split(":");
    const isGodMorph = (modeStr === "GODMORPH");
    const cardKey = isGodMorph ? "GODCAT" : rawKey;
    const morphKey = isGodMorph ? rawKey : null;
    const comboCount = modeStr === "FIVE" ? 5 : (modeStr === "TRIPLE" ? 3 : (modeStr === "PAIR" ? 2 : 1));

    let targetId = gmMove.targetId;
    const validTargets = G.players.filter(x => x.alive && x.id !== p.id);
    if (!validTargets.some(t => t.id === targetId)) {
        targetId = validTargets.length > 0 ? validTargets[0].id : null;
    }
    if (cardKey === "FEED_DEAD") {
        const deadT = G.players.find(x => !x.alive);
        targetId = deadT ? deadT.id : null;
    }

    let demandedCardKey = gmMove.demandedKey || "DEFUSE";
    if (comboCount === 5) {
        demandedCardKey = pickBestCardFromDiscardPile(p) || "DEFUSE";
    } else if (cardKey === "ARMAGEDDON") {
        demandedCardKey = Math.random() < 0.5 ? "SELF" : "TARGET";
    }

    const effectiveKeyForTarget = morphKey || ((cardKey === "CLONE" && G.lastActionCard) ? G.lastActionCard : cardKey);
    const needTarget = (comboCount === 2 || comboCount === 3) || ["FAVOR", "TARGET_ATTACK", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "FEED_DEAD", "ARMAGEDDON"].includes(effectiveKeyForTarget);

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

function generateSmartContextualChat(bot, actionKey, targetObj, isDanger) {
    const tName = targetObj ? targetObj.name : "Khoa";
    if (actionKey === "DRAW") return `[${bot.personaTitle || 'Cao Thủ'}]: Tính toán hết rồi, rút lá này an toàn 100%!`;
    return `[${bot.personaTitle || 'Cao Thủ'}]: Tung ${CARD_INFO[actionKey]?.vnName || actionKey}, đỡ sao nổi ${tName}!`;
}