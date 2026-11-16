// ==================== DỮ LIỆU ĐẦY ĐỦ 100% 45 FILE ẢNH & LUẬT CHUẨN 5 BẢN MỞ RỘNG ====================
const CARD_INFO = {
    DEFUSE: {
        vnName: "GỠ BOM", isCat: false, bg: "bg-lime-600", icon: "🛡️", fxType: "DEFUSE",
        imgs: ["Defuse-Via-3AM-Flatulence.jpg"],
        quote: "Dùng tia Laser hoặc đánh rắm lúc 3h sáng để làm dịu Mèo Nổ và bí mật nhét lại vào bộ bài."
    },
    NOPE: {
        vnName: "KHÔNG! (NOPE)", isCat: false, bg: "bg-red-600", icon: "🛑", fxType: "NOPE",
        imgs: ["Nope-A-Jackanope-Bounds-into-the-Room.jpg"],
        quote: "Vô hiệu hóa chiêu của người khác vừa đánh ra! Đánh chồng Nope để tạo YUP!"
    },
    ATTACK: {
        vnName: "TẤN CÔNG 2X", isCat: false, bg: "bg-orange-600", icon: "⚡", fxType: "SLASH",
        imgs: ["Attack-Bear-o-Dactyl.jpg"],
        quote: "Kết thúc lượt không cần rút. Bắt người kế tiếp gánh 2 lượt (Cộng dồn nếu đang bị Attack)!"
    },
    SKIP: {
        vnName: "BỎ LƯỢT", isCat: false, bg: "bg-blue-600", icon: "👟", fxType: "SPEED",
        imgs: ["Skip-Commandeer-a-Bunnyraptor.jpg"],
        quote: "Kết thúc 1 lượt ngay lập tức mà không cần rút bài!"
    },
    FAVOR: {
        vnName: "XIN XỎ", isCat: false, bg: "bg-slate-800", icon: "🥺", fxType: "HEIST",
        imgs: ["Favor-Fall-So-Deeply-in-Love.jpg"],
        quote: "Ép 1 người chơi khác phải tự chọn 1 lá bài trên tay họ đưa cho bạn."
    },
    SHUFFLE: {
        vnName: "XÀO BÀI", isCat: false, bg: "bg-amber-800", icon: "🔀", fxType: "TORNADO",
        imgs: [
            "Shuffle-Now-Don-t-Completely-Unravel.jpg",
            "Shuffle-A-Kraken-Emerges-and-Hes-Super-Upset.jpg"
        ],
        quote: "Trộn tung chồng bài rút lên để không ai biết thứ tự các lá bài!"
    },
    SEE: {
        vnName: "XEM TƯƠNG LAI 3X", isCat: false, bg: "bg-pink-600", icon: "🔮", fxType: "PORTAL",
        imgs: [
            "See-the-Future-Ask-the-All-Seeing-Goat-Wizard.jpg",
            "See-the-Future-Behold-the-Angler-Pig.jpg"
        ],
        quote: "Bí mật nhìn trước 3 lá bài đầu tiên trên đỉnh bộ bài."
    },
    CAT_BEARD: {
        vnName: "MÈO RÂU", isCat: true, bg: "bg-amber-700", icon: "🧔", fxType: "HEIST",
        imgs: ["Beard-Cat.jpg"],
        quote: "Đánh 2 lá cùng loại (Cướp bài), 3 lá cùng loại (Đòi đích danh), hoặc 5 lá khác nhau (Lục bài đã đánh)!"
    },
    CAT_TACO: {
        vnName: "MÈO TACO", isCat: true, bg: "bg-yellow-500", icon: "🌮", fxType: "HEIST",
        imgs: [],
        svg: `<svg viewBox="0 0 100 80" class="w-full h-full"><rect width="100" height="80" fill="#fef9c3"/><path d="M15,62 A35,35 0 0,1 85,62 Z" fill="#facc15" stroke="#ca8a04" stroke-width="3"/><text x="34" y="55" font-size="30">🐱</text><text x="18" y="58" font-size="16">🥬</text><text x="64" y="58" font-size="16">🍅</text></svg>`,
        quote: "Đánh Đôi (2 lá), Bộ Ba (3 lá đòi đích danh) hoặc Bộ 5 lá khác nhau (Lấy từ khay bài đánh)!"
    },
    CAT_RAINBOW: {
        vnName: "MÈO CẦU VỒNG", isCat: true, bg: "bg-teal-600", icon: "🌈", fxType: "HEIST",
        imgs: [],
        svg: `<svg viewBox="0 0 100 80" class="w-full h-full"><rect width="100" height="80" fill="#ccfbf1"/><path d="M45,40 Q75,40 95,75" stroke="#ef4444" stroke-width="6" fill="none"/><path d="M45,46 Q70,46 88,75" stroke="#eab308" stroke-width="6" fill="none"/><path d="M45,52 Q65,52 80,75" stroke="#3b82f6" stroke-width="6" fill="none"/><text x="12" y="55" font-size="34">🐱</text></svg>`,
        quote: "Đánh Đôi (2 lá), Bộ Ba (3 lá đòi đích danh) hoặc Bộ 5 lá khác nhau (Lấy từ khay bài đánh)!"
    },
    CAT_POTATO: {
        vnName: "MÈO KHOAI TÂY", isCat: true, bg: "bg-stone-600", icon: "🥔", fxType: "HEIST",
        imgs: [],
        svg: `<svg viewBox="0 0 100 80" class="w-full h-full"><rect width="100" height="80" fill="#f5f5f4"/><ellipse cx="50" cy="42" rx="34" ry="24" fill="#d6d3d1" stroke="#78716c" stroke-width="3"/><text x="33" y="52" font-size="30">🐱</text></svg>`,
        quote: "Đánh Đôi (2 lá), Bộ Ba (3 lá đòi đích danh) hoặc Bộ 5 lá khác nhau (Lấy từ khay bài đánh)!"
    },
    CAT_MELON: {
        vnName: "MÈO DƯA HẤU", isCat: true, bg: "bg-green-700", icon: "🍉", fxType: "HEIST",
        imgs: [],
        svg: `<svg viewBox="0 0 100 80" class="w-full h-full"><rect width="100" height="80" fill="#dcfce7"/><path d="M15,32 A35,35 0 0,0 85,32 Z" fill="#ef4444" stroke="#16a34a" stroke-width="5"/><text x="34" y="46" font-size="28">🐱</text><text x="62" y="66" font-size="20">🍉</text></svg>`,
        quote: "Đánh Đôi (2 lá), Bộ Ba (3 lá đòi đích danh) hoặc Bộ 5 lá khác nhau (Lấy từ khay bài đánh)!"
    },
    BOMB: {
        vnName: "MÈO NỔ!", isCat: false, bg: "bg-black", icon: "💣", fxType: "NUKE",
        imgs: ["Exploding-Kitten-Alien.jpg"],
        quote: "Nếu không có Gỡ Bom (hoặc Mèo Zombie / Thần Mèo / Mèo Chạy Rông), bạn sẽ nổ banh xác!"
    },
    DEVILCAT: {
        vnName: "QUỶ MÈO NỔ!", isCat: false, bg: "bg-red-950", icon: "👹", fxType: "NUKE",
        imgs: ["Devilcat-The-Worst-Of-The-Cursed.jpg"],
        quote: "Quỷ Mèo Địa Ngục: Phát nổ ngay lập tức nếu nằm trước mặt bạn trong Ngày Tận Thế!"
    },
    IMPLODING_BOMB: {
        vnName: "MÈO NỔ XÁM", isCat: false, bg: "bg-purple-950", icon: "🕳️", fxType: "NUKE",
        imgs: ["Imploding-Kitten.jpg"],
        quote: "KHÔNG THỂ GỠ & KHÔNG THỂ GIẤU BẰNG MÈO CHẠY RÔNG! Lần 1: Nhét lại lật ngửa. Lần 2 rút trúng: Chết ngay!"
    },
    REVERSE: {
        vnName: "ĐẢO CHIỀU", isCat: false, bg: "bg-indigo-600", icon: "🔄", fxType: "TIMEWARP",
        imgs: ["Reverse-Go-Back-In-Time-And-Steal-A-Pregnant-Dinosaur.jpg"],
        quote: "Đảo ngược chiều vòng đánh và kết thúc 1 lượt mà không cần rút bài!"
    },
    DRAW_BOTTOM: {
        vnName: "RÚT ĐÁY", isCat: false, bg: "bg-sky-700", icon: "⬇️", fxType: "SPEED",
        imgs: ["Draw-from-the-Bottom-Take-a-Big-Bite-of-Your-Coward-Sandwich.jpg"],
        quote: "Kết thúc lượt bằng cách rút lá bài DƯỚI ĐÁY bộ bài!"
    },
    FERAL_CAT: {
        vnName: "MÈO HOANG", isCat: true, isWildCat: true, bg: "bg-amber-600", icon: "😾", fxType: "HEIST",
        imgs: ["Feral-Cat.jpg"],
        quote: "Mèo Đa Năng: Ghép cùng bất kỳ lá Mèo nào để Đánh Đôi (2 lá), Bộ Ba (3 lá) hoặc Bộ 5!"
    },
    ALTER_3X: {
        vnName: "SỬA TƯƠNG LAI 3X", isCat: false, bg: "bg-violet-700", icon: "🪄", fxType: "PORTAL",
        imgs: [
            "Alter-the-Future-Cat-Wizard.jpg",
            "Alter-the-Future-Get-That-Perm-Youve-Always-Wanted.jpg"
        ],
        quote: "Bí mật xem và tự tay sắp xếp lại thứ tự 3 lá bài trên cùng!"
    },
    TARGET_ATTACK: {
        vnName: "TẤN CÔNG CHỈ ĐỊNH", isCat: false, bg: "bg-red-700", icon: "🎯", fxType: "SLASH",
        imgs: ["Targeted-Attack-2x-Deploy-The-Groin-Kicking-Panda-Bear.jpg"],
        quote: "Chọn BẤT KỲ AI trên bàn bắt họ phải gánh 2 lượt (Cộng dồn toàn bộ lượt nếu đang bị Attack)!"
    },
    STREAKING_KITTEN: {
        vnName: "MÈO CHẠY RÔNG", isCat: false, bg: "bg-rose-600", icon: "🏃", fxType: "SPEED",
        imgs: ["Streaking-Kitten.jpg"],
        quote: "Khi giữ lá này trên tay, bạn được bí mật ôm 1 quả Mèo Nổ (Exploding Kitten) mà không chết!"
    },
    SUPER_SKIP: {
        vnName: "SIÊU BỎ LƯỢT", isCat: false, bg: "bg-blue-500", icon: "🚀", fxType: "SPEED",
        imgs: ["Super-Skip-Hitch-A-Ride-on-a-Corgihorse.jpg"],
        quote: "Kết thúc lượt mà không cần rút bài. Nếu đang phải đi nhiều lượt, xóa sạch TẤT CẢ các lượt!"
    },
    SEE_5X: {
        vnName: "XEM TƯƠNG LAI 5X", isCat: false, bg: "bg-pink-700", icon: "👁️", fxType: "PORTAL",
        imgs: ["See-the-Future-Ask-the-All-Seeing-Goat-Wizard.jpg"],
        quote: "Bí mật nhìn trước 5 lá bài đầu tiên trên đỉnh chồng bài rút!"
    },
    ALTER_5X: {
        vnName: "SỬA TƯƠNG LAI 5X", isCat: false, bg: "bg-purple-800", icon: "🌌", fxType: "PORTAL",
        imgs: ["Alter-the-Future-Nikola-Telsa.jpg"],
        quote: "Bí mật xem và sắp xếp lại thứ tự 5 lá bài trên cùng theo ý muốn!"
    },
    SWAP_TOP_BOTTOM: {
        vnName: "TRÁO ĐẦU ĐUÔI", isCat: false, bg: "bg-teal-600", icon: "🔃", fxType: "TIMEWARP",
        imgs: ["Swap-Top-and-Bottom.jpg"],
        quote: "Đổi chỗ lá bài trên cùng và lá dưới đáy bộ bài mà không nhìn!"
    },
    GARBAGE_COLLECTION: {
        vnName: "THU GOM RÁC", isCat: false, bg: "bg-lime-800", icon: "🗑️", fxType: "TORNADO",
        imgs: ["Garbage-Collection.jpg"],
        quote: "Mọi người chơi (kể cả bạn) phải chọn 1 lá bài trên tay (kể cả Mèo Nổ đang giấu) bỏ vào bộ bài rồi xào lên!"
    },
    CATOMIC_BOMB: {
        vnName: "BOM NGUYÊN TỬ", isCat: false, bg: "bg-red-800", icon: "☢️", fxType: "NUKE",
        imgs: ["Catomic-Bomb.jpg"],
        quote: "Lấy toàn bộ Mèo Nổ (Exploding Kittens) ra, xào bộ bài rồi đặt tất cả Mèo Nổ lên ĐỈNH và kết thúc lượt!"
    },
    MARK: {
        vnName: "ĐÁNH DẤU", isCat: false, bg: "bg-orange-600", icon: "🎯", fxType: "MARK",
        imgs: ["Mark.jpg"],
        quote: "Chọn 1 người: Lật ngửa ngẫu nhiên 1 lá bài trên tay họ cho cả bàn cùng nhìn thấy cho tới khi đánh hoặc bị cướp!"
    },
    CURSE_CAT_BUTT: {
        vnName: "MÔNG MÈO (MÙ BÀI)", isCat: false, bg: "bg-stone-700", icon: "🍑", fxType: "BLIND",
        imgs: ["1-Curse-of-the-Cat-Butt.jpg"],
        quote: "Làm ÚP MẶT và xào toàn bộ bài trên tay 1 người cho đến khi họ rút thành công 1 lá bài!"
    },
    BARKING_KITTEN: {
        vnName: "MÈO SỦA (WOOF!)", isCat: false, bg: "bg-pink-600", icon: "🐶", fxType: "NUKE",
        imgs: ["1-Barking-Kitten-Dog-House-New.jpg"],
        quote: "Không thể Nope! Nếu ai đang giữ Mèo Sủa kia, họ NỔ NGAY (phải mất Gỡ Bom hoặc chết)! Nếu không ai có, đặt ngửa chờ nổ!"
    },
    TOWER_OF_POWER: {
        vnName: "THÁP QUYỀN LỰC", isCat: false, bg: "bg-yellow-600", icon: "👑", fxType: "CROWN",
        imgs: ["Tower-of-Power.jpg"],
        quote: "Đội Vương Miện chứa 6 lá dự trữ: Khi bị cướp (Đôi, Bộ Ba, Xin Xỏ), kẻ cướp chỉ lấy được bài trong Vương Miện!"
    },
    PERSONAL_ATTACK: {
        vnName: "TỰ TẤN CÔNG 3X", isCat: false, bg: "bg-amber-700", icon: "🤳", fxType: "SLASH",
        imgs: ["Personal-Attack-Finally-Throw-Up-All-the-Crayons-You-Ate-When-You-Were-A-Kid.jpg"],
        quote: "Tự đánh vào chính mình: Đi 3 lượt liên tiếp (Hoặc đánh tiếp Attack khác để cộng dồn toàn bộ lượt sang đối thủ)!"
    },
    ILL_TAKE_THAT: {
        vnName: "CỦA TAO NHÉ!", isCat: false, bg: "bg-cyan-700", icon: "🧲", fxType: "HEIST",
        imgs: ["Ill-Take-That-A-Hedgehog-Hogs-the-Blankets.jpg"],
        quote: "Đặt trước mặt 1 người: Lần tới họ rút bài phải đưa lá đó cho bạn (Nếu là Mèo Nổ bạn phải Gỡ Bom hoặc chết)!"
    },
    SHARE_FUTURE: {
        vnName: "CHIA SẺ TƯƠNG LAI", isCat: false, bg: "bg-fuchsia-700", icon: "👀", fxType: "PORTAL",
        imgs: ["Share-the-Future-Listen-to-the-Words-of-an-Emo-Emu.jpg"],
        quote: "Bí mật sắp xếp lại 3 lá đầu bộ bài rồi cho người chơi kế tiếp xem trước khi tiếp tục lượt!"
    },
    BURY: {
        vnName: "CHÔN GIẤU", isCat: false, bg: "bg-stone-600", icon: "🕳️", fxType: "TORNADO",
        imgs: ["Bury-Bury-Something-That-Probably-Shouldnt-be-Buried.jpg"],
        quote: "Kết thúc lượt bằng cách rút xem lá trên cùng rồi bí mật chôn nó vào bất kỳ đâu trong chồng bài!"
    },
    POTLUCK: {
        vnName: "GÓP GẠO", isCat: false, bg: "bg-emerald-700", icon: "🍲", fxType: "TORNADO",
        imgs: ["Pot-Luck-Dog-Pile-Until-it-Reaches-the-Stars.jpg"],
        quote: "Bắt đầu từ bạn theo chiều vòng đánh, mỗi người phải chọn 1 lá trên tay đặt úp lên ĐỈNH bộ bài!"
    },
    ZOMBIE_KITTEN: {
        vnName: "MÈO ZOMBIE", isCat: false, bg: "bg-lime-700", icon: "🧟", fxType: "DEFUSE",
        imgs: ["Zombie-Kitten-Always-Land-On-Your-Feet.jpg"],
        quote: "Siêu Gỡ Bom: Cứu bạn khỏi nổ và bắt buộc HỒI SINH 1 người chơi đã chết sống lại cuộc chơi!"
    },
    ATTACK_DEAD: {
        vnName: "TẤN CÔNG VONG HỒN", isCat: false, bg: "bg-red-800", icon: "👻", fxType: "SLASH",
        imgs: ["Attack-Of-The-Dead-Burn-Some-Bread-To-Summon-A-Toast-Ghost.jpg"],
        quote: "Chỉ đánh được khi có người chết! Qua lượt và bắt người kế tiếp rút 3 lượt × Số người đã chết!"
    },
    CLAIRVOYANCE: {
        vnName: "THẤU THỊ WIFI", isCat: false, bg: "bg-fuchsia-600", icon: "📡", fxType: "PORTAL",
        imgs: ["Clairvoyance-Now-Get-Stronger-Wifi-For-Your-Cauldron.jpg"],
        quote: "Biết chính xác vị trí nơi quả Mèo Nổ vừa được giấu / gần nhất trong chồng bài rút!"
    },
    FEED_DEAD: {
        vnName: "CÚNG CÔ HỒN", isCat: false, bg: "bg-emerald-800", icon: "✋", fxType: "HEIST",
        imgs: ["Feed-The-Dead-Give-Your-Friend-A-Hand.jpg"],
        quote: "Chọn 1 người chơi ĐÃ CHẾT: Tất cả người đang sống (trừ bạn) phải chọn 1 lá bài trên tay đưa cho người đó!"
    },
    GRAVE_ROBBER: {
        vnName: "KẺ ĐÀO MỘ", isCat: false, bg: "bg-lime-900", icon: "🪦", fxType: "TORNADO",
        imgs: ["Grave-Robber-Return-The-Terrible-Tie-You-Were-Buried-With.jpg"],
        quote: "Chỉ đánh khi có người chết! Tất cả người ĐÃ CHẾT phải nộp 1 lá bài vào chồng bài rút rồi xào tung lên!"
    },
    ARMAGEDDON: {
        vnName: "NGÀY TẬN THẾ", isCat: false, bg: "bg-orange-700", icon: "☄️", fxType: "NUKE",
        imgs: ["Armageddon-Anything-Can-Become-Armor.jpg"],
        quote: "Đấu trí Thiện - Ác: Chia Godcat & Devilcat cho bạn và 1 đối thủ (họ chọn Giữ hoặc Đổi). Ai dính Devilcat nổ ngay! Kết thúc lượt."
    },
    RAISING_HECK: {
        vnName: "TRIỆU HỒI ĐỊA NGỤC", isCat: false, bg: "bg-rose-800", icon: "🔥", fxType: "TIMEWARP",
        imgs: ["Raising-Heck-Demon.jpg"],
        quote: "Rút xem lá dưới đáy bộ bài: Chọn lấy vào tay HOẶC đặt nó lên ĐỈNH bộ bài! Kết thúc lượt của bạn."
    },
    REVEAL_FUTURE: {
        vnName: "CÔNG KHAI TƯƠNG LAI", isCat: false, bg: "bg-pink-500", icon: "👀", fxType: "PORTAL",
        imgs: ["Reveal-The-Future-Extra-Pair-of-Eyes.jpg"],
        quote: "Lật ngửa 3 lá bài trên cùng cho TẤT CẢ mọi người cùng xem rồi úp lại như cũ!"
    },
    GODCAT: {
        vnName: "THẦN MÈO (GODCAT)", isCat: true, isWildCat: true, bg: "bg-yellow-500", icon: "✨", fxType: "CROWN",
        imgs: ["Godcat-The-Best-Of-The-Blessed.jpg"],
        quote: "Lá bài Quyền Năng Nhất: Biến hình thành BẤT KỲ lá bài nào trong game (trừ Nope), dùng như Gỡ Bom hoặc ghép Mèo!"
    },
    CLONE: {
        vnName: "NHÂN BẢN (CLONE)", isCat: false, bg: "bg-indigo-500", icon: "🧬", fxType: "PORTAL",
        imgs: ["Clone-Find-A-Pair-Of-Nosfera-Twos.jpg"],
        quote: "Biến thành lá bài vừa được đánh ra ngay bên dưới nó trong Khay Bài Đánh!"
    },
    DIG_DEEPER: {
        vnName: "ĐÀO SÂU", isCat: false, bg: "bg-amber-600", icon: "⛏️", fxType: "PORTAL",
        imgs: ["Dig-Deeper-Get-More-Than-You-Bargained-For.jpg"],
        quote: "Rút xem lá trên cùng: Chọn giữ nó (kết thúc lượt), HOẶC bắt buộc rút lá thứ 2 và đặt lá đầu lại lên đỉnh!"
    }
};

