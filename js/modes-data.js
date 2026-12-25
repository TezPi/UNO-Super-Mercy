// ============================================================================
// UNO!™ OFFICIAL EXPANSION CATALOG — 9 New Official UNO & DOS Branches
// Classic | Flip! (2-Sided) | All Wild! | Flex! | Teams 2v2 | Party!
// Dare! | Attack! Launcher | Triple Play LED | DOS Double Match
// ============================================================================

export const EXPANSION_CARD_BACKS = {
  Card_Back_Flip_Dark: 'assets/ui/card_back_flip_dark.webp',
  Card_Back_DOS: 'assets/cards/exp_DOS_Card_Back.webp'
};

export const DARK_COLORS = ['pink', 'teal', 'orange', 'purple'];
export const LIGHT_COLORS = ['red', 'yellow', 'blue', 'green'];

export const COLOR_VI = {
  red: 'Đỏ',
  blue: 'Xanh Dương',
  yellow: 'Vàng',
  green: 'Xanh Lá',
  pink: 'Hồng Neon',
  teal: 'Ngọc Lam',
  orange: 'Cam Rực',
  purple: 'Tím Huyền'
};

// ============================================================================
// SPRITE ATLAS MAP FOR ATLAS 4 (60 cards) & ATLAS 5 (60 cards)
// ============================================================================
const ATLAS_4_KEYS = [
  ...['pink', 'teal', 'orange', 'purple'].flatMap((dc) => [
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `assets/cards/exp_Dark_${dc}_${n}.webp`),
    `assets/cards/exp_Dark_${dc}_Draw_5.webp`
  ]),
  ...['pink', 'teal', 'orange', 'purple'].flatMap((dc) => [
    `assets/cards/exp_Dark_${dc}_Skip_Everyone.webp`,
    `assets/cards/exp_Dark_${dc}_Reverse.webp`,
    `assets/cards/exp_Dark_${dc}_Flip.webp`
  ]),
  'assets/cards/exp_Dark_Wild.webp',
  'assets/cards/exp_Dark_Wild_Draw_Color.webp',
  'assets/cards/exp_Light_red_Draw_1.webp',
  'assets/cards/exp_Light_blue_Draw_1.webp',
  'assets/cards/exp_Light_yellow_Draw_1.webp',
  'assets/cards/exp_Light_green_Draw_1.webp',
  'assets/cards/exp_Light_red_Flip.webp',
  'assets/cards/exp_Light_blue_Flip.webp'
];

const ATLAS_5_KEYS = [
  'assets/cards/exp_Light_yellow_Flip.webp',
  'assets/cards/exp_Light_green_Flip.webp',
  'assets/cards/exp_Light_Wild_Draw_2.webp',
  'assets/cards/exp_Classic_Wild.webp',
  'assets/cards/exp_Classic_Wild_Draw_4.webp',
  'assets/cards/exp_Classic_Wild_Blank.webp',
  'assets/cards/exp_AllWild_Wild.webp',
  'assets/cards/exp_AllWild_Reverse.webp',
  'assets/cards/exp_AllWild_Skip.webp',
  'assets/cards/exp_AllWild_Draw_2.webp',

  'assets/cards/exp_AllWild_Draw_4.webp',
  'assets/cards/exp_AllWild_Target_Draw_2.webp',
  'assets/cards/exp_AllWild_Forced_Swap.webp',
  'assets/cards/exp_Flex_red_blue_5.webp',
  'assets/cards/exp_Flex_yellow_green_7.webp',
  'assets/cards/exp_Flex_blue_yellow_3.webp',
  'assets/cards/exp_Flex_green_red_8.webp',
  'assets/cards/exp_Flex_red_Draw_2.webp',
  'assets/cards/exp_Flex_blue_Skip.webp',
  'assets/cards/exp_Flex_yellow_Reverse.webp',

  'assets/cards/exp_Flex_green_Draw_2.webp',
  'assets/cards/exp_Flex_Wild_All_Draw.webp',
  'assets/cards/exp_Flex_Wild_Draw_4.webp',
  'assets/cards/exp_Flex_Wild_Target_2.webp',
  'assets/cards/exp_Teams_Pass_red.webp',
  'assets/cards/exp_Teams_Pass_blue.webp',
  'assets/cards/exp_Teams_Pass_yellow.webp',
  'assets/cards/exp_Teams_Pass_green.webp',
  'assets/cards/exp_Teams_Wild_Draw_4.webp',
  'assets/cards/exp_Teams_Wild_Team_Play.webp',

  'assets/cards/exp_Party_Point_Taken.webp',
  'assets/cards/exp_Party_Drawn_Together.webp',
  'assets/cards/exp_Party_Wild_Pile_Up.webp',
  'assets/cards/exp_Party_Speed_Play.webp',
  'assets/cards/exp_Dare_red_1.webp',
  'assets/cards/exp_Dare_blue_1.webp',
  'assets/cards/exp_Dare_yellow_2.webp',
  'assets/cards/exp_Dare_green_2.webp',
  'assets/cards/exp_Dare_Wild_Dare.webp',
  'assets/cards/exp_Dare_Wild_House.webp',

  'assets/cards/exp_Attack_red_Hit_2.webp',
  'assets/cards/exp_Attack_blue_Hit_2.webp',
  'assets/cards/exp_Attack_yellow_Hit_2.webp',
  'assets/cards/exp_Attack_green_Hit_2.webp',
  'assets/cards/exp_Attack_Wild_Attack_Attack.webp',
  'assets/cards/exp_Attack_Wild_All_Hit.webp',
  'assets/cards/exp_Attack_Wild_Hit_Fire.webp',
  'assets/cards/exp_Attack_Wild_Trade.webp',
  'assets/cards/exp_Triple_Wild_Overload.webp',
  'assets/cards/exp_Triple_Wild_Clear.webp',

  'assets/cards/exp_DOS_red_10.webp',
  'assets/cards/exp_DOS_blue_10.webp',
  'assets/cards/exp_DOS_yellow_10.webp',
  'assets/cards/exp_DOS_green_10.webp',
  'assets/cards/exp_DOS_red_Hash.webp',
  'assets/cards/exp_DOS_blue_Hash.webp',
  'assets/cards/exp_DOS_yellow_Hash.webp',
  'assets/cards/exp_DOS_green_Hash.webp',
  'assets/cards/exp_DOS_Wild_2.webp',
  'assets/cards/exp_DOS_Card_Back.webp'
];

export const EXPANSION_SPRITES = {};
ATLAS_4_KEYS.forEach((key, i) => {
  EXPANSION_SPRITES[key] = { atlas: 'assets/atlas_4.webp', col: i % 10, row: Math.floor(i / 10) };
});
ATLAS_5_KEYS.forEach((key, i) => {
  EXPANSION_SPRITES[key] = { atlas: 'assets/atlas_5.webp', col: i % 10, row: Math.floor(i / 10) };
});

