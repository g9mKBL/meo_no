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
    { name: "Mèo Ngáo", avatar: "😼", type: "aggressive", persona: "Cao thủ hổ báo, thích giữ bài tấn công để dồn sát thương vào đối thủ, hay cà khịa hài hước." },
    { name: "Thỏ Nhát", avatar: "🐰", type: "scared", persona: "Cao thủ phòng thủ, tính xác suất bom cực kỹ, luôn soi bài và giữ bài thoát hiểm." },
    { name: "Chó Quậy", avatar: "🐶", type: "troll", persona: "Cao thủ cướp bóc, chuyên tích Bộ Đôi / Bộ Ba / Bộ 5 để lột sạch Gỡ Bom của đối thủ." },
    { name: "Cáo Già", avatar: "🦊", type: "troll", persona: "Kiện tướng Mèo Nổ 200 IQ, nhớ từng lá bài trên đỉnh và gài bẫy cực hiểm." },
    { name: "Gấu Trúc", avatar: "🐼", type: "scared", persona: "Đại sư ẩn dật, ít nói nhưng ôm chặt Thần Mèo và Bom Nguyên Tử để lật kèo phút chót." }
];

const BOSS_CATALOG = {
    1: {
        type: 1,
        name: "Mèo Béo Tham Ăn",
        avatar: "🦁",
        maxHp: 250,
        shieldLayers: 0,
        tag: "🍔 THAM ĂN",
        passiveText: "Cuối vòng nuốt 1 lá của người nhiều bài nhất. Cuồng nộ (<50% HP): Nuốt bài cả 2 người & hồi máu!",
        intents: ["ATTACK", "TRAP_BOMB", "DEFENSE_HEAL"]
    },
    2: {
        type: 2,
        name: "Mèo Pháp Sư Cổ Ngữ",
        avatar: "🧙",
        maxHp: 350,
        shieldLayers: 0,
        tag: "🔮 CỔ NGỮ",
        passiveText: "Miễn nhiễm lá Nope ĐẦU TIÊN mỗi vòng (cần 2 Nope liên tiếp để phá chiêu). Kỹ năng: Tráo toàn bộ bài P1 & P2!",
        intents: ["ARCANE_SWAP", "ATTACK", "TRAP_BOMB", "DEFENSE_HEAL"]
    },
    3: {
        type: 3,
        name: "Mèo Hắc Ám Dung Nham",
        avatar: "🌋",
        maxHp: 450,
        shieldLayers: 0,
        tag: "☢️ DUNG NHAM",
        passiveText: "Mèo Nổ biến thành Bom Hạt Nhân (cần 2 Defuse cùng lúc để gỡ). Cuồng nộ (<50% HP): Tự động xào bài sau mỗi vòng!",
        intents: ["ATTACK", "TRAP_BOMB", "DEFENSE_HEAL"]
    },
    4: {
        type: 4,
        name: "Mèo Máy Titan Diệt Chủng",
        avatar: "🤖",
        maxHp: 600,
        shieldLayers: 3,
        tag: "🛡️ TITAN MK-IV",
        passiveText: "Có 3 lớp Giáp Sắt (chặn 100 dmg/lớp; chỉ Bộ 5 Mèo mới bắn xuyên giáp). Dưới 100 HP: Tự hủy nhét 3 Mèo Nổ lên đỉnh!",
        intents: ["ATTACK", "TRAP_BOMB", "DEFENSE_HEAL"]
    }
};

