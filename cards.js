// ==================== PHASE 1: CLOUD ASSET PIPELINE & ZERO-DOWNLOAD PREVIEW ====================
const ASSET_CDN_URL = (typeof window !== "undefined" && window.CUSTOM_ASSET_CDN_URL)
    ? window.CUSTOM_ASSET_CDN_URL
    : "/assets/aistudio/";
const ASSET_CDN_FALLBACK_URL = "/assets/aistudio/";
const ASSET_RETRY_CACHE = {};

// ==================== DỮ LIỆU ĐẦY ĐỦ 100% 45 FILE ẢNH & LUẬT CHUẨN 5 BẢN MỞ RỘNG ====================
const CARD_INFO = {
    DEFUSE: {
        vnName: "GỠ BOM", isCat: false, bg: "bg-lime-600", icon: "🛡️", fxType: "DEFUSE",
        imgs: ["Defuse-Via-3AM-Flatulence_6395314d.jpg"],
        quote: "Dùng tia Laser hoặc đánh rắm lúc 3h sáng để làm dịu Mèo Nổ và bí mật nhét lại vào bộ bài."
    },
    NOPE: {
        vnName: "KHÔNG! (NOPE)", isCat: false, bg: "bg-red-600", icon: "🛑", fxType: "NOPE",
        imgs: ["Nope-A-Jackanope-Bounds-into-the-Room_181c98ef.jpg"],
        quote: "Vô hiệu hóa chiêu của người khác vừa đánh ra! Đánh chồng Nope để tạo YUP!"
    },
    ATTACK: {
        vnName: "TẤN CÔNG 2X", isCat: false, bg: "bg-orange-600", icon: "⚡", fxType: "SLASH",
        imgs: ["Attack-Bear-o-Dactyl_64349c71.jpg"],
        quote: "Kết thúc lượt không cần rút. Bắt người kế tiếp gánh 2 lượt (Cộng dồn nếu đang bị Attack)!"
    },
    SKIP: {
        vnName: "BỎ LƯỢT", isCat: false, bg: "bg-blue-600", icon: "👟", fxType: "SPEED",
        imgs: ["Skip-Commandeer-a-Bunnyraptor_09ef2aad.jpg"],
        quote: "Kết thúc 1 lượt ngay lập tức mà không cần rút bài!"
    },
    FAVOR: {
        vnName: "XIN XỎ", isCat: false, bg: "bg-slate-800", icon: "🥺", fxType: "HEIST",
        imgs: ["Favor-Fall-So-Deeply-in-Love_949e2f41.jpg"],
        quote: "Ép 1 người chơi khác phải tự chọn 1 lá bài trên tay họ đưa cho bạn."
    },
    SHUFFLE: {
        vnName: "XÀO BÀI", isCat: false, bg: "bg-amber-800", icon: "🔀", fxType: "TORNADO",
        imgs: [
            "Shuffle-Now-Don-t-Completely-Unravel_71cf684c.jpg",
            "Shuffle-A-Kraken-Emerges-and-Hes-Super-Upset_03c10599.jpg"
        ],
        quote: "Trộn tung chồng bài rút lên để không ai biết thứ tự các lá bài!"
    },
    SEE: {
        vnName: "XEM TƯƠNG LAI 3X", isCat: false, bg: "bg-pink-600", icon: "🔮", fxType: "PORTAL",
        imgs: [
            "See-the-Future-Ask-the-All-Seeing-Goat-Wizard_3478da36.jpg"
        ],
        quote: "Bí mật nhìn trước 3 lá bài đầu tiên trên đỉnh bộ bài."
    },
    CAT_BEARD: {
        vnName: "MÈO RÂU", isCat: true, bg: "bg-amber-700", icon: "🧔", fxType: "HEIST",
        imgs: ["Beard-Cat_1b3db6f1.jpg"],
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
        imgs: ["Exploding-Kitten-Alien_4460d97c.jpg"],
        quote: "Nếu không có Gỡ Bom (hoặc Mèo Zombie / Thần Mèo / Mèo Chạy Rông), bạn sẽ nổ banh xác!"
    },
    DEVILCAT: {
        vnName: "QUỶ MÈO NỔ!", isCat: false, bg: "bg-red-950", icon: "👹", fxType: "NUKE",
        imgs: ["Devilcat-The-Worst-Of-The-Cursed_33a52800.jpg"],
        quote: "Quỷ Mèo Địa Ngục: Phát nổ ngay lập tức nếu nằm trước mặt bạn trong Ngày Tận Thế!"
    },
    IMPLODING_BOMB: {
        vnName: "MÈO NỔ XÁM", isCat: false, bg: "bg-purple-950", icon: "🕳️", fxType: "NUKE",
        imgs: ["Imploding-Kitten_f181cdb6.jpg"],
        quote: "KHÔNG THỂ GỠ & KHÔNG THỂ GIẤU BẰNG MÈO CHẠY RÔNG! Lần 1: Nhét lại lật ngửa. Lần 2 rút trúng: Chết ngay!"
    },
    REVERSE: {
        vnName: "ĐẢO CHIỀU", isCat: false, bg: "bg-indigo-600", icon: "🔄", fxType: "TIMEWARP",
        imgs: ["Reverse-Go-Back-In-Time-And-Steal-A-Pregnant-Dinosaur_3fef638b.jpg"],
        quote: "Đảo ngược chiều vòng đánh và kết thúc 1 lượt mà không cần rút bài!"
    },
    DRAW_BOTTOM: {
        vnName: "RÚT ĐÁY", isCat: false, bg: "bg-sky-700", icon: "⬇️", fxType: "SPEED",
        imgs: ["Draw-from-the-Bottom-Take-a-Big-Bite-of-Your-Coward-Sandwich_07820014.jpg"],
        quote: "Kết thúc lượt bằng cách rút lá bài DƯỚI ĐÁY bộ bài!"
    },
    FERAL_CAT: {
        vnName: "MÈO HOANG", isCat: true, isWildCat: true, bg: "bg-amber-600", icon: "😾", fxType: "HEIST",
        imgs: ["Feral-Cat_ba794288.jpg"],
        quote: "Mèo Đa Năng: Ghép cùng bất kỳ lá Mèo nào để Đánh Đôi (2 lá), Bộ Ba (3 lá) hoặc Bộ 5!"
    },
    ALTER_3X: {
        vnName: "SỬA TƯƠNG LAI 3X", isCat: false, bg: "bg-violet-700", icon: "🪄", fxType: "PORTAL",
        imgs: [
            "Alter-the-Future-Cat-Wizard_c90ff8e2.jpg",
            "Alter-the-Future-Get-That-Perm-Youve-Always-Wanted_ea3e44a8.jpg"
        ],
        quote: "Bí mật xem và tự tay sắp xếp lại thứ tự 3 lá bài trên cùng!"
    },
    TARGET_ATTACK: {
        vnName: "TẤN CÔNG CHỈ ĐỊNH", isCat: false, bg: "bg-red-700", icon: "🎯", fxType: "SLASH",
        imgs: ["Targeted-Attack-2x-Deploy-The-Groin-Kicking-Panda-Bear_0ca06148.jpg"],
        quote: "Chọn BẤT KỲ AI trên bàn bắt họ phải gánh 2 lượt (Cộng dồn toàn bộ lượt nếu đang bị Attack)!"
    },
    STREAKING_KITTEN: {
        vnName: "MÈO CHẠY RÔNG", isCat: false, bg: "bg-rose-600", icon: "🏃", fxType: "SPEED",
        imgs: ["Streaking-Kitten_8793fb60.jpg"],
        quote: "Khi giữ lá này trên tay, bạn được bí mật ôm 1 quả Mèo Nổ (Exploding Kitten) mà không chết!"
    },
    SUPER_SKIP: {
        vnName: "SIÊU BỎ LƯỢT", isCat: false, bg: "bg-blue-500", icon: "🚀", fxType: "SPEED",
        imgs: ["Super-Skip-Hitch-A-Ride-on-a-Corgihorse_6352d70c.jpg"],
        quote: "Kết thúc lượt mà không cần rút bài. Nếu đang phải đi nhiều lượt, xóa sạch TẤT CẢ các lượt!"
    },
    SEE_5X: {
        vnName: "XEM TƯƠNG LAI 5X", isCat: false, bg: "bg-pink-700", icon: "👁️", fxType: "PORTAL",
        imgs: ["See-the-Future-Behold-the-Angler-Pig_ebed3255.jpg"],
        quote: "Bí mật nhìn trước 5 lá bài đầu tiên trên đỉnh chồng bài rút!"
    },
    ALTER_5X: {
        vnName: "SỬA TƯƠNG LAI 5X", isCat: false, bg: "bg-purple-800", icon: "🌌", fxType: "PORTAL",
        imgs: ["Alter-the-Future-Nikola-Telsa_66b2c01a.jpg"],
        quote: "Bí mật xem và sắp xếp lại thứ tự 5 lá bài trên cùng theo ý muốn!"
    },
    SWAP_TOP_BOTTOM: {
        vnName: "TRÁO ĐẦU ĐUÔI", isCat: false, bg: "bg-teal-600", icon: "🔃", fxType: "TIMEWARP",
        imgs: ["Swap-Top-and-Bottom_1dfa8781.jpg"],
        quote: "Đổi chỗ lá bài trên cùng và lá dưới đáy bộ bài mà không nhìn!"
    },
    GARBAGE_COLLECTION: {
        vnName: "THU GOM RÁC", isCat: false, bg: "bg-lime-800", icon: "🗑️", fxType: "TORNADO",
        imgs: ["Garbage-Collection_e20cebeb.jpg"],
        quote: "Mọi người chơi (kể cả bạn) phải chọn 1 lá bài trên tay (kể cả Mèo Nổ đang giấu) bỏ vào bộ bài rồi xào lên!"
    },
    CATOMIC_BOMB: {
        vnName: "BOM NGUYÊN TỬ", isCat: false, bg: "bg-red-800", icon: "☢️", fxType: "NUKE",
        imgs: ["Catomic-Bomb_9fe32453.jpg"],
        quote: "Lấy toàn bộ Mèo Nổ (Exploding Kittens) ra, xào bộ bài rồi đặt tất cả Mèo Nổ lên ĐỈNH và kết thúc lượt!"
    },
    MARK: {
        vnName: "ĐÁNH DẤU", isCat: false, bg: "bg-orange-600", icon: "🎯", fxType: "MARK",
        imgs: ["Mark_56352a0c.jpg"],
        quote: "Chọn 1 người: Lật ngửa ngẫu nhiên 1 lá bài trên tay họ cho cả bàn cùng nhìn thấy cho tới khi đánh hoặc bị cướp!"
    },
    CURSE_CAT_BUTT: {
        vnName: "MÔNG MÈO (MÙ BÀI)", isCat: false, bg: "bg-stone-700", icon: "🍑", fxType: "BLIND",
        imgs: ["1-Curse-of-the-Cat-Butt_7e746bcc.jpg"],
        quote: "Làm ÚP MẶT và xào toàn bộ bài trên tay 1 người cho đến khi họ rút thành công 1 lá bài!"
    },
    BARKING_KITTEN: {
        vnName: "MÈO SỦA (WOOF!)", isCat: false, bg: "bg-pink-600", icon: "🐶", fxType: "NUKE",
        imgs: ["1-Barking-Kitten-Dog-House-New_c8714615.jpg"],
        quote: "Không thể Nope! Nếu ai đang giữ Mèo Sủa kia, họ NỔ NGAY (phải mất Gỡ Bom hoặc chết)! Nếu không ai có, đặt ngửa chờ nổ!"
    },
    TOWER_OF_POWER: {
        vnName: "THÁP QUYỀN LỰC", isCat: false, bg: "bg-yellow-600", icon: "👑", fxType: "CROWN",
        imgs: ["Tower-of-Power_fd87d00b.jpg"],
        quote: "Đội Vương Miện chứa 6 lá dự trữ: Khi bị cướp (Đôi, Bộ Ba, Xin Xỏ), kẻ cướp chỉ lấy được bài trong Vương Miện!"
    },
    PERSONAL_ATTACK: {
        vnName: "TỰ TẤN CÔNG 3X", isCat: false, bg: "bg-amber-700", icon: "🤳", fxType: "SLASH",
        imgs: ["Personal-Attack-Finally-Throw-Up-All-the-Crayons-You-Ate-When-You-Were-A-Kid_dad8452b.jpg"],
        quote: "Tự đánh vào chính mình: Đi 3 lượt liên tiếp (Hoặc đánh tiếp Attack khác để cộng dồn toàn bộ lượt sang đối thủ)!"
    },
    ILL_TAKE_THAT: {
        vnName: "CỦA TAO NHÉ!", isCat: false, bg: "bg-cyan-700", icon: "🧲", fxType: "HEIST",
        imgs: ["Ill-Take-That-A-Hedgehog-Hogs-the-Blankets_331f000c.jpg"],
        quote: "Đặt trước mặt 1 người: Lần tới họ rút bài phải đưa lá đó cho bạn (Nếu là Mèo Nổ bạn phải Gỡ Bom hoặc chết)!"
    },
    SHARE_FUTURE: {
        vnName: "CHIA SẺ TƯƠNG LAI", isCat: false, bg: "bg-fuchsia-700", icon: "👀", fxType: "PORTAL",
        imgs: ["Share-the-Future-Listen-to-the-Words-of-an-Emo-Emu_42a49de2.jpg"],
        quote: "Bí mật sắp xếp lại 3 lá đầu bộ bài rồi cho người chơi kế tiếp xem trước khi tiếp tục lượt!"
    },
    BURY: {
        vnName: "CHÔN GIẤU", isCat: false, bg: "bg-stone-600", icon: "🕳️", fxType: "TORNADO",
        imgs: ["Bury-Bury-Something-That-Probably-Shouldnt-be-Buried_af201bc5.jpg"],
        quote: "Kết thúc lượt bằng cách rút xem lá trên cùng rồi bí mật chôn nó vào bất kỳ đâu trong chồng bài!"
    },
    POTLUCK: {
        vnName: "GÓP GẠO", isCat: false, bg: "bg-emerald-700", icon: "🍲", fxType: "TORNADO",
        imgs: ["Pot-Luck-Dog-Pile-Until-it-Reaches-the-Stars_830cafcb.jpg"],
        quote: "Bắt đầu từ bạn theo chiều vòng đánh, mỗi người phải chọn 1 lá trên tay đặt úp lên ĐỈNH bộ bài!"
    },
    ZOMBIE_KITTEN: {
        vnName: "MÈO ZOMBIE", isCat: false, bg: "bg-lime-700", icon: "🧟", fxType: "DEFUSE",
        imgs: ["Zombie-Kitten-Always-Land-On-Your-Feet_1f2e0cb7.jpg"],
        quote: "Siêu Gỡ Bom: Cứu bạn khỏi nổ và bắt buộc HỒI SINH 1 người chơi đã chết sống lại cuộc chơi!"
    },
    ATTACK_DEAD: {
        vnName: "TẤN CÔNG VONG HỒN", isCat: false, bg: "bg-red-800", icon: "👻", fxType: "SLASH",
        imgs: ["Attack-Of-The-Dead-Burn-Some-Bread-To-Summon-A-Toast-Ghost_158318a2.jpg"],
        quote: "Chỉ đánh được khi có người chết! Qua lượt và bắt người kế tiếp rút 3 lượt × Số người đã chết!"
    },
    CLAIRVOYANCE: {
        vnName: "THẤU THỊ WIFI", isCat: false, bg: "bg-fuchsia-600", icon: "📡", fxType: "PORTAL",
        imgs: ["Clairvoyance-Now-Get-Stronger-Wifi-For-Your-Cauldron_f27c0d31.jpg"],
        quote: "Biết chính xác vị trí nơi quả Mèo Nổ vừa được giấu / gần nhất trong chồng bài rút!"
    },
    FEED_DEAD: {
        vnName: "CÚNG CÔ HỒN", isCat: false, bg: "bg-emerald-800", icon: "✋", fxType: "HEIST",
        imgs: ["Feed-The-Dead-Give-Your-Friend-A-Hand_d58d77ae.jpg"],
        quote: "Chọn 1 người chơi ĐÃ CHẾT: Tất cả người đang sống (trừ bạn) phải chọn 1 lá bài trên tay đưa cho người đó!"
    },
    GRAVE_ROBBER: {
        vnName: "KẺ ĐÀO MỘ", isCat: false, bg: "bg-lime-900", icon: "🪦", fxType: "TORNADO",
        imgs: ["Grave-Robber-Return-The-Terrible-Tie-You-Were-Buried-With_656f2037.jpg"],
        quote: "Chỉ đánh khi có người chết! Tất cả người ĐÃ CHẾT phải nộp 1 lá bài vào chồng bài rút rồi xào tung lên!"
    },
    ARMAGEDDON: {
        vnName: "NGÀY TẬN THẾ", isCat: false, bg: "bg-orange-700", icon: "☄️", fxType: "NUKE",
        imgs: ["Armageddon-Anything-Can-Become-Armor_443e44e3.jpg"],
        quote: "Đấu trí Thiện - Ác: Chia Godcat & Devilcat cho bạn và 1 đối thủ (họ chọn Giữ hoặc Đổi). Ai dính Devilcat nổ ngay! Kết thúc lượt."
    },
    RAISING_HECK: {
        vnName: "TRIỆU HỒI ĐỊA NGỤC", isCat: false, bg: "bg-rose-800", icon: "🔥", fxType: "TIMEWARP",
        imgs: ["Raising-Heck-Demon_049b323a.jpg"],
        quote: "Rút xem lá dưới đáy bộ bài: Chọn lấy vào tay HOẶC đặt nó lên ĐỈNH bộ bài! Kết thúc lượt của bạn."
    },
    REVEAL_FUTURE: {
        vnName: "CÔNG KHAI TƯƠNG LAI", isCat: false, bg: "bg-pink-500", icon: "👀", fxType: "PORTAL",
        imgs: ["Reveal-The-Future-Extra-Pair-of-Eyes_1c4d41fe.jpg"],
        quote: "Lật ngửa 3 lá bài trên cùng cho TẤT CẢ mọi người cùng xem rồi úp lại như cũ!"
    },
    GODCAT: {
        vnName: "THẦN MÈO (GODCAT)", isCat: true, isWildCat: true, bg: "bg-yellow-500", icon: "✨", fxType: "CROWN",
        imgs: ["Godcat-The-Best-Of-The-Blessed_1e1b8ae9.jpg"],
        quote: "Lá bài Quyền Năng Nhất: Bấm vào để biến hình thành bất kỳ lá chức năng nào (trừ Nope), TỰ ĐỘNG gỡ Mèo Nổ thường, gỡ được cả Bom Hẹn Giờ (bấm gỡ ngay hoặc tự cứu lượt cuối), hoặc ghép Mèo!"
    },
    CLONE: {
        vnName: "NHÂN BẢN (CLONE)", isCat: false, bg: "bg-indigo-500", icon: "🧬", fxType: "PORTAL",
        imgs: ["Clone-Find-A-Pair-Of-Nosfera-Twos_6a0161ec.jpg"],
        quote: "Biến thành lá bài vừa được đánh ra ngay bên dưới nó trong Khay Bài Đánh!"
    },
    DIG_DEEPER: {
        vnName: "ĐÀO SÂU", isCat: false, bg: "bg-amber-600", icon: "⛏️", fxType: "PORTAL",
        imgs: ["Dig-Deeper-Get-More-Than-You-Bargained-For_2fe2d806.jpg"],
        quote: "Rút xem lá trên cùng: Chọn giữ nó (kết thúc lượt), HOẶC bắt buộc rút lá thứ 2 và đặt lá đầu lại lên đỉnh!"
    },
    AMATEUR_ARCHAEOLOGY: {
        vnName: "KHẢO CỔ NGHIỆP DƯ", isCat: false, bg: "bg-amber-800", icon: "🏺", fxType: "PORTAL",
        imgs: ["more-recreations-of-bonus-cards-3-with-a-custom-coin-toss-v0-8he97jsw4p3d1_86425a8f.png"],
        quote: "Chọn 1 lá bất kỳ từ Khay Bài Đã Đánh và nhét vào một vị trí ngẫu nhiên trong Chồng Bài Rút (vẫn phải rút bài kết thúc lượt)."
    },
    CREEPY_PEEKY: {
        vnName: "NHÌN TRỘM BÀI", isCat: false, bg: "bg-orange-700", icon: "👁️‍🗨️", fxType: "PORTAL",
        imgs: ["9rxc7rjx4p3d1_a84db285.png"],
        quote: "Chọn 1 người chơi bất kỳ và xem bí mật TOÀN BỘ các lá bài trên tay họ! Vẫn phải rút bài để kết thúc lượt."
    },
    SEE_1X: {
        vnName: "XEM TƯƠNG LAI 1X", isCat: false, bg: "bg-pink-600", icon: "👁️", fxType: "PORTAL",
        imgs: ["just-a-recreation-of-a-bonus-starter-card-3-v0-sgkqnusmdu2d1_495b5f11.png"],
        quote: "Xem bí mật 1 lá trên cùng của chồng bài rút rồi đặt lại đúng vị trí cũ! Vẫn phải rút bài để kết thúc lượt."
    },
    TRIPLE_SLAP: {
        vnName: "TÁT LIÊN HOÀN 3X", isCat: false, bg: "bg-red-700", icon: "💥", fxType: "SLASH",
        imgs: ["triple_slap_card.jpg"],
        quote: "Kết thúc lượt ngay mà không cần rút bài, đồng thời chỉ định 1 người chơi bất kỳ phải đi 3 lượt liên tiếp (cộng dồn nếu đang bị dồn lượt)!"
    },
    COIN_TOSS: {
        vnName: "TUNG ĐỒNG XU", isCat: false, bg: "bg-stone-700", icon: "🪙", fxType: "CROWN",
        imgs: ["more-recreations-of-bonus-cards-3-with-a-custom-coin-toss-v0-19uxj0vx4p3d1_185e4a43.png"],
        quote: "Lá Thưởng Mở Màn (tối đa 1 lá/người): Tung đồng xu! Mặt Ngửa được chọn 1 người chơi bất kỳ rút 1 lá; Mặt Sấp tự rút ngay 1 lá. Dùng xong bỏ."
    },
    ANTI_SHUFFLE_NOW: {
        vnName: "NGÔ PHA LÊ (CHẶN XÀO ⚡ NOW)", isCat: false, isNow: true, bg: "bg-yellow-600", icon: "🌽", fxType: "NOPE",
        imgs: ["anti_shuffle_corn.jpg"],
        quote: "Lá ⚡ NOW đánh ngoài lượt như Nope để CHẶN ĐỨNG và hủy bỏ lá Xào Bài (Shuffle) người khác vừa đánh!"
    },
    ANTI_SHUFFLE_ROLLCALL: {
        vnName: "ĐIỂM DANH MÈO NỔ", isCat: false, bg: "bg-rose-700", icon: "📢", fxType: "NUKE",
        imgs: ["anti_shuffle_rollcall.jpg"],
        quote: "Tìm TOÀN BỘ Exploding Kitten còn lại trong chồng bài đặt lên trên cùng và CẤM người kế tiếp dùng Xào Bài (Shuffle)!"
    },
    STEAL_A_CARD: {
        vnName: "TRỘM BÀI (STEAL)", isCat: false, bg: "bg-emerald-700", icon: "🦝", fxType: "HEIST",
        imgs: ["steal_a_card.jpg"],
        quote: "Chọn 1 người chơi bất kỳ để cướp ngay 1 lá bài từ tay họ! Vẫn phải rút bài để kết thúc lượt."
    },
    ANNOY: {
        vnName: "QUẤY RỐI (KHÓA BÀI)", isCat: false, bg: "bg-purple-700", icon: "🔒", fxType: "MARK",
        imgs: ["annoy_card.jpg"],
        quote: "Chọn 1 người chơi và KHÓA VÔ HIỆU HÓA 1 lá bài trên tay họ trong 2 lượt (khóa được cả Defuse & Nope, trừ Mèo Nổ)!"
    },
    FLIP_FLOP: {
        vnName: "LẬT NGƯỢC BỘ BÀI", isCat: false, bg: "bg-lime-700", icon: "🐟", fxType: "TIMEWARP",
        imgs: ["acgvg6f1jo1c1_87006c0a.png"],
        quote: "Lật đảo ngược hoàn toàn thứ tự cả Chồng Bài Rút (lá đáy lên thành lá đỉnh và ngược lại)! Vẫn phải rút bài để kết thúc lượt."
    },
    SLAP_1X: {
        vnName: "TÁT 1 CÁI (SLAP 1X)", isCat: false, bg: "bg-orange-600", icon: "👋", fxType: "SLASH",
        imgs: ["slap_1x_card.jpg"],
        quote: "Kết thúc lượt ngay mà không cần rút bài và đẩy lượt sang người kế tiếp; nếu đánh chồng lên một cú Slap khác thì được chọn BẤT KỲ AI gánh toàn bộ lượt!"
    },
    DISCARD_FORCE: {
        vnName: "ÉP BỎ BÀI (DISCARD)", isCat: false, bg: "bg-rose-800", icon: "🗑️", fxType: "HEIST",
        imgs: ["discard_card.jpg"],
        quote: "Chọn 1 người chơi bất kỳ và bắt họ vứt bỏ ngẫu nhiên 1 lá bài trên tay vào Khay Bài Đã Đánh! Vẫn phải rút bài kết thúc lượt."
    },
    SEARCH: {
        vnName: "TÌM KIẾM (SEARCH 5X)", isCat: false, bg: "bg-sky-700", icon: "🔎", fxType: "PORTAL",
        imgs: ["search_card.jpg"],
        quote: "Xem bí mật 5 lá trên cùng của chồng bài rút, chọn GIỮ LẠI 1 LÁ lên tay, đặt 4 lá còn lại vào rồi XÀO TUNG toàn bộ chồng bài!"
    },
    TIMEBOMB_KITTEN: {
        vnName: "MÈO BOM HẸN GIỜ", isCat: false, bg: "bg-neutral-900", icon: "⏱️", fxType: "NUKE",
        imgs: ["Timebomb-Kitten-Tank_5e5cd557.webp"],
        quote: "Khi rút trúng, đặt ngửa trước mặt bạn! Đếm ngược 3 lượt của chính bạn rồi PHÁT NỔ loại bạn khỏi ván — gỡ được bằng Gỡ Bom Hẹn Giờ hoặc Thần Mèo (GODCAT)!"
    },
    TIMEBOMB_DEFUSE: {
        vnName: "GỠ BOM HẸN GIỜ ⚡ NOW", isCat: false, isNow: true, bg: "bg-emerald-600", icon: "✂️", fxType: "DEFUSE",
        imgs: ["rp87eu14e4cf1_22f5ae7b.png"],
        quote: "Lá ⚡ NOW đa năng: Đánh bất cứ lúc nào để gỡ Bom Hẹn Giờ trước mặt bạn, đồng thời TỰ ĐỘNG gỡ được cả Mèo Nổ thường như lá Gỡ Bom!"
    },
    ALTER_2X_NOW: {
        vnName: "SỬA TƯƠNG LAI 2X ⚡ NOW", isCat: false, isNow: true, bg: "bg-fuchsia-700", icon: "⏳", fxType: "TIMEWARP",
        imgs: ["alter_2x_now.jpg"],
        quote: "Lá ⚡ NOW đánh BẤT CỨ LÚC NÀO (kể cả ngoài lượt) để xem bí mật & sắp xếp lại 2 lá trên cùng chồng bài mà không kết thúc lượt!"
    },
    CHARITY_CASE: {
        vnName: "LÒNG TỐT HAO TÀI", isCat: false, bg: "bg-teal-700", icon: "🎁", fxType: "TORNADO",
        imgs: ["charity_case_card.jpg"],
        quote: "Rút ngay số lá bài bằng ĐÚNG SỐ NGƯỜI CÒN SỐNG trên bàn (gặp Mèo Nổ phải xử lý ngay!), sau đó kết thúc lượt mà không cần rút thêm lá cuối!"
    }
};

