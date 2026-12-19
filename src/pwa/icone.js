// Icône de l'application dessinée par programme (aucun logo) : une fraise jaune au-dessus d'une pièce usinée, sur fond bleu nuit.
// Sortie PNG sans bibliothèque : pixels RVBA, filtre 0, compression zlib de Node. Sert seulement à build.js.
import zlib from 'node:zlib';

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function bloc(type, data) {
  const t = Buffer.from(type, 'ascii'), l = Buffer.alloc(4), c = Buffer.alloc(4);
  l.writeUInt32BE(data.length); c.writeUInt32BE(crc(Buffer.concat([t, data])));
  return Buffer.concat([l, t, data, c]);
}

// Couleur d'un point (u, v) de 0 à 1 ; la zone utile reste dans le cercle de 80 % (icône « maskable »)
function teinte(u, v) {
  const fond = [29 + 30 * v, 35 + 34 * v, 48 + 40 * v];
  // Pièce : bloc gris clair avec une poche
  if (v > .62 && v < .8 && u > .2 && u < .8) {
    if (v < .67 && u > .38 && u < .62) return [120, 126, 134];
    return v < .64 ? [214, 216, 218] : [168 + 40 * (1 - v), 172 + 40 * (1 - v), 178 + 40 * (1 - v)];
  }
  // Porte-outil (gris foncé), fraise jaune à hélice
  if (v > .14 && v < .3 && Math.abs(u - .5) < .13 - (v - .14) * .25) return [70, 76, 86];
  if (v >= .3 && v < .62 && Math.abs(u - .5) < .07) {
    const h = ((u - .5) * 4 + v * 9) % 1;
    return h < .5 ? [245, 196, 40] : [198, 150, 22];
  }
  // Copeaux
  const cop = [[.27, .56], [.74, .52], [.7, .6], [.3, .5]];
  for (const [x, y] of cop) if ((u - x) ** 2 + (v - y) ** 2 < .00045) return [230, 180, 60];
  return fond;
}

export function png(n) {
  const S = 3, lignes = [];
  for (let y = 0; y < n; y++) {
    const l = Buffer.alloc(1 + n * 4);
    for (let x = 0; x < n; x++) {
      let r = 0, g = 0, b = 0;
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const c = teinte((x + (i + .5) / S) / n, (y + (j + .5) / S) / n); r += c[0]; g += c[1]; b += c[2]; }
      l.set([r / S / S, g / S / S, b / S / S, 255].map(Math.round), 1 + x * 4);
    }
    lignes.push(l);
  }
  const ent = Buffer.alloc(13);
  ent.writeUInt32BE(n, 0); ent.writeUInt32BE(n, 4); ent[8] = 8; ent[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ent), bloc('IDAT', zlib.deflateSync(Buffer.concat(lignes), { level: 9 })), bloc('IEND', Buffer.alloc(0))]);
}