const BOSS_INTENT_META = {
    ATTACK: {
        type: "ATTACK",
        icon: "⚔️",
        title: "⚔️ Tấn Công",
        shortLabel: "Sắp ép rút bài!",
        tooltip: "Ý đồ Tấn Công: Boss sắp tung đòn ép phe ta phải rút thêm bài vào vòng sau. Hãy chuẩn bị Attack hoặc Skip để né!"
    },
    TRAP_BOMB: {
        type: "TRAP_BOMB",
        icon: "💣",
        title: "💣 Đặt Bẫy",
        shortLabel: "Sắp nhét Bom lên đỉnh!",
        tooltip: "Ý đồ Đặt Bẫy: Boss sắp đẩy Mèo Nổ lên đỉnh chồng bài. Hãy chuẩn bị Soi Tương Lai hoặc Xào Bài!"
    },
    DEFENSE_HEAL: {
        type: "DEFENSE_HEAL",
        icon: "🛡️",
        title: "🛡️ Phòng Thủ / Hồi Máu",
        shortLabel: "Sắp hút bài & tăng Giáp!",
        tooltip: "Ý đồ Phòng Thủ: Boss sắp tăng Giáp Ảo, hồi máu và hút bài phe ta. Hãy xả Combo Mèo dứt điểm ngay!"
    },
    ARCANE_SWAP: {
        type: "ARCANE_SWAP",
        icon: "⚔️🔮",
        title: "🔮 Cổ Ngữ Hoán Đổi",
        shortLabel: "Sắp TRÁO BÀI P1 ↔ P2!",
        tooltip: "Kỹ năng Pháp Sư Cổ Ngữ: Sắp tráo toàn bộ bài trên tay P1 và P2 cho nhau! Chuẩn bị 2 lá Nope liên tiếp để phá chiêu!"
    }
};