// ============================================================================
// UNO DARE! PARTY CHALLENGES (Safe, hilarious Vietnamese party dares!)
// ============================================================================
export const DARE_PROMPTS = [
  { id: 'd1', pack: 'Vui Nhộn', title: 'Đọc Nhanh Xoắn Lưỡi', text: 'Nói nhanh 3 lần không vấp: "Nồi đồng nấu ốc, nồi đất nấu ếch"!' },
  { id: 'd2', pack: 'Vui Nhộn', title: 'Giọng Robot 1 Vòng', text: 'Nói chuyện bằng giọng robot hoặc thì thầm cho tới lượt tiếp theo của bạn!' },
  { id: 'd3', pack: 'Biểu Diễn', title: 'Ca Sĩ Bất Đắc Dĩ', text: 'Ngân nga hoặc hát to 1 câu điệp khúc bài hát bạn thích nhất ngay lúc này!' },
  { id: 'd4', pack: 'Biểu Diễn', title: 'Diễn Viên Kịch Câm', text: 'Diễn tả một con vật bất kỳ trong 5 giây mà không phát ra tiếng động!' },
  { id: 'd5', pack: 'Thử Thách', title: 'Khen Thật Lòng', text: 'Dành ngay một lời khen siêu có tâm cho người vừa đánh lá Dare vào bạn!' },
  { id: 'd6', pack: 'Thử Thách', title: 'Tư Thế Siêu Anh Hùng', text: 'Đứng hoặc ngồi tạo dáng siêu anh hùng thật ngầu trong 10 giây!' },
  { id: 'd7', pack: 'Party', title: 'Bí Mật Nhỏ', text: 'Chia sẻ 1 thói quen kỳ lạ hoặc món ăn dị nhất mà bạn từng thử!' },
  { id: 'd8', pack: 'Party', title: 'Cấm Cười 1 Vòng', text: 'Giữ mặt cực nghiêm túc không được cười trong suốt 1 vòng đấu!' },
  { id: 'd9', pack: 'Vui Nhộn', title: 'Đếm Ngược Thần Tốc', text: 'Đếm ngược từ 20 về 1 trong vòng 5 giây — vấp là tự phạt!' },
  { id: 'd10', pack: 'Biểu Diễn', title: 'MC Bình Luận Viên', text: 'Bình luận kịch tính như trận chung kết World Cup cho nước đi tiếp theo!' },
  { id: 'd11', pack: 'Party', title: 'Vỗ Tay Theo Nhịp', text: 'Vỗ tay theo điệu nhạc sinh nhật và hô to "NO MERCY!" thật khí thế!' },
  { id: 'd12', pack: 'Thử Thách', title: 'Thử Tài Thăng Bằng', text: 'Nhắm mắt và chạm hai đầu ngón trỏ vào nhau ngay lần đầu tiên!' }
];

// ============================================================================
// MODE METADATA & AUTHENTIC RULESET PRESETS
// ============================================================================
export const EXPANSION_MODES = {
  uno_classic: {
    id: 'uno_classic',
    group: 'official',
    cls: 'mc-classic-orig',
    title: 'UNO CLASSIC',
    name: 'UNO CLASSIC (112 Lá Gốc)',
    badge: 'ORIGINAL',
    mult: 'x2',
    reward: '+350',
    backCard: 'assets/cards/exp_Classic_Wild_Blank.webp',
    frontCard: 'assets/cards/exp_Classic_Wild_Draw_4.webp',
    desc: 'Bộ 112 lá luật gốc chuẩn Mattel: 0–9, Skip, Reverse, +2, Wild, Wild +4 kèm 3 lá Wild Tự Viết & 1 lá Swap Hands!',
    defaults: { mercyLimit: 999, drawRule: 'single', stackMode: 'off', enableZeroSeven: false, startCards: 7 }
  },
  uno_flip: {
    id: 'uno_flip',
    group: 'official',
    cls: 'mc-flip',
    title: 'UNO FLIP!',
    name: 'UNO FLIP! (2 Mặt Sáng / Tối)',
    badge: '2-SIDED',
    mult: 'x6',
    reward: '+650',
    backCard: 'assets/cards/exp_Light_red_Flip.webp',
    frontCard: 'assets/cards/exp_Dark_pink_Draw_5.webp',
    desc: 'Bài 2 mặt thật (Sáng ↔ Tối)! Đánh lá FLIP để lật cả bàn sang Mặt Tối Hồng/Ngọc/Cam/Tím với +5, Cấm Cả Bàn & Rút Đúng Màu!',
    defaults: { mercyLimit: 999, drawRule: 'single', stackMode: 'standard', enableZeroSeven: false, startCards: 7 }
  },
  uno_all_wild: {
    id: 'uno_all_wild',
    group: 'official',
    cls: 'mc-allwild',
    title: 'UNO ALL WILD!',
    name: 'UNO ALL WILD! (100% Wild)',
    badge: 'ALL WILD',
    mult: 'x5',
    reward: '+550',
    backCard: 'assets/cards/exp_AllWild_Target_Draw_2.webp',
    frontCard: 'assets/cards/exp_AllWild_Forced_Swap.webp',
    desc: 'Mọi lá bài đều là Wild — bỏ ghép màu/số, đánh tự do và đấu trí thuần bằng Target +2, Skip Two, Forced Swap & Wild +4!',
    defaults: { mercyLimit: 999, drawRule: 'single', stackMode: 'standard', enableZeroSeven: false, startCards: 7 }
  },
  uno_flex: {
    id: 'uno_flex',
    group: 'official',
    cls: 'mc-flex',
    title: 'UNO FLEX!',
    name: 'UNO FLEX! (Power Card ⚡)',
    badge: 'POWER ⚡',
    mult: 'x6',
    reward: '+650',
    backCard: 'assets/cards/exp_Flex_red_blue_5.webp',
    frontCard: 'assets/cards/exp_Flex_Wild_All_Draw.webp',
    desc: 'Kèm Thẻ Quyền Năng (Xanh ✓ / Đỏ ✗) & lá Flex 2 Màu! Bật FLEX ⚡ để đổi sang màu phụ hoặc kích hoạt siêu hiệu ứng Flex!',
    defaults: { mercyLimit: 999, drawRule: 'single', stackMode: 'standard', enableZeroSeven: false, startCards: 7 }
  },
  uno_teams: {
    id: 'uno_teams',
    group: 'party',
    cls: 'mc-teams',
    title: 'UNO TEAMS',
    name: 'UNO TEAMS (Đấu Đội 2v2)',
    badge: '2v2 CO-OP',
    mult: 'x5',
    reward: '+600',
    backCard: 'assets/cards/exp_Teams_Pass_blue.webp',
    frontCard: 'assets/cards/exp_Teams_Wild_Draw_4.webp',
    desc: 'Chơi theo đội 2v2! Chuyền bài cho đồng đội bằng Pass Card, tung Team +4, chi viện khi hết bài — thắng khi CẢ ĐỘI hết bài!',
    defaults: { mercyLimit: 999, drawRule: 'single', stackMode: 'standard', enableZeroSeven: false, startCards: 7, playerCount: 4 }
  },
  uno_party: {
    id: 'uno_party',
    group: 'party',
    cls: 'mc-party',
    title: 'UNO PARTY!',
    name: 'UNO PARTY! (224 Lá 6–12P)',
    badge: '224 CARDS',
    mult: 'x8',
    reward: '+900',
    backCard: 'assets/cards/exp_Party_Drawn_Together.webp',
    frontCard: 'assets/cards/exp_Party_Point_Taken.webp',
    desc: 'Bàn tiệc siêu đông 6–12 người với 224 lá! Bổ sung luật Point Taken (chỉ tay phạt phiếu), Drawn Together (xích bài) & Pile Up!',
    defaults: { mercyLimit: 999, drawRule: 'single', stackMode: 'standard', enableZeroSeven: false, startCards: 7, playerCount: 6 }
  },
  uno_dare: {
    id: 'uno_dare',
    group: 'party',
    cls: 'mc-dare',
    title: 'UNO DARE!',
    name: 'UNO DARE! (Thử Thách Tiệc)',
    badge: 'PARTY DARE',
    mult: 'x5',
    reward: '+550',
    backCard: 'assets/cards/exp_Dare_red_1.webp',
    frontCard: 'assets/cards/exp_Dare_Wild_House.webp',
    desc: 'Gặp lá Dare!, Dare x2 hoặc Wild House Dare: thực hiện thử thách hành động vui nhộn để thoát phạt hoặc từ chối & rút +2/+4 lá!',
    defaults: { mercyLimit: 999, drawRule: 'single', stackMode: 'off', enableZeroSeven: false, startCards: 7 }
  },
  uno_attack: {
    id: 'uno_attack',
    group: 'machine',
    cls: 'mc-attack',
    title: 'UNO ATTACK!',
    name: 'UNO ATTACK! (Máy Bắn Bài)',
    badge: 'LAUNCHER',
    mult: 'x7',
    reward: '+750',
    backCard: 'assets/cards/exp_Attack_red_Hit_2.webp',
    frontCard: 'assets/cards/exp_Attack_Wild_Hit_Fire.webp',
    desc: 'Thay chồng rút bằng Máy Bắn Bài 3D tự động! Bấm nút Đỏ: may mắn 0 lá hoặc bị bắn 1–10 lá! Kèm Hit 2, All Hit & Hit Fire!',
    defaults: { mercyLimit: 999, drawRule: 'single', stackMode: 'off', enableZeroSeven: false, startCards: 7 }
  },
  uno_triple_play: {
    id: 'uno_triple_play',
    group: 'machine',
    cls: 'mc-triple',
    title: 'TRIPLE PLAY',
    name: 'UNO TRIPLE PLAY (Trụ Đèn LED)',
    badge: '3 PILES LED',
    mult: 'x7',
    reward: '+750',
    backCard: 'assets/cards/exp_Triple_Wild_Clear.webp',
    frontCard: 'assets/cards/exp_Triple_Wild_Overload.webp',
    desc: '3 chồng đánh có trụ đèn LED Xanh → Vàng → Đỏ Quá Tải & đồng hồ đếm ngược 12 giây! Chồng nào quá tải sẽ NỔ TUNG phạt rút bài!',
    defaults: { mercyLimit: 999, drawRule: 'single', stackMode: 'off', enableZeroSeven: false, startCards: 7 }
  },
  dos_classic: {
    id: 'dos_classic',
    group: 'dos',
    cls: 'mc-dos',
    title: 'DOS!',
    name: 'DOS (Ghép Cộng Tổng 2 Chồng)',
    badge: 'MATTEL DOS',
    mult: 'x6',
    reward: '+700',
    backCard: 'assets/cards/exp_DOS_red_Hash.webp',
    frontCard: 'assets/cards/exp_DOS_Wild_2.webp',
    desc: 'Game chị em chính hiệu! Chọn 1 lá khớp số hoặc 2 lá CỘNG TỔNG bằng bài trên 2 chồng giữa (vd 3+5=8), dùng Wild #, Wild 2 và hô DOS!',
    defaults: { mercyLimit: 999, drawRule: 'single', stackMode: 'off', enableZeroSeven: false, startCards: 7, cardBack: 'Card_Back_DOS' }
  }
};

