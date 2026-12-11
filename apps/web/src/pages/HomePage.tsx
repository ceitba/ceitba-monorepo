import HeroSection from './sections/HeroSection'
import AppsSection from './sections/AppsSection'
import HomeThisWeek from './sections/HomeThisWeek'
import DepartmentsSection from './sections/DepartmentsSection'
import HomeBenefitsPreview from './sections/HomeBenefitsPreview'
import HomeJoinCTA from './sections/HomeJoinCTA'

// The landing page: one scroll, no tabs. The tools come first (the scheduler
// featured), then what's on this week (next events + latest note); below, the
// CEITBA explains itself (departments, benefits, join).
export default function HomePage() {
  return (
    <main id="main-content" tabIndex={-1} className="outline-hidden">
      <HeroSection />
      <AppsSection />
      <HomeThisWeek />
      <DepartmentsSection />
      <HomeBenefitsPreview />
      <HomeJoinCTA />
    </main>
  )
}
