// 刻字图案模板（坐标系 440×260，和草稿一致）。
// 文字元素：{key, font, size, x, y, ls(字距), ws(词距), maxW(最大墨迹宽，超了自动缩小), upper(转大写), mask}
// 字体键见 app.js FONTS。raw(I, id) 返回固定图形，I=墨色(预览金/生产黑)，id=唯一前缀(遮罩用)。
const W = 440, H = 260, c = W / 2;

const ln = (I, x1, y1, x2, y2, w = 2) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${I}" stroke-width="${w}" stroke-linecap="round"/>`;
const pth = (I, d, w = 3) =>
  `<path d="${d}" stroke="${I}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

function icon(I, k, bw = 300, bh = 128, top = 12) {
  const ic = ICONS[k], sc = Math.min(bw / ic.w, bh / ic.h);
  const tx = c - ic.w * sc / 2, ty = top + (bh - ic.h * sc) / 2;
  return `<path transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${sc.toFixed(5)})" fill="${I}" fill-rule="evenodd" d="${ic.d}"/>`;
}

// 常用文字块
const NAME_BEBAS = (def) => ({ key: "name", label: "名字", def, font: "bebas", size: 64, ls: 12, x: c, y: 196, maxW: 400, upper: true });
const NAME_YT = (def, y) => ({ key: "name", label: "名字", def, font: "yt", size: 66, x: c, y, maxW: 380 });
const SUB = (def, y = 230, size = 18, ls = 4) => ({ key: "sub", label: "下面一行小字", def, font: "mont", size, ls, x: c, y, maxW: 400, upper: true });

function role(title, r, name, date) {
  return {
    title, group: "婚礼", cn: `${r} + 名字 + 婚礼日期`,
    texts: [
      { key: "role", label: "身份（上面一行）", def: r, font: "mont", size: 22, ls: 6, x: c, y: 70, maxW: 390, upper: true },
      { key: "name", label: "名字", def: name, font: "vibes", size: 96, x: c, y: 160, maxW: 370 },
      { key: "date", label: "日期", def: date, font: "cz4", size: 20, ls: 3, x: c, y: 219, maxW: 104 },
    ],
    raw: (I) => ln(I, c - 125, 212, c - 60, 212, 1.5) + ln(I, c + 60, 212, c + 125, 212, 1.5),
  };
}

const heart = (I) => pth(I, `M${c} 160 C ${c-30} 135, ${c-30} 112, ${c-12} 108 C ${c-4} 106, ${c} 112, ${c} 118 C ${c} 112, ${c+4} 106, ${c+12} 108 C ${c+30} 112, ${c+30} 135, ${c} 160 Z`, 2.5);