const BOT_TEMPLATES = [
    { name: "Mèo Ngáo", avatar: "😼", type: "aggressive", persona: "Cao thủ hổ báo, thích giữ bài tấn công để dồn sát thương vào Khoa, hay cà khịa hài hước." },
    { name: "Thỏ Nhát", avatar: "🐰", type: "scared", persona: "Cao thủ phòng thủ, tính xác suất bom cực kỹ, luôn soi bài và giữ bài thoát hiểm, hay nịnh Chuyên." },
    { name: "Chó Quậy", avatar: "🐶", type: "troll", persona: "Cao thủ cướp bóc, chuyên tích Bộ Đôi / Bộ Ba / Bộ 5 để lột sạch Gỡ Bom của đối thủ." },
    { name: "Cáo Già", avatar: "🦊", type: "troll", persona: "Kiện tướng Mèo Nổ 200 IQ, nhớ từng lá bài trên đỉnh và gài bẫy cực hiểm." }
];

let selectedBotCount = 3;
function selectBotCount(cnt) {
    selectedBotCount = cnt;
    document.querySelectorAll(".bot-cnt-btn").forEach(btn => {
        if (parseInt(btn.dataset.b) === cnt) {
            btn.className = "bot-cnt-btn px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-500 text-black border border-white shadow";
        } else {
            btn.className = "bot-cnt-btn px-2.5 py-1 rounded-xl text-xs font-bold bg-stone-800 text-gray-400 border border-stone-700";
        }
    });
    const totalP = 2 + cnt;
    document.getElementById("bot-count-desc").innerText = `Tổng ${totalP} người chơi (Tự động bỏ chuẩn ${totalP - 1} quả Mèo Nổ)`;
}

