/**
 * ============================================================================
 * PROJECTE: step-quiz-commons (Step Quiz, vanilla JS)
 * FITXER: js/motor/peces.js   (a step-quiz-commons: fitxers/peces.js)
 *
 * FITXER COMÚ: ve de step-quiz/step-quiz-commons i se sobreescriu sol cada dia
 * (workflow «Fitxers comuns»). No l'editis al web: canvia'l a step-quiz-commons
 * (fitxers/peces.js) i passa'n els tests (tests/peces.test.js).
 *
 * ROL: Peces: el motor de les peces que l'alumne arrossega, gira i encaixa
 *      (polígons, tangram, poliòminos, regletes, fitxes d'àlgebra). Formes,
 *      transformacions, encaix a la xarxa i als vèrtexs de les altres peces,
 *      solapaments, cobertura d'una regió objectiu, estat canònic per comparar
 *      dues disposicions, serialització i historial (desfer / refer).
 * ARQUITECTURA: Pur, sense DOM (es prova amb Node). El dibuix i el ratolí són
 *      a fitxers/peces-svg.js. Script clàssic amb exportació dual
 *      (window.Peces o module.exports), perquè funcioni amb doble clic.
 *   Unitats: les de la xarxa (1 = un pas de la xarxa), y cap amunt (com el
 *      GeoMotor i el geoplà). Angles en graus, positius en sentit antihorari.
 *   Peça: { id, forma: [[x, y], …], x, y, gir, mirall, classe, fixa, nom }
 *      forma: polígon simple en coordenades locals (es desa en sentit
 *      antihorari). La peça es dibuixa així: es reflecteix (si mirall) i es
 *      gira (gir) al voltant del seu propi centre de masses, i es trasllada
 *      (x, y). Per tant, girar o reflectir una peça no la mou de lloc.
 *   Comparar disposicions: clau(peces) és el conjunt dels conjunts de vèrtexs
 *      (arrodonits): no depèn de l'ordre de les peces ni dels seus ids, i un
 *      quadrat girat 90° té la mateixa clau (com Polypad.isEqual).
 *   Validar un repte: compara(peces, objectiu) mostreja la regió (8 × 8
 *      mostres per unitat, desplaçades perquè no caiguin a les vores) i compta
 *      buits, peces fora de l'objectiu i solapaments. Exacte: tot a zero.
 * DEPENDÈNCIES: cap
 * ============================================================================
 */
