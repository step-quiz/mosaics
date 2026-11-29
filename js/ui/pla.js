/**
 * ============================================================================
 * PROJECTE: mosaics (Step Quiz, vanilla JS)
 * FITXER: js/ui/pla.js
 * ROL: «Omple el pla» (pla.html), dues parts:
 *   1. Al voltant d'un vèrtex (V1–V6): l'alumne envolta un punt de polígons
 *      regulars. Els botons «Afegeix…» posen el polígon tocant el punt, a
 *      continuació de l'últim (la via del teclat); també es poden arrossegar
 *      i girar (15°) amb el taulell de peces comú. Quan tanca bé, «Fet!», la
 *      frase dels angles i el mosaic sencer. V4 (pentàgons) no es pot: el repte
 *      és dir-ho («No es pot fer», després d'haver-ho provat).
 *   2. La peça d'Escher: es mouen els punts de dos costats d'un quadrat i els
 *      altres dos es copien amb un moviment (translació, gir de 90°,
 *      lliscament); a la dreta, el mosaic que en surt, en viu.
 * ARQUITECTURA: Script clàssic. Dibuix en SVG (classes i atributs; cap
 *      atribut style, per la CSP). El taulell del vèrtex és el comú de
 *      step-quiz-commons (js/ui/peces-svg.js, css/peces.css), amb un
 *      ancoratge al punt (0, 0). Es desen a localStorage, dins de try/catch:
 *      mosaics:v1:pla ({ fets: [V…] }) i mosaics:v1:escher ({ mode, lliures }).
 * DEPENDÈNCIES: Isometries, Pla, Escher, Peces, PecesSVG, MosaicsTextos
 * ============================================================================
 */
