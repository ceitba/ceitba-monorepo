// These routes serve subject progress in Carrera (docs/SUBJECT-PROGRESS.md). They fall under the default rule (signed in and allowlisted), with no capability, like /v1/me/schedules

import { defineRoutes } from '../../http/router';
import { SaveProgressRequest } from './dto';
import { SubjectProgressService } from './service';

export default defineRoutes((r, deps) => {
  const svc = new SubjectProgressService(deps);
  const tags = ['Subject progress'];

  r.get('/v1/me/subject-progress', {
    tags, currentUser: true, summary: "The caller's subject progress in Carrera, by subject id",
  }, ({ user }) => svc.list(user!.id));

  r.put('/v1/me/subject-progress', {
    tags, currentUser: true, body: SaveProgressRequest, argOrder: ['user', 'body'],
    summary: 'Set or clear (status null) up to 200 subjects at once, all or nothing. Returns the full list',
  }, ({ user, body }) => svc.save(user!.id, body));
});
