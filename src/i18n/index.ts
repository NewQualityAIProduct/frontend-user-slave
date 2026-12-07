import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { en } from './en.ts'
import { zh } from './zh.ts'

const LANG_KEY = 'i18nextLng'

export function readLanguage(): 'zh' | 'en' {
  const stored = window.localStorage.getItem(LANG_KEY)
  if (stored === 'en' || stored === 'zh') {
    return stored
  }
  return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'zh'
}

void i18n.use(initReactI18next).init({
  resources: {
    zh: { translation: zh },
    en: { translation: en },
  },
  lng: readLanguage(),
  fallbackLng: 'zh',
  interpolation: { escapeValue: false },
})

export async function setLanguage(lang: 'zh' | 'en') {
  window.localStorage.setItem(LANG_KEY, lang)
  await i18n.changeLanguage(lang)
  window.$wujie?.bus?.$emit('preferences:language', lang)
}

export function subscribeLanguage() {
  const bus = window.$wujie?.bus
  const update = (lang: unknown) => {
    if ((lang === 'zh' || lang === 'en') && i18n.language !== lang) {
      void i18n.changeLanguage(lang)
    }
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === LANG_KEY) update(readLanguage())
  }
  update(readLanguage())
  bus?.$on('preferences:language', update)
  window.addEventListener('storage', onStorage)
  return () => {
    bus?.$off('preferences:language', update)
    window.removeEventListener('storage', onStorage)
  }
}

export default i18n