// ==================== PHASE 4: 18 LÕI CÔNG NGHỆ (ROGUELIKE AUGMENTS) ====================
const AUGMENT_CATALOG = [
    // BẬC BẠC (1 - 6): TIỆN ÍCH CÓ ĐIỀU KIỆN
    {
        num: 1,
        id: "AUG_1_SIXTH_SENSE",
        tier: "SILVER",
        tierName: "Bậc Bạc",
        icon: "💓",
        name: "Giác Quan Thứ Sáu",
        condition: "Khi đến lượt bạn mà lá trên cùng của bộ bài là Mèo Nổ",
        desc: "Phát âm thanh nhịp tim đập thình thịch & viền cảnh báo đỏ (không lật ngửa bài).",
        tradeoff: "Tiện ích dò đường không tốn bài."
    },
    {
        num: 2,
        id: "AUG_2_FAST_SUPPLY",
        tier: "SILVER",
        tierName: "Bậc Bạc",
        icon: "⚡",
        name: "Tiếp Tế Tăng Tốc",
        condition: "Khi dùng nút Chi Viện gửi lá bài KHÔNG phải Defuse / Zombie",
        desc: "Thời gian hồi chiêu nút Chi Viện giảm từ 3 lượt xuống chỉ còn 2 lượt.",
        tradeoff: "Gửi Defuse vẫn hồi chiêu 3 lượt."
    },
    {
        num: 3,
        id: "AUG_3_SCRAP_RECYCLE",
        tier: "SILVER",
        tierName: "Bậc Bạc",
        icon: "♻️",
        name: "Tái Chế Phế Liệu",
        condition: "Khi đồng đội nộp bài trong Thu Gom Rác hoặc Góp Gạo",
        desc: "Lá bài đồng đội nộp sẽ bay thẳng sang tay bạn thay vì bị nhét vào bộ bài rút!",
        tradeoff: "Chỉ kích hoạt với bài của đồng đội."
    },
    {
        num: 4,
        id: "AUG_4_BOTTOM_DRILL",
        tier: "SILVER",
        tierName: "Bậc Bạc",
        icon: "🔩",
        name: "Khoan Đáy",
        condition: "Khi bạn đánh lá Rút Đáy (Draw From Bottom)",
        desc: "Được mật báo xem trước 2 lá cuối cùng dưới đáy bộ bài trước khi rút lá đáy.",
        tradeoff: "Giúp biết lá kế đáy còn an toàn hay không."
    },
    {
        num: 5,
        id: "AUG_5_TEAM_CONVERGENCE",
        tier: "SILVER",
        tierName: "Bậc Bạc",
        icon: "⚖️",
        name: "Thu Viện Đồng Đội",
        condition: "Đầu trận & cuối mỗi lượt khi chênh lệch bài giữa 2 người >= 3 lá",
        desc: "Tăng bài khởi đầu lên 8 lá; tự động chuyển 1 lá cân bằng nếu 2 người lệch >= 3 lá.",
        tradeoff: "Chống kiệt quệ bài cho người đi trước."
    },
    {
        num: 6,
        id: "AUG_6_EMERGENCY_PREP",
        tier: "SILVER",
        tierName: "Bậc Bạc",
        icon: "🧰",
        name: "Chuẩn Bị Khẩn Cấp",
        condition: "Khi bạn bị dồn phải rút >= 3 lượt liên tiếp (do Attack)",
        desc: "Tự động thu hồi 1 lá bài chức năng từ Khay Bài Đã Đánh về thẳng tay bạn!",
        tradeoff: "Kích hoạt tối đa 1 lần mỗi đợt chịu phạt."
    },

    // BẬC VÀNG (7 - 12): TƯƠNG TÁC PHỐI HỢP P1 ➔ P2
    {
        num: 7,
        id: "AUG_7_TELEPATHY",
        tier: "GOLD",
        tierName: "Bậc Vàng",
        icon: "🧠",
        name: "Tâm Linh Tương Thông",
        condition: "Suốt cả trận đấu Co-op",
        desc: "Nhìn thấy toàn bộ bài trên tay đồng đội ngay trên HUD & xem chung kết quả Soi / Sửa Tương Lai!",
        tradeoff: "Đồng bộ 100% tầm nhìn chiến thuật."
    },
    {
        num: 8,
        id: "AUG_8_FIREPOWER_RELAY",
        tier: "GOLD",
        tierName: "Bậc Vàng",
        icon: "🔥",
        name: "Tiếp Sức Hỏa Lực",
        condition: "Khi P1 đánh Attack hoặc Target Attack sang P2",
        desc: "Không phạt P2 mà cấp thêm quyền đánh bài cho P2, đồng thời dồn toàn bộ số lượt phạt sang Boss!",
        tradeoff: "Biến lá Attack thành chiêu buff đồng đội."
    },
    {
        num: 9,
        id: "AUG_9_TWIN_STRIKE",
        tier: "GOLD",
        tierName: "Bậc Vàng",
        icon: "⚔️",
        name: "Hợp Lực Song Sát",
        condition: "Khi P1 và P2 mỗi người giữ 1 lá Mèo cùng loại (hoặc Mèo Hoang)",
        desc: "Ghép đôi 2 lá Mèo xuyên không gian gây 40 DMG lên Boss và TRIỆT TIÊU Ý đồ Boss vòng này!",
        tradeoff: "Tiêu hao 1 lá Mèo của P1 và 1 lá Mèo của P2."
    },
    {
        num: 10,
        id: "AUG_10_DOUBLE_COUNTER",
        tier: "GOLD",
        tierName: "Bậc Vàng",
        icon: "⚡",
        name: "Phản Đòn Kép",
        condition: "Khi cả 2 đồng đội cùng quăng NOPE trong vòng 3 giây vào chiêu Boss",
        desc: "Hủy sạch chiêu thức của Boss (bất kể chẵn/lẻ) và ép Boss phải tự rút ngay 1 lá trên đỉnh!",
        tradeoff: "Cần phối hợp 2 lá Nope thật nhanh."
    },
    {
        num: 11,
        id: "AUG_11_DECOY_MANEUVER",
        tier: "GOLD",
        tierName: "Bậc Vàng",
        icon: "🎭",
        name: "Nghi Binh",
        condition: "Khi đánh lá Xin Xỏ (Favor) nhắm vào đồng đội",
        desc: "Không lấy bài đồng đội mà dựng Khiên Nghi Binh kéo đồng đội thoát khỏi tầm ngắm chiêu & nội tại Boss!",
        tradeoff: "Tiêu tốn 1 lá Favor để bảo vệ đồng đội."
    },
    {
        num: 12,
        id: "AUG_12_ZOMBIE_PACT",
        tier: "GOLD",
        tierName: "Bậc Vàng",
        icon: "🧟",
        name: "Huyết Khế Zombie",
        condition: "Khi dùng Mèo Zombie (Zombie Kitten) để gỡ Mèo Nổ",
        desc: "Hồi ngay +1 Sinh Lực Chung cho cả đội!",
        tradeoff: "ĐÁNH ĐỔI: Quả Mèo Nổ bắt buộc bị đặt lại ngay ở vị trí số 1 trên ĐỈNH bộ bài."
    },

    // BẬC KIM CƯƠNG (13 - 18): ĐỘT BIẾN LỚN KÈM ĐÁNH ĐỔI
    {
        num: 13,
        id: "AUG_13_KAMIKAZE",
        tier: "DIAMOND",
        tierName: "Bậc Kim Cương",
        icon: "🌩️",
        name: "Cảm Tử Quân",
        condition: "Khi gỡ bom thành công và dám đặt lại bom ở vị trí số 1 trên ĐỈNH",
        desc: "Phóng sét Tử Thần gây thẳng 80 DMG lên Boss!",
        tradeoff: "ĐÁNH ĐỔI: Quả bom nằm ngay trên đỉnh đe dọa người rút kế tiếp."
    },
    {
        num: 14,
        id: "AUG_14_SYMBIOTIC_GODCAT",
        tier: "DIAMOND",
        tierName: "Bậc Kim Cương",
        icon: "✨",
        name: "Thần Mèo Cộng Sinh",
        condition: "Nhận ngay 1 lá GODCAT đầu trận; kích hoạt mỗi khi đánh GODCAT",
        desc: "Dùng xong GODCAT tự động bay sang tay đồng đội thay vì biến mất!",
        tradeoff: "ĐÁNH ĐỔI: Mỗi lần chuyển giao GODCAT, Boss được cộng +20 Giáp Ảo."
    },
    {
        num: 15,
        id: "AUG_15_ALL_IN_GAMBIT",
        tier: "DIAMOND",
        tierName: "Bậc Kim Cương",
        icon: "🎲",
        name: "Tất Tay Quân Cờ",
        condition: "Mỗi khi Boss dẫm trúng Mèo Nổ",
        desc: "Boss nhận tới 150 DMG mỗi quả bom (thay vì 100 DMG)!",
        tradeoff: "ĐÁNH ĐỔI: Khóa cứng Sinh Lực Chung của đội ở đúng 1 Mạng duy nhất suốt trận."
    },
    {
        num: 16,
        id: "AUG_16_FORCED_CATOMIC",
        tier: "DIAMOND",
        tierName: "Bậc Kim Cương",
        icon: "☢️",
        name: "Bẫy Hạt Nhân Cưỡng Chế",
        condition: "Khi đánh lá Bom Nguyên Tử (Catomic Bomb)",
        desc: "Đưa hết Bom lên đỉnh và KHÓA toàn bộ bài né lượt (Skip/Attack/Reverse) của cả Người lẫn Boss trong 1 vòng!",
        tradeoff: "ĐÁNH ĐỔI: Cả đồng đội cũng không thể dùng Skip/Attack trong vòng khóa."
    },
    {
        num: 17,
        id: "AUG_17_ELITE_FIVE_CATS",
        tier: "DIAMOND",
        tierName: "Bậc Kim Cương",
        icon: "🌟",
        name: "Ngũ Mèo Tinh Anh",
        condition: "Khi đánh Bộ 5 Lá Mèo Khác Loại",
        desc: "Gây 100 DMG chuẩn xuyên giáp, giải sạch mọi bùa hại cho cả đội & ĐẨY LÙI lượt Boss 1 vòng!",
        tradeoff: "ĐÁNH ĐỔI: Đòi hỏi tích đủ 5 lá Mèo khác loại trên tay."
    },
    {
        num: 18,
        id: "AUG_18_COSMIC_REVERSAL",
        tier: "DIAMOND",
        tierName: "Bậc Kim Cương",
        icon: "☯️",
        name: "Nghịch Chuyển Càn Khôn",
        condition: "Kích hoạt chủ động 1 lần duy nhất mỗi trận trước lượt Boss",
        desc: "Đảo ngược toàn bộ chồng bài rút (Đáy thành Đỉnh, Đỉnh thành Đáy) để úp sọt Boss!",
        tradeoff: "ĐÁNH ĐỔI: Chỉ dùng được đúng 1 lần duy nhất trong suốt trận."
    }
];