// Tự động khởi tạo Vector SVG dự phòng cho mọi lá bài phòng khi mất mạng / lỗi CDN
Object.keys(CARD_INFO).forEach(key => {
    const c = CARD_INFO[key];
    if (!c.svg) {
        c.svg = `<svg viewBox="0 0 100 80" class="w-full h-full"><defs><radialGradient id="g_${key}" cx="50%" cy="50%" r="60%"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#f1f5f9"/></radialGradient></defs><rect width="100" height="80" fill="url(#g_${key})"/><circle cx="50" cy="40" r="28" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/><text x="50" y="50" text-anchor="middle" font-size="32">${c.icon}</text></svg>`;
    }
});

const BOT_TEMPLATES = [
    { name: "Mèo Ngáo", avatar: "😼", type: "aggressive", style: "apocalypse", persona: "Hổ báo cáo chồn, thích dồn sát thương và bẫy bom bất ngờ." },
    { name: "Thỏ Nhát", avatar: "🐰", type: "scared", style: "fortress", persona: "Tính xác suất từng lá, giữ bài phòng thủ cực chắc." },
    { name: "Chó Quậy", avatar: "🐶", type: "troll", style: "heist_king", persona: "Chuyên săn Bộ Đôi / Bộ Ba để lột sạch Gỡ Bom." },
    { name: "Cáo Già", avatar: "🦊", type: "troll", style: "trap_master", persona: "Nhớ bài siêu kỹ và gài bẫy Sửa Tương Lai cực hiểm." },
    { name: "Gấu Trúc", avatar: "🐼", type: "scared", style: "zen_monk", persona: "Ẩn dật kiên nhẫn, ôm bài quý chờ phút chót lật kèo." },
    { name: "Hổ Vằn", avatar: "🐯", type: "aggressive", style: "assassin", persona: "Nhắm thẳng người vừa hết Defuse để kết liễu." },
    { name: "Cú Đêm", avatar: "🦉", type: "scared", style: "card_counter", persona: "Đếm từng lá Nope và Defuse đã rơi vào khay bài." },
    { name: "Sói Bạc", avatar: "🐺", type: "aggressive", style: "nope_sniper", persona: "Om Nope kiên nhẫn chờ đối thủ trốn bom mới chặn đứng." },
    { name: "Ếch Xanh", avatar: "🐸", type: "troll", style: "chaos_jester", persona: "Khuấy đảo bàn chơi bằng Xào Bài và Thu Gom Rác." },
    { name: "Bạch Tuộc", avatar: "🐙", type: "troll", style: "heist_king", persona: "Vươn vòi cướp bài bằng Xin Xỏ và Bộ Đôi Mèo." },
    { name: "Khỉ Đột", avatar: "🦍", type: "aggressive", style: "berserker", persona: "Đam mê tấn công dồn dập ép cả bàn không kịp thở." },
    { name: "Chim Cánh Cụt", avatar: "🐧", type: "scared", style: "ice_strategist", persona: "Lạnh lùng tính xác suất nổ, hiếm khi rút mù quáng." },
    { name: "Kỳ Lân", avatar: "🦄", type: "troll", style: "chrono_lord", persona: "Thao túng thứ tự bài bằng Đảo Chiều và Rút Đáy." },
    { name: "Rồng Lửa", avatar: "🐲", type: "aggressive", style: "apocalypse", persona: "Ưa chuộng Bom Nguyên Tử, Ngày Tận Thế và Mèo Sủa." },
    { name: "Chuột Túi", avatar: "🦘", type: "scared", style: "escape_artist", persona: "Thủ sẵn Bỏ Lượt, Siêu Bỏ Lượt và Đào Sâu tẩu thoát." },
    { name: "Báo Đen", avatar: "🐆", type: "aggressive", style: "backstabber", persona: "Đâm sau lưng bằng Đánh Dấu và Khóa Bài đối thủ." },
    { name: "Ong Bắp Cày", avatar: "🐝", type: "troll", style: "swarm_tactician", persona: "Quấy rối liên hoàn làm đối thủ rối loạn chiến thuật." },
    { name: "Gấu Bắc Cực", avatar: "🐻‍❄️", type: "scared", style: "crown_guardian", persona: "Đội Tháp Quyền Lực bảo vệ tài sản đến cuối trận." },
    { name: "Bạch Mã", avatar: "🐴", type: "troll", style: "gambler", persona: "Tay chơi liều lĩnh dám tung Ngày Tận Thế đấu trí." },
    { name: "Ma Cà Rồng", avatar: "🧛", type: "aggressive", style: "necromancer", persona: "Tận dụng bài Cõi Âm khi bàn bắt đầu có người nổ." },
    { name: "Đại Bàng", avatar: "🦅", type: "scared", style: "oracle", persona: "Soi bài đỉnh chuẩn xác rồi mới quyết định rút hay né." },
    { name: "Cá Mập", avatar: "🦈", type: "aggressive", style: "assassin", persona: "Ngửi thấy mùi hết Defuse là lao vào Tam Tát ngay." },
    { name: "Tê Giác", avatar: "🦏", type: "scared", style: "fortress", persona: "Trâu bò lì đòn, giữ bài phòng thủ cực kỳ chắc tay." },
    { name: "Hà Mã", avatar: "🦛", type: "troll", style: "zen_monk", persona: "Điềm tĩnh rút bài đều đặn, bất ngờ bùng nổ cuối game." },
    { name: "Mực Ống", avatar: "🦑", type: "troll", style: "phantom", persona: "Giả vờ yếu thế rồi dùng Nhân Bản lật ngược thế cờ." },
    { name: "Ong Mật", avatar: "🐞", type: "scared", style: "card_counter", persona: "Nhớ từng lá đã qua tay và tính tỷ lệ cực kỳ chuẩn." },
    { name: "Rùa Biển", avatar: "🐢", type: "scared", style: "zen_monk", persona: "Chậm mà chắc, không bao giờ ném bài thoát hiểm phí phạm." },
    { name: "Cá Heo", avatar: "🐬", type: "troll", style: "oracle", persona: "Thông minh tinh quái, hay dùng Thấu Thị đọc bài." },
    { name: "Voi Rừng", avatar: "🐘", type: "scared", style: "crown_guardian", persona: "Tích trữ bài dày cộp và bảo vệ kho báu kỹ lưỡng." },
    { name: "Hươu Cao Cổ", avatar: "🦒", type: "scared", style: "oracle", persona: "Nhìn xa trông rộng, luôn tính trước hai ba lượt." },
    { name: "Lạc Đà", avatar: "🐪", type: "scared", style: "escape_artist", persona: "Bền bỉ vượt sa mạc bom nhờ Rút Đáy và Đào Sâu." },
    { name: "Dơi Đêm", avatar: "🦇", type: "aggressive", style: "phantom", persona: "Ẩn mình trong bóng tối rồi tung Nope chặn đứng." },
    { name: "Chuồn Chuồn", avatar: "🦋", type: "troll", style: "chrono_lord", persona: "Lượn lờ né bom và đảo chiều làm cả bàn chóng mặt." },
    { name: "Cua Đỏ", avatar: "🦀", type: "aggressive", style: "berserker", persona: "Càng kẹp chặt, hễ có Tam Tát hay Attack là kẹp ngay." },
    { name: "Tôm Hùm", avatar: "🦞", type: "troll", style: "heist_king", persona: "Chuyên đi cướp bài lẻ và quấy rối người nhiều bài." },
    { name: "Chim Ưng", avatar: "🦚", type: "troll", style: "trap_master", persona: "Thích xếp bẫy Sửa Tương Lai rồi giả vờ như không biết." },
    { name: "Vẹt Xanh", avatar: "🦜", type: "troll", style: "chaos_jester", persona: "Hay dùng Nhân Bản bắt chước chiêu mạnh nhất vừa ra." },
    { name: "Thiên Nga", avatar: "🦢", type: "scared", style: "ice_strategist", persona: "Thanh lịch nhưng lạnh lùng, chỉ đánh khi chắc thắng." },
    { name: "Hồng Hạc", avatar: "🦩", type: "troll", style: "swarm_tactician", persona: "Đánh Dấu và Nhìn Trộm liên tục khiến đối thủ mất bài." },
    { name: "Chồn Hôi", avatar: "🦨", type: "troll", style: "backstabber", persona: "Lén lút Khóa Bài và Ép Bỏ Bài vào kẻ dẫn đầu." },
    { name: "Nhím Gai", avatar: "🦔", type: "scared", style: "nope_sniper", persona: "Xù lông tự vệ bằng Nope mỗi khi có kẻ dám đụng vào." },
    { name: "Gấu Koala", avatar: "🐨", type: "scared", style: "zen_monk", persona: "Nhìn hiền lành nhưng luôn thủ sẵn Thần Mèo phòng thân." },
    { name: "Bò Tót", avatar: "🐂", type: "aggressive", style: "berserker", persona: "Húc thẳng bằng Tấn Công và Tát chồng lượt cực gắt." },
    { name: "Dê Núi", avatar: "🐐", type: "troll", style: "gambler", persona: "Liều mạng leo vách đá, dám Từ Thiện khi cần lật bài." },
    { name: "Cừu Trắng", avatar: "🐑", type: "scared", style: "fortress", persona: "Ôm chặt Gỡ Bom và hiếm khi gây hấn vô ích." },
    { name: "Lửng Mật", avatar: "🦡", type: "aggressive", style: "apocalypse", persona: "Không sợ trời đất, sẵn sàng kéo cả bàn xuống hố bom." },
    { name: "Rái Cá", avatar: "🦦", type: "troll", style: "heist_king", persona: "Nhanh tay giật trộm lá ngon rồi lặn mất tăm." },
    { name: "Thần Sấm", avatar: "⚡", type: "aggressive", style: "trap_master", persona: "Ra đòn chớp nhoáng bằng lá NOW và bẫy đỉnh bài." },
    { name: "Bóng Đêm", avatar: "🥷", type: "aggressive", style: "assassin", persona: "Ninja thầm lặng, ít ra bài cho đến cú kết liễu." },
    { name: "Phù Thủy", avatar: "🧙‍♂️", type: "troll", style: "necromancer", persona: "Đào mộ Bộ 5 và Khảo Cổ hồi sinh những lá mạnh nhất." }
];

