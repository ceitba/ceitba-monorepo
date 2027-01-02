A few improvements to the saved schedules page of the scheduler (`/scheduler/saved`):

- Deleting: drop the confirmation dialog. Delete right away and show a toast with "Deshacer", which brings the schedule back.
- Renaming: show a toast with "Deshacer", which gives it its previous name.
- A "Duplicar" button on each schedule that saves a copy named "<name> (copia)", disabled when the list is full.
- Sort the list by last change, newest first.

Implement it and commit.