const AUGMENT_MAP = {};
AUGMENT_CATALOG.forEach(a => { AUGMENT_MAP[a.id] = a; });

// ==================== PHASE 4: 6 ĐỘT BIẾN HẮC ÁM CỦA BOSS (DARK MUTATORS) ====================
const BOSS_MUTATOR_CATALOG = [
    {
        num: 1,
        id: "MUT_1_FREIGHT_TOLL",
        level: 1,
        levelName: "Cấp 1",
        icon: "📦💸",
        name: "Vận Chuyển Có Cước",
        desc: "Mỗi khi dùng Chi Viện, người gửi bắt buộc phải tự rút 1 lá bài từ đỉnh chồng bài!"
    },
    {
        num: 2,
        id: "MUT_2_BOTTOM_CHURN",
        level: 1,
        levelName: "Cấp 1",
        icon: "🌪️⬇️",
        name: "Khuấy Đảo Đáy",
        desc: "Đánh lá Rút Đáy (Draw Bottom) sẽ bị phạt phải rút thêm +1 lá bài thường nữa!"
    },
    {
        num: 3,
        id: "MUT_3_RHYTHM_LOCK",
        level: 2,
        levelName: "Cấp 2",
        icon: "⛓️🎵",
        name: "Khóa Nhịp Đồng Đội",
        desc: "Trong cùng 1 vòng, P2 không được đánh lá bài cùng nhóm chức năng với lá P1 vừa đánh!"
    },
    {
        num: 4,
        id: "MUT_4_TOP_MIASMA",
        level: 2,
        levelName: "Cấp 2",
        icon: "🌫️🍑",
        name: "Ám Khí Đỉnh Bài",
        desc: "Mỗi khi rút lá bài từ ĐỈNH chồng bài, người rút bị dính Mù Bài 2 lá trên tay!"
    },
    {
        num: 5,
        id: "MUT_5_SOUL_CHAINS",
        level: 3,
        levelName: "Cấp 3",
        icon: "⚡⛓️",
        name: "Xiềng Xích Sinh Tử",
        desc: "Chênh lệch bài giữa P1 và P2 không được quá 2 lá; nếu lệch > 2 lá khi hết lượt, người nhiều bài bị sét đánh tước 1 lá!"
    },
    {
        num: 6,
        id: "MUT_6_FORBIDDEN_ZONE",
        level: 3,
        levelName: "Cấp 3",
        icon: "🚫👟",
        name: "Vùng Cấm Địa",
        desc: "Bài Skip (Bỏ Lượt) bị giảm hiệu lực: muốn né lượt bắt buộc phải tự nộp thêm 1 lá bài rác trên tay!"
    }
];

