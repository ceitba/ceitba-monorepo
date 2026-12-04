import { Navigate, Route, Routes } from 'react-router-dom'
import { I18nextProvider } from 'react-i18next'
import i18n from './i18nCareer'
import CareerPage from './pages/CareerPage'
import { CAREER_BASE } from './paths'

// Carrera, mounted at /carrera/* by App.tsx and loaded on demand. Its strings live in the "career" i18n namespace
export default function CareerApp() {
  return (
    <I18nextProvider i18n={i18n} defaultNS="career">
      <Routes>
        <Route index element={<CareerPage />} />
        <Route path="*" element={<Navigate to={CAREER_BASE} replace />} />
      </Routes>
    </I18nextProvider>
  )
}
