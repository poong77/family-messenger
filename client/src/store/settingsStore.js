import { create } from 'zustand'

export const THEMES = [
  { id: 'orange',   name: '🍊 오렌지',    primary: '#f97316', light: '#fff7ed', chat: '#fef3c7', bubble: '#f97316' },
  { id: 'rose',     name: '🌹 로즈핑크',  primary: '#f43f5e', light: '#fff1f2', chat: '#ffe4e6', bubble: '#f43f5e' },
  { id: 'lavender', name: '💜 라벤더',    primary: '#8b5cf6', light: '#f5f3ff', chat: '#ede9fe', bubble: '#8b5cf6' },
  { id: 'mint',     name: '🌿 민트',      primary: '#10b981', light: '#ecfdf5', chat: '#d1fae5', bubble: '#10b981' },
  { id: 'sky',      name: '☁️ 스카이블루', primary: '#0ea5e9', light: '#f0f9ff', chat: '#e0f2fe', bubble: '#0ea5e9' },
  { id: 'coral',    name: '🪸 코랄',      primary: '#ef4444', light: '#fef2f2', chat: '#fee2e2', bubble: '#ef4444' },
  { id: 'gold',     name: '✨ 골드',      primary: '#f59e0b', light: '#fffbeb', chat: '#fef3c7', bubble: '#f59e0b' },
  { id: 'navy',     name: '🌊 딥네이비',  primary: '#1e40af', light: '#eff6ff', chat: '#dbeafe', bubble: '#1e40af' },
  { id: 'forest',   name: '🌲 포레스트',  primary: '#15803d', light: '#f0fdf4', chat: '#dcfce7', bubble: '#15803d' },
  { id: 'peach',    name: '🍑 피치',      primary: '#fb7185', light: '#fff0f3', chat: '#ffe4ef', bubble: '#fb7185' },
]