const BOSS_MUTATOR_MAP = {};
BOSS_MUTATOR_CATALOG.forEach(m => { BOSS_MUTATOR_MAP[m.id] = m; });

// ==================== PHASE 4: KHO BÁU ĐỒNG ĐỘI (TEAM ARMORY) ====================
const TEAM_ARMORY_CATALOG = [
    {
        id: "ARMORY_GOLDEN_DEFUSE",
        icon: "🛡️✨",
        name: "Defuse Hoàng Kim",
        badge: "THẦN THOẠI PHÒNG THỦ",
        desc: "Tặng ngay cho đồng đội 1 lá Gỡ Bom (Defuse) + 1 lá Thần Mèo (Godcat) vào thẳng tay!"
    },
    {
        id: "ARMORY_LIFE_ELIXIR",
        icon: "🧪❤️",
        name: "Bình Hồi Mạng Tiên Giới",
        badge: "CỨU SINH ĐỘI HÌNH",
        desc: "Hồi ngay +1 Sinh Lực Chung cho cả đội & giải toàn bộ bùa hại + tặng đồng đội 1 lá Defuse!"
    },
    {
        id: "ARMORY_SPACE_TELESCOPE",
        icon: "🔭🌌",
        name: "Kính Viễn Vọng Không Gian",
        badge: "THẤU THỊ VŨ TRỤ",
        desc: "Mật báo 5 lá trên đỉnh bộ bài cho cả đội & tặng đồng đội 1 lá Sửa Tương Lai 5x + 1 Siêu Bỏ Lượt!"
    }
];