function getCardImageSrc(cardKey, seedIdx = 0) {
    const c = CARD_INFO[cardKey];
    if (!c || !c.imgs || c.imgs.length === 0) return "";
    return c.imgs[seedIdx % c.imgs.length];
}

function getCatComboMaxCount(hand, cardKey) {
    const c = CARD_INFO[cardKey];
    if (!c || !c.isCat) return 1;

    const wildCount = hand.filter(k => CARD_INFO[k] && CARD_INFO[k].isWildCat).length;
    if (!c.isWildCat) {
        const sameRegularCount = hand.filter(k => k === cardKey).length;
        return sameRegularCount + wildCount;
    } else {
        let maxReg = 0;
        const regCounts = {};
        hand.forEach(k => {
            if (CARD_INFO[k] && CARD_INFO[k].isCat && !CARD_INFO[k].isWildCat) {
                regCounts[k] = (regCounts[k] || 0) + 1;
                if (regCounts[k] > maxReg) maxReg = regCounts[k];
            }
        });
        return wildCount + maxReg;
    }
}

function canPlayFiveDifferentCats(hand) {
    const distinctRegCats = new Set();
    let wildCount = 0;
    hand.forEach(k => {
        const c = CARD_INFO[k];
        if (c && c.isCat) {
            if (c.isWildCat) wildCount++;
            else distinctRegCats.add(k);
        }
    });
    return (distinctRegCats.size + wildCount) >= 5;
}

