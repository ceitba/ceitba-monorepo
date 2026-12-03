import { useCapability } from '../hooks/useCapability'
import HomeHero from './sections/HomeHero'
import { AiTile, ApuntesTile, NewsletterTile, SchedulerTile } from './sections/HomeApps'
import HomeBenefits from './sections/HomeBenefits'
import HomeDepartments from './sections/HomeDepartments'
import HomeJoin from './sections/HomeJoin'

// What the departments tile spans on lg, by how many gated tools share its row,
// so the row always fills its four columns. Literal classes for Tailwind.
const DEPARTMENTS_SPAN = ['lg:col-span-4', 'lg:col-span-3', 'lg:col-span-2']

// The landing page: one bento grid, no tabs (docs/EDITORIAL_UI_SYSTEM.md §4
// "Home bento grid"). It's also where the CEITBA explains itself (hero +
// departments); Benefits has its own page in the navbar.
//
//   lg (4 columns)                    sm (2 columns)
//   ┌───────────┬───────────┐         ┌─────────────┐
//   │           │ Scheduler │         │    Hero     │
//   │   Hero    ├─────┬─────┤         ├─────────────┤
//   │           │News │Bene.│         │  Scheduler  │
//   ├─────┬─────┼─────┴─────┤         ├──────┬──────┤
//   │Apun.│ IA  │   Depts   │         │ News │ Bene │
//   ├─────┴─────┴───────────┤         ├──────┼──────┤
//   │         Join          │         │ Apun │  IA  │
//   └───────────────────────┘         ├──────┴──────┤
//                                     │ Depts, Join │
export default function HomePage() {
  // Apuntes and the AI assistants are capability-gated; logged out, they show
  // once they're enabled for everyone.
  const { enabled: apuntesEnabled } = useCapability('apuntes')
  const { enabled: aiEnabled } = useCapability('asistentes_ia')
  const gated = (apuntesEnabled ? 1 : 0) + (aiEnabled ? 1 : 0)
  // A lone gated tool takes the whole sm row instead of leaving a hole.
  const gatedSpan = gated === 1 ? 'sm:col-span-2 lg:col-span-1' : ''

  return (
    <main id="main-content" tabIndex={-1} className="outline-hidden">
      <div className="container-content py-section-mobile lg:py-section">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          <HomeHero className="sm:col-span-2 lg:row-span-2" />
          <SchedulerTile className="sm:col-span-2" />
          <NewsletterTile />
          <HomeBenefits />
          {apuntesEnabled && <ApuntesTile className={gatedSpan} />}
          {aiEnabled && <AiTile className={gatedSpan} />}
          <HomeDepartments className={`sm:col-span-2 ${DEPARTMENTS_SPAN[gated]}`} />
          <HomeJoin className="sm:col-span-2 lg:col-span-4" />
        </div>
      </div>
    </main>
  )
}
