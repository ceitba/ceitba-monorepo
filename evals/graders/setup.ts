// Preloaded before every hidden screen test: a DOM for bun test. run.py mounts happy-dom at /opt/graders.
import { GlobalRegistrator } from '/opt/graders/node_modules/@happy-dom/global-registrator/lib/index.js'

GlobalRegistrator.register({ url: 'http://localhost:5173/', width: 1280, height: 900 })
localStorage.setItem('prefs.lang', 'es')