// ============================================================================
// EXCLUSIVE EXPANSION CARD DEFINITIONS (All 120 new cards for Codex & Decks!)
// ============================================================================
let expIdSeq = 301;
function makeCard(spec) {
  return {
    id: expIdSeq++,
    slug: spec.slug,
    file: spec.file,
    name: spec.name || spec.slug.replace(/_/g, ' '),
    viName: spec.viName,
    color: spec.color,
    dualColor: spec.dualColor || null,
    value: spec.value,
    category: spec.category || (spec.color === 'wild' || spec.color === 'darkwild' ? 'wild' : 'action'),
    tier: spec.tier,
    effect: spec.effect,
    flexEffect: spec.flexEffect || null,
    param: spec.param ?? 0,
    stackValue: spec.stackValue ?? 0,
    isDefense: !!spec.isDefense,
    isPassCard: !!spec.isPassCard,
    isFlipPower: !!spec.isFlipPower,
    side: spec.side || 'light',
    dosValue: spec.dosValue ?? null,
    vfx: spec.vfx || 'card_slam',
    desc: spec.desc,
    points: spec.points ?? 20
  };
}

export const EXPANSION_CATALOG = [];

// 1. UNO Classic exclusives
const CLASSIC_WILD = makeCard({
  slug: 'Classic_Wild', file: 'assets/cards/exp_Classic_Wild.webp', viName: 'Wild Đổi Màu (Classic)',
  color: 'wild', value: 'wild', tier: 'exp_classic', effect: 'classic_wild', vfx: 'color_prism',
  desc: 'Đổi màu bàn đấu sang bất kỳ màu nào bạn muốn (Đỏ, Vàng, Xanh Dương, Xanh Lá).', points: 50
});
const CLASSIC_WILD_DRAW_4 = makeCard({
  slug: 'Classic_Wild_Draw_4', file: 'assets/cards/exp_Classic_Wild_Draw_4.webp', viName: 'Wild +4 (Classic)',
  color: 'wild', value: 'wild_draw4', tier: 'exp_classic', effect: 'draw_next', param: 4, stackValue: 4, vfx: 'draw_blast',
  desc: 'Đổi màu bàn đấu và buộc người kế tiếp rút +4 lá (bỏ lượt nếu không chồng bài)!', points: 50
});
const CLASSIC_WILD_BLANK = makeCard({
  slug: 'Classic_Wild_Blank', file: 'assets/cards/exp_Classic_Wild_Blank.webp', viName: 'Wild Trắng Tự Viết',
  color: 'wild', value: 'wild_blank', tier: 'exp_classic', effect: 'custom_rule', vfx: 'decree_burst',
  desc: 'Lá Wild trắng tự viết luật của UNO Classic hiện đại! Chọn 1 sắc lệnh đặc biệt áp dụng ngay!', points: 50
});
EXPANSION_CATALOG.push(CLASSIC_WILD, CLASSIC_WILD_DRAW_4, CLASSIC_WILD_BLANK);

// 2. UNO Flip! Light Side exclusives + Dark Side full set
const FLIP_LIGHT_DRAW_1 = {};
const FLIP_LIGHT_FLIP = {};
for (const c of LIGHT_COLORS) {
  FLIP_LIGHT_DRAW_1[c] = makeCard({
    slug: `Light_${c}_Draw_1`, file: `assets/cards/exp_Light_${c}_Draw_1.webp`, viName: `${COLOR_VI[c]} +1 (Mặt Sáng)`,
    color: c, value: 'draw1', tier: 'exp_flip', effect: 'draw_next', param: 1, stackValue: 1, vfx: 'draw_blast',
    desc: 'UNO Flip! Mặt Sáng: Người kế tiếp rút +1 lá bài!', points: 10
  });
  FLIP_LIGHT_FLIP[c] = makeCard({
    slug: `Light_${c}_Flip`, file: `assets/cards/exp_Light_${c}_Flip.webp`, viName: `${COLOR_VI[c]} FLIP! (Lật Mặt Tối)`,
    color: c, value: 'flip', tier: 'exp_flip', effect: 'flip_side', vfx: 'chaos_vortex',
    desc: 'LẬT NGƯỢC CẢ BÀN sang MẶT TỐI (Hồng / Ngọc Lam / Cam / Tím) với hình phạt nặng hơn!', points: 20
  });
  EXPANSION_CATALOG.push(FLIP_LIGHT_DRAW_1[c], FLIP_LIGHT_FLIP[c]);
}
const FLIP_LIGHT_WILD_2 = makeCard({
  slug: 'Light_Wild_Draw_2', file: 'assets/cards/exp_Light_Wild_Draw_2.webp', viName: 'Wild +2 (Flip Sáng)',
  color: 'wild', value: 'wild_draw2', tier: 'exp_flip', effect: 'draw_next', param: 2, stackValue: 2, vfx: 'draw_blast',
  desc: 'UNO Flip! Mặt Sáng: Chọn màu và buộc người kế tiếp rút +2 lá!', points: 50
});
EXPANSION_CATALOG.push(FLIP_LIGHT_WILD_2);