(function () {
    'use strict';
    var Pl = window.Pla,
        E = window.Escher,
        P = window.Peces,
        T = window.MosaicsTextos.pla;
    var TV = T.vertex,
        TE = T.escher;
    var $ = function (id) {
        return document.getElementById(id);
    };
    var CLAU_PLA = 'mosaics:v1:pla',
        CLAU_ESCHER = 'mosaics:v1:escher';
    var V = [0, 0];

    function llegeix(k) {
        try {
            return JSON.parse(localStorage.getItem(k) || 'null');
        } catch (e) {
            return null;
        }
    }
    function desa(k, v) {
        try {
            localStorage.setItem(k, JSON.stringify(v));
        } catch (e) {
            /* sense emmagatzematge: es treballa igual */
        }
    }
    var punts = function (pol) {
        return pol
            .map(function (q) {
                return (Math.round(q[0] * 1e4) / 1e4).toString() + ',' + (Math.round(q[1] * 1e4) / 1e4).toString();
            })
            .join(' ');
    };
    function el(tag, at, pare) {
        var e = document.createElementNS(pare.namespaceURI, tag);
        for (var k in at) if (Object.prototype.hasOwnProperty.call(at, k)) e.setAttribute(k, at[k]);
        pare.appendChild(e);
        return e;
    }
    function missatge(caixa, parts, tipus) {
        caixa.textContent = '';
        if (!parts) return;
        var p = document.createElement('p');
        p.className = 'fb fb-' + tipus;
        p.textContent = parts;
        caixa.appendChild(p);
    }
    function boto(pare, text, fn, extra) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-petit' + (extra ? ' ' + extra : '');
        b.textContent = text;
        b.addEventListener('click', fn);
        pare.appendChild(b);
        return b;
    }

    // ═══ 1. Al voltant d'un vèrtex ══════════════════════════════════════════
    var desat = llegeix(CLAU_PLA);
    var sv = {
        id: 'V1',
        fets: (desat && Array.isArray(desat.fets) ? desat.fets : []).filter(function (id) {
            return Pl.IDS.indexOf(id) >= 0;
        }),
        taulell: null,
        n: 0,
        provat: false,
    };
    $('explica-vertex').textContent = TV.explica;
    $('ajuda-vertex').textContent = TV.ajuda;

    function pintaReptes() {
        var c = $('reptes-vertex');
        c.textContent = '';
        Pl.IDS.forEach(function (id) {
            var b = boto(c, id + ' · ' + TV.reptes[id].nom + (sv.fets.indexOf(id) >= 0 ? ' ✓' : ''), function () {
                comencaVertex(id);
            });
            b.setAttribute('aria-pressed', String(id === sv.id));
        });
    }

    /** On comença el polígon següent: al final d'un sector que no té cap veí a continuació. */
    function seguentAngle() {
        var sectors = sv.taulell
            .peces()
            .map(function (p) {
                return Pl.sector(P.vertexs(p), V);
            })
            .filter(Boolean)
            .sort(function (a, b) {
                return a.inici - b.inici;
            });
        if (!sectors.length) return 0;
        var dosPi = 2 * Math.PI;
        for (var i = 0; i < sectors.length; i++) {
            var fi = (sectors[i].inici + sectors[i].amplada) % dosPi;
            var ocupat = sectors.some(function (s) {
                var d = Math.abs(s.inici - fi);
                return Math.min(d, dosPi - d) < 1e-6;
            });
            if (!ocupat) return fi;
        }
        return (sectors[sectors.length - 1].inici + sectors[sectors.length - 1].amplada) % dosPi;
    }

    function comencaVertex(id) {
        sv.id = id;
        sv.n = 0;
        sv.provat = false;
        var svg = $('taulell-vertex');
        if (sv.taulell) sv.taulell.destrueix();
        svg.textContent = '';
        sv.taulell = window.PecesSVG.munta(svg, {
            caixa: { x0: -3.2, y0: -3.2, x1: 3.2, y1: 3.2 },
            xarxa: 0,
            punts: false,
            gir: 15,
            ancoratges: [V],
            marcaSolapaments: true,
            peces: [],
            etiqueta: function (p, i) {
                return TV.pecaEtiqueta(TV.noms[p.forma.length], i + 1);
            },
            quanCanvia: canviVertex,
        });
        // el punt, a sobre de tot (no captura el ratolí)
        el(
            'circle',
            { 'class': 'v-punt', 'cx': 0, 'cy': 0, 'r': 0.09, 'pointer-events': 'none' },
            sv.taulell.grups.sobre
        );
        $('consigna-vertex').textContent = TV.reptes[id].consigna;
        $('mosaic-vertex').hidden = true;
        missatge($('feedback-vertex'), null);
        pintaAccions();
        pintaReptes();
    }

    function pintaAccions() {
        var c = $('accions-vertex'),
            r = Pl.REPTES[sv.id];
        c.textContent = '';
        r.paleta.forEach(function (n) {
            boto(
                c,
                TV.afegeix(TV.noms[n]),
                function () {
                    afegeix(n);
                },
                'n' + n
            );
        });
        boto(c, TV.treu, function () {
            var ps = sv.taulell.peces();
            ps.pop();
            sv.taulell.posa(ps, { causa: 'treu' });
        });
        boto(c, TV.comenca, function () {
            comencaVertex(sv.id);
        });
        boto(c, TV.noEsPot, noEsPot);
    }

    function afegeix(n) {
        sv.n++;
        sv.provat = true;
        var ps = sv.taulell.peces();
        ps.push(P.peca(Pl.regular(n, V, seguentAngle()), { id: 'v' + sv.n, classe: 'n' + n }));
        sv.taulell.posa(ps, { causa: 'afegeix' });
    }

    function canviVertex(peces) {
        if (peces.length) sv.provat = true;
        var r = Pl.avalua(
            sv.id,
            peces.map(function (p) {
                return P.vertexs(p);
            }),
            V
        );
        if (r.estat === 'fet') return fet();
        $('mosaic-vertex').hidden = true;
        // error: solapen, soltes, paleta; la resta (un forat, o un vèrtex tancat que no és el del repte) és una pista
        var greu = ['solapen', 'soltes', 'paleta'].indexOf(r.estat) >= 0;
        missatge($('feedback-vertex'), TV.estats[r.estat] || null, greu ? 'error' : 'info');
    }

    function noEsPot() {
        if (!Pl.REPTES[sv.id].impossible) return missatge($('feedback-vertex'), TV.noEsPotMal, 'error');
        if (!sv.provat) return missatge($('feedback-vertex'), TV.noEsPotAviat, 'info');
        fet();
    }

    function fet() {
        missatge($('feedback-vertex'), TV.fetTitol + ' ' + TV.fet[sv.id], 'be');
        if (sv.fets.indexOf(sv.id) < 0) {
            sv.fets.push(sv.id);
            desa(CLAU_PLA, { fets: sv.fets });
            pintaReptes();
        }
        var m = Pl.REPTES[sv.id].mosaic;
        $('mosaic-vertex').hidden = !m;
        if (m) dibuixaMosaic(m);
    }

    function dibuixaMosaic(id) {
        var svg = $('svg-mosaic'),
            f = { x0: -4, y0: -2.5, x1: 4, y1: 2.5 };
        svg.textContent = '';
        svg.setAttribute('viewBox', [f.x0, -f.y1, f.x1 - f.x0, f.y1 - f.y0].join(' '));
        svg.setAttribute('aria-label', TV.mosaic + ' ' + id);
        $('titol-mosaic').textContent = TV.mosaic;
        var g = el('g', { transform: 'scale(1,-1)' }, svg);
        Pl.mosaic(id, f).forEach(function (p) {
            el(
                'polygon',
                { 'class': 'm-pol n' + p.n, 'points': punts(p.punts), 'vector-effect': 'non-scaling-stroke' },
                g
            );
        });
    }

    // ═══ 2. La peça d'Escher ═══════════════════════════════════════════════
    var desE = llegeix(CLAU_ESCHER);
    var se = { mode: 'translacio', lliures: null, drag: null };
    function bons(l, mode) {
        // punts desats: 3 + 3 nombres dins del marge de l'editor
        if (!l || !Array.isArray(l.A) || !Array.isArray(l.B)) return null;
        var ok = ['A', 'B'].every(function (k) {
            return (
                l[k].length === E.K &&
                l[k].every(function (q) {
                    return (
                        Array.isArray(q) &&
                        q.length === 2 &&
                        q.every(function (v) {
                            return typeof v === 'number' && isFinite(v) && v > -0.7 && v < 1.7;
                        })
                    );
                })
            );
        });
        return ok ? { A: l.A, B: l.B } : null;
    }
    if (desE && E.MODES.indexOf(desE.mode) >= 0) {
        se.mode = desE.mode;
        se.lliures = bons(desE.lliures, se.mode);
    }
    if (!se.lliures) se.lliures = E.exemple(se.mode);

    $('explica-escher').textContent = TE.explica;
    $('teclat-escher').textContent = TE.teclat;
    $('historia-escher').textContent = TE.historia;
    $('btn-exemple').textContent = TE.exemple;
    $('btn-quadrat').textContent = TE.quadrat;
    $('btn-exemple').addEventListener('click', function () {
        se.lliures = E.exemple(se.mode);
        pintaEscher();
    });
    $('btn-quadrat').addEventListener('click', function () {
        se.lliures = E.inicials(se.mode);
        pintaEscher();
    });
    E.MODES.forEach(function (m) {
        var l = document.createElement('label');
        l.className = 'opcio-grup';
        var inp = document.createElement('input');
        inp.type = 'radio';
        inp.name = 'mode-escher';
        inp.value = m;
        inp.checked = m === se.mode;
        var s = document.createElement('span');
        s.textContent = TE.modes[m];
        l.appendChild(inp);
        l.appendChild(s);
        inp.addEventListener('change', function () {
            se.mode = m;
            se.lliures = E.exemple(m);
            pintaEscher();
        });
        $('modes-escher').appendChild(l);
    });

    var svgPeca = $('svg-peca'),
        svgEscher = $('svg-escher');
    svgPeca.setAttribute('viewBox', '-0.7 -1.7 2.4 2.4');
    var gPeca = el('g', { transform: 'scale(1,-1)' }, svgPeca);
    var FIN = { x0: -0.5, y0: -0.5, x1: 5.5, y1: 3.5 };
    svgEscher.setAttribute('viewBox', [FIN.x0, -FIN.y1, FIN.x1 - FIN.x0, FIN.y1 - FIN.y0].join(' '));
    svgEscher.setAttribute('aria-label', 'El mosaic que fa la peça');
    var gEscher = el('g', { transform: 'scale(1,-1)' }, svgEscher);

    function nomCostat(k) {
        if (k === 'A') return TE.costats.A;
        return se.mode === 'gir' ? TE.costats.Bdalt : TE.costats.Bsota;
    }

    function pintaEscher(focus) {
        $('ajuda-mode').textContent = TE.ajudaModes[se.mode];
        var pol = E.vora(se.mode, se.lliures),
            bona = E.simple(pol);
        gPeca.textContent = '';
        el('polygon', { 'class': 'e-guia', 'points': '0,0 1,0 1,1 0,1', 'vector-effect': 'non-scaling-stroke' }, gPeca);
        el(
            'polygon',
            { 'class': 'e-peca' + (bona ? '' : ' e-mal'), 'points': punts(pol), 'vector-effect': 'non-scaling-stroke' },
            gPeca
        );
        var c = E.costats(se.mode);
        ['A', 'B'].forEach(function (k) {
            var costat = [c[k].de].concat(se.lliures[k], [c[k].a]);
            el(
                'polyline',
                { 'class': 'e-costat e-' + k, 'points': punts(costat), 'vector-effect': 'non-scaling-stroke' },
                gPeca
            );
        });
        ['A', 'B'].forEach(function (k) {
            se.lliures[k].forEach(function (q, i) {
                var h = el(
                    'circle',
                    {
                        'class': 'e-nansa e-' + k,
                        'cx': q[0],
                        'cy': q[1],
                        'r': 0.055,
                        'tabindex': '0',
                        'role': 'button',
                        'data-k': k,
                        'data-i': String(i),
                        'aria-label': TE.punt(nomCostat(k), i + 1),
                    },
                    gPeca
                );
                if (focus && focus.k === k && focus.i === i) h.focus();
            });
        });
        missatge($('feedback-escher'), bona ? null : TE.creua, 'error');
        gEscher.textContent = '';
        if (bona)
            E.copies(se.mode, FIN).forEach(function (cp) {
                el(
                    'polygon',
                    {
                        'class': 'e-copia t' + cp.classe,
                        'points': punts(
                            pol.map(function (p) {
                                return E.aplica(cp.g, p);
                            })
                        ),
                        'vector-effect': 'non-scaling-stroke',
                    },
                    gEscher
                );
            });
        desa(CLAU_ESCHER, { mode: se.mode, lliures: se.lliures });
    }

    var lim = function (v) {
        return Math.max(-0.6, Math.min(1.6, Math.round(v * 1000) / 1000));
    };
    function aModel(ev) {
        var m = gPeca.getScreenCTM();
        if (!m) return null;
        var q = svgPeca.createSVGPoint();
        q.x = ev.clientX;
        q.y = ev.clientY;
        q = q.matrixTransform(m.inverse());
        return [q.x, q.y];
    }
    svgPeca.addEventListener('pointerdown', function (ev) {
        var h = ev.target.closest ? ev.target.closest('.e-nansa') : null;
        if (!h) return;
        se.drag = { k: h.getAttribute('data-k'), i: Number(h.getAttribute('data-i')) };
        try {
            svgPeca.setPointerCapture(ev.pointerId);
        } catch (e) {}
        ev.preventDefault();
    });
    svgPeca.addEventListener('pointermove', function (ev) {
        if (!se.drag) return;
        var q = aModel(ev);
        if (!q) return;
        se.lliures[se.drag.k][se.drag.i] = [lim(q[0]), lim(q[1])];
        pintaEscher();
    });
    var deixa = function () {
        se.drag = null;
    };
    svgPeca.addEventListener('pointerup', deixa);
    svgPeca.addEventListener('pointercancel', deixa);
    svgPeca.addEventListener('keydown', function (ev) {
        var h = ev.target.closest ? ev.target.closest('.e-nansa') : null;
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
        if (!h || !d) return;
        var k = h.getAttribute('data-k'),
            i = Number(h.getAttribute('data-i')),
            pas = ev.shiftKey ? 0.1 : 0.02,
            q = se.lliures[k][i];
        se.lliures[k][i] = [lim(q[0] + d[0] * pas), lim(q[1] + d[1] * pas)];
        pintaEscher({ k: k, i: i });
        ev.preventDefault();
    });

    comencaVertex(
        Pl.IDS.filter(function (id) {
            return sv.fets.indexOf(id) < 0;
        })[0] || 'V1'
    );
    pintaEscher();
})();
