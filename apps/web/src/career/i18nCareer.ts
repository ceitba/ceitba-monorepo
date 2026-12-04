import i18n from '@/i18n'
import es from './locales/es.json'
import en from './locales/en.json'

// Carrera strings ship with its lazily loaded chunk, in their own namespace. CareerApp makes "career" the default namespace for its subtree
i18n.addResourceBundle('es', 'career', es, true, true)
i18n.addResourceBundle('en', 'career', en, true, true)

export default i18n