const FLIP_DARK_NUMS = {};
const FLIP_DARK_DRAW_5 = {};
const FLIP_DARK_SKIP_ALL = {};
const FLIP_DARK_REVERSE = {};
const FLIP_DARK_FLIP = {};
for (const dc of DARK_COLORS) {
  FLIP_DARK_NUMS[dc] = [];
  for (let n = 1; n <= 9; n++) {
    const card = makeCard({
      slug: `Dark_${dc}_${n}`, file: `assets/cards/exp_Dark_${dc}_${n}.webp`, viName: `${COLOR_VI[dc]} ${n} (Tối)`,
      color: dc, value: String(n), category: 'number', tier: 'exp_flip_dark', effect: 'number', param: n,
      side: 'dark', vfx: 'card_slam', desc: `Lá số ${n} Mặt Tối màu ${COLOR_VI[dc]}.`, points: n
    });
    FLIP_DARK_NUMS[dc].push(card);
    EXPANSION_CATALOG.push(card);
  }
  FLIP_DARK_DRAW_5[dc] = makeCard({
    slug: `Dark_${dc}_Draw_5`, file: `assets/cards/exp_Dark_${dc}_Draw_5.webp`, viName: `${COLOR_VI[dc]} +5 (Mặt Tối)`,
    color: dc, value: 'draw5', tier: 'exp_flip_dark', effect: 'draw_next', param: 5, stackValue: 5,
    side: 'dark', vfx: 'draw_blast', desc: 'Mặt Tối hung hãn: người kế tiếp phải rút +5 lá bài!', points: 20
  });
  FLIP_DARK_SKIP_ALL[dc] = makeCard({
    slug: `Dark_${dc}_Skip_Everyone`, file: `assets/cards/exp_Dark_${dc}_Skip_Everyone.webp`, viName: `${COLOR_VI[dc]} Cấm Cả Bàn (Tối)`,
    color: dc, value: 'skip_everyone', tier: 'exp_flip_dark', effect: 'skip_everyone',
    side: 'dark', vfx: 'skip_nova', desc: 'Mặt Tối: Bỏ lượt toàn bộ đối thủ — bạn được đánh tiếp ngay!', points: 30
  });
  FLIP_DARK_REVERSE[dc] = makeCard({
    slug: `Dark_${dc}_Reverse`, file: `assets/cards/exp_Dark_${dc}_Reverse.webp`, viName: `${COLOR_VI[dc]} Đảo Chiều (Tối)`,
    color: dc, value: 'reverse', tier: 'exp_flip_dark', effect: 'reverse',
    side: 'dark', vfx: 'vortex_reverse', desc: 'Mặt Tối: Đảo ngược chiều vòng đánh!', points: 20
  });
  FLIP_DARK_FLIP[dc] = makeCard({
    slug: `Dark_${dc}_Flip`, file: `assets/cards/exp_Dark_${dc}_Flip.webp`, viName: `${COLOR_VI[dc]} FLIP! (Về Mặt Sáng)`,
    color: dc, value: 'flip', tier: 'exp_flip_dark', effect: 'flip_side',
    side: 'dark', vfx: 'chaos_vortex', desc: 'Lật cả bàn trở về Mặt Sáng (Đỏ / Vàng / Xanh Dương / Xanh Lá)!', points: 20
  });
  EXPANSION_CATALOG.push(FLIP_DARK_DRAW_5[dc], FLIP_DARK_SKIP_ALL[dc], FLIP_DARK_REVERSE[dc], FLIP_DARK_FLIP[dc]);
}
const FLIP_DARK_WILD = makeCard({
  slug: 'Dark_Wild', file: 'assets/cards/exp_Dark_Wild.webp', viName: 'Dark Wild (Đổi Màu Tối)',
  color: 'wild', value: 'dark_wild', tier: 'exp_flip_dark', effect: 'classic_wild', side: 'dark', vfx: 'color_prism',
  desc: 'Mặt Tối: Đổi màu bàn sang Hồng Neon, Ngọc Lam, Cam Rực hoặc Tím Huyền!', points: 40
});
const FLIP_DARK_WILD_DRAW_COLOR = makeCard({
  slug: 'Dark_Wild_Draw_Color', file: 'assets/cards/exp_Dark_Wild_Draw_Color.webp', viName: 'Dark Wild Rút Đúng Màu',
  color: 'wild', value: 'dark_draw_color', tier: 'exp_flip_dark', effect: 'draw_until_match', side: 'dark', vfx: 'roulette',
  desc: 'Mặt Tối cực gắt: Chọn 1 màu Tối, người kế tiếp phải rút liên tục tới khi bốc đúng màu đó và mất lượt!', points: 60
});
EXPANSION_CATALOG.push(FLIP_DARK_WILD, FLIP_DARK_WILD_DRAW_COLOR);

// 3. UNO All Wild! exclusives
const ALLWILD_BASE = makeCard({
  slug: 'AllWild_Wild', file: 'assets/cards/exp_AllWild_Wild.webp', viName: 'All Wild (Cơ Bản)',
  color: 'wild', value: 'allwild', tier: 'exp_allwild', effect: 'allwild_play', vfx: 'card_slam',
  desc: 'UNO All Wild!: Đánh bất kỳ lúc nào không cần ghép màu hay số!', points: 20
});
const ALLWILD_REVERSE = makeCard({
  slug: 'AllWild_Reverse', file: 'assets/cards/exp_AllWild_Reverse.webp', viName: 'All Wild Đảo Chiều',
  color: 'wild', value: 'allwild_rev', tier: 'exp_allwild', effect: 'reverse', vfx: 'vortex_reverse',
  desc: 'Đảo ngược chiều vòng đánh bất kỳ lúc nào!', points: 50
});
const ALLWILD_SKIP = makeCard({
  slug: 'AllWild_Skip', file: 'assets/cards/exp_AllWild_Skip.webp', viName: 'All Wild Cấm Lượt',
  color: 'wild', value: 'allwild_skip', tier: 'exp_allwild', effect: 'skip', param: 1, vfx: 'skip_stamp',
  desc: 'Bỏ qua lượt của người chơi kế tiếp!', points: 50
});
const ALLWILD_DRAW_2 = makeCard({
  slug: 'AllWild_Draw_2', file: 'assets/cards/exp_AllWild_Draw_2.webp', viName: 'All Wild +2',
  color: 'wild', value: 'allwild_d2', tier: 'exp_allwild', effect: 'allwild_draw', param: 2, stackValue: 2, vfx: 'draw_blast',
  desc: 'Buộc người kế tiếp rút +2 lá (không cần chọn màu)!', points: 50
});
const ALLWILD_DRAW_4 = makeCard({
  slug: 'AllWild_Draw_4', file: 'assets/cards/exp_AllWild_Draw_4.webp', viName: 'All Wild +4',
  color: 'wild', value: 'allwild_d4', tier: 'exp_allwild', effect: 'allwild_draw', param: 4, stackValue: 4, vfx: 'draw_blast',
  desc: 'Buộc người kế tiếp rút +4 lá (có thể chồng bài)!', points: 50
});
const ALLWILD_TARGET_2 = makeCard({
  slug: 'AllWild_Target_Draw_2', file: 'assets/cards/exp_AllWild_Target_Draw_2.webp', viName: 'All Wild Chỉ Định +2',
  color: 'wild', value: 'allwild_t2', tier: 'exp_allwild', effect: 'allwild_target_draw', param: 2, stackValue: 2, vfx: 'sniper_light',
  desc: 'Chọn bất kỳ đối thủ nào trên bàn và giáng ngay +2 lá (không mất lượt chọn màu)!', points: 50
});
const ALLWILD_FORCED_SWAP = makeCard({
  slug: 'AllWild_Forced_Swap', file: 'assets/cards/exp_AllWild_Forced_Swap.webp', viName: 'All Wild Ép Đổi Bài',
  color: 'wild', value: 'allwild_swap', tier: 'exp_allwild', effect: 'allwild_swap', vfx: 'swap_arc',
  desc: 'Bắt buộc chọn 1 đối thủ để hoán đổi toàn bộ tay bài ngay lập tức!', points: 50
});
EXPANSION_CATALOG.push(ALLWILD_BASE, ALLWILD_REVERSE, ALLWILD_SKIP, ALLWILD_DRAW_2, ALLWILD_DRAW_4, ALLWILD_TARGET_2, ALLWILD_FORCED_SWAP);