// ==================== PHASE 4: 4 ĐẠI TRÙM HUYỀN THOẠI (KHÔNG BÁO TRƯỚC INTENT) ====================
const BOSS_CATALOG = {
    1: {
        type: 1,
        name: "Mèo Béo Tham Ăn",
        avatar: "🦁",
        maxHp: 250,
        shieldLayers: 0,
        tag: "🍔 THAM ĂN",
        passiveText: "Cuối mỗi vòng nuốt 1 lá của người nhiều bài nhất. Kỹ năng: Ợ hơi nhét bom vào top 2 lá đầu hoặc Ngủ gật tự bỏ lượt. Cuồng nộ (<50% HP): Nuốt bài cả 2 người & tự hồi 15 HP mỗi lá!",
        skills: ["BELCH_BOMB_TOP2", "DROWSY_SKIP"]
    },
    2: {
        type: 2,
        name: "Mèo Pháp Sư Cổ Ngữ",
        avatar: "🧙",
        maxHp: 350,
        shieldLayers: 0,
        tag: "🔮 CỔ NGỮ",
        passiveText: "Miễn nhiễm lá NOPE đầu tiên trong trận. Kỹ năng: Hoán đổi toàn bộ bài P1 & P2; yểm bùa Mù bài lên người vừa gây sát thương cho Boss. Cuồng nộ (<50% HP): Bắt người chơi rút 2 lá liên tiếp mỗi lượt!",
        skills: ["ARCANE_SWAP_HANDS", "CURSE_ATTACKER"]
    },
    3: {
        type: 3,
        name: "Mèo Hắc Ám Dung Nham",
        avatar: "🌋",
        maxHp: 450,
        shieldLayers: 0,
        tag: "☢️ DUNG NHAM",
        passiveText: "Mèo Nổ biến thành Bom Hạt Nhân (cần 2 lá DEFUSE cùng lúc để gỡ). Kỹ năng: Rải 2 bom vào bộ bài; ép bốc lá dưới đáy. Cuồng nộ (<50% HP): Tự động xào bài sau mỗi vòng đấu!",
        skills: ["SCATTER_TWO_BOMBS", "FORCE_DRAW_BOTTOM"]
    },
    4: {
        type: 4,
        name: "Mèo Máy Titan Diệt Chủng",
        avatar: "🤖",
        maxHp: 600,
        shieldLayers: 3,
        tag: "🛡️ TITAN MK-IV",
        passiveText: "Có 3 lớp Giáp Sắt (mỗi lớp chặn 100 sát thương; chỉ Bộ 5 Lá Mèo mới bắn xuyên giáp). Dưới 100 HP: Kích hoạt tự hủy, đặt thẳng 3 Mèo Nổ lên Đỉnh bộ bài!",
        skills: ["TITAN_OVERDRIVE_ATTACK", "TITAN_ARMOR_RECHARGE"]
    }
};

