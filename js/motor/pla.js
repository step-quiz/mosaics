/**
 * ============================================================================
 * PROJECTE: mosaics (Step Quiz, vanilla JS)
 * FITXER: js/motor/pla.js
 * ROL: «Omple el pla», part 1: polígons regulars al voltant d'un vèrtex.
 *      Els reptes V1–V6, els polígons regulars, què passa al vèrtex (la suma
 *      dels angles, si se solapen, si tanca, en quin ordre hi ha els polígons)
 *      i els mosaics que en surten (regulars i semiregulars), per dibuixar-los.
 * ARQUITECTURA: Pur, sense DOM. Coordenades matemàtiques (y cap amunt).
 *      Un polígon és una llista de vèrtexs [x, y] en sentit antihorari.
 *   regular(n, V, theta): el polígon regular de n costats (de costat 1) que té
 *      un vèrtex a V i el primer costat en la direcció theta (radians).
 *   vertex(pols, V): { alV, soltes, solapen, suma (graus), tanca, config }
 *      alV: polígons amb un vèrtex a V; soltes: els que no; solapen: si dos
 *      angles (sectors) a V s'encavalquen (per a polígons convexos que
 *      comparteixen V, és el mateix que solapar-se); config: el nombre de
 *      costats de cada polígon, en ordre antihorari al voltant de V.
 *   mateixaConfig(a, b): iguals llevat de començar per un altre o de girar
 *      el sentit (3.6.3.6 = 6.3.6.3).
 *   mosaic(id, finestra): els polígons del mosaic que toquen la finestra
 *      { x0, y0, x1, y1 } (amb el tipus n de cada polígon).
 * DEPENDÈNCIES: cap
 * ============================================================================
 */