// 4. UNO Flex! exclusives (Dual-color split cards + Flex Actions!)
const FLEX_DUAL_CARDS = [
  makeCard({
    slug: 'Flex_red_blue_5', file: 'assets/cards/exp_Flex_red_blue_5.webp', viName: 'Flex 5 (Đỏ / Xanh Dương ⚡)',
    color: 'red', dualColor: 'blue', value: '5', category: 'number', tier: 'exp_flex', effect: 'flex_number', param: 5,
    vfx: 'card_slam', desc: 'Lá Flex 2 Màu! Bình thường là Đỏ 5 — khi bật FLEX ⚡ (Power Xanh) có thể đánh như Xanh Dương 5!', points: 10
  }),
  makeCard({
    slug: 'Flex_yellow_green_7', file: 'assets/cards/exp_Flex_yellow_green_7.webp', viName: 'Flex 7 (Vàng / Xanh Lá ⚡)',
    color: 'yellow', dualColor: 'green', value: '7', category: 'number', tier: 'exp_flex', effect: 'flex_number', param: 7,
    vfx: 'card_slam', desc: 'Lá Flex 2 Màu! Bình thường là Vàng 7 — bật FLEX ⚡ để đánh như Xanh Lá 7!', points: 10
  }),
  makeCard({
    slug: 'Flex_blue_yellow_3', file: 'assets/cards/exp_Flex_blue_yellow_3.webp', viName: 'Flex 3 (Xanh Dương / Vàng ⚡)',
    color: 'blue', dualColor: 'yellow', value: '3', category: 'number', tier: 'exp_flex', effect: 'flex_number', param: 3,
    vfx: 'card_slam', desc: 'Lá Flex 2 Màu! Bình thường là Xanh Dương 3 — bật FLEX ⚡ để đánh như Vàng 3!', points: 10
  }),
  makeCard({
    slug: 'Flex_green_red_8', file: 'assets/cards/exp_Flex_green_red_8.webp', viName: 'Flex 8 (Xanh Lá / Đỏ ⚡)',
    color: 'green', dualColor: 'red', value: '8', category: 'number', tier: 'exp_flex', effect: 'flex_number', param: 8,
    vfx: 'card_slam', desc: 'Lá Flex 2 Màu! Bình thường là Xanh Lá 8 — bật FLEX ⚡ để đánh như Đỏ 8!', points: 10
  })
];
const FLEX_ACTION_CARDS = [
  makeCard({
    slug: 'Flex_red_Draw_2', file: 'assets/cards/exp_Flex_red_Draw_2.webp', viName: 'Đỏ Flex +2 ⚡',
    color: 'red', value: 'draw2', tier: 'exp_flex', effect: 'flex_draw_2', param: 2, stackValue: 2, vfx: 'draw_blast',
    desc: 'Thường: Người kế tiếp +2. Bật FLEX ⚡: MỌI đối thủ nhận +1 lá!', points: 25
  }),
  makeCard({
    slug: 'Flex_green_Draw_2', file: 'assets/cards/exp_Flex_green_Draw_2.webp', viName: 'Xanh Lá Flex +2 ⚡',
    color: 'green', value: 'draw2', tier: 'exp_flex', effect: 'flex_draw_2', param: 2, stackValue: 2, vfx: 'draw_blast',
    desc: 'Thường: Người kế tiếp +2. Bật FLEX ⚡: MỌI đối thủ nhận +1 lá!', points: 25
  }),
  makeCard({
    slug: 'Flex_blue_Skip', file: 'assets/cards/exp_Flex_blue_Skip.webp', viName: 'Xanh Dương Flex Skip ⚡',
    color: 'blue', value: 'skip', tier: 'exp_flex', effect: 'flex_skip', param: 1, vfx: 'skip_nova',
    desc: 'Thường: Cấm lượt kế tiếp. Bật FLEX ⚡: CẤM CẢ BÀN để bạn đánh tiếp ngay!', points: 25
  }),
  makeCard({
    slug: 'Flex_yellow_Reverse', file: 'assets/cards/exp_Flex_yellow_Reverse.webp', viName: 'Vàng Flex Đảo Chiều ⚡',
    color: 'yellow', value: 'reverse', tier: 'exp_flex', effect: 'flex_reverse', vfx: 'vortex_reverse',
    desc: 'Thường: Đảo chiều. Bật FLEX ⚡: Đảo chiều KÈM Cấm lượt người kế tiếp!', points: 25
  }),
  makeCard({
    slug: 'Flex_Wild_All_Draw', file: 'assets/cards/exp_Flex_Wild_All_Draw.webp', viName: 'Flex Wild Toàn Bàn +2 ⚡',
    color: 'wild', value: 'flex_wild_all', tier: 'exp_flex', effect: 'flex_wild_all_draw', param: 2, stackValue: 2, vfx: 'storm_all',
    desc: 'Thường: Người kế tiếp +2. Bật FLEX ⚡: TOÀN BỘ đối thủ đều rút +2 lá!', points: 50
  }),
  makeCard({
    slug: 'Flex_Wild_Draw_4', file: 'assets/cards/exp_Flex_Wild_Draw_4.webp', viName: 'Flex Wild +4 ⚡',
    color: 'wild', value: 'flex_wild_d4', tier: 'exp_flex', effect: 'flex_wild_draw_4', param: 4, stackValue: 4, vfx: 'sniper_light',
    desc: 'Thường: Người kế tiếp +4. Bật FLEX ⚡: Chọn BẤT KỲ đối thủ nào nhận +4 lá!', points: 50
  }),
  makeCard({
    slug: 'Flex_Wild_Target_2', file: 'assets/cards/exp_Flex_Wild_Target_2.webp', viName: 'Flex Wild Chỉ Định +2 ⚡',
    color: 'wild', value: 'flex_wild_t2', tier: 'exp_flex', effect: 'flex_wild_target_2', param: 2, stackValue: 2, vfx: 'sniper_light',
    desc: 'Thường: Chọn 1 đối thủ +2 lá. Bật FLEX ⚡: Ép mục tiêu rút +4 lá!', points: 50
  })
];
EXPANSION_CATALOG.push(...FLEX_DUAL_CARDS, ...FLEX_ACTION_CARDS);

// 5. UNO Teams (2v2) exclusives
const TEAMS_PASS_CARDS = LIGHT_COLORS.map((c) => makeCard({
  slug: `Teams_Pass_${c}`, file: `assets/cards/exp_Teams_Pass_${c}.webp`, viName: `${COLOR_VI[c]} Pass Đồng Đội`,
  color: c, value: 'team_pass', tier: 'exp_teams', effect: 'team_pass', isPassCard: true, vfx: 'swap_arc',
  desc: 'UNO Teams: Đánh lá này và tự động chuyền 1 lá bài từ tay bạn sang hỗ trợ đồng đội!', points: 25
}));
const TEAMS_WILD_DRAW_4 = makeCard({
  slug: 'Teams_Wild_Draw_4', file: 'assets/cards/exp_Teams_Wild_Draw_4.webp', viName: 'Wild Team +4 (Chia Đòn)',
  color: 'wild', value: 'team_draw4', tier: 'exp_teams', effect: 'team_draw_4', param: 4, stackValue: 4, vfx: 'storm_all',
  desc: 'UNO Teams: Đổi màu và giáng +2 lá cho MỖI thành viên của đội đối thủ!', points: 50
});
const TEAMS_WILD_TEAM_PLAY = makeCard({
  slug: 'Teams_Wild_Team_Play', file: 'assets/cards/exp_Teams_Wild_Team_Play.webp', viName: 'Wild Team Play (Hỗ Trợ)',
  color: 'wild', value: 'team_play', tier: 'exp_teams', effect: 'team_play', vfx: 'cleanse_burst',
  desc: 'UNO Teams: Đổi màu, giúp đồng đội lập tức xả bỏ 1 lá và bạn được đánh tiếp nếu đồng đội ít bài!', points: 50
});
EXPANSION_CATALOG.push(...TEAMS_PASS_CARDS, TEAMS_WILD_DRAW_4, TEAMS_WILD_TEAM_PLAY);