(function (arrel, fabrica) {
    'use strict';
    var api = fabrica();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else arrel.Peces = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var VERSIO = 1;
    var EPS = 1e-9;
    var DECIMALS = 6; // precisió de la serialització i de les claus

    // ── Nombres i polígons ─────────────────────────────────────────────────
    function arrod(v, d) {
        var k = Math.pow(10, d === undefined ? DECIMALS : d);
        var r = Math.round(v * k) / k;
        return r === 0 ? 0 : r; // mai -0
    }
    function areaSignada(pol) {
        var s = 0;
        for (var i = 0, n = pol.length; i < n; i++) {
            var a = pol[i],
                b = pol[(i + 1) % n];
            s += a[0] * b[1] - b[0] * a[1];
        }
        return s / 2;
    }
    function area(pol) {
        return Math.abs(areaSignada(pol));
    }
    /** Centre de masses d'un polígon simple. */
    function centre(pol) {
        var A = areaSignada(pol),
            cx = 0,
            cy = 0;
        if (Math.abs(A) < EPS) {
            pol.forEach(function (p) {
                cx += p[0];
                cy += p[1];
            });
            return [cx / pol.length, cy / pol.length];
        }
        for (var i = 0, n = pol.length; i < n; i++) {
            var a = pol[i],
                b = pol[(i + 1) % n],
                f = a[0] * b[1] - b[0] * a[1];
            cx += (a[0] + b[0]) * f;
            cy += (a[1] + b[1]) * f;
        }
        return [cx / (6 * A), cy / (6 * A)];
    }
    /** Còpia en sentit antihorari i sense vèrtexs repetits ni alineats. */
    function normalitza(pol) {
        var p = pol.map(function (q) {
            return [Number(q[0]), Number(q[1])];
        });
        if (areaSignada(p) < 0) p.reverse();
        var canvi = true;
        while (canvi && p.length > 3) {
            canvi = false;
            for (var i = 0; i < p.length; i++) {
                var a = p[(i - 1 + p.length) % p.length],
                    b = p[i],
                    c = p[(i + 1) % p.length];
                var cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
                if (Math.abs(cr) < EPS) {
                    p.splice(i, 1);
                    canvi = true;
                    break;
                }
            }
        }
        return p;
    }
    function caixa(pol) {
        var c = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
        pol.forEach(function (q) {
            if (q[0] < c.x0) c.x0 = q[0];
            if (q[0] > c.x1) c.x1 = q[0];
            if (q[1] < c.y0) c.y0 = q[1];
            if (q[1] > c.y1) c.y1 = q[1];
        });
        return c;
    }
    /** Punt dins del polígon (regla parell-senar). A la vora: indefinit (no s'hi mostreja). */
    function dins(pol, x, y) {
        var r = false;
        for (var i = 0, j = pol.length - 1; i < pol.length; j = i++) {
            var a = pol[i],
                b = pol[j];
            if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
        }
        return r;
    }

    // ── Formes ─────────────────────────────────────────────────────────────
    function rectangle(a, b) {
        return [
            [0, 0],
            [a, 0],
            [a, b],
            [0, b],
        ];
    }
    /** Polígon regular de n costats de longitud c, amb un costat horitzontal a baix. */
    function poligonRegular(n, c) {
        c = c || 1;
        var R = c / (2 * Math.sin(Math.PI / n)),
            out = [];
        var a0 = -Math.PI / 2 - Math.PI / n;
        for (var k = 0; k < n; k++) {
            var a = a0 + (2 * Math.PI * k) / n;
            out.push([arrod(R * Math.cos(a), 12), arrod(R * Math.sin(a), 12)]);
        }
        var cx = caixa(out);
        return out.map(function (q) {
            return [arrod(q[0] - cx.x0, 12), arrod(q[1] - cx.y0, 12)];
        });
    }
    /**
     * Contorn d'un poliòmino: cel·les [[c, f], …] (columna, fila; la (0, 0) a
     * baix a l'esquerra). Han d'estar connectades pels costats i no fer forats.
     */
    function poliomino(cel) {
        var arestes = {},
            clauA = function (a, b) {
                return a[0] + ',' + a[1] + '>' + b[0] + ',' + b[1];
            };
        cel.forEach(function (q) {
            var c = q[0],
                f = q[1];
            var v = [
                [c, f],
                [c + 1, f],
                [c + 1, f + 1],
                [c, f + 1],
            ];
            for (var i = 0; i < 4; i++) {
                var a = v[i],
                    b = v[(i + 1) % 4];
                var inv = clauA(b, a);
                if (arestes[inv]) delete arestes[inv];
                else arestes[clauA(a, b)] = [a, b];
            }
        });
        var seg = {};
        Object.keys(arestes).forEach(function (k) {
            var e = arestes[k];
            seg[e[0][0] + ',' + e[0][1]] = e[1];
        });
        var claus = Object.keys(seg);
        if (!claus.length) return [];
        var inici = claus.sort()[0],
            out = [],
            actual = inici,
            guarda = 0;
        do {
            var p = actual.split(',').map(Number);
            out.push(p);
            var s = seg[actual];
            actual = s[0] + ',' + s[1];
        } while (actual !== inici && ++guarda < 10000);
        return normalitza(out);
    }
    /** Les 7 peces del tangram d'un quadrat de costat 4 (àrees 4, 4, 2, 2, 2, 1, 1). */
    function tangram() {
        return [
            { nom: 'triangle gran', forma: [[0, 0], [4, 0], [2, 2]] },
            { nom: 'triangle gran', forma: [[0, 0], [2, 2], [0, 4]] },
            { nom: 'triangle mitjà', forma: [[4, 2], [4, 4], [2, 4]] },
            { nom: 'quadrat', forma: [[3, 1], [4, 2], [3, 3], [2, 2]] },
            { nom: 'triangle petit', forma: [[4, 0], [4, 2], [3, 1]] },
            { nom: 'triangle petit', forma: [[2, 2], [3, 3], [1, 3]] },
            { nom: 'paral·lelogram', forma: [[1, 3], [3, 3], [2, 4], [0, 4]] },
        ];
    }
    /** Fitxes d'àlgebra: 'x2' (x × x), 'x' (x × 1), '1' (1 × 1). x no ha de ser enter. */
    function fitxa(tipus, x) {
        x = x || 2.5;
        if (tipus === 'x2') return rectangle(x, x);
        if (tipus === 'x') return rectangle(x, 1);
        return rectangle(1, 1);
    }
    var FORMES = {
        quadrat: function (c) {
            return rectangle(c || 1, c || 1);
        },
        rectangle: rectangle,
        'triangle-rectangle': function (a, b) {
            return [
                [0, 0],
                [a, 0],
                [0, b],
            ];
        },
        'poligon-regular': poligonRegular,
        regleta: function (n) {
            return rectangle(n, 1);
        },
        poliomino: poliomino,
        fitxa: fitxa,
    };

    // ── Peces ──────────────────────────────────────────────────────────────
    var comptador = 0;
    /** Peça nova. op: { id, x, y, gir, mirall, classe, fixa, nom }. */
    function peca(forma, op) {
        op = op || {};
        return {
            id: op.id !== undefined ? String(op.id) : 'p' + ++comptador,
            forma: normalitza(forma),
            x: op.x || 0,
            y: op.y || 0,
            gir: normGir(op.gir || 0),
            mirall: !!op.mirall,
            classe: op.classe || '',
            fixa: !!op.fixa,
            nom: op.nom || '',
        };
    }
    function normGir(g) {
        g = arrod(g % 360, 9);
        return g < 0 ? g + 360 : g === 360 ? 0 : g;
    }
    function copia(p) {
        return {
            id: p.id,
            forma: p.forma.map(function (q) {
                return [q[0], q[1]];
            }),
            x: p.x,
            y: p.y,
            gir: p.gir,
            mirall: p.mirall,
            classe: p.classe,
            fixa: p.fixa,
            nom: p.nom,
        };
    }
    /** Vèrtexs de la peça al pla (sentit antihorari). */
    function vertexs(p) {
        var c = centre(p.forma),
            a = (p.gir * Math.PI) / 180,
            co = Math.cos(a),
            si = Math.sin(a);
        // Angles exactes per als girs múltiples de 90°
        if (p.gir % 90 === 0) {
            co = [1, 0, -1, 0][p.gir / 90];
            si = [0, 1, 0, -1][p.gir / 90];
        }
        var out = p.forma.map(function (q) {
            var dx = q[0] - c[0],
                dy = q[1] - c[1];
            if (p.mirall) dx = -dx;
            return [arrod(c[0] + p.x + dx * co - dy * si, 12), arrod(c[1] + p.y + dx * si + dy * co, 12)];
        });
        if (p.mirall) out.reverse();
        return out;
    }
    function mou(p, dx, dy) {
        p.x = arrod(p.x + dx, 12);
        p.y = arrod(p.y + dy, 12);
        return p;
    }
    function gira(p, graus) {
        p.gir = normGir(p.gir + graus);
        return p;
    }
    /** Reflecteix la peça (mirall vertical pel seu centre). */
    function reflecteix(p) {
        p.mirall = !p.mirall;
        // Reflectir després de girar θ és reflectir i girar −θ
        p.gir = normGir(-p.gir);
        return p;
    }
    /** Porta la peça dins de la caixa { x0, y0, x1, y1 } (si hi cap). */
    function limita(p, c) {
        var b = caixa(vertexs(p));
        if (b.x0 < c.x0) mou(p, c.x0 - b.x0, 0);
        else if (b.x1 > c.x1) mou(p, c.x1 - b.x1, 0);
        if (b.y0 < c.y0) mou(p, 0, c.y0 - b.y0);
        else if (b.y1 > c.y1) mou(p, 0, c.y1 - b.y1);
        return p;
    }
    /**
     * Encaixa la peça i de la llista: la trasllada perquè el seu vèrtex més
     * proper caigui en un punt de la xarxa, en un vèrtex d'una altra peça o en
     * un punt d'ancoratge, si n'és a menys de tol.
     * op: { xarxa: pas (0 = cap), vertexs: true, punts: [[x, y], …] (ancoratges), tol: 0.3 }.
     * Torna el desplaçament aplicat { dx, dy } o null si no ha encaixat.
     */
    function encaixa(peces, i, op) {
        op = op || {};
        var pas = op.xarxa === undefined ? 1 : op.xarxa,
            tol = op.tol === undefined ? 0.3 : op.tol,
            ambVertexs = op.vertexs !== false;
        var p = peces[i],
            V = vertexs(p),
            millor = null;
        var prova = function (dx, dy) {
            var d = Math.hypot(dx, dy);
            if (d <= tol + EPS && (!millor || d < millor.d - EPS)) millor = { dx: dx, dy: dy, d: d };
        };
        V.forEach(function (v) {
            if (pas > 0) prova(Math.round(v[0] / pas) * pas - v[0], Math.round(v[1] / pas) * pas - v[1]);
            if (ambVertexs)
                peces.forEach(function (q, j) {
                    if (j === i) return;
                    vertexs(q).forEach(function (w) {
                        prova(w[0] - v[0], w[1] - v[1]);
                    });
                });
            (op.punts || []).forEach(function (w) {
                prova(w[0] - v[0], w[1] - v[1]);
            });
        });
        if (!millor) return null;
        mou(p, millor.dx, millor.dy);
        return { dx: arrod(millor.dx, 12), dy: arrod(millor.dy, 12) };
    }

    // ── Solapaments ────────────────────────────────────────────────────────
    /** Triangula un polígon simple en sentit antihorari (orelles). */
    function triangula(pol) {
        var p = normalitza(pol),
            idx = p.map(function (_, i) {
                return i;
            }),
            out = [],
            guarda = 0;
        var creu = function (a, b, c) {
            return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        };
        // Dins o a la vora: un vèrtex sobre la diagonal c–a també la invalida
        var dinsT = function (q, a, b, c) {
            return creu(a, b, q) >= -EPS && creu(b, c, q) >= -EPS && creu(c, a, q) >= -EPS;
        };
        var mateix = function (q, r) {
            return Math.abs(q[0] - r[0]) < EPS && Math.abs(q[1] - r[1]) < EPS;
        };
        while (idx.length > 3 && guarda++ < 10000) {
            var fet = false;
            for (var k = 0; k < idx.length; k++) {
                var a = p[idx[(k - 1 + idx.length) % idx.length]],
                    b = p[idx[k]],
                    c = p[idx[(k + 1) % idx.length]];
                if (creu(a, b, c) <= EPS) continue;
                var buida = true;
                for (var m = 0; m < idx.length && buida; m++) {
                    var q = p[idx[m]];
                    if (!mateix(q, a) && !mateix(q, b) && !mateix(q, c) && dinsT(q, a, b, c)) buida = false;
                }
                if (!buida) continue;
                out.push([a, b, c]);
                idx.splice(k, 1);
                fet = true;
                break;
            }
            if (!fet) break; // polígon degenerat: el que queda, en ventall
        }
        if (idx.length >= 3)
            for (var t = 1; t + 1 < idx.length; t++) out.push([p[idx[0]], p[idx[t]], p[idx[t + 1]]]);
        return out;
    }
    /** Dos polígons convexos se solapen (amb àrea positiva; tocar-se no compta). */
    function solapenConvexos(A, B) {
        var pols = [A, B];
        for (var s = 0; s < 2; s++) {
            var P = pols[s];
            for (var i = 0; i < P.length; i++) {
                var a = P[i],
                    b = P[(i + 1) % P.length];
                var nx = b[1] - a[1],
                    ny = a[0] - b[0],
                    L = Math.hypot(nx, ny);
                if (L < EPS) continue;
                nx /= L;
                ny /= L;
                var pa = proj(A, nx, ny),
                    pb = proj(B, nx, ny);
                if (pa[1] <= pb[0] + 1e-7 || pb[1] <= pa[0] + 1e-7) return false;
            }
        }
        return true;
    }
    function proj(P, nx, ny) {
        var lo = Infinity,
            hi = -Infinity;
        P.forEach(function (q) {
            var v = q[0] * nx + q[1] * ny;
            if (v < lo) lo = v;
            if (v > hi) hi = v;
        });
        return [lo, hi];
    }
    /** Dues peces se solapen (comparteixen àrea; compartir una vora no compta). */
    function solapen(pa, pb) {
        var A = vertexs(pa),
            B = vertexs(pb),
            ca = caixa(A),
            cb = caixa(B);
        if (ca.x1 <= cb.x0 + 1e-7 || cb.x1 <= ca.x0 + 1e-7 || ca.y1 <= cb.y0 + 1e-7 || cb.y1 <= ca.y0 + 1e-7)
            return false;
        var TA = triangula(A),
            TB = triangula(B);
        for (var i = 0; i < TA.length; i++) for (var j = 0; j < TB.length; j++) if (solapenConvexos(TA[i], TB[j])) return true;
        return false;
    }
    /** Ids de les peces que se solapen amb alguna altra. */
    function solapades(peces) {
        var out = {};
        for (var i = 0; i < peces.length; i++)
            for (var j = i + 1; j < peces.length; j++)
                if (solapen(peces[i], peces[j])) {
                    out[peces[i].id] = true;
                    out[peces[j].id] = true;
                }
        return Object.keys(out);
    }

    // ── Validar un repte ───────────────────────────────────────────────────
    /**
     * Compara les peces amb una regió objectiu (llista de polígons, sense
     * solapar-se). Torna { buits, fora, solapats, mostres, exacte } en
     * nombre de mostres (k × k per unitat, per defecte k = 8).
     */
    function compara(peces, objectiu, op) {
        op = op || {};
        var k = op.mostres || 8;
        var PV = peces.map(vertexs),
            pols = PV.concat(objectiu);
        if (!pols.length) return { buits: 0, fora: 0, solapats: 0, mostres: 0, exacte: true };
        var c = caixa(
            pols.reduce(function (a, p) {
                return a.concat(p);
            }, [])
        );
        var CP = PV.map(caixa);
        // Desplaçament irracional: cap mostra no cau en una vora de la xarxa ni en una diagonal racional
        var dx = 0.5 + 0.0371 * Math.SQRT2,
            dy = 0.5 + 0.0297 * Math.sqrt(3);
        var r = { buits: 0, fora: 0, solapats: 0, mostres: 0 };
        for (var x = c.x0 + dx / k; x < c.x1; x += 1 / k)
            for (var y = c.y0 + dy / k; y < c.y1; y += 1 / k) {
                var n = 0;
                for (var i = 0; i < PV.length; i++) {
                    var b = CP[i];
                    if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue;
                    if (dins(PV[i], x, y)) n++;
                }
                var obj = objectiu.some(function (o) {
                    return dins(o, x, y);
                });
                r.mostres++;
                if (obj && n === 0) r.buits++;
                if (!obj && n > 0) r.fora++;
                if (n > 1) r.solapats++;
            }
        r.exacte = r.buits === 0 && r.fora === 0 && r.solapats === 0;
        return r;
    }

    // ── Estat canònic ──────────────────────────────────────────────────────
    function clauPeca(p) {
        return vertexs(p)
            .map(function (v) {
                return arrod(v[0], 5) + ',' + arrod(v[1], 5);
            })
            .sort()
            .join(' ');
    }
    /** Clau de la disposició: no depèn de l'ordre de les peces, dels ids ni de les simetries de cada peça. */
    function clau(peces) {
        return peces.map(clauPeca).sort().join(' | ');
    }
    function iguals(a, b) {
        return clau(a) === clau(b);
    }

    // ── Serialització ──────────────────────────────────────────────────────
    function net(p) {
        return {
            id: p.id,
            forma: p.forma.map(function (q) {
                return [arrod(q[0]), arrod(q[1])];
            }),
            x: arrod(p.x),
            y: arrod(p.y),
            gir: arrod(p.gir),
            mirall: !!p.mirall,
            classe: p.classe || '',
            fixa: !!p.fixa,
            nom: p.nom || '',
        };
    }
    function serialitza(peces) {
        return JSON.stringify({ versio: VERSIO, peces: peces.map(net) });
    }
    var esNum = function (v) {
        return typeof v === 'number' && isFinite(v);
    };
    /** Llegeix el que ha escrit serialitza. Descarta les peces que no són vàlides. */
    function llegeix(text) {
        var d;
        try {
            d = typeof text === 'string' ? JSON.parse(text) : text;
        } catch (e) {
            return { peces: [], descartades: 0, error: 'JSON' };
        }
        if (!d || d.versio !== VERSIO || !Array.isArray(d.peces)) return { peces: [], descartades: 0, error: 'versio' };
        var out = [],
            vistos = {},
            desc = 0;
        d.peces.forEach(function (p) {
            var bona =
                p &&
                typeof p.id === 'string' &&
                !vistos[p.id] &&
                Array.isArray(p.forma) &&
                p.forma.length >= 3 &&
                p.forma.every(function (q) {
                    return Array.isArray(q) && q.length === 2 && esNum(q[0]) && esNum(q[1]);
                }) &&
                esNum(p.x) &&
                esNum(p.y) &&
                esNum(p.gir) &&
                area(p.forma) > EPS;
            if (!bona) {
                desc++;
                return;
            }
            vistos[p.id] = true;
            out.push(
                peca(p.forma, {
                    id: p.id,
                    x: p.x,
                    y: p.y,
                    gir: p.gir,
                    mirall: p.mirall === true,
                    classe: typeof p.classe === 'string' ? p.classe : '',
                    fixa: p.fixa === true,
                    nom: typeof p.nom === 'string' ? p.nom : '',
                })
            );
        });
        return { peces: out, descartades: desc };
    }

    // ── Historial ──────────────────────────────────────────────────────────
    /** Desfer i refer sobre estats serialitzats (màxim max estats, 200 per defecte). */
    function historial(max) {
        max = max || 200;
        var passat = [],
            futur = [],
            actual = null;
        return {
            desa: function (estat) {
                if (estat === actual) return false;
                if (actual !== null) {
                    passat.push(actual);
                    if (passat.length > max) passat.shift();
                }
                actual = estat;
                futur = [];
                return true;
            },
            desfes: function () {
                if (!passat.length) return null;
                futur.push(actual);
                actual = passat.pop();
                return actual;
            },
            refes: function () {
                if (!futur.length) return null;
                passat.push(actual);
                actual = futur.pop();
                return actual;
            },
            potDesfer: function () {
                return passat.length > 0;
            },
            potRefer: function () {
                return futur.length > 0;
            },
        };
    }

    return {
        VERSIO: VERSIO,
        // polígons
        area: area,
        areaSignada: areaSignada,
        centre: centre,
        caixa: caixa,
        dins: dins,
        normalitza: normalitza,
        triangula: triangula,
        // formes
        FORMES: FORMES,
        tangram: tangram,
        // peces
        peca: peca,
        copia: copia,
        vertexs: vertexs,
        mou: mou,
        gira: gira,
        reflecteix: reflecteix,
        limita: limita,
        encaixa: encaixa,
        solapen: solapen,
        solapades: solapades,
        compara: compara,
        clau: clau,
        iguals: iguals,
        serialitza: serialitza,
        llegeix: llegeix,
        historial: historial,
    };
});
