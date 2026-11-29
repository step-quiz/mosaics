/**
 * ============================================================================
 * PROJECTE: mosaics (Step Quiz, vanilla JS)
 * FITXER: js/motor/escher.js
 * ROL: «Omple el pla», part 2: la peça d'Escher. Es parteix d'un quadrat; es
 *      deformen dos costats (els «lliures») movent-ne els punts, i els altres
 *      dos canvien sols, perquè són la còpia dels lliures amb un moviment:
 *        · translacio: el costat esquerre es copia a la dreta i el de sota, a
 *          dalt (tot el mosaic, només amb translacions);
 *        · gir: l'esquerre es copia a sota girant 90° al voltant de (0, 0) i
 *          el de dalt, a la dreta girant 90° al voltant de (1, 1) (al voltant
 *          de cada cantonada, quatre peces giren);
 *        · lliscament: l'esquerre es copia a la dreta amb un lliscament
 *          (x, y) → (x + 1, 1 − y), i el de sota, a dalt (les columnes
 *          s'alternen, capgirades).
 *      Si la vora de la peça no es creua amb ella mateixa, les còpies omplen
 *      el pla sense forats ni solapaments (els tests ho comproven).
 * ARQUITECTURA: Pur, sense DOM. Coordenades matemàtiques (y cap amunt).
 *      lliures: { A: [p1, p2, p3], B: [p1, p2, p3] }, els punts de dins dels
 *      dos costats lliures (de l'inici al final del costat).
 *   costats(mode) → els dos costats lliures: { A: { de, a }, B: { de, a } }
 *   inicials(mode) → els punts en recta (la peça és el quadrat)
 *   vora(mode, lliures) → el polígon de la peça, en sentit antihorari
 *   simple(pol) → la vora no es creua ni es toca amb ella mateixa
 *   copies(mode, finestra) → [{ g, classe }]: les isometries que porten la
 *      peça a cada lloc del mosaic que toca la finestra, i un color (0–3).
 * DEPENDÈNCIES: Isometries (js/motor/isometries.js)
 * ============================================================================
 */
