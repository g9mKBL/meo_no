// ==================== ENGINE ÂM THANH & JUKEBOX 38 SOUNDTRACKS MÈO NỔ ====================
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
    },
    // ==================== 30 SOUNDTRACKS MỞ RỘNG ====================
    {
        id: "genshin_teyvat_dream_aria",
        name: "Dream Aria (Teyvat Main Theme)",
        tag: "Orchestral · 96 BPM",
        stepMs: 312,
        bassType: "sine",
        chordType: "sine",
        leadType: "triangle",
        drums: "lofi",
        chords: [
            [261.63, 329.63, 392.00, 493.88], // Cmaj7
            [196.00, 246.94, 293.66, 392.00], // G
            [220.00, 261.63, 329.63, 440.00], // Am
            [174.61, 220.00, 261.63, 349.23]  // F
        ],
        bass: [130.81, 0, 196.00, 0, 98.00, 0, 146.83, 0, 110.00, 0, 164.81, 0, 87.31, 0, 130.81, 196.00],
        melody: [523.25, 587.33, 659.25, 783.99, 783.99, 659.25, 587.33, 0, 523.25, 659.25, 880.00, 783.99, 698.46, 659.25, 587.33, 523.25]
    },
    {
        id: "genshin_mondstadt_hope",
        name: "A New Day with Hope (Mondstadt)",
        tag: "Symphonic · 108 BPM",
        stepMs: 277,
        bassType: "triangle",
        chordType: "sine",
        leadType: "triangle",
        drums: "jazz",
        chords: [
            [293.66, 369.99, 440.00], // D
            [220.00, 277.18, 329.63], // A
            [246.94, 293.66, 369.99], // Bm
            [196.00, 246.94, 293.66]  // G
        ],
        bass: [146.83, 220.00, 146.83, 0, 110.00, 164.81, 110.00, 0, 123.47, 185.00, 123.47, 0, 98.00, 146.83, 164.81, 110.00],
        melody: [587.33, 659.25, 739.99, 880.00, 739.99, 659.25, 587.33, 0, 587.33, 739.99, 987.77, 880.00, 783.99, 739.99, 659.25, 587.33]
    },
    {
        id: "genshin_dawn_winery",
        name: "Dawn Winery Theme (Greensleeves)",
        tag: "Acoustic · 102 BPM",
        stepMs: 294,
        bassType: "sine",
        chordType: "sine",
        leadType: "triangle",
        drums: "lofi",
        chords: [
            [220.00, 261.63, 329.63], // Am
            [196.00, 246.94, 293.66], // G
            [174.61, 220.00, 261.63], // F
            [164.81, 207.65, 246.94]  // E
        ],
        bass: [110.00, 164.81, 220.00, 0, 98.00, 146.83, 196.00, 0, 87.31, 130.81, 174.61, 0, 82.41, 123.47, 164.81, 0],
        melody: [440.00, 523.25, 587.33, 659.25, 698.46, 659.25, 587.33, 493.88, 392.00, 440.00, 493.88, 523.25, 440.00, 440.00, 415.30, 440.00]
    },
    {
        id: "genshin_bustling_mondstadt",
        name: "Bustling Afternoon in Mondstadt",
        tag: "Tavern Folk · 122 BPM",
        stepMs: 245,
        bassType: "triangle",
        chordType: "triangle",
        leadType: "triangle",
        drums: "tavern",
        chords: [
            [349.23, 440.00, 523.25], // F
            [261.63, 329.63, 392.00], // C
            [293.66, 349.23, 440.00], // Dm
            [233.08, 293.66, 349.23]  // Bb
        ],
        bass: [174.61, 130.81, 174.61, 130.81, 130.81, 98.00, 130.81, 196.00, 146.83, 110.00, 146.83, 110.00, 116.54, 174.61, 130.81, 174.61],
        melody: [698.46, 587.33, 523.25, 587.33, 659.25, 523.25, 392.00, 0, 587.33, 659.25, 698.46, 880.00, 783.99, 698.46, 659.25, 523.25]
    },
    {
        id: "genshin_boreal_wind",
        name: "Symphony of Boreal Wind (Andrius)",
        tag: "Boss Theme · 144 BPM",
        stepMs: 208,
        bassType: "sawtooth",
        chordType: "sawtooth",
        leadType: "square",
        drums: "boss",
        chords: [
            [293.66, 349.23, 440.00], // Dm
            [233.08, 293.66, 349.23], // Bb
            [196.00, 233.08, 293.66], // Gm
            [220.00, 277.18, 329.63]  // A
        ],
        bass: [146.83, 146.83, 220.00, 146.83, 116.54, 116.54, 174.61, 116.54, 98.00, 98.00, 146.83, 98.00, 110.00, 110.00, 138.59, 164.81],
        melody: [587.33, 659.25, 698.46, 587.33, 880.00, 698.46, 659.25, 587.33, 466.16, 523.25, 587.33, 698.46, 659.25, 554.37, 440.00, 0]
    },
    {
        id: "genshin_dvalin_nest",
        name: "Stormterror's Lair (Dvalin's Nest)",
        tag: "Ambient · 94 BPM",
        stepMs: 318,
        bassType: "sine",
        chordType: "sine",
        leadType: "sine",
        drums: "lofi",
        chords: [
            [220.00, 261.63, 329.63], // Am
            [174.61, 220.00, 261.63], // F
            [261.63, 329.63, 392.00], // C
            [196.00, 246.94, 293.66]  // G
        ],
        bass: [110.00, 0, 164.81, 0, 87.31, 0, 130.81, 0, 130.81, 0, 196.00, 0, 98.00, 0, 146.83, 0],
        melody: [659.25, 0, 587.33, 523.25, 440.00, 0, 523.25, 587.33, 659.25, 0, 783.99, 659.25, 587.33, 0, 493.88, 0]
    },
    {
        id: "genshin_bard_adventure",
        name: "Bard's Adventure (Venti Theme)",
        tag: "Celtic Folk · 132 BPM",
        stepMs: 227,
        bassType: "triangle",
        chordType: "triangle",
        leadType: "triangle",
        drums: "tavern",
        chords: [
            [196.00, 246.94, 293.66], // G
            [293.66, 369.99, 440.00], // D
            [329.63, 392.00, 493.88], // Em
            [261.63, 329.63, 392.00]  // C
        ],
        bass: [98.00, 146.83, 196.00, 146.83, 146.83, 220.00, 146.83, 110.00, 164.81, 196.00, 246.94, 196.00, 130.81, 164.81, 196.00, 146.83],
        melody: [783.99, 739.99, 659.25, 587.33, 659.25, 739.99, 783.99, 0, 880.00, 783.99, 739.99, 659.25, 587.33, 659.25, 783.99, 0]
    },
    {
        id: "genshin_knights_favonius",
        name: "Knights of Favonius",
        tag: "March · 126 BPM",
        stepMs: 238,
        bassType: "triangle",
        chordType: "sawtooth",
        leadType: "triangle",
        drums: "arcade",
        chords: [
            [261.63, 329.63, 392.00], // C
            [196.00, 246.94, 293.66], // G
            [220.00, 261.63, 329.63], // Am
            [174.61, 220.00, 261.63]  // F
        ],
        bass: [130.81, 130.81, 196.00, 130.81, 98.00, 98.00, 146.83, 98.00, 110.00, 110.00, 164.81, 110.00, 87.31, 130.81, 174.61, 196.00],
        melody: [523.25, 0, 523.25, 659.25, 783.99, 0, 659.25, 783.99, 880.00, 783.99, 698.46, 659.25, 587.33, 659.25, 523.25, 0]
    },
    {
        id: "genshin_liyue_harbor",
        name: "Liyue Harbor (Main Theme)",
        tag: "Oriental · 116 BPM",
        stepMs: 258,
        bassType: "triangle",
        chordType: "sine",
        leadType: "triangle",
        drums: "jazz",
        chords: [
            [293.66, 369.99, 440.00], // D
            [246.94, 293.66, 369.99], // Bm
            [196.00, 246.94, 293.66], // G
            [220.00, 277.18, 329.63]  // A
        ],
        bass: [146.83, 0, 220.00, 146.83, 123.47, 0, 185.00, 123.47, 98.00, 0, 146.83, 196.00, 110.00, 164.81, 220.00, 0],
        melody: [587.33, 659.25, 739.99, 880.00, 987.77, 880.00, 739.99, 659.25, 587.33, 659.25, 739.99, 587.33, 659.25, 0, 587.33, 0]
    },
    {
        id: "genshin_qingce_village",
        name: "Peaceful Hike (Qingce Village)",
        tag: "Serene · 92 BPM",
        stepMs: 326,
        bassType: "sine",
        chordType: "sine",
        leadType: "sine",
        drums: "lofi",
        chords: [
            [261.63, 329.63, 392.00], // C
            [220.00, 261.63, 329.63], // Am
            [174.61, 220.00, 261.63], // F
            [196.00, 246.94, 293.66]  // G
        ],
        bass: [130.81, 0, 196.00, 0, 110.00, 0, 164.81, 0, 87.31, 0, 130.81, 0, 98.00, 0, 146.83, 0],
        melody: [659.25, 783.99, 880.00, 0, 783.99, 659.25, 587.33, 523.25, 440.00, 523.25, 659.25, 0, 587.33, 523.25, 587.33, 0]
    },
    {
        id: "genshin_rex_incognito",
        name: "Rex Incognito (Zhongli Theme)",
        tag: "Trap Beat · 138 BPM",
        stepMs: 217,
        bassType: "sawtooth",
        chordType: "sawtooth",
        leadType: "sawtooth",
        drums: "funk",
        chords: [
            [293.66, 349.23, 440.00], // Dm
            [261.63, 329.63, 392.00], // C
            [233.08, 293.66, 349.23], // Bb
            [220.00, 277.18, 329.63]  // A
        ],
        bass: [146.83, 146.83, 0, 146.83, 130.81, 130.81, 0, 130.81, 116.54, 116.54, 146.83, 174.61, 110.00, 138.59, 164.81, 220.00],
        melody: [587.33, 0, 587.33, 698.46, 659.25, 587.33, 523.25, 587.33, 466.16, 523.25, 587.33, 880.00, 783.99, 698.46, 659.25, 587.33]
    },
    {
        id: "genshin_qilin_prance",
        name: "Qilin's Prance (Ganyu Theme)",
        tag: "Ethereal · 118 BPM",
        stepMs: 254,
        bassType: "triangle",
        chordType: "sine",
        leadType: "triangle",
        drums: "jazz",
        chords: [
            [349.23, 440.00, 523.25], // F
            [261.63, 329.63, 392.00], // C
            [293.66, 349.23, 440.00], // Dm
            [220.00, 261.63, 329.63]  // Am
        ],
        bass: [174.61, 220.00, 261.63, 0, 130.81, 164.81, 196.00, 0, 146.83, 174.61, 220.00, 0, 110.00, 130.81, 164.81, 196.00],
        melody: [698.46, 880.00, 1046.50, 880.00, 783.99, 659.25, 523.25, 0, 587.33, 698.46, 880.00, 783.99, 659.25, 587.33, 523.25, 0]
    },
    {
        id: "genshin_azhdaha_rage",
        name: "Rage Beneath the Mountains (Azhdaha)",
        tag: "Boss Theme · 152 BPM",
        stepMs: 197,
        bassType: "sawtooth",
        chordType: "sawtooth",
        leadType: "square",
        drums: "boss",
        chords: [
            [164.81, 196.00, 246.94], // Em
            [196.00, 246.94, 293.66], // G
            [220.00, 261.63, 329.63], // Am
            [185.00, 233.08, 277.18]  // F#
        ],
        bass: [82.41, 164.81, 82.41, 164.81, 98.00, 196.00, 98.00, 196.00, 110.00, 220.00, 110.00, 220.00, 92.50, 185.00, 123.47, 146.83],
        melody: [659.25, 659.25, 783.99, 880.00, 987.77, 880.00, 783.99, 659.25, 880.00, 987.77, 1046.50, 987.77, 880.00, 783.99, 739.99, 659.25]
    },
    {
        id: "genshin_rapid_wildfires",
        name: "Rapid as Wildfires (Liyue Battle)",
        tag: "Battle · 146 BPM",
        stepMs: 205,
        bassType: "square",
        chordType: "sawtooth",
        leadType: "sawtooth",
        drums: "arcade",
        chords: [
            [220.00, 261.63, 329.63], // Am
            [196.00, 246.94, 293.66], // G
            [174.61, 220.00, 261.63], // F
            [196.00, 246.94, 293.66]  // G
        ],
        bass: [110.00, 220.00, 110.00, 220.00, 98.00, 196.00, 98.00, 196.00, 87.31, 174.61, 87.31, 174.61, 98.00, 146.83, 196.00, 164.81],
        melody: [880.00, 783.99, 659.25, 587.33, 659.25, 783.99, 880.00, 0, 698.46, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 880.00]
    },
    {
        id: "genshin_hu_tao_let_ghosts",
        name: "Let the Living Beware (Hu Tao Theme)",
        tag: "Spooky Swing · 134 BPM",
        stepMs: 223,
        bassType: "triangle",
        chordType: "triangle",
        leadType: "square",
        drums: "swing",
        chords: [
            [293.66, 349.23, 440.00], // Dm
            [220.00, 277.18, 329.63], // A
            [233.08, 293.66, 349.23], // Bb
            [220.00, 277.18, 329.63]  // A
        ],
        bass: [146.83, 0, 220.00, 146.83, 110.00, 0, 164.81, 110.00, 116.54, 0, 174.61, 116.54, 110.00, 138.59, 164.81, 220.00],
        melody: [587.33, 698.46, 587.33, 554.37, 587.33, 0, 880.00, 0, 698.46, 659.25, 587.33, 523.25, 554.37, 659.25, 880.00, 0]
    },
    {
        id: "genshin_inazuma_theme",
        name: "Inazuma Main Theme",
        tag: "Traditional · 106 BPM",
        stepMs: 283,
        bassType: "triangle",
        chordType: "sine",
        leadType: "triangle",
        drums: "jazz",
        chords: [
            [220.00, 261.63, 329.63], // Am
            [174.61, 220.00, 261.63], // F
            [146.83, 174.61, 220.00], // Dm
            [164.81, 207.65, 246.94]  // E
        ],
        bass: [110.00, 0, 164.81, 220.00, 87.31, 0, 130.81, 174.61, 146.83, 0, 220.00, 146.83, 82.41, 123.47, 164.81, 207.65],
        melody: [659.25, 698.46, 659.25, 523.25, 493.88, 440.00, 0, 523.25, 587.33, 659.25, 698.46, 880.00, 783.99, 698.46, 659.25, 0]
    },
    {
        id: "genshin_hanachirusato",
        name: "Hanachirusato (Sacred Sakura)",
        tag: "Ambient · 88 BPM",
        stepMs: 340,
        bassType: "sine",
        chordType: "sine",
        leadType: "sine",
        drums: "lofi",
        chords: [
            [293.66, 349.23, 440.00], // Dm
            [233.08, 293.66, 349.23], // Bb
            [261.63, 329.63, 392.00], // C
            [220.00, 261.63, 329.63]  // Am
        ],
        bass: [146.83, 0, 220.00, 0, 116.54, 0, 174.61, 0, 130.81, 0, 196.00, 0, 110.00, 0, 164.81, 0],
        melody: [880.00, 698.46, 659.25, 587.33, 523.25, 587.33, 698.46, 0, 783.99, 698.46, 659.25, 523.25, 587.33, 0, 440.00, 0]
    },
    {
        id: "genshin_raiden_shogun",
        name: "Termination of Desires (Raiden Shogun)",
        tag: "Electro Boss · 148 BPM",
        stepMs: 202,
        bassType: "sawtooth",
        chordType: "sawtooth",
        leadType: "sawtooth",
        drums: "boss",
        chords: [
            [164.81, 196.00, 246.94], // Em
            [130.81, 164.81, 196.00], // C
            [146.83, 185.00, 220.00], // D
            [123.47, 155.56, 185.00]  // B
        ],
        bass: [82.41, 164.81, 164.81, 82.41, 130.81, 130.81, 196.00, 130.81, 146.83, 146.83, 220.00, 146.83, 123.47, 123.47, 155.56, 185.00],
        melody: [659.25, 739.99, 783.99, 987.77, 783.99, 739.99, 659.25, 493.88, 523.25, 659.25, 783.99, 880.00, 739.99, 622.25, 493.88, 0]
    },
    {
        id: "genshin_duel_in_the_mist",
        name: "Duel in the Mist (Inazuma Battle)",
        tag: "Battle · 144 BPM",
        stepMs: 208,
        bassType: "square",
        chordType: "triangle",
        leadType: "sawtooth",
        drums: "arcade",
        chords: [
            [220.00, 261.63, 329.63], // Am
            [174.61, 220.00, 261.63], // F
            [196.00, 246.94, 293.66], // G
            [164.81, 207.65, 246.94]  // E
        ],
        bass: [110.00, 110.00, 164.81, 220.00, 87.31, 87.31, 130.81, 174.61, 98.00, 98.00, 146.83, 196.00, 82.41, 123.47, 164.81, 207.65],
        melody: [880.00, 932.33, 880.00, 698.46, 659.25, 698.46, 659.25, 523.25, 587.33, 659.25, 698.46, 783.99, 659.25, 523.25, 493.88, 440.00]
    },
    {
        id: "genshin_signora_boss",
        name: "Chrysalis Suspirii (La Signora)",
        tag: "Boss Theme · 140 BPM",
        stepMs: 214,
        bassType: "sawtooth",
        chordType: "sawtooth",
        leadType: "square",
        drums: "boss",
        chords: [
            [293.66, 349.23, 440.00], // Dm
            [233.08, 293.66, 349.23], // Bb
            [196.00, 233.08, 293.66], // Gm
            [220.00, 277.18, 329.63]  // A
        ],
        bass: [146.83, 220.00, 146.83, 220.00, 116.54, 174.61, 116.54, 174.61, 98.00, 146.83, 98.00, 146.83, 110.00, 164.81, 138.59, 110.00],
        melody: [880.00, 698.46, 587.33, 0, 932.33, 698.46, 587.33, 0, 783.99, 587.33, 466.16, 587.33, 659.25, 554.37, 440.00, 0]
    },
    {
        id: "genshin_sumeru_theme",
        name: "Sumeru Main Theme",
        tag: "World Folk · 114 BPM",
        stepMs: 263,
        bassType: "triangle",
        chordType: "triangle",
        leadType: "sawtooth",
        drums: "funk",
        chords: [
            [293.66, 369.99, 440.00], // D
            [233.08, 293.66, 349.23], // Bb
            [196.00, 233.08, 293.66], // Gm
            [220.00, 277.18, 329.63]  // A
        ],
        bass: [146.83, 0, 220.00, 146.83, 116.54, 0, 174.61, 116.54, 98.00, 0, 146.83, 98.00, 110.00, 146.83, 164.81, 220.00],
        melody: [587.33, 622.25, 739.99, 880.00, 783.99, 739.99, 622.25, 587.33, 587.33, 622.25, 739.99, 932.33, 880.00, 739.99, 622.25, 587.33]
    },
    {
        id: "genshin_port_ormos",
        name: "Hustle and Bustle of Ormos",
        tag: "Groove · 128 BPM",
        stepMs: 234,
        bassType: "sawtooth",
        chordType: "triangle",
        leadType: "sawtooth",
        drums: "funk",
        chords: [
            [220.00, 261.63, 329.63], // Am
            [196.00, 246.94, 293.66], // G
            [174.61, 220.00, 261.63], // F
            [164.81, 207.65, 246.94]  // E
        ],
        bass: [110.00, 220.00, 164.81, 110.00, 98.00, 196.00, 146.83, 98.00, 87.31, 174.61, 130.81, 87.31, 82.41, 164.81, 123.47, 164.81],
        melody: [440.00, 523.25, 659.25, 622.25, 587.33, 523.25, 493.88, 392.00, 440.00, 523.25, 698.46, 659.25, 622.25, 493.88, 415.30, 440.00]
    },
    {
        id: "genshin_swirls_of_shamshir",
        name: "Swirls of Shamshir (Sumeru Battle)",
        tag: "Battle · 142 BPM",
        stepMs: 211,
        bassType: "sawtooth",
        chordType: "sawtooth",
        leadType: "square",
        drums: "tavern",
        chords: [
            [164.81, 196.00, 246.94], // Em
            [174.61, 220.00, 261.63], // F
            [196.00, 233.08, 293.66], // Gm
            [164.81, 196.00, 246.94]  // Em
        ],
        bass: [82.41, 164.81, 123.47, 164.81, 87.31, 174.61, 130.81, 174.61, 98.00, 196.00, 146.83, 196.00, 123.47, 116.54, 110.00, 98.00],
        melody: [659.25, 698.46, 830.61, 987.77, 880.00, 830.61, 698.46, 659.25, 698.46, 783.99, 880.00, 783.99, 698.46, 659.25, 622.25, 659.25]
    },
    {
        id: "genshin_nahida_surasthana",
        name: "Surasthana Fantasia (Nahida Theme)",
        tag: "Fantasy · 112 BPM",
        stepMs: 267,
        bassType: "sine",
        chordType: "sine",
        leadType: "triangle",
        drums: "jazz",
        chords: [
            [261.63, 329.63, 392.00], // C
            [196.00, 246.94, 293.66], // G
            [220.00, 261.63, 329.63], // Am
            [174.61, 220.00, 261.63]  // F
        ],
        bass: [130.81, 196.00, 261.63, 0, 98.00, 146.83, 196.00, 0, 110.00, 164.81, 220.00, 0, 87.31, 130.81, 174.61, 196.00],
        melody: [783.99, 659.25, 1046.50, 783.99, 880.00, 783.99, 659.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 987.77, 880.00, 783.99, 0]
    },
    {
        id: "genshin_polumnia_omnia",
        name: "Polumnia Omnia (Scaramouche Boss)",
        tag: "Boss Theme · 154 BPM",
        stepMs: 194,
        bassType: "sawtooth",
        chordType: "sawtooth",
        leadType: "square",
        drums: "boss",
        chords: [
            [261.63, 311.13, 392.00], // Cm
            [207.65, 261.63, 311.13], // Ab
            [174.61, 207.65, 261.63], // Fm
            [196.00, 246.94, 293.66]  // G
        ],
        bass: [130.81, 130.81, 196.00, 130.81, 103.83, 103.83, 155.56, 103.83, 87.31, 87.31, 130.81, 87.31, 98.00, 98.00, 123.47, 146.83],
        melody: [523.25, 622.25, 783.99, 830.61, 783.99, 698.46, 622.25, 587.33, 523.25, 698.46, 830.61, 783.99, 739.99, 783.99, 987.77, 0]
    },
    {
        id: "genshin_fontaine_theme",
        name: "Fontaine Main Theme",
        tag: "Waltz · 120 BPM",
        stepMs: 250,
        bassType: "triangle",
        chordType: "sine",
        leadType: "triangle",
        drums: "jazz",
        chords: [
            [196.00, 233.08, 293.66], // Gm
            [261.63, 311.13, 392.00], // Cm
            [293.66, 369.99, 440.00], // D
            [196.00, 233.08, 293.66]  // Gm
        ],
        bass: [98.00, 146.83, 196.00, 146.83, 130.81, 196.00, 261.63, 196.00, 146.83, 185.00, 220.00, 185.00, 98.00, 146.83, 196.00, 0],
        melody: [587.33, 698.46, 783.99, 932.33, 880.00, 783.99, 698.46, 622.25, 587.33, 659.25, 739.99, 880.00, 783.99, 698.46, 587.33, 0]
    },
    {
        id: "genshin_rondeau_fleurs",
        name: "Rondeau des fleurs et des râpes",
        tag: "Battle · 138 BPM",
        stepMs: 217,
        bassType: "triangle",
        chordType: "triangle",
        leadType: "sawtooth",
        drums: "swing",
        chords: [
            [220.00, 261.63, 329.63], // Am
            [146.83, 174.61, 220.00], // Dm
            [164.81, 207.65, 246.94], // E
            [220.00, 261.63, 329.63]  // Am
        ],
        bass: [110.00, 164.81, 130.81, 164.81, 146.83, 220.00, 174.61, 220.00, 82.41, 164.81, 123.47, 164.81, 110.00, 164.81, 220.00, 0],
        melody: [659.25, 783.99, 880.00, 783.99, 698.46, 659.25, 587.33, 698.46, 659.25, 587.33, 523.25, 493.88, 440.00, 523.25, 659.25, 880.00]
    },
    {
        id: "genshin_la_vaguelette",
        name: "La vaguelette (Furina Song)",
        tag: "Chanson · 100 BPM",
        stepMs: 300,
        bassType: "sine",
        chordType: "sine",
        leadType: "triangle",
        drums: "lofi",
        chords: [
            [293.66, 349.23, 440.00], // Dm
            [196.00, 233.08, 293.66], // Gm
            [261.63, 329.63, 392.00], // C
            [349.23, 440.00, 523.25]  // F
        ],
        bass: [146.83, 0, 220.00, 0, 98.00, 0, 146.83, 0, 130.81, 0, 196.00, 0, 174.61, 0, 130.81, 110.00],
        melody: [587.33, 698.46, 880.00, 783.99, 698.46, 587.33, 659.25, 0, 523.25, 659.25, 783.99, 698.46, 659.25, 587.33, 698.46, 0]
    },
    {
        id: "genshin_arlecchino_boss",
        name: "Absolutio Absoluta (Arlecchino)",
        tag: "Boss Theme · 150 BPM",
        stepMs: 200,
        bassType: "sawtooth",
        chordType: "sawtooth",
        leadType: "square",
        drums: "boss",
        chords: [
            [246.94, 293.66, 369.99], // Bm
            [196.00, 246.94, 293.66], // G
            [164.81, 196.00, 246.94], // Em
            [185.00, 233.08, 277.18]  // F#
        ],
        bass: [123.47, 123.47, 185.00, 123.47, 98.00, 98.00, 146.83, 98.00, 82.41, 82.41, 123.47, 82.41, 92.50, 92.50, 138.59, 185.00],
        melody: [739.99, 659.25, 587.33, 493.88, 587.33, 659.25, 739.99, 0, 783.99, 739.99, 659.25, 587.33, 554.37, 659.25, 739.99, 0]
    },
    {
        id: "genshin_natlan_theme",
        name: "Natlan Main Theme (Anthem of the Savannah)",
        tag: "Tribal · 136 BPM",
        stepMs: 220,
        bassType: "triangle",
        chordType: "sawtooth",
        leadType: "sawtooth",
        drums: "tavern",
        chords: [
            [293.66, 369.99, 440.00], // D
            [261.63, 329.63, 392.00], // C
            [196.00, 246.94, 293.66], // G
            [293.66, 369.99, 440.00]  // D
        ],
        bass: [146.83, 146.83, 220.00, 146.83, 130.81, 130.81, 196.00, 130.81, 98.00, 98.00, 146.83, 196.00, 146.83, 220.00, 146.83, 0],
        melody: [587.33, 587.33, 739.99, 880.00, 783.99, 659.25, 523.25, 659.25, 783.99, 739.99, 659.25, 587.33, 739.99, 880.00, 587.33, 0]
    }
];