function removeFiveDifferentCatsFromHand(hand) {
    const usedRegTypes = new Set();
    const removedCards = [];

    for (let i = hand.length - 1; i >= 0 && removedCards.length < 5; i--) {
        const k = hand[i];
        const c = CARD_INFO[k];
        if (c && c.isCat && !c.isWildCat && !usedRegTypes.has(k)) {
            usedRegTypes.add(k);
            removedCards.push(hand.splice(i, 1)[0]);
        }
    }
    for (let i = hand.length - 1; i >= 0 && removedCards.length < 5; i--) {
        const k = hand[i];
        const c = CARD_INFO[k];
        if (c && c.isWildCat) {
            removedCards.push(hand.splice(i, 1)[0]);
        }
    }
    return removedCards;
}

function removeCatComboCardsFromHand(hand, clickedKey, neededCount) {
    const c = CARD_INFO[clickedKey];
    const removedCards = [];

    if (!c.isWildCat) {
        while (removedCards.length < neededCount && hand.includes(clickedKey)) {
            removedCards.push(hand.splice(hand.indexOf(clickedKey), 1)[0]);
        }
        while (removedCards.length < neededCount) {
            const wIdx = hand.findIndex(k => CARD_INFO[k] && CARD_INFO[k].isWildCat);
            if (wIdx !== -1) {
                removedCards.push(hand.splice(wIdx, 1)[0]);
            } else break;
        }
    } else {
        const regCounts = {};
        let bestRegKey = null, maxReg = 0;
        hand.forEach(k => {
            if (CARD_INFO[k] && CARD_INFO[k].isCat && !CARD_INFO[k].isWildCat) {
                regCounts[k] = (regCounts[k] || 0) + 1;
                if (regCounts[k] > maxReg) { maxReg = regCounts[k]; bestRegKey = k; }
            }
        });
        const clickIdx = hand.indexOf(clickedKey);
        if (clickIdx !== -1) removedCards.push(hand.splice(clickIdx, 1)[0]);

        while (removedCards.length < neededCount && bestRegKey && hand.includes(bestRegKey)) {
            removedCards.push(hand.splice(hand.indexOf(bestRegKey), 1)[0]);
        }
        while (removedCards.length < neededCount) {
            const wIdx = hand.findIndex(k => CARD_INFO[k] && CARD_INFO[k].isWildCat);
            if (wIdx !== -1) {
                removedCards.push(hand.splice(wIdx, 1)[0]);
            } else break;
        }
    }
    return removedCards;
}

