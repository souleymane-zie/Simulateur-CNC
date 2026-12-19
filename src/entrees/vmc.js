// Modules du centre d'usinage, exposés à la page vmc.html (son script n'est pas encore découpé en modules)
import CNC from '../engine.js';
import { OUTILS, BRUTS, EXEMPLES, CODES } from '../data.js';
import VMC from '../vmc-core.js';
import SON from '../son.js';
import RENDU from '../rendu.js';
Object.assign(globalThis, { CNC, OUTILS, BRUTS, EXEMPLES, CODES, VMC, SON, RENDU });