// Nhạc nền đặc biệt dành riêng cho khoảnh khắc Vô Địch Chung Kết (không hiển thị trong menu chọn nhạc)
const VICTORY_SPECIAL_TRACK = {
    id: "duong_den_ngay_vinh_quang",
    name: "Đường Đến Ngày Vinh Quang — Bức Tường",
    tag: "Rock Vinh Danh · 124 BPM",
    stepMs: 240,
    bassType: "sawtooth",
    chordType: "triangle",
    leadType: "sawtooth",
    drums: "arcade",
    chords: [
        [261.63, 329.63, 392.00],
        [196.00, 246.94, 293.66],
        [220.00, 261.63, 329.63],
        [174.61, 220.00, 261.63],
        [261.63, 329.63, 392.00],
        [196.00, 246.94, 293.66],
        [174.61, 220.00, 261.63],
        [196.00, 246.94, 293.66]
    ],
    bass: [
        130.81, 130.81, 196.00, 130.81,
        98.00, 98.00, 146.83, 98.00,
        110.00, 110.00, 164.81, 110.00,
        87.31, 87.31, 130.81, 98.00,
        130.81, 130.81, 196.00, 261.63,
        98.00, 98.00, 146.83, 196.00,
        87.31, 87.31, 130.81, 174.61,
        98.00, 123.47, 146.83, 196.00
    ],
    melody: [
        523.25, 659.25, 783.99, 783.99,
        880.00, 783.99, 659.25, 587.33,
        587.33, 659.25, 783.99, 659.25,
        523.25, 587.33, 659.25, 0,
        783.99, 880.00, 1046.50, 1046.50,
        987.77, 880.00, 783.99, 659.25,
        698.46, 783.99, 880.00, 783.99,
        987.77, 1046.50, 1046.50, 0
    ]
};