// Giữ bảng meta tương thích ngược cho log kỹ năng của Boss
const BOSS_INTENT_META = {
    ATTACK: {
        type: "ATTACK",
        icon: "⚔️",
        title: "⚔️ Trọng Pháo Cưỡng Chế",
        shortLabel: "Đòn Tấn Công Bất Ngờ!",
        tooltip: "Kỹ năng Tấn Công: Ép người chơi đầu vòng kế tiếp phải rút thêm bài!"
    },
    TRAP_BOMB: {
        type: "TRAP_BOMB",
        icon: "💣",
        title: "💣 Bẫy Bom Bất Ngờ",
        shortLabel: "Gài Mèo Nổ vào đỉnh!",
        tooltip: "Kỹ năng Đặt Bẫy: Bí mật đẩy Mèo Nổ lên khu vực đỉnh bộ bài!"
    },
    DEFENSE_HEAL: {
        type: "DEFENSE_HEAL",
        icon: "🛡️",
        title: "🛡️ Hấp Thụ Sinh Lực",
        shortLabel: "Hút bài & Hồi phục!",
        tooltip: "Kỹ năng Phòng Thủ: Hút bài của người chơi và gia cố lớp phòng thủ!"
    },
    ARCANE_SWAP: {
        type: "ARCANE_SWAP",
        icon: "🔮",
        title: "🔮 Cổ Ngữ Hoán Đổi",
        shortLabel: "Hoán đổi bài P1 ↔ P2!",
        tooltip: "Kỹ năng Pháp Sư Cổ Ngữ: Tráo toàn bộ bài trên tay P1 và P2 cho nhau!"
    }
};