const DESIGNS = [
  { title: "Split Monogram", group: "经典", cn: "大字母劈开，中间压名字",
    texts: [
      { key: "ini", label: "大字母（1个）", def: "J", font: "pf4", size: 210, x: c, y: 205, maxW: 200, upper: true, mask: "sm", max: 1 },
      { key: "name", label: "名字", def: "JAMES", font: "cz6", size: 30, ls: 8, x: c, y: 147, maxW: 250, upper: true },
    ],
    raw: (I, id) => `<mask id="${id}sm"><rect width="${W}" height="${H}" fill="#fff"/><rect x="${c-150}" y="104" width="300" height="66" fill="#000"/></mask>` +
      ln(I, c - 150, 112, c + 150, 112) + ln(I, c - 150, 162, c + 150, 162) },
  { title: "Circle Initials", group: "经典", cn: "圆环里三个首字母（中间大）",
    texts: [
      { key: "l", label: "左字母", def: "J", font: "pf4", size: 62, x: c - 46, y: 152, maxW: 44, upper: true, max: 1 },
      { key: "m", label: "中间大字母（一般是姓）", def: "T", font: "pf4", size: 92, x: c, y: 160, maxW: 62, upper: true, max: 1 },
      { key: "r", label: "右字母", def: "R", font: "pf4", size: 62, x: c + 46, y: 152, maxW: 44, upper: true, max: 1 },
    ],
    raw: (I) => `<circle cx="${c}" cy="130" r="92" stroke="${I}" stroke-width="2.5" fill="none"/><circle cx="${c}" cy="130" r="84" stroke="${I}" stroke-width="1" fill="none"/>` },
  { title: "Name & Est.", group: "经典", cn: "手写名字 + 创立年份",
    texts: [
      { key: "name", label: "名字", def: "James", font: "vibes", size: 108, x: c, y: 128, maxW: 380 },
      { key: "est", label: "年份那行", def: "EST. 2026", font: "mont", size: 20, ls: 5, x: c, y: 215, maxW: 150, upper: true },
    ],
    raw: (I) => ln(I, c - 140, 208, c - 84, 208, 1.5) + ln(I, c + 84, 208, c + 140, 208, 1.5) },
  { title: "Signature", group: "经典", cn: "签名体全名 + 下划线",
    texts: [{ key: "name", label: "全名", def: "James Turner", font: "dafoe", size: 70, ws: 18, x: c, y: 140, maxW: 390 }],
    raw: (I) => pth(I, `M${c-150} 168 C ${c-60} 160, ${c+60} 160, ${c+160} 150`, 2.5) },
  role("Groomsman", "GROOMSMAN", "James", "06.14.27"),
  role("Best Man", "BEST MAN", "Oliver", "06.14.27"),
  role("Father of the Bride", "FATHER OF THE BRIDE", "Robert", "06.14.27"),
  { title: "Wedding Party", group: "婚礼", cn: "对戒 + 名字 + 新人姓氏和年份",
    texts: [
      { key: "name", label: "名字", def: "Henry", font: "vibes", size: 96, x: c, y: 150, maxW: 370 },
      { key: "sub", label: "下面一行", def: "THE TURNER WEDDING · 2027", font: "mont", size: 17, ls: 3, x: c, y: 228, maxW: 410, upper: true },
    ],
    raw: (I) => `<circle cx="${c-14}" cy="44" r="17" stroke="${I}" stroke-width="3" fill="none"/><circle cx="${c+14}" cy="44" r="17" stroke="${I}" stroke-width="3" fill="none"/>` },
  { title: "Mountains I", group: "爱好", cn: "三座雪山 + 月亮 + 名字",
    texts: [NAME_BEBAS("JAMES"), SUB("ADVENTURE AWAITS")], raw: (I) => icon(I, "Mountain_B_2") },
  { title: "Mountains II", group: "爱好", cn: "山脉森林河流 + 名字",
    texts: [NAME_BEBAS("JAMES"), SUB("ADVENTURE AWAITS")], raw: (I) => icon(I, "Mountain_C_2", 330, 110, 22) },
  { title: "Fishing", group: "爱好", cn: "实心鱼 + 名字",
    texts: [NAME_YT("Michael", 188), SUB("REEL COOL DAD")],
    raw: (I, id) => `<mask id="${id}mf"><rect width="${W}" height="${H}" fill="#fff"/>` +
      `<circle cx="${c-70}" cy="66" r="7" fill="#000"/><path d="M${c-50} 48 Q ${c-36} 72, ${c-50} 96" stroke="#000" stroke-width="6" fill="none" stroke-linecap="round"/></mask>` +
      `<g mask="url(#${id}mf)" fill="${I}"><path d="M${c-98} 72 C ${c-62} 30, ${c+28} 28, ${c+66} 68 C ${c+28} 110, ${c-62} 112, ${c-98} 72 Z"/>` +
      `<path d="M${c+56} 70 L${c+112} 34 L${c+98} 70 L${c+112} 106 Z"/><path d="M${c-30} 44 Q ${c-6} 14, ${c+24} 40 Z"/><path d="M${c-10} 100 Q ${c+6} 122, ${c+22} 102 Z"/></g>` },
  { title: "Golf I", group: "爱好", cn: "交叉球杆 + 大球 + 名字",
    texts: [NAME_BEBAS("WILLIAM"), SUB("FORE!", 230, 18, 5)], raw: (I) => icon(I, "Golf_B_1") },
  { title: "Golf II", group: "爱好", cn: "麦穗环 + 挥杆人物 + 名字",
    texts: [NAME_BEBAS("WILLIAM"), SUB("FORE!", 230, 18, 5)], raw: (I) => icon(I, "Golf_C_2") },
  { title: "Whiskey I", group: "爱好", cn: "方杯冰球 + 橙皮 + 名字",
    texts: [NAME_YT("Thomas", 194), SUB("AGED TO PERFECTION · 1986", 232, 16, 3)], raw: (I) => icon(I, "Whiskey_A_2", 300, 108, 10) },
  { title: "Whiskey II", group: "爱好", cn: "麦穗环绕酒杯 + 名字",
    texts: [NAME_YT("Thomas", 194), SUB("AGED TO PERFECTION · 1986", 232, 16, 3)], raw: (I) => icon(I, "Whiskey_D_2", 300, 108, 10) },
  { title: "Couple Initials", group: "情侣", cn: "两人首字母 + 爱心 + 日期",
    texts: [
      { key: "a", label: "左字母", def: "J", font: "pf4", size: 120, x: c - 72, y: 162, maxW: 96, upper: true, max: 1 },
      { key: "b", label: "右字母", def: "E", font: "pf4", size: 120, x: c + 72, y: 162, maxW: 96, upper: true, max: 1 },
      { key: "date", label: "日期（罗马数字或普通日期都行）", def: "II · XIV · MMXXVII", font: "cz4", size: 20, ls: 4, x: c, y: 214, maxW: 400 },
    ], raw: heart },
  { title: "Coordinates", group: "情侣", cn: "名字 + 坐标",
    texts: [
      { key: "name", label: "名字", def: "James", font: "vibes", size: 100, x: c, y: 118, maxW: 380 },
      { key: "coord", label: "坐标", def: "51.5074° N · 0.1278° W", font: "cz4", size: 22, ls: 3, x: c, y: 214, maxW: 410 },
    ], raw: () => "" },
  { title: "Dad & Kids", group: "爸爸", cn: "DAD 大字 + 孩子名字",
    texts: [
      { key: "top", label: "大字（DAD / PAPA / GRANDPA…）", def: "DAD", font: "pf9", size: 116, ls: 16, x: c, y: 140, maxW: 360, upper: true },
      { key: "kids", label: "孩子名字（用 · 隔开）", def: "Mia · Leo · Ava", font: "vibes", size: 44, x: c, y: 204, maxW: 390 },
    ], raw: (I) => ln(I, c - 130, 158, c + 130, 158, 1.5) },
  { title: "Custom Design", group: "来图定制", cn: "买家发 logo / 手绘 / 手写字，上传后照着刻",
    texts: [], custom: true, raw: () => "" },
];
