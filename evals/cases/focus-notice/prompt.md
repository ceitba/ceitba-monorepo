In the scheduler, the "Tu corrección fue aplicada" notices (`CorrectionNotices.tsx`) disappear as soon as you dismiss
them, even when saving that fails, and then they come back on the next visit. Make a notice leave only once the API has
confirmed it. While that is in flight it can't be dismissed twice, and if it fails the notice stays and an error toast says
so.

Implement it and commit.