export const FONTS = [
  // ── 구글 폰트 (기본 10종) ──
  { id: 'nanum',     name: '나눔고딕',        family: "'Nanum Gothic', sans-serif",      sample: '나눔고딕 — 깔끔하고 읽기 좋은 기본체' },
  { id: 'jua',       name: '주아체 (배민)',   family: "'Jua', sans-serif",               sample: '주아체 — 귀엽고 동글동글해요 😊' },
  { id: 'gamja',     name: '감자꽃체',        family: "'Gamja Flower', cursive",         sample: '감자꽃 — 손글씨 느낌의 귀여운 체' },
  { id: 'gaegu',     name: '개구체',          family: "'Gaegu', cursive",                sample: '개구체 — 자유롭고 발랄한 느낌' },
  { id: 'melody',    name: '하이멜로디',      family: "'Hi Melody', cursive",            sample: '하이멜로디 — 사랑스러운 손글씨' },
  { id: 'nanumpen',  name: '나눔손글씨펜',    family: "'Nanum Pen Script', cursive",     sample: '나눔펜 — 볼펜으로 쓴 자연스러운 글씨' },
  { id: 'cute',      name: '귀여운폰트',      family: "'Cute Font', cursive",            sample: '귀여운폰트 — 아기자기한 느낌' },
  { id: 'dongle',    name: '동글체',          family: "'Dongle', sans-serif",            sample: '동글체 — 동글동글 부드러운 느낌' },
  { id: 'singleday', name: '싱글데이',        family: "'Single Day', cursive",           sample: '싱글데이 — 개성있는 손글씨체' },
  { id: 'gugi',      name: '구기체',          family: "'Gugi', cursive",                 sample: '구기체 — 독특하고 귀여운 한글체' },

  // ── 구글 폰트 (추가 10종) ──
  { id: 'gowunDodum',  name: '고운돋움',       family: "'Gowun Dodum', sans-serif",       sample: '고운돋움 — 부드럽고 고운 돋움체' },
  { id: 'gowunBatang', name: '고운바탕',       family: "'Gowun Batang', serif",           sample: '고운바탕 — 우아하고 고운 바탕체' },
  { id: 'nanumBrush',  name: '나눔브러쉬',     family: "'Nanum Brush Script', cursive",   sample: '나눔브러쉬 — 붓으로 쓴 감성 글씨' },
  { id: 'doHyeon',     name: '도현체',         family: "'Do Hyeon', sans-serif",          sample: '도현체 — 시원하고 현대적인 느낌' },
  { id: 'poorStory',   name: '불량한고딕',     family: "'Poor Story', cursive",           sample: '불량한고딕 — 재미있고 독특한 체' },
  { id: 'sunflower',   name: '해바라기',       family: "'Sunflower', sans-serif",         sample: '해바라기 — 밝고 경쾌한 느낌' },
  { id: 'yeonSung',    name: '연성체',         family: "'Yeon Sung', cursive",            sample: '연성체 — 부드럽고 세련된 느낌' },
  { id: 'nanumMyung',  name: '나눔명조',       family: "'Nanum Myeongjo', serif",         sample: '나눔명조 — 단아하고 품격있는 명조체' },
  { id: 'gothicA1',    name: '고딕A1',         family: "'Gothic A1', sans-serif",         sample: '고딕A1 — 깔끔한 현대 고딕체' },
  { id: 'blackHan',    name: '검은고딕',       family: "'Black Han Sans', sans-serif",    sample: '검은고딕 — 굵고 강렬한 임팩트체' },

  // ── 특수 CDN 폰트 ──
  { id: 'hanna',       name: '배민한나체',     family: "'배민한나체', sans-serif",        sample: '배민한나체 — 배달의민족 시그니처' },
  { id: 'yeonseong',   name: '배민연성체',     family: "'배민연성체', cursive",           sample: '배민연성체 — 부드럽고 감성적인 배민체' },
  { id: 'cafe24Air',   name: '카페24써라운드에어', family: "'카페24써라운드에어', sans-serif", sample: '카페24써라운드에어 — 가볍고 통통한 느낌' },
  { id: 'cafe24Dong',  name: '카페24동동',     family: "'카페24동동', cursive",           sample: '카페24동동 — 동글동글 사랑스러운 체' },
  { id: 'squareRound', name: '나눔스퀘어라운드', family: "'나눔스퀘어라운드', sans-serif", sample: '나눔스퀘어라운드 — 모던하고 부드러운 사각체' },
  { id: 'memomente',   name: '메모먼트',       family: "'메모먼트', cursive",             sample: '메모먼트 — 손으로 쓴 듯한 메모 느낌' },
]

const load = (key, def) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? def } catch { return def }
}

const useSettingsStore = create((set, get) => ({
  themeId: load('themeId', 'orange'),
  fontId: load('fontId', 'nanum'),
  darkMode: load('darkMode', false),

  getTheme: () => THEMES.find(t => t.id === get().themeId) || THEMES[0],
  getFont: () => FONTS.find(f => f.id === get().fontId) || FONTS[0],

  setTheme: (id) => {
    localStorage.setItem('themeId', JSON.stringify(id))
    set({ themeId: id })
  },
  setFont: (id) => {
    localStorage.setItem('fontId', JSON.stringify(id))
    set({ fontId: id })
    const font = FONTS.find(f => f.id === id)
    if (font) document.body.style.fontFamily = font.family
  },
  toggleDarkMode: () => {
    const next = !get().darkMode
    localStorage.setItem('darkMode', JSON.stringify(next))
    set({ darkMode: next })
    document.documentElement.classList.toggle('dark', next)
  },
  applyAll: () => {
    const { darkMode, fontId } = get()
    document.documentElement.classList.toggle('dark', darkMode)
    const font = FONTS.find(f => f.id === fontId)
    if (font) document.body.style.fontFamily = font.family
  },
}))

export default useSettingsStore
