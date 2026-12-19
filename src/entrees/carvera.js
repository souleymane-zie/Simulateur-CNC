// Modules de la fraiseuse de bureau, exposés à la page carvera.html (son script n'est pas encore découpé en modules)
import CNC from '../engine.js';
import CARVERA from '../carvera-core.js';
import SON from '../son.js';
import RENDU from '../rendu.js';
Object.assign(globalThis, { CNC, CARVERA, SON, RENDU });
