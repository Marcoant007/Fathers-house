// src/lib/theme.ts — cor de destaque do site

export const DEFAULT_ACCENT = "#FFC53D";

export const ACCENT_PALETTE = [
  { name: "Amarelo", hex: "#FFC53D" },
  { name: "Laranja", hex: "#FF7A1A" },
  { name: "Vermelho", hex: "#E5484D" },
  { name: "Azul", hex: "#3B6FE0" },
  { name: "Verde", hex: "#2FA36B" },
  { name: "Roxo", hex: "#7C5CDB" },
] as const;

export const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

/** Luminância relativa (WCAG) de uma cor #RRGGBB. */
export function luminance(hex: string): number {
  const n = HEX_RE.test(hex) ? hex.slice(1) : DEFAULT_ACCENT.slice(1);
  const ch = (i: number) => {
    const v = parseInt(n.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(0) + 0.7152 * ch(2) + 0.0722 * ch(4);
}

/** Cor do texto sobre o destaque: preto em cores claras, branco nas escuras. */
export const onAccent = (hex: string) => (luminance(hex) > 0.22 ? "#141414" : "#FFFFFF");

/**
 * Ícone/logo sobre o destaque (ex.: botão do tira-dúvidas): branco sempre que
 * der o contraste mínimo de 3:1 pra elemento gráfico (WCAG 1.4.11) — fica mais
 * "marca" que o texto escuro; só em cores claras (amarelo, laranja) vira escuro.
 */
export const iconOnAccent = (hex: string) => ((1 + 0.05) / (luminance(hex) + 0.05) >= 3 ? "#FFFFFF" : "#141414");

/** Cor muito clara: avisar no painel. */
export const isVeryLight = (hex: string) => luminance(hex) > 0.6;

/** Variáveis CSS para aplicar no <html> ou num preview. */
export function accentVars(hex: string): Record<string, string> {
  const accent = HEX_RE.test(hex) ? hex : DEFAULT_ACCENT;
  return { "--accent": accent, "--on-accent": onAccent(accent), "--on-accent-icon": iconOnAccent(accent) };
}

// ---------------------------------------------------------------------------
// Estilo de cores do site (Aparência). Todas as cores saem da cor de destaque,
// então quem troca o verde por outro tom ganha fundos, faixas e etiquetas
// combinando. "classico" = o visual preto e branco de sempre.

export const COLOR_STYLES = [
  {
    key: "classico",
    label: "Clássico",
    description: "Preto e branco, com a cor de destaque só nos botões. O visual de sempre.",
  },
  {
    key: "tons",
    label: "Em tons",
    description: "Tudo nasce da cor de destaque: tons clarinhos nos fundos e um tom escuro nas faixas. Discreto.",
  },
  {
    key: "vizinhas",
    label: "Cores vizinhas",
    description: "A cor de destaque, uma vizinha dela (ex.: verde + azul-petróleo) e areia quente. Mais colorido, sem brigar.",
  },
  {
    key: "destaque",
    label: "Com um destaque",
    description: "Base em tons escuros e uma cor quentinha oposta só pra chamar atenção (títulos e novidades). Mais viva.",
  },
] as const;

export type ColorStyle = (typeof COLOR_STYLES)[number]["key"];
export const COLOR_STYLE_KEYS = COLOR_STYLES.map((s) => s.key) as [ColorStyle, ...ColorStyle[]];
export const DEFAULT_COLOR_STYLE: ColorStyle = "classico";

export function isColorStyle(value: unknown): value is ColorStyle {
  return typeof value === "string" && (COLOR_STYLE_KEYS as string[]).includes(value);
}

type Hsl = { h: number; s: number; l: number }; // h 0–360, s/l 0–100

function hexToHsl(hex: string): Hsl {
  const n = HEX_RE.test(hex) ? hex.slice(1) : DEFAULT_ACCENT.slice(1);
  const r = parseInt(n.slice(0, 2), 16) / 255;
  const g = parseInt(n.slice(2, 4), 16) / 255;
  const b = parseInt(n.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: s * 100, l: l * 100 };
}

function hslToHex({ h, s, l }: Hsl): string {
  const hh = (((h % 360) + 360) % 360) / 360;
  const ss = Math.min(Math.max(s, 0), 100) / 100;
  const ll = Math.min(Math.max(l, 0), 100) / 100;
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const channel = (t: number) => {
    const x = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    const v = x < 1 / 6 ? p + (q - p) * 6 * x : x < 1 / 2 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p;
    return Math.round(v * 255)
      .toString(16)
      .padStart(2, "0");
  };
  const grey = Math.round(ll * 255)
    .toString(16)
    .padStart(2, "0");
  const out = ss === 0 ? grey.repeat(3) : channel(hh + 1 / 3) + channel(hh) + channel(hh - 1 / 3);
  return `#${out.toUpperCase()}`;
}

/** Razão de contraste WCAG entre duas cores #RRGGBB. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Escurece (mesmo tom) até ter o contraste mínimo contra todas as cores dadas. */
function darkUntil(color: Hsl, against: string[], min: number): string {
  let c = { ...color };
  let hex = hslToHex(c);
  while (c.l > 2 && against.some((other) => contrast(hex, other) < min)) {
    c = { ...c, l: c.l - 1 };
    hex = hslToHex(c);
  }
  return hex;
}

const LIGHT_TEXT = ["#FFFFFF", "#FAFAF7", "#BDBDB8"]; // text-paper e text-soft-dark nas faixas escuras
const DARK_TEXT = ["#141414", "#55554F"]; // text-ink e text-soft nos fundos claros

/** Fundo claro: clareia até o texto escuro (inclusive o cinza) passar AA. */
function lightUntil(color: Hsl): string {
  let c = { ...color };
  let hex = hslToHex(c);
  while (c.l < 99 && DARK_TEXT.some((t) => contrast(hex, t) < 4.5)) {
    c = { ...c, l: c.l + 1 };
    hex = hslToHex(c);
  }
  return hex;
}

/** Variáveis CSS de cada estilo. Os nomes batem com o @theme do globals.css. */
export type SitePalette = {
  "--site-bg": string; // fundo das páginas
  "--site-soft": string; // blocos claros (Quem somos, caixas de informação)
  "--site-photo": string; // fundo de foto que ainda não chegou
  "--site-soft-2": string;
  "--band": string; // faixas escuras (Programação, Visite-nos, Podcast…)
  "--band-2": string;
  "--band-line": string;
  "--eyebrow": string; // chamadinha em caixa-alta acima dos títulos
  "--eyebrow-bar": string; // tracinho antes da chamadinha
  "--label": string; // categoria dos avisos e eventos
  "--tag": string; // etiquetas (ministérios)
  "--tag-ink": string;
};

export const CLASSIC_PALETTE: SitePalette = {
  "--site-bg": "#FAFAF7",
  "--site-soft": "#F0EEE8",
  "--site-photo": "#F0EEE8",
  "--site-soft-2": "#DEDBD3",
  "--band": "#141414",
  "--band-2": "#262626",
  "--band-line": "#333330",
  "--eyebrow": "currentColor",
  "--eyebrow-bar": "var(--accent)",
  "--label": "#55554F",
  "--tag": "#F0EEE8",
  "--tag-ink": "#141414",
};

export function sitePalette(accentHex: string, style: ColorStyle): SitePalette {
  if (style === "classico") return CLASSIC_PALETTE;
  const accent = HEX_RE.test(accentHex) ? accentHex : DEFAULT_ACCENT;
  const { h, s } = hexToHsl(accent);
  // Cor quase cinza (s baixo) não tem tom pra espalhar: usa um pouco só.
  const sat = (max: number) => Math.min(s, max);

  if (style === "tons") {
    const band = darkUntil({ h, s: sat(74), l: 21 }, LIGHT_TEXT, 4.5);
    const soft = lightUntil({ h, s: sat(50), l: 92 });
    return {
      "--site-bg": hslToHex({ h, s: sat(30), l: 97 }),
      "--site-soft": soft,
      "--site-photo": lightUntil({ h, s: sat(28), l: 86 }),
      "--site-soft-2": hslToHex({ h, s: sat(30), l: 85 }),
      "--band": band,
      "--band-2": hslToHex({ h, s: sat(70), l: 13 }),
      "--band-line": hslToHex({ h, s: sat(45), l: 30 }),
      "--eyebrow": band,
      "--eyebrow-bar": "var(--accent)",
      "--label": band,
      "--tag": soft,
      "--tag-ink": band,
    };
  }

  if (style === "vizinhas") {
    const n = h + 26; // a vizinha: verde → azul-petróleo
    const band = darkUntil({ h: n, s: sat(75), l: 24 }, LIGHT_TEXT, 4.5);
    const tag = lightUntil({ h: n, s: sat(47), l: 91 });
    return {
      "--site-bg": "#F7F5F0",
      "--site-soft": lightUntil({ h: 38, s: 80, l: 92 }), // areia quente
      "--site-photo": tag,
      "--site-soft-2": hslToHex({ h: n, s: sat(35), l: 82 }),
      "--band": band,
      "--band-2": hslToHex({ h: n, s: sat(70), l: 15 }),
      "--band-line": hslToHex({ h: n, s: sat(45), l: 34 }),
      "--eyebrow": band,
      "--eyebrow-bar": "var(--accent)",
      "--label": band,
      "--tag": tag,
      "--tag-ink": darkUntil({ h: n, s: sat(75), l: 24 }, [tag], 4.5),
    };
  }

  // destaque: base escura no tom da cor + uma cor quente oposta (verde → coral)
  const pop = h - 139;
  const popSoft = lightUntil({ h: pop, s: 89, l: 94 });
  const popInk = darkUntil({ h: pop, s: 68, l: 39 }, ["#FAF7F4", popSoft], 4.5);
  return {
    "--site-bg": "#FAF7F4",
    "--site-soft": lightUntil({ h, s: sat(50), l: 92 }),
    "--site-photo": lightUntil({ h, s: sat(28), l: 86 }),
    "--site-soft-2": hslToHex({ h, s: sat(30), l: 85 }),
    "--band": darkUntil({ h: h + 6, s: sat(62), l: 14 }, LIGHT_TEXT, 4.5),
    "--band-2": hslToHex({ h: h + 6, s: sat(60), l: 9 }),
    "--band-line": hslToHex({ h: h + 6, s: sat(40), l: 24 }),
    "--eyebrow": popInk,
    "--eyebrow-bar": hslToHex({ h: pop, s: 77, l: 60 }),
    "--label": popInk,
    "--tag": popSoft,
    "--tag-ink": popInk,
  };
}