// ==================== PHASE 4: BỘ 8 LÕI CHIẾN THUẬT TINH HOA (PURE TACTICAL PERKS) ====================
const AUGMENT_CATALOG = [
    {
        num: 1,
        id: "AUG_1_TELEPATHY",
        tier: "GOLD",
        tierName: "Lõi Chiến Thuật #1",
        icon: "🧠",
        name: "Tâm Linh Tương Thông",
        condition: "Kích hoạt xuyên suốt ván đấu Co-op",
        desc: "P1 và P2 luôn nhìn thấy bài của nhau ngay trên HUD và xem chung màn hình Soi / Sửa tương lai!",
        tradeoff: "Đồng bộ 100% thông tin chiến thuật giữa 2 đồng đội."
    },
    {
        num: 2,
        id: "AUG_2_FAST_PASS",
        tier: "SILVER",
        tierName: "Lõi Chiến Thuật #2",
        icon: "⚡",
        name: "Chuyền Bóng Tốc Độ",
        condition: "Khi dùng nút Chi Viện gửi bài thường (không phải Defuse/Bom)",
        desc: "Giảm hồi chiêu nút Chi Viện xuống 2 lượt (chỉ áp dụng cho bài thường, không chuyền Defuse/Bom).",
        tradeoff: "Tăng tốc độ luân chuyển bài phối hợp giữa P1 và P2."
    },
    {
        num: 3,
        id: "AUG_3_TEAM_RECYCLE",
        tier: "SILVER",
        tierName: "Lõi Chiến Thuật #3",
        icon: "♻️",
        name: "Tái Chế Đồng Đội",
        condition: "Khi nộp bài trong Thu Gom Rác (Garbage) hoặc Góp Gạo (Potluck)",
        desc: "Lá bài nộp ra sẽ bay thẳng sang tay đồng đội thay vì bị xào vào bộ bài!",
        tradeoff: "Biến bài nộp phạt thành đường chuyền tài nguyên miễn phí."
    },
    {
        num: 4,
        id: "AUG_4_BROTHER_COVER",
        tier: "GOLD",
        tierName: "Lõi Chiến Thuật #4",
        icon: "🛡️",
        name: "Bọc Lót Huynh Đệ",
        condition: "Khi P1 kết thúc lượt bằng lá Bỏ Lượt (Skip)",
        desc: "P2 lập tức được giảm 1 lượt rút bài nếu đang bị Boss phạt Attack!",
        tradeoff: "Giúp P1 gánh đỡ áp lực rút bài cho P2."
    },
    {
        num: 5,
        id: "AUG_5_BOTTOM_SCOUT",
        tier: "SILVER",
        tierName: "Lõi Chiến Thuật #5",
        icon: "🔦",
        name: "Dò Đáy Cẩn Trọng",
        condition: "Khi đánh lá Rút Đáy (Draw From Bottom)",
        desc: "Được xem trước 2 lá dưới đáy bộ bài rồi mới chọn lấy lá nào an toàn nhất!",
        tradeoff: "Loại bỏ rủi ro rút mù trúng bom ở đáy bộ bài."
    },
    {
        num: 6,
        id: "AUG_6_TACTICAL_POUCH",
        tier: "SILVER",
        tierName: "Lõi Chiến Thuật #6",
        icon: "🎒",
        name: "Túi Đệm Chiến Thuật",
        condition: "Kích hoạt ngay từ đầu trận cho cả P1 và P2",
        desc: "Tăng giới hạn cầm bài tối đa của cả 2 người từ 7 lên 8 lá (khởi đầu với 8 lá trên tay).",
        tradeoff: "Mở rộng kho dự trữ thẻ bài để tích lũy Combo Mèo."
    },
    {
        num: 7,
        id: "AUG_7_DEEP_BOMB_TRAP",
        tier: "GOLD",
        tierName: "Lõi Chiến Thuật #7",
        icon: "🎯",
        name: "Gài Bom Sâu",
        condition: "Khi gỡ Mèo Nổ thành công và chọn vị trí nhét lại vào bộ bài",
        desc: "Mở thêm quyền nhét quả Mèo Nổ vào vị trí số 4 hoặc số 5 từ trên xuống để căn đúng lượt Boss gánh!",
        tradeoff: "Canh chuẩn xác số lượt rút để đẩy bom trúng mặt Boss."
    },
    {
        num: 8,
        id: "AUG_8_UNITY_STRENGTH",
        tier: "DIAMOND",
        tierName: "Lõi Chiến Thuật #8",
        icon: "🤝",
        name: "Đoàn Kết Là Sức Mạnh",
        condition: "Khi cả P1 và P2 đều qua lượt an toàn trong 1 vòng đấu mà không bị nổ bom",
        desc: "Nút Chi Viện lập tức hồi đầy 100% (xóa toàn bộ thời gian chờ hồi chiêu)!",
        tradeoff: "Thưởng lớn cho các vòng phối hợp phòng thủ hoàn hảo."
    }
];

