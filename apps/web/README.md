# CeitbaPage

## Home page

`src/pages/HomePage.tsx`, top to bottom: hero, tools (`AppsSection`), "Esta semana en el CEITBA" (`HomeThisWeek`),
departments, benefits and the join CTA.

- **Hero:** two buttons, "Armar mi horario" (`schedulerPath('/')`) and "Ver eventos" (`newsletterPath('/events')`).
- **Tools:** the Combinador is the featured card, full width. The rest (Carrera, Newsletter, and Apuntes and Asistentes
  IA when their capability is on) share one row below it that reflows to the number of visible cards.
- **Esta semana en el CEITBA** reads the newsletter's public API and has its own loading, error and empty states, so a
  failure never affects the rest of the page:
  - **Upcoming events** (`fetchNextEvents` in `src/newsletter/api/events.ts`): events from today up to 60 days ahead,
    minus the ones that are over (`isEventOver`: a past date, or today with an `endTime` that has passed; an event
    with no end time runs until its day ends), then the first three. Over events are dropped *before* the limit, and
    pages are walked until three remain, so events that ended this morning never push out the next one.
  - **Latest article** (`fetchLatestPublished` in `src/newsletter/api/articles.ts`): the article with the most recent
    `publishedAt` among the 20 newest by creation (`GET /v1/articles` sorts by `createdAt`), so a draft created days
    ago and published today wins over one published yesterday. Ties on the same date keep the API order. An article
    created before 20 newer ones would be missed; sorting by `publishedAt` in the API would remove that limit.
