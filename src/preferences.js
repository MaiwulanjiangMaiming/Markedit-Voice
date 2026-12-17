export const preferencesKey = 'app.markedit.voice.settings.v1'
export const rates = [0.75, 1, 1.25, 1.5, 1.75, 2]
export const palette = {
  mint: ['薄荷绿', '31 182 159'],
  blue: ['天空蓝', '78 151 239'],
  yellow: ['蜂蜜黄', '235 173 44'],
  purple: ['薰衣草紫', '167 125 234'],
}

export function preferences(raw) {
  let saved
  try { saved = JSON.parse(raw) } catch {}
  return {
    language: saved?.language === 'zh' ? 'zh' : 'en',
    english: typeof saved?.english === 'string' ? saved.english : '',
    voice: typeof saved?.voice === 'string' ? saved.voice : '',
    rate: rates.includes(saved?.rate) ? saved.rate : 1,
    color: Object.hasOwn(palette, saved?.color) ? saved.color : 'mint',
    highlight: saved?.highlight !== false,
    follow: saved?.follow !== false,
    headings: saved?.headings !== false,
    quotes: saved?.quotes !== false,
  }
}

export function readPreferences() {
  try { return preferences(localStorage.getItem(preferencesKey)) }
  catch { return preferences() }
}

export function savePreferences(prefs) {
  try {
    localStorage.setItem(preferencesKey, JSON.stringify(prefs))
    return true
  } catch { return false }
}