const AUGMENT_MAP = {};
AUGMENT_CATALOG.forEach(a => { AUGMENT_MAP[a.id] = a; });

// ==================== PHASE 4: BỘ 4 ĐỘT BIẾN HẮC ÁM CỦA BOSS (DARK MUTATORS) ====================
const BOSS_MUTATOR_CATALOG = [
    {
        num: 1,
        id: "MUT_1_BOMB_SEDIMENT",
        level: 1,
        levelName: "Đột Biến #1",
        icon: "💣🌋",
        name: "Trầm Tích Mèo Nổ",
        desc: "Nhét sẵn thêm +1 quả Mèo Nổ vào bộ bài rút ngay từ đầu trận!"
    },
    {
        num: 2,
        id: "MUT_2_SUPPORT_TOLL",
        level: 2,
        levelName: "Đột Biến #2",
        icon: "📦💸",
        name: "Cước Phí Chi Viện",
        desc: "Dùng nút Chi Viện bắt buộc người gửi phải rút ngay 1 lá từ bộ bài để bù vào tay!"
    },
    {
        num: 3,
        id: "MUT_3_ABYSS_PRESSURE",
        level: 2,
        levelName: "Đột Biến #3",
        icon: "🌊🚫",
        name: "Áp Suất Đáy Biển",
        desc: "Cấm rút bài an toàn từ đáy: Lá Rút Đáy (Draw Bottom) tự động biến thành hiệu ứng Bỏ Lượt (Skip)!"
    },
    {
        num: 4,
        id: "MUT_4_RUNE_SHIELD",
        level: 3,
        levelName: "Đột Biến #4",
        icon: "🔮🛡️",
        name: "Khiên Phép Cổ Ngữ",
        desc: "Boss miễn nhiễm hoàn toàn với lá NOPE đầu tiên mà người chơi đánh ra trong cả trận đấu!"
    }
];

const BOSS_MUTATOR_MAP = {};
BOSS_MUTATOR_CATALOG.forEach(m => { BOSS_MUTATOR_MAP[m.id] = m; });