(function (arrel, fabrica) {
    'use strict';
    var api = fabrica();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else arrel.Pla = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var EPS = 1e-6;
    var H = Math.sqrt(3) / 2;
    var W8 = 1 + Math.SQRT2; // amplada de l'octàgon regular de costat 1

    /** Angle interior d'un polígon regular de n costats, en graus. */
    var angleInterior = function (n) {
        return ((n - 2) * 180) / n;
    };

    function regular(n, V, theta) {
        var out = [[V[0], V[1]]],
            x = V[0],
            y = V[1];
        for (var k = 0; k < n - 1; k++) {
            var a = theta + (2 * Math.PI * k) / n;
            x += Math.cos(a);
            y += Math.sin(a);
            out.push([x, y]);
        }
        return out;
    }

    var norm = function (a) {
        a = a % (2 * Math.PI);
        return a < 0 ? a + 2 * Math.PI : a;
    };

    /** El sector del polígon al vèrtex V: { inici, amplada } (radians), o null si V no n'és vèrtex. */
    function sector(pol, V) {
        var n = pol.length;
        for (var i = 0; i < n; i++) {
            if (Math.abs(pol[i][0] - V[0]) > EPS || Math.abs(pol[i][1] - V[1]) > EPS) continue;
            var a = pol[(i + 1) % n],
                b = pol[(i - 1 + n) % n];
            var ua = Math.atan2(a[1] - V[1], a[0] - V[0]),
                ub = Math.atan2(b[1] - V[1], b[0] - V[0]);
            return { inici: norm(ua), amplada: norm(ub - ua) };
        }
        return null;
    }

    function vertex(pols, V) {
        var al = [],
            soltes = 0;
        pols.forEach(function (p) {
            var s = sector(p, V);
            if (s) al.push({ s: s, n: p.length });
            else soltes++;
        });
        al.sort(function (p, q) {
            return p.s.inici - q.s.inici;
        });
        var solapen = false;
        for (var i = 0; i < al.length && !solapen; i++)
            for (var j = i + 1; j < al.length; j++) {
                // dos sectors s'encavalquen si l'inici d'un cau dins de l'altre (no a la vora)
                var a = al[i].s,
                    b = al[j].s;
                var ab = norm(b.inici - a.inici),
                    ba = norm(a.inici - b.inici);
                if (
                    (ab < a.amplada - EPS && ab > EPS) ||
                    (ba < b.amplada - EPS && ba > EPS) ||
                    Math.min(ab, ba) < EPS
                ) {
                    solapen = true;
                    break;
                }
            }
        var suma = al.reduce(function (s, p) {
            return s + (p.s.amplada * 180) / Math.PI;
        }, 0);
        return {
            alV: al.length,
            soltes: soltes,
            solapen: solapen,
            suma: Math.round(suma * 1e6) / 1e6,
            tanca: !solapen && soltes === 0 && al.length > 0 && Math.abs(suma - 360) < 1e-4,
            config: al.map(function (p) {
                return p.n;
            }),
        };
    }

    /** La forma canònica d'una configuració cíclica (girant i en tots dos sentits). */
    function canonica(c) {
        var millor = null;
        [c, c.slice().reverse()].forEach(function (d) {
            for (var k = 0; k < d.length; k++) {
                var r = d.slice(k).concat(d.slice(0, k)).join('.');
                if (millor === null || r < millor) millor = r;
            }
        });
        return millor || '';
    }
    function mateixaConfig(a, b) {
        return a.length === b.length && canonica(a) === canonica(b);
    }

    // ── Els reptes ──────────────────────────────────────────────────────────
    // paleta: els polígons que es poden posar; accepta: les configuracions bones;
    // impossible: el repte és descobrir que no es pot; mosaic: el que es dibuixa en acabar;
    // altres: configuracions que tanquen el vèrtex però que no són les que es demanen.
    var REPTES = {
        V1: { paleta: [3], accepta: [[3, 3, 3, 3, 3, 3]], mosaic: '3.3.3.3.3.3' },
        V2: { paleta: [4], accepta: [[4, 4, 4, 4]], mosaic: '4.4.4.4' },
        V3: { paleta: [6], accepta: [[6, 6, 6]], mosaic: '6.6.6' },
        V4: { paleta: [5], impossible: true },
        V5: { paleta: [4, 8], accepta: [[4, 8, 8]], mosaic: '4.8.8', altres: { '4.4.4.4': 'nomesQuadrats' } },
        V6: {
            paleta: [3, 6],
            accepta: [[3, 6, 3, 6]],
            mosaic: '3.6.3.6',
            altres: {
                '3.3.3.3.3.3': 'nomesTriangles',
                '6.6.6': 'nomesHexagons',
                '3.3.3.3.6': 'xato',
                '3.3.6.6': 'noEsRepeteix',
            },
        },
    };
    var IDS = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'];

    /**
     * Com va el repte: 'fet' (tanca amb una configuració bona), un motiu de
     * 'altres', 'forat' (encara no tanca), 'solapen', 'soltes', 'paleta'
     * (s'hi ha posat un polígon que no toca) o 'buit'.
     */
    function avalua(id, pols, V) {
        var r = REPTES[id],
            e = vertex(pols, V);
        if (!pols.length) return { estat: 'buit', v: e };
        if (
            pols.some(function (p) {
                return r.paleta.indexOf(p.length) < 0;
            })
        )
            return { estat: 'paleta', v: e };
        if (e.soltes) return { estat: 'soltes', v: e };
        if (e.solapen) return { estat: 'solapen', v: e };
        if (!e.tanca) return { estat: e.suma > 360 + 1e-4 ? 'solapen' : 'forat', v: e };
        if (
            (r.accepta || []).some(function (c) {
                return mateixaConfig(c, e.config);
            })
        )
            return { estat: 'fet', v: e };
        var altre = (r.altres || {})[canonica(e.config)];
        return { estat: altre || 'noEsRepeteix', v: e };
    }

    // ── Els mosaics (de costat 1): una cel·la i dos vectors de translació ───
    var MOSAICS = {
        '3.3.3.3.3.3': {
            cella: [
                [
                    [0, 0],
                    [1, 0],
                    [0.5, H],
                ],
                [
                    [1, 0],
                    [1.5, H],
                    [0.5, H],
                ],
            ],
            v1: [1, 0],
            v2: [0.5, H],
        },
        '4.4.4.4': {
            cella: [
                [
                    [0, 0],
                    [1, 0],
                    [1, 1],
                    [0, 1],
                ],
            ],
            v1: [1, 0],
            v2: [0, 1],
        },
        '6.6.6': { cella: [regular(6, [0, 0], 0)], v1: [1.5, H], v2: [0, 2 * H] },
        '4.8.8': {
            cella: [
                [
                    [0.5, -W8 / 2],
                    [W8 / 2, -0.5],
                    [W8 / 2, 0.5],
                    [0.5, W8 / 2],
                    [-0.5, W8 / 2],
                    [-W8 / 2, 0.5],
                    [-W8 / 2, -0.5],
                    [-0.5, -W8 / 2],
                ],
                [
                    [W8 / 2, 0.5],
                    [W8 / 2 + Math.SQRT1_2, W8 / 2],
                    [W8 / 2, W8 / 2 + Math.SQRT1_2],
                    [W8 / 2 - Math.SQRT1_2, W8 / 2],
                ],
            ],
            v1: [W8, 0],
            v2: [0, W8],
        },
        '3.6.3.6': {
            cella: [
                [
                    [1, 0],
                    [0.5, H],
                    [-0.5, H],
                    [-1, 0],
                    [-0.5, -H],
                    [0.5, -H],
                ],
                [
                    [1, 0],
                    [1.5, H],
                    [0.5, H],
                ],
                [
                    [1, 0],
                    [0.5, -H],
                    [1.5, -H],
                ],
            ],
            v1: [2, 0],
            v2: [1, 2 * H],
        },
    };

    function caixa(pol) {
        var c = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
        pol.forEach(function (q) {
            c.x0 = Math.min(c.x0, q[0]);
            c.y0 = Math.min(c.y0, q[1]);
            c.x1 = Math.max(c.x1, q[0]);
            c.y1 = Math.max(c.y1, q[1]);
        });
        return c;
    }

    /** Els polígons del mosaic que toquen la finestra: [{ n, punts }]. */
    function mosaic(id, f) {
        var m = MOSAICS[id];
        if (!m) return [];
        var out = [];
        var R =
            Math.ceil(
                (Math.hypot(f.x1 - f.x0, f.y1 - f.y0) + 4) /
                    Math.min(Math.hypot(m.v1[0], m.v1[1]), Math.hypot(m.v2[0], m.v2[1]))
            ) + 2;
        var cx = (f.x0 + f.x1) / 2,
            cy = (f.y0 + f.y1) / 2;
        // el punt de la xarxa més proper al centre de la finestra (resolent la base v1, v2)
        var det = m.v1[0] * m.v2[1] - m.v1[1] * m.v2[0];
        var i0 = Math.round((cx * m.v2[1] - cy * m.v2[0]) / det),
            j0 = Math.round((m.v1[0] * cy - m.v1[1] * cx) / det);
        for (var i = i0 - R; i <= i0 + R; i++)
            for (var j = j0 - R; j <= j0 + R; j++) {
                var dx = i * m.v1[0] + j * m.v2[0],
                    dy = i * m.v1[1] + j * m.v2[1];
                m.cella.forEach(function (pol) {
                    var p = pol.map(function (q) {
                        return [q[0] + dx, q[1] + dy];
                    });
                    var c = caixa(p);
                    if (c.x1 < f.x0 || c.x0 > f.x1 || c.y1 < f.y0 || c.y0 > f.y1) return;
                    out.push({ n: pol.length, punts: p });
                });
            }
        return out;
    }

    return {
        REPTES: REPTES,
        IDS: IDS,
        MOSAICS: MOSAICS,
        angleInterior: angleInterior,
        regular: regular,
        sector: sector,
        vertex: vertex,
        canonica: canonica,
        mateixaConfig: mateixaConfig,
        avalua: avalua,
        mosaic: mosaic,
    };
});