// 6. UNO Party! exclusives
const PARTY_POINT_TAKEN = makeCard({
  slug: 'Party_Point_Taken', file: 'assets/cards/exp_Party_Point_Taken.webp', viName: 'Point Taken! (Chỉ Tay Phạt)',
  color: 'wild', value: 'point_taken', tier: 'exp_party', effect: 'point_taken', vfx: 'sniper_heavy',
  desc: 'UNO Party!: Cả bàn đồng loạt chỉ tay vào 1 người — ai bị chỉ nhiều phiếu nhất phải rút bài đúng bằng số phiếu!', points: 50
});
const PARTY_DRAWN_TOGETHER = makeCard({
  slug: 'Party_Drawn_Together', file: 'assets/cards/exp_Party_Drawn_Together.webp', viName: 'Drawn Together (Xích Bài)',
  color: 'wild', value: 'drawn_together', tier: 'exp_party', effect: 'drawn_together', vfx: 'swap_arc',
  desc: 'UNO Party!: Xích 2 người chơi với nhau trong 3 vòng — hễ 1 người phải rút bài là người kia rút theo y hệt!', points: 50
});
const PARTY_WILD_PILE_UP = makeCard({
  slug: 'Party_Wild_Pile_Up', file: 'assets/cards/exp_Party_Wild_Pile_Up.webp', viName: 'Wild Pile Up (Chồng Bão)',
  color: 'wild', value: 'pile_up', tier: 'exp_party', effect: 'party_pile_up', param: 4, stackValue: 4, vfx: 'draw_blast',
  desc: 'UNO Party!: Khởi động chồng phạt leo thang +4 lá cho cả bàn truyền nhau chồng tiếp!', points: 50
});
const PARTY_SPEED_PLAY = makeCard({
  slug: 'Party_Speed_Play', file: 'assets/cards/exp_Party_Speed_Play.webp', viName: 'Speed Play (Tốc Độ Tiệc)',
  color: 'wild', value: 'speed_play', tier: 'exp_party', effect: 'extra_turn', param: 1, vfx: 'time_warp',
  desc: 'UNO Party!: Đổi màu và lập tức nhận thêm 1 lượt đánh siêu tốc!', points: 50
});
EXPANSION_CATALOG.push(PARTY_POINT_TAKEN, PARTY_DRAWN_TOGETHER, PARTY_WILD_PILE_UP, PARTY_SPEED_PLAY);

// 7. UNO Dare! exclusives
const DARE_CARDS = [
  makeCard({
    slug: 'Dare_red_1', file: 'assets/cards/exp_Dare_red_1.webp', viName: 'Đỏ DARE! (Thử Thách / +2)',
    color: 'red', value: 'dare1', tier: 'exp_dare', effect: 'dare_next', param: 2, vfx: 'decree_burst',
    desc: 'UNO Dare!: Người kế tiếp phải thực hiện 1 Thử Thách Hành Động vui nhộn hoặc từ chối & rút +2 lá!', points: 25
  }),
  makeCard({
    slug: 'Dare_blue_1', file: 'assets/cards/exp_Dare_blue_1.webp', viName: 'Xanh Dương DARE! (/ +2)',
    color: 'blue', value: 'dare1', tier: 'exp_dare', effect: 'dare_next', param: 2, vfx: 'decree_burst',
    desc: 'UNO Dare!: Người kế tiếp phải thực hiện 1 Thử Thách Hành Động hoặc từ chối & rút +2 lá!', points: 25
  }),
  makeCard({
    slug: 'Dare_yellow_2', file: 'assets/cards/exp_Dare_yellow_2.webp', viName: 'Vàng DARE x2 (/ +4)',
    color: 'yellow', value: 'dare2', tier: 'exp_dare', effect: 'dare_next', param: 4, vfx: 'decree_burst',
    desc: 'UNO Dare! Mạo Hiểm: Người kế tiếp chấp nhận Thử Thách khó hoặc rút phạt +4 lá!', points: 35
  }),
  makeCard({
    slug: 'Dare_green_2', file: 'assets/cards/exp_Dare_green_2.webp', viName: 'Xanh Lá DARE x2 (/ +4)',
    color: 'green', value: 'dare2', tier: 'exp_dare', effect: 'dare_next', param: 4, vfx: 'decree_burst',
    desc: 'UNO Dare! Mạo Hiểm: Người kế tiếp chấp nhận Thử Thách khó hoặc rút phạt +4 lá!', points: 35
  }),
  makeCard({
    slug: 'Dare_Wild_Dare', file: 'assets/cards/exp_Dare_Wild_Dare.webp', viName: 'Wild Dare (Chỉ Định Thử Thách)',
    color: 'wild', value: 'wild_dare', tier: 'exp_dare', effect: 'dare_target', param: 3, vfx: 'sniper_light',
    desc: 'Chọn màu và chỉ định 1 đối thủ thực hiện Thử Thách (từ chối rút +3 lá)!', points: 50
  }),
  makeCard({
    slug: 'Dare_Wild_House', file: 'assets/cards/exp_Dare_Wild_House.webp', viName: 'Wild House Dare (Cả Bàn)',
    color: 'wild', value: 'wild_house_dare', tier: 'exp_dare', effect: 'dare_all', param: 2, vfx: 'storm_all',
    desc: 'Đổi màu & phát thử thách cho toàn bộ đối thủ — ai từ chối lập tức rút +2 lá!', points: 50
  })
];
EXPANSION_CATALOG.push(...DARE_CARDS);

// 8. UNO Attack! & Triple Play exclusives
const ATTACK_HIT_2 = LIGHT_COLORS.map((c) => makeCard({
  slug: `Attack_${c}_Hit_2`, file: `assets/cards/exp_Attack_${c}_Hit_2.webp`, viName: `${COLOR_VI[c]} Hit 2 (Bấm Máy x2)`,
  color: c, value: 'hit2', tier: 'exp_attack', effect: 'attack_hit_next', param: 2, vfx: 'draw_blast',
  desc: 'UNO Attack!: Người kế tiếp phải bấm nút Máy Bắn Bài 2 lần liên tiếp!', points: 25
}));
const ATTACK_WILD_ATTACK_ATTACK = makeCard({
  slug: 'Attack_Wild_Attack_Attack', file: 'assets/cards/exp_Attack_Wild_Attack_Attack.webp', viName: 'Wild Attack-Attack (Chỉ Định x2)',
  color: 'wild', value: 'attack_attack', tier: 'exp_attack', effect: 'attack_target_hit', param: 2, vfx: 'sniper_heavy',
  desc: 'Chọn màu & chỉ định 1 đối thủ phải bấm Máy Bắn Bài 2 lần!', points: 50
});
const ATTACK_WILD_ALL_HIT = makeCard({
  slug: 'Attack_Wild_All_Hit', file: 'assets/cards/exp_Attack_Wild_All_Hit.webp', viName: 'Wild All Hit (Cả Bàn Bấm Máy)',
  color: 'wild', value: 'all_hit', tier: 'exp_attack', effect: 'attack_all_hit', param: 1, vfx: 'storm_all',
  desc: 'Đổi màu & buộc TOÀN BỘ đối thủ mỗi người bấm Máy Bắn Bài 1 lần!', points: 50
});
const ATTACK_WILD_HIT_FIRE = makeCard({
  slug: 'Attack_Wild_Hit_Fire', file: 'assets/cards/exp_Attack_Wild_Hit_Fire.webp', viName: 'Wild Hit Fire (Bắn Tới Khi Nổ!)',
  color: 'wild', value: 'hit_fire', tier: 'exp_attack', effect: 'attack_hit_fire', vfx: 'apocalypse_nuke',
  desc: 'Người kế tiếp phải bấm Máy Bắn Bài LIÊN TỤC cho tới khi máy bắn bài ra mới thôi!', points: 50
});
const ATTACK_WILD_TRADE = makeCard({
  slug: 'Attack_Wild_Trade', file: 'assets/cards/exp_Attack_Wild_Trade.webp', viName: 'Wild Trade Hands (Đổi Bài)',
  color: 'wild', value: 'attack_trade', tier: 'exp_attack', effect: 'swap_hands', vfx: 'swap_arc',
  desc: 'Đổi màu và hoán đổi toàn bộ tay bài với 1 đối thủ bạn chọn!', points: 50
});
const TRIPLE_WILD_OVERLOAD = makeCard({
  slug: 'Triple_Wild_Overload', file: 'assets/cards/exp_Triple_Wild_Overload.webp', viName: 'Wild LED Overload (+2 Nấc Đỏ)',
  color: 'wild', value: 'triple_overload', tier: 'exp_triple', effect: 'triple_overload', vfx: 'apocalypse_nuke',
  desc: 'UNO Triple Play: Đẩy trụ đèn LED lên sát mức ĐỎ Quá Tải để gài bẫy người kế tiếp!', points: 50
});
const TRIPLE_WILD_CLEAR = makeCard({
  slug: 'Triple_Wild_Clear', file: 'assets/cards/exp_Triple_Wild_Clear.webp', viName: 'Wild Reset LED (Hạ Nhiệt)',
  color: 'wild', value: 'triple_clear', tier: 'exp_triple', effect: 'triple_clear', vfx: 'cleanse_burst',
  desc: 'UNO Triple Play: Đổi màu và hạ toàn bộ 3 trụ LED về đèn XANH an toàn!', points: 50
});
EXPANSION_CATALOG.push(
  ...ATTACK_HIT_2, ATTACK_WILD_ATTACK_ATTACK, ATTACK_WILD_ALL_HIT, ATTACK_WILD_HIT_FIRE, ATTACK_WILD_TRADE,
  TRIPLE_WILD_OVERLOAD, TRIPLE_WILD_CLEAR
);

