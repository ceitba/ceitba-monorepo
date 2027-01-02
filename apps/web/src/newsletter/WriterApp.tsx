import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import PageFallback from '@/components/PageFallback'
import { MY_ARTICLES_PATH } from './paths'
import WriterLayout from './layouts/WriterLayout'
import AreaAuthGuard from './admin/AreaAuthGuard'
import MyArticlesPage      from './pages/mine/MyArticlesPage'
import MyEventsPage        from './pages/mine/MyEventsPage'
import EventFormPage       from './pages/mine/EventFormPage'
import OrgProfilePage      from './pages/mine/OrgProfilePage'
import OrgFollowersPage    from './pages/mine/OrgFollowersPage'
import OrgMembersPage      from './pages/mine/OrgMembersPage'
import OrgAnalyticsPage    from './pages/mine/OrgAnalyticsPage'
import OrgMailPage         from './pages/mine/OrgMailPage'
import EventAttendeesPage  from './pages/mine/EventAttendeesPage'

// The article editor bundles TipTap; keep it out of the writer chunk.
const ArticleFormPage = lazy(() => import('./pages/mine/ArticleFormPage'))

const editor = <Suspense fallback={<PageFallback />}><ArticleFormPage /></Suspense>

// Mis publicaciones (anyone signed in), mounted at /newsletter/mine/* by
// NewsletterApp. One chunk for the whole area, so switching tabs never
// suspends. Route paths are relative to /newsletter/mine.
export default function WriterApp() {
  return (
    <Routes>
      <Route
        element={
          <AreaAuthGuard>
            <WriterLayout />
          </AreaAuthGuard>
        }
      >
        <Route index                       element={<Navigate to={MY_ARTICLES_PATH} replace />} />
        <Route path="articles"             element={<MyArticlesPage />} />
        <Route path="articles/new"         element={editor} />
        <Route path="articles/:id/edit"    element={editor} />
        <Route path="events"               element={<MyEventsPage />} />
        <Route path="events/new"           element={<EventFormPage />} />
        <Route path="events/:id/edit"      element={<EventFormPage />} />
        <Route path="events/:id/attendees" element={<EventAttendeesPage />} />
        <Route path="org/:slug"            element={<OrgProfilePage />} />
        <Route path="org/:slug/stats"      element={<OrgAnalyticsPage />} />
        <Route path="org/:slug/members"    element={<OrgMembersPage />} />
        <Route path="org/:slug/followers"  element={<OrgFollowersPage />} />
        <Route path="org/:slug/mail"       element={<OrgMailPage />} />
        <Route path="*"                    element={<Navigate to={MY_ARTICLES_PATH} replace />} />
      </Route>
    </Routes>
  )
}