// ==================== KHO BÁU ĐỒNG ĐỘI (TEAM ARMORY) ====================
const TEAM_ARMORY_CATALOG = [
    {
        id: "ARMORY_GOLDEN_DEFUSE",
        icon: "🛡️✨",
        name: "Defuse Hoàng Kim",
        badge: "TIẾP TẾ PHÒNG THỦ",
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

const AUGMENT_LEGACY_ALIAS = {
    AUG_7_TELEPATHY: "AUG_1_TELEPATHY",
    AUG_2_FAST_SUPPLY: "AUG_2_FAST_PASS",
    AUG_3_SCRAP_RECYCLE: "AUG_3_TEAM_RECYCLE",
    AUG_4_BOTTOM_DRILL: "AUG_5_BOTTOM_SCOUT",
    AUG_5_TEAM_CONVERGENCE: "AUG_6_TACTICAL_POUCH",
    MUT_1_FREIGHT_TOLL: "MUT_2_SUPPORT_TOLL"
};

function normalizeAugId(augId) {
    return AUGMENT_LEGACY_ALIAS[augId] || augId;
}

function playerHasAugment(playerId, augId) {
    if (typeof G === "undefined" || !G.teamAugments) return false;
    const norm = normalizeAugId(augId);
    if (playerId === 0) return Array.isArray(G.teamAugments.p1) && (G.teamAugments.p1.includes(norm) || G.teamAugments.p1.includes(augId));
    if (playerId === 1) return Array.isArray(G.teamAugments.p2) && (G.teamAugments.p2.includes(norm) || G.teamAugments.p2.includes(augId));
    return false;
}

function teamHasAugment(augId) {
    if (typeof G === "undefined" || !G.teamAugments) return false;
    const norm = normalizeAugId(augId);
    const p1Has = Array.isArray(G.teamAugments.p1) && (G.teamAugments.p1.includes(norm) || G.teamAugments.p1.includes(augId));
    const p2Has = Array.isArray(G.teamAugments.p2) && (G.teamAugments.p2.includes(norm) || G.teamAugments.p2.includes(augId));
    return p1Has || p2Has;
}

function bossHasMutator(mutId) {
    if (typeof G === "undefined" || !Array.isArray(G.bossMutators)) return false;
    const norm = normalizeAugId(mutId);
    return G.bossMutators.includes(norm) || G.bossMutators.includes(mutId);
}

function getCardFuncGroup(cardKey) {
    if (!cardKey) return "OTHER";
    if (["SKIP", "SUPER_SKIP", "ATTACK", "TARGET_ATTACK", "ATTACK_DEAD", "PERSONAL_ATTACK", "SLAP_1X", "TRIPLE_SLAP", "REVERSE", "DRAW_BOTTOM", "TIMEBOMB_DEFUSE"].includes(cardKey)) {
        return "NHÓM NÉ & TẤN CÔNG";
    }
    if (["SEE", "SEE_1X", "SEE_5X", "ALTER_2X_NOW", "ALTER_3X", "ALTER_5X", "SHARE_FUTURE", "REVEAL_FUTURE", "CLAIRVOYANCE", "SHUFFLE", "FLIP_FLOP", "SWAP_TOP_BOTTOM", "BURY", "DIG_DEEPER", "RAISING_HECK", "CATOMIC_BOMB", "SEARCH", "AMATEUR_ARCHAEOLOGY", "ANTI_SHUFFLE_NOW", "ANTI_SHUFFLE_ROLLCALL"].includes(cardKey)) {
        return "NHÓM THAO TÚNG BỘ BÀI";
    }
    if (["FAVOR", "MARK", "ANNOY", "STEAL_A_CARD", "DISCARD_FORCE", "CREEPY_PEEKY", "CHARITY_CASE", "COIN_TOSS", "CURSE_CAT_BUTT", "ILL_TAKE_THAT", "ARMAGEDDON", "GARBAGE_COLLECTION", "POTLUCK", "FEED_DEAD", "GRAVE_ROBBER", "CAT_TACO", "CAT_RAINBOW", "CAT_POTATO", "CAT_BEARD", "CAT_MELON", "FERAL_CAT"].includes(cardKey)) {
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
            btn.className = "bot-cnt-btn px-2.5 py-1 rounded-sm text-xs font-extrabold bg-[#f4be55] text-[#1b1714] border-2 border-[#1b1714] shadow-[2px_2px_0_#1b1714]";
        } else {
            btn.className = "bot-cnt-btn px-2.5 py-1 rounded-sm text-xs font-bold bg-[#fbf7ef] text-[#5a4e42] border-2 border-[#1b1714]";
        }
    });
    const totalP = 2 + cnt;
    const descEl = document.getElementById("bot-count-desc");
    if (descEl) descEl.innerText = `Tổng ${totalP} người chơi (Tự động bỏ chuẩn ${totalP - 1} quả Mèo Nổ)`;
}

function getPlayerById(id) {
    if (typeof G === "undefined" || !Array.isArray(G.players) || id === null || id === undefined) return null;
    const numId = Number(id);
    const found = G.players.find(p => p.id === numId);
    if (found) return found;
    if (numId === 99) return G.players.find(p => p.isBoss) || null;
    return null;
}

function getCardImageSrc(cardKey, seedIdx = 0) {
    const normKey = cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cardKey;
    const c = CARD_INFO[normKey];
    if (!c || !c.imgs || c.imgs.length === 0) return "";
    const rawFile = c.imgs[seedIdx % c.imgs.length];
    if (ASSET_RETRY_CACHE[rawFile]) return ASSET_RETRY_CACHE[rawFile];
    if (rawFile.startsWith("http://") || rawFile.startsWith("https://") || rawFile.startsWith("/")) {
        return rawFile;
    }
    return ASSET_CDN_URL + rawFile;
}

function getCardFallbackImageSrc(rawFileOrKey, seedIdx = 0) {
    if (!rawFileOrKey) return "";
    let rawFile = rawFileOrKey;
    if (typeof CARD_INFO !== "undefined") {
        const normKey = rawFileOrKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : rawFileOrKey;
        const c = CARD_INFO[normKey];
        if (c && Array.isArray(c.imgs) && c.imgs.length > 0) {
            rawFile = c.imgs[seedIdx % c.imgs.length];
        }
    }
    if (!rawFile || rawFile.startsWith("http://") || rawFile.startsWith("https://") || rawFile.startsWith("/")) {
        return "";
    }
    if (ASSET_CDN_URL !== ASSET_CDN_FALLBACK_URL) {
        return ASSET_CDN_FALLBACK_URL + rawFile;
    }
    return "";
}

const PRIORITY_CORE_CARD_KEYS = [
    "BOMB", "DEFUSE", "NOPE", "SKIP", "ATTACK", "SHUFFLE",
    "SEE_FUTURE", "FAVOR", "TACOCAT", "BEARD_CAT", "WATERMELON_CAT",
    "POTATO_CAT", "RAINBOW_CAT", "GODCAT", "SUPER_SKIP", "REVERSE"
];
const PRELOAD_STARTED_FILES = new Set();

function preloadSingleCardAssetFile(rawFile) {
    return new Promise((resolve) => {
        if (!rawFile || PRELOAD_STARTED_FILES.has(rawFile)) {
            resolve(ASSET_RETRY_CACHE[rawFile] || "");
            return;
        }
        PRELOAD_STARTED_FILES.add(rawFile);
        const primaryUrl = rawFile.startsWith("/") ? rawFile : (ASSET_CDN_URL + rawFile);
        const fallbackUrl = getCardFallbackImageSrc(rawFile);
        let settled = false;

        const done = (finalUrl) => {
            if (settled) return;
            settled = true;
            if (finalUrl) ASSET_RETRY_CACHE[rawFile] = finalUrl;
            resolve(finalUrl || "");
        };

        const tryFallback = () => {
            if (!fallbackUrl) {
                done("");
                return;
            }
            const fbImg = new Image();
            fbImg.decoding = "async";
            fbImg.crossOrigin = "anonymous";
            fbImg.onload = () => done(fallbackUrl);
            fbImg.onerror = () => done("");
            fbImg.src = fallbackUrl;
        };

        const img = new Image();
        img.decoding = "async";
        img.crossOrigin = "anonymous";
        const retryTimer = fallbackUrl ? setTimeout(() => {
            if (settled) return;
            tryFallback();
        }, 2500) : null;

        img.onload = () => {
            if (retryTimer) clearTimeout(retryTimer);
            done(primaryUrl);
        };
        img.onerror = () => {
            if (retryTimer) clearTimeout(retryTimer);
            tryFallback();
        };
        img.src = primaryUrl;
    });
}

function preloadCardKeysNow(cardKeys) {
    if (!Array.isArray(cardKeys) || cardKeys.length === 0) return;
    const uniqueFiles = new Set();
    cardKeys.forEach(k => {
        const normKey = k === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : k;
        const c = CARD_INFO[normKey];
        if (c && Array.isArray(c.imgs) && c.imgs[0] && !PRELOAD_STARTED_FILES.has(c.imgs[0])) {
            uniqueFiles.add(c.imgs[0]);
        }
    });
    uniqueFiles.forEach(file => {
        preloadSingleCardAssetFile(file);
    });
}
window.preloadCardKeysNow = preloadCardKeysNow;

