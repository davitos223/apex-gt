// Circuit catalogue. Both circuits are built from straights and arcs (see layout.js): headings in
// degrees, positive = right, two `solve` straights close the loop. z keys the elevation at a segment's end.
// Circuits with `points` are traced from real outlines (outlines.js); `elev` keys height by fraction of the lap.
import * as O from './outlines.js'

export const TRACKS = [
  {
    id: 'glenmore',
    name: 'Glenmore Park',
    blurb: 'Parkland circuit · 2.36 km · a hilltop hairpin, a long downhill left and a tight chicane',
    edges: {  // fictional English parkland: narrow grass verges, gravel at the slow corners, walls close
      kerb: 1.3, straight: 'grass 13', slow: 'grass 9 gravel 24', medium: 'grass 10 gravel 20', fast: 'grass 17',
      turns: {
        1: {out: 'grass 9 gravel 26'},
        4: {out: 'gravel 28', in: 'grass 12'},                    // Boathouse hairpin
        8: {out: 'asphalt 12 grass 16', kerb: 'both', span: 90},   // the Chase chicane
        9: {out: 'asphalt 13 grass 18'},
      }},
    spawnBack: 330,
    segments: [
      {name: 'Start straight', len: 380, z: 0},
      {name: 'Mill Bend', arc: 90, r: 35, z: -3},
      {name: 'The Dip', len: 290, z: -9},
      {name: "Keeper's", arc: -30, r: 120, z: -6},
      {name: 'Larches', arc: 120, r: 70, z: 2},
      {name: 'East straight', len: 260, z: 6},
      {name: 'Boathouse', arc: 150, r: 22, z: 7},
      {name: 'Infield run', len: 160, z: 5},
      {name: 'Spinney', arc: -140, r: 45, z: 1},
      {name: 'Spinney straight', solve: true, z: -2},
      {name: 'Orchard', arc: -55, r: 60, z: 0},
      {name: 'Orchard exit', arc: 50, r: 55, z: 3},
      {name: 'Hollow', arc: 85, r: 45, z: -2},
      {name: 'Back straight', solve: true, z: -1},
      {name: 'Chase', arc: -35, r: 24},
      {name: 'Chase exit', arc: 35, r: 24, z: 0},
      {name: 'Lodge', arc: 90, r: 50, z: 0},
      {name: 'Finish straight', len: 140, z: 0},
    ],
    corners: [
      {n: 1, seg: 'Mill Bend', name: 'Mill Bend', after: 'downhill right'},
      {n: 2, seg: "Keeper's", name: "Keeper's", after: 'flat-out kink out of the dip'},
      {n: 3, seg: 'Larches', name: 'Larches', after: 'long uphill right'},
      {n: 4, seg: 'Boathouse', name: 'Boathouse', after: 'hairpin at the top'},
      {n: 5, seg: 'Spinney', name: 'Spinney', after: 'long downhill left'},
      {n: 6, seg: 'Orchard', name: 'Orchard', after: 'left-right over a rise'},
      {n: 7, seg: 'Hollow', name: 'Hollow', after: 'dropping right'},
      {n: 8, seg: 'Chase', name: 'The Chase', after: 'chicane'},
      {n: 9, seg: 'Lodge', name: 'Lodge', after: 'onto the straight'},
    ],
  },
  {
    id: 'ridgeway',
    name: 'Ridgeway Ring',
    blurb: 'Ardennes-style circuit · 3.63 km · La Source, Eau Rouge, Pouhon, Blanchimont and the Bus Stop',
    edges: {  // after Spa: tarmac run-off with the 2022 gravel restored at Raidillon, Combes, Pouhon and Stavelot
      kerb: 1.6, straight: 'grass 15', slow: 'asphalt 16 gravel 28', medium: 'asphalt 20', fast: 'asphalt 14 grass 22',
      turns: {
        1: {out: 'asphalt 26', in: 'asphalt 12'},                 // La Source
        2: {out: 'asphalt 16 gravel 34', kerb: 'in', span: 140},  // Eau Rouge / Raidillon
        3: {out: 'asphalt 14 gravel 32', kerb: 'both', span: 90}, // Les Combes
        4: {out: 'asphalt 24'},                                   // Malmedy
        5: {out: 'asphalt 26'},                                   // Rivage
        6: {out: 'grass 12 gravel 36', span: 90},                 // Pouhon
        7: {out: 'gravel 26', span: 80},                          // Fagnes
        8: {out: 'asphalt 12 gravel 30'},                         // Stavelot
        9: {out: 'asphalt 20 gravel 32'},                         // Blanchimont
        10: {out: 'asphalt 22', in: 'asphalt 12', kerb: 'both', span: 80}, // Bus Stop
      }},
    spawnBack: 420,
    props: 'ridgeway-props.glb',
    segments: [
      {name: 'Pit straight', len: 546, z: -3},
      {name: 'La Source', arc: 160, r: 19, z: -2},
      {name: 'La Source exit', len: 78, z: -1},
      {name: 'Descent', len: 286, z: -13},
      {name: 'Eau Rouge', arc: -40, r: 60, z: -15},
      {name: 'Raidillon', arc: 55, r: 72, z: 0},
      {name: 'Raidillon crest', arc: -30, r: 156, z: 7},
      {name: 'Kemmel straight', len: 728, z: 19},
      {name: 'Les Combes', arc: 70, r: 30, z: 21},
      {name: 'Combes exit', arc: -50, r: 34, z: 19},
      {name: 'Malmedy', arc: 40, r: 124, z: 13},
      {name: 'Rivage', arc: 135, r: 24, z: 6},
      {name: 'Rivage run', len: 169, z: 3},
      {name: 'Turn 9', arc: -25, r: 78, z: 1},
      {name: 'Pouhon', arc: -110, r: 98, z: -6},
      {name: 'Fagnes straight', solve: true, z: -9},
      {name: 'Fagnes', arc: 40, r: 65},
      {name: 'Campus', arc: -35, r: 58, z: -11},
      {name: 'Stavelot', arc: 60, r: 78, z: -14},
      {name: 'Paul Frere', arc: 90, r: 117, z: -13},
      {name: 'Blanchimont straight', solve: true, z: -8},
      {name: 'Blanchimont', arc: -30, r: 286, z: -3},
      {name: 'Bus stop straight', len: 78, z: 0},
      {name: 'Bus stop approach', arc: 20, r: 195, z: 1},
      {name: 'Bus stop', arc: 70, r: 20, z: 1},
      {name: 'Bus stop exit', arc: -60, r: 22, z: 2},
      {name: 'Finish straight', len: 156, z: 2},
    ],
    corners: [
      {n: 1, seg: 'La Source', name: 'La Source', after: 'Spa · hairpin in a dip'},
      {n: 2, seg: 'Raidillon', name: 'Eau Rouge', after: 'Spa · compression, steep climb'},
      {n: 3, seg: 'Les Combes', name: 'Les Combes', after: 'Spa · chicane at the summit'},
      {n: 4, seg: 'Malmedy', name: 'Malmedy', after: 'Spa · fast right, downhill'},
      {n: 5, seg: 'Rivage', name: 'Rivage', after: 'Spa · downhill hairpin'},
      {n: 6, seg: 'Pouhon', name: 'Pouhon', after: 'Spa · double-apex left'},
      {n: 7, seg: 'Fagnes', name: 'Fagnes', after: 'Spa · right-left'},
      {n: 8, seg: 'Stavelot', name: 'Stavelot', after: 'Spa · double right, low point'},
      {n: 9, seg: 'Blanchimont', name: 'Blanchimont', after: 'Spa · flat-out left'},
      {n: 10, seg: 'Bus stop', name: 'Bus Stop', after: 'Spa · right-left chicane'},
    ],
  },
  {
    id: 'koyama',
    name: 'Koyama Speedway',
    blurb: 'After Fuji · 1.1 km straight into a hairpin, 100R, 300R and a twisty uphill last sector',
    theme: 'volcano',
    edges: {  // after Fuji: wide open tarmac run-off with gravel beyond at the heavy stops
      kerb: 1.6, straight: 'grass 18', slow: 'asphalt 20 gravel 34', medium: 'asphalt 24', fast: 'asphalt 16 grass 26',
      turns: {
        1: {out: 'asphalt 30 gravel 54', in: 'asphalt 14'},       // TGR Corner, huge run-off
        2: {out: 'asphalt 24'},                                   // Koka
        3: {out: 'asphalt 18 gravel 32'},                         // 100R
        4: {out: 'gravel 30', in: 'grass 13'},                    // Advan hairpin
        5: {out: 'grass 24'},                                     // 300R
        6: {out: 'asphalt 26', in: 'asphalt 12', kerb: 'both', span: 80}, // Dunlop chicane
        7: {out: 'asphalt 20', span: 150},                        // 13-15
        8: {out: 'asphalt 22'},                                   // Netz
        9: {out: 'asphalt 24'},                                   // Panasonic
      }},
    segments: [
      {name: 'Main straight', len: 1100, z: -8},
      {name: 'TGR corner', arc: 155, r: 31, z: -9},
      {name: 'Koka', arc: -52, r: 78, z: -12},
      {name: '100R', arc: 118, r: 111, z: -16},
      {name: '100R exit', len: 90, z: -17},
      {name: 'Advan hairpin', arc: -146, r: 28, z: -18},
      {name: 'Advan straight', len: 199, z: -21},
      {name: '300R', arc: 102, r: 290, z: -24},
      {name: 'Dunlop straight', solve: true, z: -26},
      {name: 'Dunlop', arc: 82, r: 25, z: -26},
      {name: 'Dunlop exit', arc: -41, r: 20, z: -25},
      {name: 'Turn 13', arc: -70, r: 44, z: -20},
      {name: 'Turn 13 exit', len: 82, z: -17},
      {name: 'Turn 14', arc: 92, r: 26, z: -14},
      {name: 'Turn 15', arc: -55, r: 34, z: -10},
      {name: 'Netz', arc: 90, r: 35, z: -6},
      {name: 'Netz straight', solve: true, z: -3},
      {name: 'Panasonic', arc: 85, r: 31, z: -1},
      {name: 'Finish straight', len: 240, z: 0},
    ],
    corners: [
      {n: 1, seg: 'TGR corner', name: 'TGR Corner', after: 'Fuji · hairpin after the long straight'},
      {n: 2, seg: 'Koka', name: 'Koka', after: 'Fuji · downhill left'},
      {n: 3, seg: '100R', name: '100R', after: 'Fuji · long right'},
      {n: 4, seg: 'Advan hairpin', name: 'Advan', after: 'Fuji · left hairpin'},
      {n: 5, seg: '300R', name: '300R', after: 'Fuji · flat-out right'},
      {n: 6, seg: 'Dunlop', name: 'Dunlop', after: 'Fuji · chicane, low point'},
      {n: 7, seg: 'Turn 14', name: 'Turns 13–15', after: 'Fuji · uphill twists'},
      {n: 8, seg: 'Netz', name: 'Netz', after: 'Fuji · right'},
      {n: 9, seg: 'Panasonic', name: 'Panasonic', after: 'Fuji · last corner'},
    ],
  },
  {
    id: 'lespins',
    name: 'Les Pins Endurance',
    blurb: 'After Le Mans · Dunlop, Tertre Rouge, the Mulsanne chicanes, Arnage and the Porsche Curves',
    theme: 'forest',
    edges: {  // after Le Mans: a public road for most of the lap, armco close in, big run-off only where they stop
      kerb: 1.4, straight: 'grass 12', slow: 'asphalt 24', medium: 'grass 10 gravel 22', fast: 'grass 14',
      turns: {
        1: {out: 'asphalt 14 gravel 30', kerb: 'both', span: 90}, // Dunlop chicane
        2: {out: 'gravel 26', span: 120},                         // Esses
        3: {out: 'asphalt 12 gravel 28'},                         // Tertre Rouge
        4: {out: 'asphalt 26', kerb: 'both', span: 90},           // Mulsanne chicanes
        5: {out: 'asphalt 14 gravel 34'},                         // Mulsanne corner
        6: {out: 'gravel 34'},                                    // Indianapolis
        7: {out: 'asphalt 12 gravel 30'},                         // Arnage
        8: {out: 'asphalt 12 grass 14', span: 220},               // Porsche Curves: walls right there
        9: {out: 'asphalt 18', kerb: 'both', span: 110},          // Ford chicanes
      }},
    segments: [
      {name: 'Pit straight', len: 500, z: 0},
      {name: 'Dunlop curve', arc: 43, r: 150, z: 4},
      {name: 'Dunlop chicane', arc: 47, r: 26, z: 7},
      {name: 'Dunlop chicane exit', arc: -46, r: 23, z: 8},
      {name: 'Dunlop bridge', len: 185, z: 2},
      {name: 'Esses', arc: -45, r: 75, z: 0},
      {name: 'Esses exit', arc: 50, r: 75, z: -2},
      {name: 'Tertre Rouge', arc: 107, r: 41, z: -4},
      {name: 'Mulsanne 1', len: 922, z: -6},
      {name: 'Chicane 1', arc: 41, r: 29},
      {name: 'Chicane 1 middle', arc: -52, r: 31},
      {name: 'Chicane 1 exit', arc: 31, r: 20, z: -6},
      {name: 'Mulsanne 2', len: 1143, z: -8},
      {name: 'Chicane 2', arc: -26, r: 21},
      {name: 'Chicane 2 middle', arc: 57, r: 31},
      {name: 'Chicane 2 exit', arc: -38, r: 31, z: -8},
      {name: 'Mulsanne 3', solve: true, z: -6},
      {name: 'Mulsanne corner', arc: 106, r: 31, z: -6},
      {name: 'Indianapolis run', len: 923, z: -4},
      {name: 'Indianapolis kink', arc: -35, r: 127, z: -5},
      {name: 'Indianapolis', arc: 80, r: 38, z: -6},
      {name: 'Arnage run', len: 400, z: -6},
      {name: 'Arnage', arc: 72, r: 28, z: -5},
      {name: 'Porsche run', solve: true, z: -2},
      {name: 'Porsche Curves', arc: 53, r: 75, z: 0},
      {name: 'Porsche Curves 2', arc: -71, r: 87, z: 2},
      {name: 'Porsche Curves 3', arc: 34, r: 150, z: 2},
      {name: 'Corvette', arc: -65, r: 88, z: 2},
      {name: 'Maison Blanche', len: 402, z: 1},
      {name: 'Ford chicane', arc: 60, r: 28},
      {name: 'Ford chicane 2', arc: -47, r: 28},
      {name: 'Ford chicane 3', arc: -38, r: 28},
      {name: 'Ford chicane 4', arc: 42, r: 28, z: 0},
      {name: 'Finish straight', len: 227, z: 0},
    ],
    corners: [
      {n: 1, seg: 'Dunlop chicane', name: 'Dunlop', after: 'Le Mans · chicane under the bridge'},
      {n: 2, seg: 'Esses', name: 'Esses', after: 'Le Mans · downhill esses'},
      {n: 3, seg: 'Tertre Rouge', name: 'Tertre Rouge', after: 'Le Mans · onto the Mulsanne'},
      {n: 4, seg: 'Chicane 1 middle', name: 'Mulsanne chicanes', after: 'Le Mans · two chicanes'},
      {n: 5, seg: 'Mulsanne corner', name: 'Mulsanne', after: 'Le Mans · right after the straight'},
      {n: 6, seg: 'Indianapolis', name: 'Indianapolis', after: 'Le Mans · kink then tight right'},
      {n: 7, seg: 'Arnage', name: 'Arnage', after: 'Le Mans · slowest corner'},
      {n: 8, seg: 'Porsche Curves 2', name: 'Porsche Curves', after: 'Le Mans · fast esses'},
      {n: 9, seg: 'Ford chicane', name: 'Ford chicanes', after: 'Le Mans · onto the straight'},
    ],
  },
  {
    id: 'santerno',
    name: 'Autodromo del Santerno',
    blurb: 'Traced from Imola · anticlockwise · Tamburello, Tosa, the climb to Piratella, Acque Minerali, Variante Alta, Rivazza',
    theme: 'park',
    edges: {  // after Imola: old-school, gravel and grass, sausage kerbs in the chicanes
      apron: false, kerb: 1.3, straight: 'grass 13', slow: 'grass 9 gravel 26', medium: 'grass 9 gravel 24', fast: 'grass 16',
      turns: {
        1: {out: 'gravel 32', kerb: 'both', sausage: 'in', span: 90},   // Tamburello
        2: {out: 'gravel 28', kerb: 'both', sausage: 'in', span: 80},   // Villeneuve
        3: {out: 'asphalt 12 gravel 30'},                               // Tosa
        4: {out: 'gravel 26'},                                          // Piratella
        5: {out: 'gravel 30', span: 100},                               // Acque Minerali
        6: {out: 'gravel 24', kerb: 'both', sausage: 'both', span: 80}, // Variante Alta
        7: {out: 'asphalt 12 gravel 34', span: 120},                    // Rivazza
      }},
    points: O.imola,
    elev: [[0, 0], [.14, 0], [.28, 1], [.354, 2], [.42, 12], [.471, 18], [.53, 6], [.557, 0], [.59, 2], [.66, 14], [.687, 18], [.77, 10], [.842, 3], [.867, 0], [.95, 0]],
    corners: [
      {n: 1, at: 0.153, name: 'Tamburello', after: 'Imola · chicane'},
      {n: 2, at: 0.287, name: 'Villeneuve', after: 'Imola · chicane'},
      {n: 3, at: 0.354, name: 'Tosa', after: 'Imola · left hairpin, then the climb'},
      {n: 4, at: 0.471, name: 'Piratella', after: 'Imola · blind crest'},
      {n: 5, at: 0.557, name: 'Acque Minerali', after: 'Imola · down into the valley'},
      {n: 6, at: 0.687, name: 'Variante Alta', after: 'Imola · chicane at the top'},
      {n: 7, at: 0.842, name: 'Rivazza', after: 'Imola · downhill double left'},
    ],
  },
  {
    id: 'lagoa',
    name: 'Autódromo da Lagoa',
    blurb: 'Traced from Interlagos · anticlockwise · the Senna S, Descida do Lago, Ferradura, Mergulho and the climb to the line',
    theme: 'tropical',
    edges: {  // after Interlagos: asphalt run-off nearly everywhere, wide flat kerbs
      kerb: 1.8, straight: 'grass 14', slow: 'asphalt 24', medium: 'asphalt 22', fast: 'asphalt 16 grass 22',
      turns: {
        1: {out: 'asphalt 30', in: 'asphalt 14', kerb: 'both', span: 130}, // Senna S
        2: {out: 'asphalt 18 grass 22'},                          // Curva do Sol
        3: {out: 'asphalt 18 gravel 34'},                         // Descida do Lago
        4: {out: 'asphalt 26', span: 100},                        // Ferradura
        5: {out: 'asphalt 18 grass 22'},                          // Laranjinha
        6: {out: 'asphalt 22'},                                   // Pinheirinho
        7: {out: 'asphalt 24', in: 'asphalt 12'},                 // Bico de Pato
        8: {out: 'asphalt 20'},                                   // Mergulho
        9: {out: 'asphalt 24'},                                   // Junção
      }},
    points: O.interlagos,
    elev: [[0, 2], [.05, 4], [.075, 1], [.1, -5], [.13, -9], [.32, -20], [.36, -19], [.46, -13], [.535, -9], [.56, -9], [.633, -12], [.672, -18], [.747, -22], [.8, -14], [.88, -4], [.95, 1]],
    corners: [
      {n: 1, at: 0.072, name: 'Senna S', after: 'Interlagos · downhill left-right'},
      {n: 2, at: 0.126, name: 'Curva do Sol', after: 'Interlagos · long left'},
      {n: 3, at: 0.323, name: 'Descida do Lago', after: 'Interlagos · low point'},
      {n: 4, at: 0.462, name: 'Ferradura', after: 'Interlagos · double right'},
      {n: 5, at: 0.535, name: 'Laranjinha', after: 'Interlagos · right'},
      {n: 6, at: 0.561, name: 'Pinheirinho', after: 'Interlagos · tight left'},
      {n: 7, at: 0.633, name: 'Bico de Pato', after: 'Interlagos · hairpin'},
      {n: 8, at: 0.672, name: 'Mergulho', after: 'Interlagos · plunging left'},
      {n: 9, at: 0.747, name: 'Junção', after: 'Interlagos · onto the climb'},
    ],
  },
  {
    id: 'hillcountry',
    name: 'Hill Country Circuit',
    blurb: 'Traced from COTA · anticlockwise · the steep climb to Turn 1, fast esses, a 1 km back straight and a triple-apex right',
    theme: 'dry',
    edges: {  // after COTA: painted tarmac run-off everywhere, very wide kerbs
      kerb: 2.1, straight: 'grass 16', slow: 'tarmac 30', medium: 'tarmac 26', fast: 'tarmac 22',
      turns: {
        1: {out: 'tarmac 40', in: 'tarmac 18'},                   // Turn 1
        2: {out: 'tarmac 22', kerb: 'both', span: 220},           // Esses
        4: {out: 'tarmac 30', in: 'tarmac 14'},                   // Turn 11
        5: {out: 'tarmac 34'},                                    // Turn 12
        6: {out: 'tarmac 22', kerb: 'both', span: 150},           // Stadium
        7: {out: 'tarmac 22 gravel 32', span: 200},               // 16-18
        8: {out: 'tarmac 24'},                                    // Turn 20
      }},
    points: O.cota,
    elev: [[0, -2], [.03, 8], [.063, 28], [.09, 26], [.116, 18], [.19, 10], [.25, 6], [.3, 4], [.41, 0], [.63, -2], [.72, -2], [.82, 0], [.91, -2]],
    corners: [
      {n: 1, at: 0.063, name: 'Turn 1', after: 'COTA · steep uphill left hairpin'},
      {n: 2, at: 0.17, name: 'Esses', after: 'COTA · downhill esses'},
      {n: 3, at: 0.303, name: 'Turn 9', after: 'COTA · left'},
      {n: 4, at: 0.411, name: 'Turn 11', after: 'COTA · hairpin onto the back straight'},
      {n: 5, at: 0.629, name: 'Turn 12', after: 'COTA · heavy braking'},
      {n: 6, at: 0.698, name: 'Stadium', after: 'COTA · Turns 13–15'},
      {n: 7, at: 0.79, name: 'Turns 16–18', after: 'COTA · triple-apex right'},
      {n: 8, at: 0.914, name: 'Turn 20', after: 'COTA · last corner'},
    ],
  },
  {
    id: 'rimal',
    name: 'Al Rimal International',
    blurb: 'Traced from Bahrain · a long straight into the Turn 1 hairpin, fast esses, downhill Turn 10 and the flat-out Turn 12',
    theme: 'desert',
    edges: {  // after Bahrain: vast asphalt run-off, gravel only at the back of a few
      kerb: 1.8, straight: 'asphalt 16', slow: 'asphalt 32', medium: 'asphalt 26', fast: 'asphalt 22',
      turns: {
        1: {out: 'asphalt 40', in: 'asphalt 16'},                 // Turn 1
        2: {out: 'asphalt 28 gravel 42'},                         // Turn 4
        3: {out: 'asphalt 20', kerb: 'both', span: 180},          // 5-7 esses
        4: {out: 'asphalt 30', in: 'asphalt 14'},                 // Turn 8
        5: {out: 'asphalt 24 gravel 38'},                         // Turn 10
        6: {out: 'asphalt 22 gravel 30'},                         // Turn 12
        7: {out: 'asphalt 28'},                                   // Turn 13
        8: {out: 'asphalt 30'},                                   // Turn 14
      }},
    points: O.bahrain,
    elev: [[0, 0], [.105, -2], [.25, 4], [.32, 8], [.39, 10], [.476, 3], [.6, -1], [.679, -3], [.733, -2], [.88, 0]],
    corners: [
      {n: 1, at: 0.105, name: 'Turn 1', after: 'Bahrain · hairpin'},
      {n: 2, at: 0.251, name: 'Turn 4', after: 'Bahrain · right'},
      {n: 3, at: 0.318, name: 'Turns 5–7', after: 'Bahrain · fast esses'},
      {n: 4, at: 0.391, name: 'Turn 8', after: 'Bahrain · hairpin'},
      {n: 5, at: 0.476, name: 'Turn 10', after: 'Bahrain · downhill left'},
      {n: 6, at: 0.679, name: 'Turn 12', after: 'Bahrain · flat-out right'},
      {n: 7, at: 0.733, name: 'Turn 13', after: 'Bahrain · right'},
      {n: 8, at: 0.881, name: 'Turn 14', after: 'Bahrain · onto the straight'},
    ],
  },
  {
    id: 'pearlcoast',
    name: 'Pearl Coast Circuit',
    blurb: 'Traced from Lusail · a 1 km straight and flowing medium- and high-speed sweepers',
    theme: 'desert',
    edges: {  // after Lusail: built for bikes, so a strip of asphalt then deep gravel at almost every corner
      kerb: 2.1, straight: 'grass 18', slow: 'asphalt 12 gravel 36', medium: 'asphalt 11 gravel 34', fast: 'asphalt 10 gravel 30',
      turns: {
        1: {out: 'asphalt 14 gravel 42', in: 'grass 14'},         // Turn 1
        7: {out: 'asphalt 10 gravel 32', span: 220},              // 12-14 sweeper
        9: {out: 'asphalt 14 gravel 36'},                         // Turn 16
      }},
    points: O.lusail,
    elev: [[0, 0], [.1, 1], [.3, 3], [.45, 5], [.6, 3], [.75, 1], [.87, 0]],
    corners: [
      {n: 1, at: 0.093, name: 'Turn 1', after: 'Lusail · right after the straight'},
      {n: 2, at: 0.153, name: 'Turn 2', after: 'Lusail · left'},
      {n: 3, at: 0.297, name: 'Turns 4–5', after: 'Lusail · double right'},
      {n: 4, at: 0.353, name: 'Turn 6', after: 'Lusail · tight left'},
      {n: 5, at: 0.429, name: 'Turn 7', after: 'Lusail · long right'},
      {n: 6, at: 0.533, name: 'Turn 10', after: 'Lusail · hairpin'},
      {n: 7, at: 0.577, name: 'Turns 12–14', after: 'Lusail · flat-out sweeper'},
      {n: 8, at: 0.689, name: 'Turns 15–16', after: 'Lusail · rights'},
      {n: 9, at: 0.867, name: 'Turn 16', after: 'Lusail · onto the straight'},
    ],
  },
]