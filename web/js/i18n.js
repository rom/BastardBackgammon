// Tiny i18n: flat JSON dictionaries in /i18n/<lang>.json, {name} placeholders,
// English as the fallback for any missing key.

export const LANGS = { en: 'English', sv: 'Svenska' };

let flagN = 0;
/** A small inline SVG flag for a language (Union Jack, Swedish flag). */
export function flagSVG(l) {
  const a = 'class="flag" viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"';
  if (l === 'sv') {
    return `<svg ${a}><rect width="60" height="40" fill="#006aa7"/><rect x="18.75" width="7.5" height="40" fill="#fecc02"/><rect y="16.25" width="60" height="7.5" fill="#fecc02"/></svg>`;
  }
  const id = 'fl' + (++flagN);
  return `<svg ${a}><g transform="translate(-10 0) scale(1.333)"><clipPath id="${id}"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>`
    + '<rect width="60" height="30" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/>'
    + `<path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#${id})" stroke="#c8102e" stroke-width="4"/>`
    + '<path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#c8102e" stroke-width="6"/></g></svg>';
}
const dicts = {};
let lang = 'en';

export async function loadLanguages() {
  await Promise.all(Object.keys(LANGS).map(async (l) => {
    const r = await fetch('i18n/' + l + '.json', { cache: 'no-cache' });
    dicts[l] = await r.json();
  }));
}

export function setLang(l) {
  lang = LANGS[l] ? l : 'en';
  document.documentElement.lang = lang;
}

export const getLang = () => lang;

/** Translate a key, filling {placeholders} from vars. */
export function t(key, vars) {
  let s = (dicts[lang] && dicts[lang][key]) ?? (dicts.en && dicts.en[key]) ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return s;
}

/** Pick the current language from an {en, sv} object. */
export function tr(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] ?? obj.en ?? '';
}

/** Pick a random line from an {en:[...], sv:[...]} object. */
export function line(obj, rng = Math.random) {
  const arr = obj && (obj[lang] || obj.en);
  return arr && arr.length ? arr[Math.floor(rng() * arr.length)] : '';
}

/** Translate every [data-i18n] element under root. */
export function applyI18n(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
  for (const el of root.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
}