// 9. DOS exclusives
const DOS_TENS = LIGHT_COLORS.map((c) => makeCard({
  slug: `DOS_${c}_10`, file: `assets/cards/exp_DOS_${c}_10.webp`, viName: `DOS ${COLOR_VI[c]} 10`,
  color: c, value: '10', category: 'number', tier: 'exp_dos', effect: 'dos_number', param: 10, dosValue: 10,
  vfx: 'card_slam', desc: 'Lá số 10 trong DOS! Ghép trực tiếp với 10 hoặc nhận cặp cộng tổng bằng 10 (vd 4+6, 3+7)!', points: 10
}));
const DOS_HASHES = LIGHT_COLORS.map((c) => makeCard({
  slug: `DOS_${c}_Hash`, file: `assets/cards/exp_DOS_${c}_Hash.webp`, viName: `DOS Wild # (${COLOR_VI[c]})`,
  color: c, value: '#', category: 'action', tier: 'exp_dos', effect: 'dos_wild_hash', param: 0, dosValue: 'any',
  vfx: 'color_prism', desc: `Lá Wild # màu ${COLOR_VI[c]}: Thay thế MỌI CON SỐ từ 1 đến 10 để ghép đơn hoặc ghép cộng tổng!`, points: 40
}));
const DOS_WILD_2 = makeCard({
  slug: 'DOS_Wild_2', file: 'assets/cards/exp_DOS_Wild_2.webp', viName: 'DOS Wild 2 (Mọi Màu)',
  color: 'wild', value: '2', category: 'wild', tier: 'exp_dos', effect: 'dos_wild_2', param: 2, dosValue: 2,
  vfx: 'color_prism', desc: 'Lá Wild DOS số 2: Có giá trị đúng bằng 2 và khớp MỌI MÀU để nhận Color Match Bonus!', points: 20
});
EXPANSION_CATALOG.push(...DOS_TENS, ...DOS_HASHES, DOS_WILD_2);

