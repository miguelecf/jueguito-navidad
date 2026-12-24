/*
 * Jueguito Navidad — arte pixelado en ASCII.
 * Cada letra es un píxel; los colores viven en PALETTE.
 * Se dibuja en <canvas> con renderSprite() (ver app.js).
 */
(function () {
  const PALETTE = {
    k: '#20142b', // contorno
    w: '#fff8ec', // blanco
    c: '#f2dfb8', // crema / cuerda
    y: '#ffcc33', // dorado / amarillo
    e: '#ffe08a', // amarillo claro
    o: '#ef8b2c', // naranja
    r: '#d62839', // rojo
    R: '#8f1d2c', // rojo oscuro
    b: '#1f3a93', // azul
    l: '#74acdf', // celeste
    L: '#c9e4f8', // celeste claro
    g: '#2f9e63', // verde
    G: '#17624a', // verde oscuro
    t: '#2bb3a3', // turquesa
    s: '#cbd5e1', // plateado
    S: '#8494ab', // gris
    d: '#8a5a2b', // marrón
    D: '#4d2e16', // marrón oscuro
    p: '#ff9eb0', // rosa
  };

  const SPRITES = {
    /* Pelícano cumanés: la mascota del jueguito */
    pelicano: [
      '................',
      '.....kkkk.......',
      '...kkwwwwkk.....',
      '..kwwwwwwwwk....',
      '..kwkwwwwwwk....',
      '..kwkwwwwwwk....',
      '..kwwwwwwwkkk...',
      '..kwwwwwwkyyyk..',
      '.kwwwwwwwkyyyyk.',
      '.kwwwwwwwkyyyyyk',
      '.kwwwwwwwkyyyyok',
      '.kwwwwwwwkkyyokk',
      '.kwwwwwwwwkkkk..',
      '..kwwwwwwwk.....',
      '..kwwkkwwk......',
      '..kyy..kyy......',
    ],

    /* Hallaca envuelta en hoja de plátano */
    hallaca: [
      '................',
      '......kkkk......',
      '....kkccccck....',
      '..kkggcgggggkk..',
      '.kgggcggggggcggk',
      '.kgggcggggggcggk',
      '.kgGgcGgggggcGgk',
      '.kgggcggggggcggk',
      '.kgggcggggggcggk',
      '.kgggcggggggcggk',
      '..kkkgggggggkk..',
      '....kkkkkkkk....',
    ],

    /* Arenque: el premio de los que adivinan */
    arenque: [
      '................',
      '...kkkkkkk......',
      '..kLllllllkk..k.',
      '.klllkllllllkkLk',
      '.klllklllllssllk',
      '.klllllllllssllk',
      '..kllllllllkk..k',
      '...kkkkkkk......',
      '................',
    ],

    /* Pato: pa'l que se pasa de pato */
    pato: [
      '................',
      '.......kkkk.....',
      '......kyyyyk....',
      '.....kykkyyyk...',
      '.....kykkyyyk...',
      '.....kyyyyyook..',
      '.....kyyyyookk..',
      '...kkyyyyyyyk...',
      '..kyyyyyyyyyyk..',
      '.kyyyyyyyyyyyyk.',
      '.kyyyyyyyyyyyyk.',
      '..kyyyyyyyyyyk..',
      '...kkkkkkkkkk...',
      '................',
    ],

    /* Matecito argentino de yapa */
    mate: [
      '............',
      '.......ss...',
      '......s..s..',
      '.....s...s..',
      '....k....s..',
      '...kkkk..s..',
      '..kdddk..s..',
      '..kdgggkk...',
      '.kddggggddk.',
      '.kdggggdddk.',
      '.kddddddddk.',
      '.kDddddddDk.',
      '..kDDDDDDk..',
      '...kkkkkk...',
      '............',
    ],

    /* Reloj despertador pa' los 3 minutos */
    reloj: [
      '.kkk......kkk.',
      'kRRRk....kRRRk',
      '.kRRkkkkkkRRk.',
      '..kkwwwwwwkk..',
      '.kkwwwwwwwwkk.',
      '.kwwwwwwwwwwk.',
      '.kwwwwwkwwwwk.',
      '.kwwwwwkwwwwk.',
      '.kwwwwwkkwwwk.',
      '.kwwwwwwwkwwk.',
      '.kwwwwwwwkwwk.',
      '.kkwwwwwwwwkk.',
      '..kkkkkkkkkk..',
      '..kyyk..kyyk..',
    ],

    /* Turrón de coco margariteño */
    turron: [
      '................',
      '..kkkkkkkkkkkk..',
      '.kwwwwwwwwwwwwk.',
      '.kwswwwwswwwswk.',
      '.kwwwwswwwswwwk.',
      '.kwrwwwswwwgwwk.',
      '.kwwwwwwwwwwwwk.',
      '.kwswwwwswwwswk.',
      '.kwwwwswwwswwwk.',
      '..kkkkkkkkkkkk..',
      '................',
    ],

    /* Empanada de cazón (o de lo que sea) */
    empanada: [
      '................',
      '...k.k.k.k.k....',
      '..kyoyoyoyoyok..',
      '.kyyyyyyyyyyyyk.',
      '.kyyyyyyyyyyyyk.',
      '.koyyyyyyyyyyok.',
      '..koyyyyyyyyok..',
      '...kooooooook...',
      '....kkkkkkkk....',
      '................',
      '................',
    ],

    /* Estrellita / destello */
    estrella: [
      '....y....',
      '....y....',
      '..y.y.y..',
      '...yyy...',
      '.yyykyyy.',
      '...yyy...',
      '..y.y.y..',
      '....y....',
      '....y....',
    ],

    /* Regalito de navidad */
    regalo: [
      '....kkkk....',
      '..kkrrrrkk..',
      '.krrrryrrrk.',
      'kkkkkkkkkkkk',
      '.kyrrrryrrk.',
      '.krrrryrrrk.',
      '.krrrryrrrk.',
      '.krrrryrrrk.',
      '.krrrryrrrk.',
      '.kkkkkkkkkk.',
      '............',
      '............',
    ],

    /* Chivo margariteño: la mascota isleña */
    chivo: [
      '.........k...k..',
      '........ksk.ksk.',
      '.........kwwwk..',
      '......kpkkwkwwk.',
      '..kkkkkkkkwwwwk.',
      '.kwwwwwwwwwwwwk.',
      'kwwwwwwwwwwwwk..',
      '.kwwwwwwwwwwk...',
      '..kwwwwwwwwk....',
      '..kwwwwwwwwk....',
      '..kkwwwwwwkk....',
      '...kwk..kwk.....',
      '...kwk..kwk.....',
      '...kwk..kwk.....',
      '...kkk..kkk.....',
    ],

    /* Palmera con luces de navidad */
    palmera: [
      '.....Ggg.gGgG.......',
      '...GggggggggggGg....',
      '..gGggrGgyyGrrggGg..',
      '..gGgggggggggggggG..',
      '.gGgygggggGrggggggg.',
      '.ggGgggyggggggrgggg.',
      '..gGggggggggggggGG..',
      '...GggGgggggggGGg...',
      '.....GGgggggGG......',
      '.......kddDk........',
      '.......kDdDk........',
      '.......kddDk........',
      '.......kDdDk........',
      '.......kddDk........',
      '.......kDdDk........',
      '.......kddDk........',
      '.......kDdDk........',
      '.......kddDk........',
      '.......kDdDk........',
      '.......kddDk........',
      '.......kDdDk........',
      '......kkDDdkk.......',
    ],
  };

  globalThis.JUEGUITO_ART = { PALETTE, SPRITES };
})();