const SoundFX = {
    ctx: null,
    bgmGainNode: null,
    sfxGainNode: null,
    muted: false,
    bgmMuted: false,
    bgmVolume: 0.8,
    sfxVolume: 0.85,
    prevBgmVolume: 0.8,
    prevSfxVolume: 0.85,
    bgmInterval: null,
    bgmStep: 0,
    currentTrackIndex: 0,
    autoShuffleTracks: true,
    barsOnCurrentTrack: 0,
    lastHoveredCard: null,

    ensureMasterNodes() {
        if (!this.ctx) return;
        if (!this.bgmGainNode) {
            this.bgmGainNode = this.ctx.createGain();
            this.bgmGainNode.gain.setValueAtTime(this.bgmMuted ? 0 : this.bgmVolume, this.ctx.currentTime);
            this.bgmGainNode.connect(this.ctx.destination);
        }
        if (!this.sfxGainNode) {
            this.sfxGainNode = this.ctx.createGain();
            this.sfxGainNode.gain.setValueAtTime(this.muted ? 0 : this.sfxVolume, this.ctx.currentTime);
            this.sfxGainNode.connect(this.ctx.destination);
        }
    },

    getBgmDest() {
        this.ensureMasterNodes();
        return this.bgmGainNode || this.ctx.destination;
    },

    getSfxDest() {
        this.ensureMasterNodes();
        return this.sfxGainNode || this.ctx.destination;
    },

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx) {
            this.ensureMasterNodes();
            if (this.ctx.state === "suspended") {
                this.ctx.resume();
            }
        }
        if (!this.bgmInterval && !this.bgmMuted && this.bgmVolume > 0) {
            this.startBGM();
        }
        this.syncTrackUI();
    },

    getCurrentTrack() {
        if (this._isPlayingSpecialVictory) {
            return VICTORY_SPECIAL_TRACK;
        }
        return BGM_TRACKS[this.currentTrackIndex % BGM_TRACKS.length] || BGM_TRACKS[0];
    },

    getMenuTrack() {
        return BGM_TRACKS[this.currentTrackIndex % BGM_TRACKS.length] || BGM_TRACKS[0];
    },

    selectTrack(indexOrId, forcePlay = true) {
        this.init();
        this._isPlayingSpecialVictory = false;
        this.clearVictoryFadeTimers();
        if (this._victoryAudioEl && !this._victoryAudioEl.paused) {
            try {
                this._victoryAudioEl.pause();
                this._victoryAudioEl.currentTime = 0;
            } catch (_) {}
        }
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
        const bgmPct = this.bgmMuted ? 0 : Math.round(this.bgmVolume * 100);
        const sfxPct = this.muted ? 0 : Math.round(this.sfxVolume * 100);

        const bgmSlider = document.getElementById("bgm-volume-slider");
        if (bgmSlider && document.activeElement !== bgmSlider) {
            bgmSlider.value = String(bgmPct);
        }
        const bgmVal = document.getElementById("bgm-volume-val");
        if (bgmVal) bgmVal.textContent = `${bgmPct}%`;
        const bgmIco = document.getElementById("bgm-mute-icon-btn");
        if (bgmIco) {
            bgmIco.innerHTML = bgmPct === 0
                ? '<svg class="w-4 h-4 shrink-0"><use href="#ico-mute"/></svg>'
                : '<svg class="w-4 h-4 shrink-0"><use href="#ico-speaker"/></svg>';
            bgmIco.classList.toggle("opacity-55", bgmPct === 0);
        }

        const sfxSlider = document.getElementById("sfx-volume-slider");
        if (sfxSlider && document.activeElement !== sfxSlider) {
            sfxSlider.value = String(sfxPct);
        }
        const sfxVal = document.getElementById("sfx-volume-val");
        if (sfxVal) sfxVal.textContent = `${sfxPct}%`;
        const sfxIco = document.getElementById("sfx-mute-icon-btn");
        if (sfxIco) {
            sfxIco.innerHTML = sfxPct === 0
                ? '<svg class="w-4 h-4 shrink-0"><use href="#ico-mute"/></svg>'
                : '<svg class="w-4 h-4 shrink-0"><use href="#ico-speaker"/></svg>';
            sfxIco.classList.toggle("opacity-55", sfxPct === 0);
        }

        const quickBtn = document.getElementById("bgm-quick-mute-btn");
        if (quickBtn) {
            quickBtn.innerHTML = bgmPct === 0
                ? '<svg class="w-5 h-5"><use href="#ico-mute"/></svg>'
                : '<svg class="w-5 h-5"><use href="#ico-speaker"/></svg>';
            quickBtn.classList.toggle("opacity-70", bgmPct === 0);
        }
    },

    syncTrackUI() {
        const track = this.getMenuTrack();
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

    setBgmVolume(pct) {
        const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
        const vol = clamped / 100;
        if (vol > 0) {
            this.prevBgmVolume = vol;
            this.bgmVolume = vol;
            this.bgmMuted = false;
            this.init();
            if (this._victoryAudioEl && this._isPlayingSpecialVictory) {
                this._victoryAudioEl.volume = Math.max(0, Math.min(1, vol));
                if (this._victoryAudioEl.paused) {
                    this._victoryAudioEl.play().catch(() => {});
                }
            }
        } else {
            this.bgmMuted = true;
            this.stopBGM();
        }
        if (this.bgmGainNode && this.ctx) {
            this.bgmGainNode.gain.setTargetAtTime(this.bgmMuted ? 0 : this.bgmVolume, this.ctx.currentTime, 0.015);
        }
        if (this._victoryAudioEl) {
            this._victoryAudioEl.volume = this.bgmMuted ? 0 : Math.max(0, Math.min(1, this.bgmVolume));
        }
        try { localStorage.setItem("meono_bgm_vol_v1", String(clamped)); } catch (_) {}
        this.updateBGMButtonUI();
    },

    setSfxVolume(pct) {
        const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
        const vol = clamped / 100;
        if (vol > 0) {
            this.prevSfxVolume = vol;
            this.sfxVolume = vol;
            this.muted = false;
            this.init();
        } else {
            this.muted = true;
        }
        if (this.sfxGainNode && this.ctx) {
            this.sfxGainNode.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, this.ctx.currentTime, 0.015);
        }
        try { localStorage.setItem("meono_sfx_vol_v1", String(clamped)); } catch (_) {}
        this.updateBGMButtonUI();
    },

    toggleMute() {
        if (this.muted || this.sfxVolume <= 0) {
            const restore = Math.max(10, Math.round((this.prevSfxVolume || 0.85) * 100));
            this.setSfxVolume(restore);
            this.balatroPop(4);
        } else {
            this.prevSfxVolume = this.sfxVolume;
            this.setSfxVolume(0);
        }
    },

    toggleBGM() {
        if (this.bgmMuted || this.bgmVolume <= 0) {
            const restore = Math.max(10, Math.round((this.prevBgmVolume || 0.8) * 100));
            this.setBgmVolume(restore);
        } else {
            this.prevBgmVolume = this.bgmVolume;
            this.setBgmVolume(0);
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
            g.connect(this.getBgmDest());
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
            g.connect(this.getBgmDest());
            src.start(now);
        }
    },

    _victoryFadeTimers: [],
    _victoryFadeInterval: null,
    _victoryAudioEl: null,
    _isPlayingSpecialVictory: false,

    ensureVictoryAudioElement() {
        if (!this._victoryAudioEl && typeof Audio !== "undefined") {
            const audio = new Audio("/assets/aistudio/duong_den_ngay_vinh_quang.mp3");
            audio.preload = "auto";
            audio.loop = true;
            this._victoryAudioEl = audio;
        }
        return this._victoryAudioEl;
    },

    clearVictoryFadeTimers() {
        if (Array.isArray(this._victoryFadeTimers)) {
            this._victoryFadeTimers.forEach((id) => clearTimeout(id));
        }
        this._victoryFadeTimers = [];
        if (this._victoryFadeInterval) {
            clearInterval(this._victoryFadeInterval);
            this._victoryFadeInterval = null;
        }
    },

    stopSpecialVictoryMusicAndResumeNormal() {
        this.clearVictoryFadeTimers();
        if (this._isPlayingSpecialVictory) {
            this._isPlayingSpecialVictory = false;
            if (this._victoryAudioEl && !this._victoryAudioEl.paused) {
                try {
                    this._victoryAudioEl.pause();
                    this._victoryAudioEl.currentTime = 0;
                } catch (_) {}
            }
            if (!this.bgmMuted && this.bgmVolume > 0) {
                this.startBGM();
            }
        }
    },

    /**
     * Exclusively played when winning the Finals:
     * 1) Gradually fade current BGM volume down to 0 and completely stop old BGM
     * 2) Activate special victory mode (_isPlayingSpecialVictory = true) without adding the song to the music menu
     * 3) Gradually fade in the real MP3 "/assets/aistudio/duong_den_ngay_vinh_quang.mp3" from 0 to target volume
     */
    playFinalsVictoryTransition(fadeToBlackMs = 5000) {
        this.clearVictoryFadeTimers();
        this.init();
        if (this.ctx) {
            this.ensureMasterNodes();
            if (this.ctx.state === "suspended") {
                this.ctx.resume().catch(() => {});
            }
        }

        const targetVol = this.bgmMuted
            ? Math.max(0.55, this.prevBgmVolume || 0.8)
            : Math.max(0.35, this.bgmVolume || 0.8);
        const fadeOutMs = Math.max(1200, Math.round(fadeToBlackMs * 0.42));
        const fadeInMs = Math.max(2200, Math.round(fadeToBlackMs * 0.68));

        // 1. Fade out any currently playing BGM (WebAudio synth or previous audio) to 0
        if (this.bgmGainNode && this.ctx) {
            const now = this.ctx.currentTime;
            const startGain = Math.max(0.001, this.bgmMuted ? 0.001 : (this.bgmVolume || 0.5));
            this.bgmGainNode.gain.cancelScheduledValues(now);
            this.bgmGainNode.gain.setValueAtTime(startGain, now);
            this.bgmGainNode.gain.linearRampToValueAtTime(0.0001, now + fadeOutMs / 1000);
        }
        if (this._victoryAudioEl && !this._victoryAudioEl.paused) {
            this._victoryAudioEl.pause();
        }

        // Stop old synth loop as soon as fade-out finishes
        const stopOldTimer = setTimeout(() => {
            if (this.bgmInterval) {
                clearInterval(this.bgmInterval);
                this.bgmInterval = null;
            }
        }, Math.max(200, fadeOutMs - 100));
        this._victoryFadeTimers.push(stopOldTimer);

        // 2. Activate special Finals victory song and fade it in smoothly
        const switchTimer = setTimeout(() => {
            if (this.bgmInterval) {
                clearInterval(this.bgmInterval);
                this.bgmInterval = null;
            }
            this._isPlayingSpecialVictory = true;
            this.bgmStep = 0;
            this.barsOnCurrentTrack = 0;
            this.bgmMuted = false;
            this.bgmVolume = targetVol;
            this.updateBGMButtonUI();

            const audio = this.ensureVictoryAudioElement();
            if (audio) {
                try {
                    audio.currentTime = 0;
                    audio.volume = 0.01;
                    const playPromise = audio.play();
                    const steps = 28;
                    const stepTime = Math.max(50, Math.floor(fadeInMs / steps));
                    let curStep = 0;
                    if (this._victoryFadeInterval) clearInterval(this._victoryFadeInterval);
                    this._victoryFadeInterval = setInterval(() => {
                        curStep += 1;
                        const progress = Math.min(1, curStep / steps);
                        const desired = this.bgmMuted ? 0 : Math.max(0, Math.min(1, (this.bgmVolume || targetVol) * progress));
                        audio.volume = desired;
                        if (curStep >= steps) {
                            clearInterval(this._victoryFadeInterval);
                            this._victoryFadeInterval = null;
                        }
                    }, stepTime);

                    if (playPromise && typeof playPromise.catch === "function") {
                        playPromise.catch(() => {
                            this._startSynthLoopForCurrentTrack(targetVol, fadeInMs);
                        });
                    }
                    return;
                } catch (_) {}
            }

            this._startSynthLoopForCurrentTrack(targetVol, fadeInMs);
        }, fadeOutMs);

        this._victoryFadeTimers.push(switchTimer);
    },

    _startSynthLoopForCurrentTrack(targetVol, fadeInMs = 1500) {
        if (this.bgmGainNode && this.ctx) {
            const tNow = this.ctx.currentTime;
            this.bgmGainNode.gain.cancelScheduledValues(tNow);
            this.bgmGainNode.gain.setValueAtTime(0.0001, tNow);
            this.bgmGainNode.gain.linearRampToValueAtTime(targetVol, tNow + fadeInMs / 1000);
        }
        this.startBGM(true);
    },

    startBGM(forceSynthFallback = false) {
        if (this.bgmInterval) {
            clearInterval(this.bgmInterval);
            this.bgmInterval = null;
        }
        const track = this.getCurrentTrack();

        // Use real uploaded MP3 when in special Finals victory mode
        if (!forceSynthFallback && this._isPlayingSpecialVictory) {
            const audio = this.ensureVictoryAudioElement();
            if (audio) {
                audio.volume = this.bgmMuted ? 0 : Math.max(0, Math.min(1, this.bgmVolume));
                if (!this.bgmMuted) {
                    const p = audio.play();
                    if (p && typeof p.catch === "function") {
                        p.catch(() => this.startBGM(true));
                    }
                }
                return;
            }
        } else if (this._victoryAudioEl && !this._victoryAudioEl.paused) {
            try {
                this._victoryAudioEl.pause();
                this._victoryAudioEl.currentTime = 0;
            } catch (_) {}
        }

        if (this.bgmGainNode && this.ctx) {
            this.bgmGainNode.gain.setTargetAtTime(this.bgmMuted ? 0 : this.bgmVolume, this.ctx.currentTime, 0.02);
        }

        this.bgmInterval = setInterval(() => {
            if (this.bgmMuted || !this.ctx || this.ctx.state !== "running") return;
            const activeTrack = this.getCurrentTrack();
            const now = this.ctx.currentTime;
            const seqLen = (activeTrack.melody && activeTrack.melody.length) ? activeTrack.melody.length : 16;
            const step = this.bgmStep % seqLen;
            const bar = Math.floor(step / 4) % activeTrack.chords.length;

            // 1. Chord Comping
            const playChord = (step % 4 === 0) || (activeTrack.drums === "swing" && step % 4 === 2) || (activeTrack.drums === "funk" && step % 4 === 3) || (activeTrack.id === "duong_den_ngay_vinh_quang" && step % 2 === 0);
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
                    g.connect(this.getBgmDest());
                    osc.start(now);
                    osc.stop(now + (activeTrack.stepMs / 1000) * 1.5);
                });
            }

            // 2. Bassline
            const bFreq = activeTrack.bass[step % activeTrack.bass.length];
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
                bGain.connect(this.getBgmDest());
                bOsc.start(now);
                bOsc.stop(now + (activeTrack.stepMs / 1000) * 0.96);
            }

            // 3. Lead Melody with subtle octave variation every alternate phrase
            const mFreq = activeTrack.melody[step];
            if (mFreq > 0) {
                const phrase = Math.floor(this.bgmStep / seqLen) % 4;
                const pitchMult = (activeTrack.id !== "duong_den_ngay_vinh_quang" && phrase === 3 && step % 4 === 2) ? 1.5 : 1.0;
                const mOsc = this.ctx.createOscillator();
                const mFlt = this.ctx.createBiquadFilter();
                const mGain = this.ctx.createGain();
                mOsc.type = activeTrack.leadType;
                mOsc.frequency.setValueAtTime(mFreq * pitchMult, now);
                mFlt.type = "lowpass";
                mFlt.frequency.setValueAtTime(activeTrack.leadType === "square" || activeTrack.leadType === "sawtooth" ? 1600 : 2800, now);
                const mVol = activeTrack.leadType === "square" || activeTrack.leadType === "sawtooth" ? 0.019 : 0.026;
                mGain.gain.setValueAtTime(0.001, now);
                mGain.gain.linearRampToValueAtTime(mVol, now + 0.012);
                mGain.gain.exponentialRampToValueAtTime(0.0008, now + (activeTrack.stepMs / 1000) * 0.88);
                mOsc.connect(mFlt);
                mFlt.connect(mGain);
                mGain.connect(this.getBgmDest());
                mOsc.start(now);
                mOsc.stop(now + (activeTrack.stepMs / 1000) * 0.92);
            }

            // 4. Drum Pattern per Genre
            const dStyle = activeTrack.drums;
            if (step % 4 === 0 || (dStyle === "boss" && step % 2 === 0) || (dStyle === "funk" && step % 16 === 10)) {
                this._playDrumHit("kick", now, dStyle);
            }
            if (step % 4 === 2 || (dStyle === "tavern" && step % 4 === 3)) {
                this._playDrumHit("snare", now, dStyle);
            }
            if (step % 2 === 1 || dStyle === "jazz" || dStyle === "swing") {
                this._playDrumHit("hat", now, dStyle);
            }

            this.bgmStep++;
            if (this.bgmStep % seqLen === 0) {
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
        this.clearVictoryFadeTimers();
        if (this.bgmInterval) {
            clearInterval(this.bgmInterval);
            this.bgmInterval = null;
        }
        if (this._victoryAudioEl && !this._victoryAudioEl.paused) {
            try {
                this._victoryAudioEl.pause();
            } catch (_) {}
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
        gain.connect(this.getSfxDest());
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
        subGain.connect(this.getSfxDest());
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
        nGain.connect(this.getSfxDest());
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
        g.connect(this.getSfxDest());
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
            g.connect(this.getSfxDest());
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
        gain.connect(this.getSfxDest());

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
        gain.connect(this.getSfxDest());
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
        bassGain.connect(this.getSfxDest());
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
            g.connect(this.getSfxDest());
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
        gain.connect(this.getSfxDest());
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
        gain.connect(this.getSfxDest());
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
            g.connect(this.getSfxDest());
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
            g.connect(this.getSfxDest());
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
        g.connect(this.getSfxDest());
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
        ringGain.connect(this.getSfxDest());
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
        subGain.connect(this.getSfxDest());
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
        g.connect(this.getSfxDest());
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
        subG.connect(this.getSfxDest());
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
            g.connect(this.getSfxDest());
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
        g.connect(this.getSfxDest());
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
            g.connect(this.getSfxDest());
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
        g.connect(this.getSfxDest());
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
        g.connect(this.getSfxDest());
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
        const savedBgmVol = localStorage.getItem("meono_bgm_vol_v1");
        if (savedBgmVol !== null) {
            const v = Math.max(0, Math.min(100, Number(savedBgmVol)));
            if (!Number.isNaN(v)) {
                SoundFX.bgmMuted = v <= 0;
                if (v > 0) {
                    SoundFX.bgmVolume = v / 100;
                    SoundFX.prevBgmVolume = SoundFX.bgmVolume;
                }
            }
        }
        const savedSfxVol = localStorage.getItem("meono_sfx_vol_v1");
        if (savedSfxVol !== null) {
            const v = Math.max(0, Math.min(100, Number(savedSfxVol)));
            if (!Number.isNaN(v)) {
                SoundFX.muted = v <= 0;
                if (v > 0) {
                    SoundFX.sfxVolume = v / 100;
                    SoundFX.prevSfxVolume = SoundFX.sfxVolume;
                }
            }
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