function createCardHTML(cardKey, onClickStr = "", comboLevel = 0, isStatic = false, isBlind = false, extraStyle = "", seedIdx = 0) {
    const cardClass = isStatic ? "ek-card-static" : "ek-card";
    if (isBlind) {
        return `
            <div ${onClickStr ? `onclick="${onClickStr}"` : ''} style="${extraStyle}" class="${cardClass} bg-stone-800 p-2 flex flex-col items-center justify-center text-center border-2 border-stone-400">
                <div class="text-3xl mb-1">🍑</div>
                <div class="font-black text-[10px] text-pink-400 uppercase">ĐANG MÙ BÀI!</div>
                <div class="text-[8px] text-gray-300 mt-0.5">Bấm để chọn mò</div>
            </div>
        `;
    }

    const c = CARD_INFO[cardKey] || CARD_INFO.DEFUSE;
    const imgSrc = getCardImageSrc(cardKey, seedIdx);

    let badgeHTML = "";
    if (cardKey === "GODCAT") {
        badgeHTML = '<span class="absolute top-1.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-black text-[8.5px] font-black px-2 py-0.5 rounded-full shadow-md z-20 whitespace-nowrap border border-black">✨ VẠN NĂNG!</span>';
    } else if (comboLevel === 5) {
        badgeHTML = '<span class="absolute top-1.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-fuchsia-500 via-purple-500 to-cyan-400 text-white text-[8.5px] font-black px-2 py-0.5 rounded-full shadow-md z-20 whitespace-nowrap border border-white">🌟 ĐỦ BỘ 5!</span>';
    } else if (comboLevel >= 3) {
        badgeHTML = '<span class="absolute top-1.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-black text-[8.5px] font-black px-2 py-0.5 rounded-full shadow-md z-20 whitespace-nowrap border border-black">👑 ĐÔI / BỘ 3!</span>';
    } else if (comboLevel === 2) {
        badgeHTML = '<span class="absolute top-1.5 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-[8.5px] font-black px-2 py-0.5 rounded-full shadow-md z-20 whitespace-nowrap border border-black">🔥 ĐÁNH ĐÔI!</span>';
    }

    return `
        <div ${onClickStr ? `onclick="${onClickStr}"` : ''} style="${extraStyle}" class="${cardClass} ${c.bg} overflow-hidden flex flex-col justify-between ${comboLevel >= 2 || cardKey === 'GODCAT' ? 'ring-4 ring-yellow-300' : ''}">
            ${badgeHTML}
            
            ${imgSrc ? `
                <img src="${imgSrc}" alt="${c.vnName}" class="w-full h-full object-cover bg-white" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
            ` : ''}

            <div style="display: ${imgSrc ? 'none' : 'flex'}" class="w-full h-full p-1.5 flex-col justify-between">
                <div class="flex items-center gap-1 text-white">
                    <span class="text-xs bg-black/30 rounded-full w-5 h-5 flex items-center justify-center shrink-0">${c.icon}</span>
                    <div class="font-black text-[9px] uppercase truncate">${c.vnName}</div>
                </div>
                <div class="bg-white rounded-lg flex-1 my-1 flex flex-col items-center justify-between overflow-hidden border border-black/20">
                    <div class="w-full h-[65%]">${c.svg || `<div class="text-3xl flex items-center justify-center h-full">${c.icon}</div>`}</div>
                    <div class="text-stone-800 text-[7px] leading-tight font-medium px-1 py-0.5 bg-stone-100 h-[35%] flex items-center text-center">${c.quote}</div>
                </div>
                <div class="text-[7px] text-white/80 font-bold text-center">EXPLODING KITTENS</div>
            </div>

            <div class="absolute bottom-0 inset-x-0 bg-black/80 text-white text-[9px] font-bold py-0.5 px-1 text-center truncate">
                ${c.icon} ${c.vnName}
            </div>
        </div>
    `;
}