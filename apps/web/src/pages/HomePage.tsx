import { useCapability } from '../hooks/useCapability'
import HomeHero from './sections/HomeHero'
import { AiTile, SchedulerTile } from './sections/HomeApps'
import { ApuntesTile } from './sections/HomeApuntes'
import HomeAgenda from './sections/HomeAgenda'
import HomeBenefits from './sections/HomeBenefits'
import HomeDepartments from './sections/HomeDepartments'
import HomeJoin from './sections/HomeJoin'
import HomeLatestNote from './sections/HomeLatestNote'
import './sections/home-v4.css'

// The landing page: one bento grid (sections/home-v4.css,
// docs/EDITORIAL_UI_SYSTEM.md §4). It's also where the CEITBA explains itself (hero +
// departments); Benefits has its own page in the navbar.
//
//   lg (4 columns)
//   ┌───────────┬───────────┐
//   │           │ Scheduler │
//   │   Hero    ├─────┬─────┤
//   │           │Bene.│Apun.│   no Apuntes → Benefits takes both cells
//   ├───────────┼─────┴─────┤
//   │  Agenda   │ Last note │
//   ├─────┬─────┼───────────┤
//   │ IA  │Dept.│   Join    │   no IA → Departments takes both cells
//   └─────┴─────┴───────────┘
//   sm (2 columns): the same order, two cells per row.
//   phones and tablets (below lg): Hero, Scheduler, Agenda and the latest note
//   first (max-lg:-order-*), then the rest in source order.
export default function HomePage() {
  // Apuntes and the AI assistants are capability-gated; logged out, they show
  // once they're enabled for everyone. Their neighbour widens to fill the hole.
  const { enabled: apuntesEnabled } = useCapability('apuntes')
  const { enabled: aiEnabled } = useCapability('asistentes_ia')

  return (
    // .home-v4 scopes the bento styles (sections/home-v4.css).
    <main id="main-content" tabIndex={-1} className="home-v4 outline-hidden">
      <div className="hv-wrap">
        <HomeHero className="sm:col-span-2 lg:row-span-2 max-lg:-order-3" />
        <SchedulerTile className="sm:col-span-2 max-lg:-order-2" />
        <HomeBenefits className={apuntesEnabled ? '' : 'sm:col-span-2'} />
        {apuntesEnabled && <ApuntesTile />}
        <HomeAgenda className="sm:col-span-2 max-lg:-order-1" />
        <HomeLatestNote className="sm:col-span-2 max-lg:-order-1" />
        {aiEnabled && <AiTile />}
        <HomeDepartments className={aiEnabled ? '' : 'sm:col-span-2'} />
        <HomeJoin className="sm:col-span-2" />
      </div>
    </main>
  )
}