(function (arrel, fabrica) {
    'use strict';
    var I = typeof module === 'object' && module.exports ? require('./isometries.js') : arrel.Isometries;
    var api = fabrica(I);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else arrel.Escher = api;
})(typeof self !== 'undefined' ? self : this, function (I) {
    'use strict';

    var MODES = ['translacio', 'gir', 'lliscament'];
    var K = 3; // punts que es poden moure a cada costat lliure

    var COSTATS = {
        translacio: { A: { de: [0, 0], a: [0, 1] }, B: { de: [0, 0], a: [1, 0] } },
        gir: { A: { de: [0, 0], a: [0, 1] }, B: { de: [0, 1], a: [1, 1] } },
        lliscament: { A: { de: [0, 0], a: [0, 1] }, B: { de: [0, 0], a: [1, 0] } },
    };
    // La isometria que porta cada costat lliure al seu company
    var PARELLA = {
        translacio: { A: I.translacio(1, 0), B: I.translacio(0, 1) },
        gir: { A: I.gir(0, 0, -Math.PI / 2), B: I.gir(1, 1, Math.PI / 2) },
        lliscament: { A: I.crea(1, 0, 0, -1, 1, 1), B: I.translacio(0, 1) },
    };

    function costats(mode) {
        return COSTATS[mode];
    }
    function inicials(mode) {
        var c = COSTATS[mode],
            out = {};
        ['A', 'B'].forEach(function (k) {
            out[k] = [];
            for (var i = 1; i <= K; i++) {
                var t = i / (K + 1);
                out[k].push([c[k].de[0] + t * (c[k].a[0] - c[k].de[0]), c[k].de[1] + t * (c[k].a[1] - c[k].de[1])]);
            }
        });
        return out;
    }

    var ap = function (g, p) {
        var q = I.aplica(g, { x: p[0], y: p[1] });
        return [q.x, q.y];
    };
    /** Els punts d'un costat lliure, de l'inici al final (cantonades incloses). */
    function costat(mode, k, lliures) {
        var c = COSTATS[mode][k];
        return [c.de].concat(lliures[k], [c.a]);
    }
    function company(mode, k, lliures) {
        var g = PARELLA[mode][k];
        return costat(mode, k, lliures).map(function (p) {
            return ap(g, p);
        });
    }
    var sensePrimer = function (l) {
        return l.slice(1);
    };
    var revers = function (l) {
        return l.slice().reverse();
    };

    /** El polígon de la peça (sentit antihorari, sense repetir les cantonades). */
    function vora(mode, lliures) {
        var A = costat(mode, 'A', lliures),
            B = costat(mode, 'B', lliures),
            A2 = company(mode, 'A', lliures),
            B2 = company(mode, 'B', lliures);
        var trams;
        if (mode === 'translacio') trams = [B, A2, revers(B2), revers(A)];
        else if (mode === 'gir') trams = [A2, B2, revers(B), revers(A)];
        else trams = [B, revers(A2), revers(B2), revers(A)];
        var out = trams[0].slice();
        for (var i = 1; i < trams.length; i++) out = out.concat(sensePrimer(trams[i]));
        out.pop(); // l'últim punt és el primer
        return out;
    }

    // ── La vora no es creua ────────────────────────────────────────────────
    var creu = function (o, a, b) {
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    };
    function esTallen(p, q, r, s) {
        var d1 = creu(r, s, p),
            d2 = creu(r, s, q),
            d3 = creu(p, q, r),
            d4 = creu(p, q, s);
        var e = 1e-12;
        if (((d1 > e && d2 < -e) || (d1 < -e && d2 > e)) && ((d3 > e && d4 < -e) || (d3 < -e && d4 > e))) return true;
        var sobre = function (a, b, c, d) {
            return (
                Math.abs(d) <= e &&
                Math.min(a[0], b[0]) - e <= c[0] &&
                c[0] <= Math.max(a[0], b[0]) + e &&
                Math.min(a[1], b[1]) - e <= c[1] &&
                c[1] <= Math.max(a[1], b[1]) + e
            );
        };
        return sobre(r, s, p, d1) || sobre(r, s, q, d2) || sobre(p, q, r, d3) || sobre(p, q, s, d4);
    }
    function simple(pol) {
        var n = pol.length;
        for (var i = 0; i < n; i++)
            for (var j = i + 1; j < n; j++) {
                if (j === i + 1 || (i === 0 && j === n - 1)) continue; // costats veïns
                if (esTallen(pol[i], pol[(i + 1) % n], pol[j], pol[(j + 1) % n])) return false;
            }
        // sentit antihorari (si es capgira, la peça s'ha girat del revés)
        var a = 0;
        for (var k = 0; k < n; k++) a += pol[k][0] * pol[(k + 1) % n][1] - pol[(k + 1) % n][0] * pol[k][1];
        return a > 0;
    }

    // ── Les còpies ──────────────────────────────────────────────────────────
    /** Les isometries de les còpies que poden tocar la finestra { x0, y0, x1, y1 }, amb un color. */
    function copies(mode, f) {
        var out = [],
            m = 2; // marge: la peça deformada pot sortir del quadrat
        var dins = function (cx, cy) {
            return cx > f.x0 - m && cx < f.x1 + m && cy > f.y0 - m && cy < f.y1 + m;
        };
        var i, j, g;
        if (mode === 'translacio') {
            for (i = Math.floor(f.x0) - m; i <= Math.ceil(f.x1) + m; i++)
                for (j = Math.floor(f.y0) - m; j <= Math.ceil(f.y1) + m; j++)
                    if (dins(i + 0.5, j + 0.5)) out.push({ g: I.translacio(i, j), classe: (((i + j) % 2) + 2) % 2 });
        } else if (mode === 'gir') {
            for (i = Math.floor(f.x0 / 2) - 2; i <= Math.ceil(f.x1 / 2) + 2; i++)
                for (j = Math.floor(f.y0 / 2) - 2; j <= Math.ceil(f.y1 / 2) + 2; j++)
                    for (var k = 0; k < 4; k++) {
                        g = I.composa(I.translacio(2 * i, 2 * j), I.gir(0, 0, (k * Math.PI) / 2));
                        var c = I.aplica(g, { x: 0.5, y: 0.5 });
                        if (dins(c.x, c.y)) out.push({ g: g, classe: k });
                    }
        } else {
            var lli = PARELLA.lliscament.A;
            for (i = Math.floor(f.x0) - m; i <= Math.ceil(f.x1) + m; i++) {
                // g^i: per a i parell, una translació; per a i senar, el lliscament i una translació
                var gi = i % 2 === 0 ? I.translacio(i, 0) : I.composa(I.translacio(i - 1, 0), lli);
                // a les columnes capgirades, la fila j va a y = −j: es recorren les dues bandes
                var jm = Math.ceil(Math.max(Math.abs(f.y0), Math.abs(f.y1))) + m;
                for (j = -jm; j <= jm; j++) {
                    g = I.composa(gi, I.translacio(0, j));
                    var c2 = I.aplica(g, { x: 0.5, y: 0.5 });
                    if (dins(c2.x, c2.y)) out.push({ g: g, classe: ((i % 2) + 2) % 2 ? 1 : 0 });
                }
            }
        }
        return out;
    }

    /** Un exemple per mode (per al botó «Un exemple»): una peça que ja no és un quadrat. */
    function exemple(mode) {
        var l = inicials(mode);
        if (mode === 'gir') {
            l.A = [
                [0.18, 0.2],
                [-0.12, 0.5],
                [0.12, 0.78],
            ];
            l.B = [
                [0.25, 1.2],
                [0.5, 0.9],
                [0.75, 1.18],
            ];
        } else {
            l.A = [
                [0.2, 0.22],
                [-0.15, 0.5],
                [0.12, 0.8],
            ];
            l.B = [
                [0.22, -0.18],
                [0.5, 0.15],
                [0.8, -0.12],
            ];
        }
        return l;
    }

    return {
        MODES: MODES,
        K: K,
        costats: costats,
        inicials: inicials,
        vora: vora,
        simple: simple,
        copies: copies,
        exemple: exemple,
        aplica: ap,
    };
});