function preloadCloudAssetsWithProgress(onProgressOrComplete) {
    const coreSet = new Set(PRIORITY_CORE_CARD_KEYS);
    const orderedKeys = [
        ...PRIORITY_CORE_CARD_KEYS.filter(k => !!CARD_INFO[k]),
        ...Object.keys(CARD_INFO).filter(k => !coreSet.has(k))
    ];

    const primaryFiles = [];
    const variantFiles = [];
    const seen = new Set();
    orderedKeys.forEach(k => {
        const c = CARD_INFO[k];
        if (c && Array.isArray(c.imgs) && c.imgs.length > 0) {
            c.imgs.forEach((rawFile, idx) => {
                if (!rawFile || seen.has(rawFile)) return;
                seen.add(rawFile);
                if (idx === 0) primaryFiles.push(rawFile);
                else variantFiles.push(rawFile);
            });
        }
    });

    // Prioritize primary art of core cards first, then expansion cards, then alt variants in tiny background batches
    const queue = [...primaryFiles, ...variantFiles];
    const totalAssets = Math.max(1, queue.length);
    let loadedCount = 0;
    let cursor = 0;
    const CONCURRENCY = 4;

    const scheduleIdle = (fn) => {
        if (typeof window.requestIdleCallback === "function") {
            window.requestIdleCallback(fn, { timeout: 180 });
        } else {
            setTimeout(fn, 45);
        }
    };

    const runWorker = () => {
        if (cursor >= queue.length) return;
        const rawFile = queue[cursor++];
        preloadSingleCardAssetFile(rawFile).then(() => {
            loadedCount++;
            if (typeof onProgressOrComplete === "function") {
                try { onProgressOrComplete(loadedCount, totalAssets); } catch (_) {}
            }
            if (cursor < queue.length) {
                if (cursor > PRIORITY_CORE_CARD_KEYS.length) {
                    scheduleIdle(runWorker);
                } else {
                    setTimeout(runWorker, 20);
                }
            }
        });
    };

    const initialWorkers = Math.min(CONCURRENCY, queue.length);
    for (let i = 0; i < initialWorkers; i++) {
        setTimeout(runWorker, i * 30);
    }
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

function createCardHTML(cardKey, onClickStr = "", comboLevel = 0, isStatic = false, isBlind = false, extraStyle = "", seedIdx = 0, isLocked = false, dataAttrs = "") {
    const cardClass = isStatic ? "ek-card-static" : "ek-card";
    if (isBlind) {
        return `
            <div ${onClickStr ? `onclick="${onClickStr}"` : ''} ${dataAttrs} style="${extraStyle}" class="${cardClass} bg-[#f5e1d8] p-2.5 flex flex-col items-center justify-center text-center">
                <div class="text-4xl mb-1.5">🍑</div>
                <div class="font-display font-extrabold text-xs text-[#c9331a] uppercase tracking-wide">Đang mù bài!</div>
                <div class="text-[10px] font-bold text-[#5a4e42] mt-0.5">Bấm để đánh mò</div>
            </div>
        `;
    }

    const normKey = cardKey === "IMPLODING_BOMB_FACEUP" ? "IMPLODING_BOMB" : cardKey;
    const c = CARD_INFO[normKey] || CARD_INFO.DEFUSE;
    const imgSrc = getCardImageSrc(normKey, seedIdx);

    let badgeHTML = "";
    if (isLocked) {
        badgeHTML = '<span class="absolute top-1.5 left-1/2 -translate-x-1/2 bg-[#c93e31] text-[#fffdf8] font-display text-[11px] font-extrabold px-2.5 py-0.5 shadow-[2px_2px_0_#1a120d] z-30 whitespace-nowrap border-2 border-[#1a120d] card-badge-tag">🔒 KHÓA</span>';
    } else if (c.isNow) {
        badgeHTML = '<span class="absolute top-1.5 left-1/2 -translate-x-1/2 bg-[#e87822] text-[#fffdf8] font-display text-[11px] font-extrabold px-2.5 py-0.5 shadow-[2px_2px_0_#1a120d] z-20 whitespace-nowrap border-2 border-[#1a120d] card-badge-tag">⚡ NOW!</span>';
    } else if (cardKey === "GODCAT") {
        badgeHTML = '<span class="absolute top-1.5 left-1/2 -translate-x-1/2 bg-[#f2b838] text-[#1a120d] font-display text-[11px] font-extrabold px-2.5 py-0.5 shadow-[2px_2px_0_#1a120d] z-20 whitespace-nowrap border-2 border-[#1a120d] card-badge-tag">★ VẠN NĂNG</span>';
    } else if (comboLevel === 5) {
        badgeHTML = '<span class="absolute top-1.5 left-1/2 -translate-x-1/2 bg-[#c93e31] text-[#fffdf8] font-display text-[11px] font-extrabold px-2.5 py-0.5 shadow-[2px_2px_0_#1a120d] z-20 whitespace-nowrap border-2 border-[#1a120d] card-badge-tag">★ BỘ 5!</span>';
    } else if (comboLevel >= 3) {
        badgeHTML = '<span class="absolute top-1.5 left-1/2 -translate-x-1/2 bg-[#f2b838] text-[#1a120d] font-display text-[11px] font-extrabold px-2.5 py-0.5 shadow-[2px_2px_0_#1a120d] z-20 whitespace-nowrap border-2 border-[#1a120d] card-badge-tag">👑 ĐÔI/BỘ 3</span>';
    } else if (comboLevel === 2) {
        badgeHTML = '<span class="absolute top-1.5 left-1/2 -translate-x-1/2 bg-[#f7d88b] text-[#1a120d] font-display text-[11px] font-extrabold px-2.5 py-0.5 shadow-[2px_2px_0_#1a120d] z-20 whitespace-nowrap border-2 border-[#1a120d] card-badge-tag">🔥 ĐÁNH ĐÔI</span>';
    }

    let idleAuraClass = "";
    if (!isLocked) {
        if (normKey === "GODCAT") idleAuraClass = "card-idle-god";
        else if (normKey === "DEFUSE" || normKey === "TIMEBOMB_DEFUSE" || normKey === "ZOMBIE_KITTEN") idleAuraClass = "card-idle-defuse";
        else if (normKey === "NOPE" || normKey === "ANTI_SHUFFLE_NOW") idleAuraClass = "card-idle-nope";
        else if (normKey.includes("ATTACK") || normKey.includes("SLAP") || normKey === "NUKE") idleAuraClass = "card-idle-attack";
        else if (normKey.includes("FUTURE") || normKey.includes("SEE_") || normKey.includes("ALTER_") || normKey === "SEARCH") idleAuraClass = "card-idle-future";
        else if (normKey.includes("BOMB") || normKey === "DEVILCAT") idleAuraClass = "card-idle-bomb";
        else if (comboLevel >= 2) idleAuraClass = "card-idle-combo";
    }

    const ringClass = isLocked
        ? 'ring-[3px] ring-[#c93e31] grayscale-[45%] opacity-85'
        : ((comboLevel >= 2 || cardKey === 'GODCAT') ? 'ring-[3px] ring-[#f2b838]' : (c.isNow ? 'ring-[3px] ring-[#e87822]' : ''));

    const combinedStyle = `--card-i: ${seedIdx}; ${extraStyle}`;

    return `
        <div ${onClickStr ? `onclick="${onClickStr}"` : ''} ${dataAttrs} style="${combinedStyle}" class="${cardClass} ${c.bg} ${idleAuraClass} overflow-hidden flex flex-col justify-between ${ringClass}">
            ${badgeHTML}
            <span class="card-foil-sheen" aria-hidden="true"></span>
            ${isLocked ? `<div class="absolute inset-0 bg-[#1a120d]/45 z-20 flex items-center justify-center pointer-events-none"><span class="text-4xl drop-shadow-md">🔒</span></div>` : ''}
            
            ${imgSrc ? `
                <img src="${imgSrc}" alt="${c.vnName}" decoding="async" draggable="false" class="w-full h-full object-cover bg-[#efe0c2]" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
            ` : ''}

            <div style="display: ${imgSrc ? 'none' : 'flex'}" class="w-full h-full p-2 flex-col justify-between">
                <div class="flex items-center gap-1.5 text-white">
                    <span class="text-base bg-black/35 rounded-sm w-7 h-7 flex items-center justify-center shrink-0">${c.icon}</span>
                    <div class="font-display font-extrabold text-xs uppercase leading-tight line-clamp-1">${c.vnName}</div>
                </div>
                <div class="bg-[#f4e6cc] rounded-sm flex-1 my-1.5 flex flex-col items-center justify-between overflow-hidden border-2 border-[#1a120d]/40">
                    <div class="w-full h-[60%]">${c.svg || `<div class="text-4xl flex items-center justify-center h-full">${c.icon}</div>`}</div>
                    <div class="text-[#1a120d] text-[10.5px] leading-snug font-bold px-1.5 py-1 bg-[#e8d3ae] h-[40%] flex items-center justify-center text-center">${c.quote}</div>
                </div>
                <div class="font-display text-[9px] text-white/90 font-extrabold text-center">MÈO NỔ</div>
            </div>

            <div title="${c.vnName}" class="ek-card-label absolute bottom-0 inset-x-0 bg-[#f4e4c4]/95 border-t-[2.5px] border-[#1a120d] text-[#1a120d] font-display font-extrabold text-center z-20">
                ${c.icon} ${c.vnName}
            </div>
        </div>
    `;
}