function playerHasAugment(playerId, augId) {
    if (typeof G === "undefined" || !G.teamAugments) return false;
    if (playerId === 0) return Array.isArray(G.teamAugments.p1) && G.teamAugments.p1.includes(augId);
    if (playerId === 1) return Array.isArray(G.teamAugments.p2) && G.teamAugments.p2.includes(augId);
    return false;
}

function teamHasAugment(augId) {
    if (typeof G === "undefined" || !G.teamAugments) return false;
    const p1Has = Array.isArray(G.teamAugments.p1) && G.teamAugments.p1.includes(augId);
    const p2Has = Array.isArray(G.teamAugments.p2) && G.teamAugments.p2.includes(augId);
    return p1Has || p2Has;
}

function bossHasMutator(mutId) {
    if (typeof G === "undefined" || !Array.isArray(G.bossMutators)) return false;
    return G.bossMutators.includes(mutId);
}

function getCardFuncGroup(cardKey) {
    if (!cardKey) return "OTHER";
    if (["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "PERSONAL_ATTACK", "REVERSE", "DRAW_BOTTOM"].includes(cardKey)) {
        return "NHÓM NÉ & TẤN CÔNG";
    }
    if (["SEE", "SEE_5X", "ALTER_3X", "ALTER_5X", "SHARE_FUTURE", "REVEAL_FUTURE", "CLAIRVOYANCE", "SHUFFLE", "SWAP_TOP_BOTTOM", "BURY", "DIG_DEEPER", "RAISING_HECK", "CATOMIC_BOMB"].includes(cardKey)) {
        return "NHÓM THAO TÚNG BỘ BÀI";
    }
    if (["FAVOR", "MARK", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "ARMAGEDDON", "GARBAGE_COLLECTION", "POTLUCK", "FEED_DEAD", "GRAVE_ROBBER", "CAT_TACO", "CAT_RAINBOW", "CAT_POTATO", "CAT_BEARD", "CAT_MELON", "FERAL_CAT"].includes(cardKey)) {
        return "NHÓM CƯỚP & QUẤY RỐI";
    }
    return "OTHER";
}

function findCrossSpaceCatPair(p1Hand, p2Hand) {
    if (!Array.isArray(p1Hand) || !Array.isArray(p2Hand)) return null;
    const p1Cats = p1Hand.map((k, idx) => ({ k, idx, c: CARD_INFO[k] })).filter(x => x.c && x.c.isCat);
    const p2Cats = p2Hand.map((k, idx) => ({ k, idx, c: CARD_INFO[k] })).filter(x => x.c && x.c.isCat);
    for (const c1 of p1Cats) {
        for (const c2 of p2Cats) {
            if (c1.k === c2.k || c1.c.isWildCat || c2.c.isWildCat) {
                return { p1Idx: c1.idx, p1Key: c1.k, p2Idx: c2.idx, p2Key: c2.k };
            }
        }
    }
    return null;
}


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
    const descEl = document.getElementById("bot-count-desc");
    if (descEl) descEl.innerText = `Tổng ${totalP} người chơi (Tự động bỏ chuẩn ${totalP - 1} quả Mèo Nổ)`;
}

function getPlayerById(id) {
    if (typeof G === "undefined" || !Array.isArray(G.players) || id === null || id === undefined) return null;
    const numId = Number(id);
    return G.players.find(p => p.id === numId) || null;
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