// ============================================================================
// AUTHENTIC DECK BUILDER FOR ALL 10 NEW MODES
// ============================================================================
function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildExpansionDeck(modeId, deckCopies, baseCatalog, nextUidFn) {
  const deck = [];
  const mult = Math.max(1, Math.min(3, Number(deckCopies) || 1));
  const push = (tpl, copies = 1, extra = null) => {
    const total = copies * mult;
    for (let i = 0; i < total; i++) {
      deck.push({ ...tpl, ...(extra || {}), uid: nextUidFn(tpl.id) });
    }
  };

  // Helpers to pull clean Classic colored cards from the base 238-card catalog
  const findClassic = (color, value) => baseCatalog.find((c) => c.tier === 'classic' && c.color === color && String(c.value) === String(value));
  const classicNumber = (color, n) => {
    const base = findClassic(color, String(n));
    // In non-No-Mercy classic modes, 0 and 7 behave as plain numbers unless enableZeroSeven is true!
    return base ? { ...base } : null;
  };
  const wildSwapBase = baseCatalog.find((c) => c.id === 120); // Wild Swap Hands
  const wildDoubleSkipBase = baseCatalog.find((c) => c.id === 158); // Wild Double Skip

  // -------------------------------------------------------------------------
  // 1. UNO CLASSIC (112 cards exact: 0x1, 1-9x2, Skip/Rev/+2 x2, Wild x4, Wild+4 x4, Blank x3, Swap Hands x1)
  // -------------------------------------------------------------------------
  if (modeId === 'uno_classic') {
    for (const c of LIGHT_COLORS) {
      const z = classicNumber(c, 0);
      if (z) push({ ...z, effect: 'number', desc: `Lá số 0 màu ${COLOR_VI[c]} (UNO Classic).` }, 1);
      for (let n = 1; n <= 9; n++) {
        const card = classicNumber(c, n);
        if (card) push({ ...card, effect: 'number', desc: `Lá số ${n} màu ${COLOR_VI[c]}.` }, 2);
      }
      push(findClassic(c, 'skip'), 2);
      push(findClassic(c, 'reverse'), 2);
      push(findClassic(c, 'draw2'), 2);
    }
    push(CLASSIC_WILD, 4);
    push(CLASSIC_WILD_DRAW_4, 4);
    push(CLASSIC_WILD_BLANK, 3);
    if (wildSwapBase) push(wildSwapBase, 1);
    return shuffleInPlace(deck);
  }

  // -------------------------------------------------------------------------
  // 2. UNO FLIP! (~112 true 2-sided cards: each card carries .lightFace & .darkFace!)
  // -------------------------------------------------------------------------
  if (modeId === 'uno_flip') {
    const lightPool = [];
    const darkPool = [];

    for (const c of LIGHT_COLORS) {
      for (let n = 1; n <= 9; n++) {
        const num = classicNumber(c, n);
        if (num) {
          lightPool.push({ ...num, effect: 'number', side: 'light', desc: `Mặt Sáng: Số ${n} màu ${COLOR_VI[c]}.` });
          lightPool.push({ ...num, effect: 'number', side: 'light', desc: `Mặt Sáng: Số ${n} màu ${COLOR_VI[c]}.` });
        }
      }
      for (let k = 0; k < 2; k++) {
        lightPool.push({ ...FLIP_LIGHT_DRAW_1[c], side: 'light' });
        lightPool.push({ ...findClassic(c, 'skip'), side: 'light' });
        lightPool.push({ ...findClassic(c, 'reverse'), side: 'light' });
        lightPool.push({ ...FLIP_LIGHT_FLIP[c], side: 'light' });
      }
    }
    for (let k = 0; k < 4; k++) {
      lightPool.push({ ...CLASSIC_WILD, side: 'light' });
      lightPool.push({ ...FLIP_LIGHT_WILD_2, side: 'light' });
    }

    for (const dc of DARK_COLORS) {
      for (let n = 0; n < 9; n++) {
        darkPool.push(FLIP_DARK_NUMS[dc][n]);
        darkPool.push(FLIP_DARK_NUMS[dc][n]);
      }
      for (let k = 0; k < 2; k++) {
        darkPool.push(FLIP_DARK_DRAW_5[dc]);
        darkPool.push(FLIP_DARK_SKIP_ALL[dc]);
        darkPool.push(FLIP_DARK_REVERSE[dc]);
        darkPool.push(FLIP_DARK_FLIP[dc]);
      }
    }
    for (let k = 0; k < 4; k++) {
      darkPool.push(FLIP_DARK_WILD);
      darkPool.push(FLIP_DARK_WILD_DRAW_COLOR);
    }

    for (let copy = 0; copy < mult; copy++) {
      const shuffledDark = shuffleInPlace([...darkPool]);
      for (let i = 0; i < lightPool.length; i++) {
        const lf = { ...lightPool[i] };
        const df = { ...shuffledDark[i % shuffledDark.length] };
        const uid = nextUidFn(lf.id);
        deck.push({
          ...lf,
          uid,
          lightFace: lf,
          darkFace: df
        });
      }
    }
    return shuffleInPlace(deck);
  }

  // -------------------------------------------------------------------------
  // 3. UNO ALL WILD! (112 cards — 100% Wild pure tactical action deck!)
  // -------------------------------------------------------------------------
  if (modeId === 'uno_all_wild') {
    push(ALLWILD_BASE, 56);
    push(ALLWILD_REVERSE, 8);
    push(ALLWILD_SKIP, 8);
    if (wildDoubleSkipBase) {
      push({
        ...wildDoubleSkipBase,
        viName: 'All Wild Skip Two (Bỏ 2 Lượt)',
        effect: 'allwild_double_skip',
        desc: 'Bỏ qua liên tiếp 2 lượt của đối thủ (không cần chọn màu)!'
      }, 8);
    }
    push(ALLWILD_DRAW_2, 8);
    push(ALLWILD_DRAW_4, 8);
    push(ALLWILD_TARGET_2, 8);
    push(ALLWILD_FORCED_SWAP, 8);
    return shuffleInPlace(deck);
  }

  // -------------------------------------------------------------------------
  // 4. UNO FLEX! (~112 cards: colored base + Flip Power recharge markers + Flex Dual-Color & Flex Actions)
  // -------------------------------------------------------------------------
  if (modeId === 'uno_flex') {
    for (const c of LIGHT_COLORS) {
      for (let n = 1; n <= 9; n++) {
        const base = classicNumber(c, n);
        if (!base) continue;
        // Every 2, 4, 6 carries a Flip Power recharge badge so players recharge Green ✓ naturally!
        const isFlipPower = n === 2 || n === 4 || n === 6;
        push({
          ...base,
          effect: 'number',
          isFlipPower,
          viName: isFlipPower ? `${base.viName} (Nạp Power ↻)` : base.viName,
          desc: isFlipPower
            ? `${base.desc} Đánh lá này để lật Thẻ Quyền Năng về XANH ✓!`
            : base.desc
        }, 2);
      }
      push(findClassic(c, 'skip'), 1);
      push(findClassic(c, 'reverse'), 1);
    }
    // Dual-color Flex split cards (x3 each = 12) + Flex Action cards + Flex Wilds!
    FLEX_DUAL_CARDS.forEach((fc) => push(fc, 3));
    FLEX_ACTION_CARDS.forEach((fa) => push(fa, fa.color === 'wild' ? 3 : 2));
    return shuffleInPlace(deck);
  }

  // -------------------------------------------------------------------------
  // 5. UNO TEAMS (2v2 ~112 cards: Classic base + Pass Cards + Wild Team Draw 4 + Wild Team Play)
  // -------------------------------------------------------------------------
  if (modeId === 'uno_teams') {
    for (const c of LIGHT_COLORS) {
      const z = classicNumber(c, 0);
      if (z) push({ ...z, effect: 'number' }, 1);
      for (let n = 1; n <= 9; n++) {
        const card = classicNumber(c, n);
        if (card) push({ ...card, effect: 'number' }, 2);
      }
      push(findClassic(c, 'skip'), 2);
      push(findClassic(c, 'reverse'), 2);
      push(findClassic(c, 'draw2'), 2);
    }
    TEAMS_PASS_CARDS.forEach((tc) => push(tc, 3));
    push(TEAMS_WILD_DRAW_4, 4);
    push(TEAMS_WILD_TEAM_PLAY, 4);
    push(CLASSIC_WILD, 2);
    return shuffleInPlace(deck);
  }

  // -------------------------------------------------------------------------
  // 6. UNO PARTY! (~224 cards for 6-12 players + Point Taken, Drawn Together, Wild Pile Up, Speed Play)
  // -------------------------------------------------------------------------
  if (modeId === 'uno_party') {
    for (const c of LIGHT_COLORS) {
      for (let n = 1; n <= 9; n++) {
        const card = classicNumber(c, n);
        if (card) push({ ...card, effect: 'number' }, 4);
      }
      push(findClassic(c, 'skip'), 4);
      push(findClassic(c, 'reverse'), 4);
      push(findClassic(c, 'draw2'), 4);
    }
    push(PARTY_POINT_TAKEN, 6);
    push(PARTY_DRAWN_TOGETHER, 6);
    push(PARTY_WILD_PILE_UP, 6);
    push(PARTY_SPEED_PLAY, 6);
    push(CLASSIC_WILD, 6);
    push(CLASSIC_WILD_DRAW_4, 4);
    return shuffleInPlace(deck);
  }

  // -------------------------------------------------------------------------
  // 7. UNO DARE! (~112 cards + Dare 1, Dare 2, Wild Dare, Wild House Dare)
  // -------------------------------------------------------------------------
  if (modeId === 'uno_dare') {
    for (const c of LIGHT_COLORS) {
      for (let n = 0; n <= 9; n++) {
        const card = classicNumber(c, n);
        if (card) push({ ...card, effect: 'number' }, n === 0 ? 1 : 2);
      }
      push(findClassic(c, 'skip'), 2);
      push(findClassic(c, 'reverse'), 2);
    }
    DARE_CARDS.forEach((dc) => push(dc, dc.color === 'wild' ? 4 : 3));
    push(CLASSIC_WILD, 4);
    return shuffleInPlace(deck);
  }

  // -------------------------------------------------------------------------
  // 8. UNO ATTACK! (~112 cards + Hit 2, Discard All, Wild Attack-Attack, Wild All Hit, Wild Hit Fire, Trade)
  // -------------------------------------------------------------------------
  if (modeId === 'uno_attack') {
    for (const c of LIGHT_COLORS) {
      for (let n = 1; n <= 9; n++) {
        const card = classicNumber(c, n);
        if (card) push({ ...card, effect: 'number' }, 2);
      }
      push(findClassic(c, 'skip'), 2);
      push(findClassic(c, 'reverse'), 2);
      push(findClassic(c, 'discard_all'), 2);
    }
    ATTACK_HIT_2.forEach((hc) => push(hc, 2));
    push(ATTACK_WILD_ATTACK_ATTACK, 3);
    push(ATTACK_WILD_ALL_HIT, 3);
    push(ATTACK_WILD_HIT_FIRE, 3);
    push(ATTACK_WILD_TRADE, 2);
    push(CLASSIC_WILD, 3);
    return shuffleInPlace(deck);
  }

  // -------------------------------------------------------------------------
  // 9. UNO TRIPLE PLAY! (~112 cards + Overload & Reset LED + classic actions)
  // -------------------------------------------------------------------------
  if (modeId === 'uno_triple_play') {
    for (const c of LIGHT_COLORS) {
      for (let n = 1; n <= 9; n++) {
        const card = classicNumber(c, n);
        if (card) push({ ...card, effect: 'number' }, 2);
      }
      push(findClassic(c, 'skip'), 2);
      push(findClassic(c, 'reverse'), 2);
      push(findClassic(c, 'draw2'), 2);
    }
    push(TRIPLE_WILD_OVERLOAD, 5);
    push(TRIPLE_WILD_CLEAR, 4);
    push(CLASSIC_WILD, 4);
    push(CLASSIC_WILD_DRAW_4, 4);
    return shuffleInPlace(deck);
  }

  // -------------------------------------------------------------------------
  // 10. DOS (108 official cards: 1,3,4,5 x3; 6,7,8,9,10 x2; Wild # x2 per color; Wild DOS 2 x12)
  // -------------------------------------------------------------------------
  if (modeId === 'dos_classic') {
    for (const c of LIGHT_COLORS) {
      for (const n of [1, 3, 4, 5]) {
        const base = classicNumber(c, n);
        if (base) {
          push({
            ...base,
            effect: 'dos_number',
            param: n,
            dosValue: n,
            viName: `DOS ${COLOR_VI[c]} ${n}`,
            desc: `Lá số ${n} màu ${COLOR_VI[c]} trong DOS! Ghép 1 lá trùng số hoặc cộng 2 lá bằng chồng giữa!`
          }, 3);
        }
      }
      for (const n of [6, 7, 8, 9]) {
        const base = classicNumber(c, n);
        if (base) {
          push({
            ...base,
            effect: 'dos_number',
            param: n,
            dosValue: n,
            viName: `DOS ${COLOR_VI[c]} ${n}`,
            desc: `Lá số ${n} màu ${COLOR_VI[c]} trong DOS! Ghép 1 lá trùng số hoặc cộng 2 lá bằng chồng giữa!`
          }, 2);
        }
      }
    }
    DOS_TENS.forEach((c10) => push(c10, 2));
    DOS_HASHES.forEach((ch) => push(ch, 2));
    push(DOS_WILD_2, 12);
    return shuffleInPlace(deck);
  }

  return null;
}
