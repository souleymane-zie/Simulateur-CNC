// Modules du tour GSK, exposés à la page tour.html (son script n'est pas encore découpé en modules)
import CNC from '../engine.js';
import { OUTILS, BRUTS, EXEMPLES, CODES } from '../data.js';
import VMC from '../vmc-core.js';
import TOUR from '../tour-core.js';
import SON from '../son.js';
import RENDU from '../rendu.js';
Object.assign(globalThis, { CNC, OUTILS, BRUTS, EXEMPLES, CODES, VMC, TOUR, SON, RENDU });
