/**
 * ============================================================================
 * PROJECTE: step-quiz-commons (Step Quiz, vanilla JS)
 * FITXER: js/ui/peces-svg.js   (a step-quiz-commons: fitxers/peces-svg.js)
 *
 * FITXER COMÚ: ve de step-quiz/step-quiz-commons i se sobreescriu sol cada dia
 * (workflow «Fitxers comuns»). No l'editis al web: canvia'l a step-quiz-commons
 * (fitxers/peces-svg.js) i passa'n els tests (tests/peces-dom.test.mjs).
 *
 * ROL: El taulell de peces a la pantalla: dibuixa les peces de window.Peces en
 *      un <svg> i tradueix el ratolí, el dit i el teclat en moviments.
 *        · Arrossegar: mou la peça; en deixar-la, encaixa (xarxa i vèrtexs).
 *        · Tocar sense moure: gira (op.gir graus, 90 per defecte).
 *        · Teclat (la peça amb el focus): fletxes (un pas), R / Maj+R (gira),
 *          F (mirall, si op.mirall), Ctrl+Z / Ctrl+Y (desfer, refer).
 * ARQUITECTURA: Script clàssic. Compatible amb la CSP dels webs (style-src
 *      'self'): cap atribut style; només classes i atributs SVG. Cap adreça http
 *      al codi: l'espai de noms es pren de l'svg rebut (svg.namespaceURI). El web posa
 *      els colors al seu CSS: .peces-punt, .peca, .peca.<classe>, .peca:focus,
 *      .peca.arrossegant, .peca.solapada, .peca.fixa (vegeu fitxers/peces.css).
 *   Coordenades: les del model (unitats de la xarxa, y cap amunt). El viewBox
 *      és la caixa op.caixa amb un marge; el grup g.peces-model gira l'eix y
 *      (scale(1, -1)), de manera que tot s'hi dibuixa en unitats del model.
 *   op.ancoratges: punts [x, y] on també encaixen els vèrtexs (a més de la
 *      xarxa i els vèrtexs de les altres peces).
 *   munta(svg, op) torna l'API: peces(), posa(peces, { anima }), gira(id, g),
 *      reflecteix(id), desfes(), refes(), grups { fons, peces, sobre },
 *      destrueix(). op.quanCanvia(peces, causa) es crida després de cada
 *      canvi de l'alumne (causa: 'mou' | 'gira' | 'mirall' | 'desfes' | 'refes').
 * DEPENDÈNCIES: window.Peces (fitxers/peces.js)
 * ============================================================================
 */
(function (arrel) {
    'use strict';
    var P = arrel.Peces;
    // L'espai de noms de l'SVG es pren de l'element mateix (svg.namespaceURI): així
    // cap fitxer no porta cap adreça http (els tests dels webs ho comproven).
    var NS = null;

    function el(tag, at, pare) {
        var e = document.createElementNS(NS, tag);
        for (var k in at) if (Object.prototype.hasOwnProperty.call(at, k)) e.setAttribute(k, at[k]);
        if (pare) pare.appendChild(e);
        return e;
    }
    var num = function (v) {
        return String(Math.round(v * 1e4) / 1e4);
    };
    var punts = function (V) {
        return V.map(function (q) {
            return num(q[0]) + ',' + num(q[1]);
        }).join(' ');
    };
    var menysMoviment = function () {
        try {
            return !!(arrel.matchMedia && arrel.matchMedia('(prefers-reduced-motion: reduce)').matches);
        } catch (e) {
            return false;
        }
    };

    function munta(svg, op) {
        op = op || {};
        NS = svg.namespaceURI;
        var C = op.caixa || { x0: 0, y0: 0, x1: 10, y1: 10 };
        var pas = op.xarxa === undefined ? 1 : op.xarxa;
        var marge = op.marge === undefined ? 0.5 : op.marge;
        var pasGir = op.gir || 90;
        var opEncaix = {
            xarxa: pas,
            vertexs: op.encaixVertexs !== false,
            punts: op.ancoratges || [],
            tol: op.tol === undefined ? 0.35 : op.tol,
        };
        var peces = (op.peces || []).map(P.copia);
        var hist = P.historial(op.maxHistorial || 200);
        var quan = op.quanCanvia || function () {};
        var etiqueta =
            op.etiqueta ||
            function (p, i) {
                return 'Peça ' + (i + 1) + (p.nom ? ': ' + p.nom : '');
            };

        svg.setAttribute(
            'viewBox',
            [C.x0 - marge, -C.y1 - marge, C.x1 - C.x0 + 2 * marge, C.y1 - C.y0 + 2 * marge].map(num).join(' ')
        );
        svg.classList.add('peces-taulell');
        var arrelG = el('g', { class: 'peces-model', transform: 'scale(1,-1)' }, svg);
        var gXarxa = el('g', { class: 'peces-xarxa' }, arrelG);
        var gFons = el('g', { class: 'peces-fons' }, arrelG);
        var gPeces = el('g', { class: 'peces-peces' }, arrelG);
        var gSobre = el('g', { class: 'peces-sobre' }, arrelG);

        if (pas > 0 && op.punts !== false)
            for (var x = Math.ceil(C.x0 / pas) * pas; x <= C.x1 + 1e-9; x += pas)
                for (var y = Math.ceil(C.y0 / pas) * pas; y <= C.y1 + 1e-9; y += pas)
                    el('circle', { class: 'peces-punt', cx: num(x), cy: num(y), r: num(op.radiPunt || 0.06) }, gXarxa);
        if (typeof op.fons === 'function') op.fons(gFons, el);

        var nodes = {};
        function classes(p, extra) {
            return 'peca' + (p.classe ? ' ' + p.classe : '') + (p.fixa ? ' fixa' : '') + (extra || '');
        }
        function crea() {
            gPeces.textContent = '';
            nodes = {};
            peces.forEach(function (p, i) {
                var at = {
                    class: classes(p),
                    points: punts(P.vertexs(p)),
                    'vector-effect': 'non-scaling-stroke',
                    'data-id': p.id,
                    'aria-label': etiqueta(p, i),
                };
                if (!p.fixa) {
                    at.tabindex = '0';
                    at.role = 'button';
                }
                nodes[p.id] = el('polygon', at, gPeces);
            });
            marcaSolapades();
        }
        function pinta(p) {
            nodes[p.id].setAttribute('points', punts(P.vertexs(p)));
        }
        function marcaSolapades() {
            if (!op.marcaSolapaments) return;
            var s = {};
            P.solapades(peces).forEach(function (id) {
                s[id] = true;
            });
            peces.forEach(function (p) {
                nodes[p.id].classList.toggle('solapada', !!s[p.id]);
            });
        }
        var perId = function (id) {
            for (var i = 0; i < peces.length; i++) if (peces[i].id === id) return i;
            return -1;
        };
        function desa(causa) {
            hist.desa(P.serialitza(peces));
            marcaSolapades();
            if (causa) quan(peces.map(P.copia), causa);
        }
        function aplica(estat, causa) {
            if (estat === null) return;
            var r = P.llegeix(estat);
            var act = document.activeElement,
                idFocus = act && act.getAttribute ? act.getAttribute('data-id') : null;
            peces = r.peces;
            crea();
            if (idFocus && nodes[idFocus] && nodes[idFocus].focus) nodes[idFocus].focus();
            quan(peces.map(P.copia), causa);
        }
        function acaba(i, causa) {
            var p = peces[i];
            // Girar pel centre de masses pot deixar els vèrtexs a terços de pas de la
            // xarxa (un triangle): després d'un gir o un mirall, l'encaix arriba més lluny.
            var o = opEncaix;
            if (causa === 'gira' || causa === 'mirall')
                o = {
                    xarxa: pas,
                    vertexs: opEncaix.vertexs,
                    punts: opEncaix.punts,
                    tol: Math.max(opEncaix.tol, 0.75 * (pas || 1)),
                };
            if (pas > 0 || o.vertexs || o.punts.length) P.encaixa(peces, i, o);
            P.limita(p, C);
            pinta(p);
            desa(causa);
        }

        // ── Ratolí i dit ──────────────────────────────────────────────────
        function aModel(ev) {
            var m = arrelG.getScreenCTM && arrelG.getScreenCTM();
            if (!m || !svg.createSVGPoint) return null;
            var q = svg.createSVGPoint();
            q.x = ev.clientX;
            q.y = ev.clientY;
            q = q.matrixTransform(m.inverse());
            return [q.x, q.y];
        }
        var drag = null;
        function baixa(ev) {
            var n = ev.target && ev.target.closest ? ev.target.closest('.peca') : null;
            if (!n || n.classList.contains('fixa')) return;
            var i = perId(n.getAttribute('data-id')),
                q = aModel(ev);
            if (i < 0 || !q) return;
            if (arrel.Gest) arrel.Gest.amaga(svg);
            gPeces.appendChild(n); // a sobre de les altres
            n.focus();
            n.classList.add('arrossegant');
            drag = { i: i, x0: q[0], y0: q[1], px: peces[i].x, py: peces[i].y, mogut: false, id: ev.pointerId };
            if (svg.setPointerCapture)
                try {
                    svg.setPointerCapture(ev.pointerId);
                } catch (e) {}
            ev.preventDefault();
        }
        function mouPunter(ev) {
            if (!drag) return;
            var q = aModel(ev);
            if (!q) return;
            var dx = q[0] - drag.x0,
                dy = q[1] - drag.y0;
            if (Math.hypot(dx, dy) > 0.12) drag.mogut = true;
            if (!drag.mogut) return;
            var p = peces[drag.i];
            p.x = drag.px + dx;
            p.y = drag.py + dy;
            pinta(p);
        }
        function puja() {
            if (!drag) return;
            var i = drag.i,
                p = peces[i];
            nodes[p.id].classList.remove('arrossegant');
            var mogut = drag.mogut;
            drag = null;
            if (!mogut) {
                P.gira(p, pasGir);
                acaba(i, 'gira');
            } else acaba(i, 'mou');
        }
        svg.addEventListener('pointerdown', baixa);
        svg.addEventListener('pointermove', mouPunter);
        svg.addEventListener('pointerup', puja);
        svg.addEventListener('pointercancel', puja);

        // ── Teclat ────────────────────────────────────────────────────────
        function tecla(ev) {
            var ctrl = ev.ctrlKey || ev.metaKey,
                k = ev.key;
            if (ctrl && (k === 'z' || k === 'Z')) {
                aplica(ev.shiftKey ? hist.refes() : hist.desfes(), ev.shiftKey ? 'refes' : 'desfes');
                ev.preventDefault();
                return;
            }
            if (ctrl && (k === 'y' || k === 'Y')) {
                aplica(hist.refes(), 'refes');
                ev.preventDefault();
                return;
            }
            var n = ev.target && ev.target.closest ? ev.target.closest('.peca') : null;
            if (!n || n.classList.contains('fixa') || ctrl || ev.altKey) return;
            var i = perId(n.getAttribute('data-id'));
            if (i < 0) return;
            var p = peces[i],
                d = pas > 0 ? pas : 0.5;
            var mv = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }[k];
            if (arrel.Gest) arrel.Gest.amaga(svg);
            if (mv) {
                P.mou(p, mv[0], mv[1]);
                P.limita(p, C);
                pinta(p);
                desa('mou');
            } else if (k === 'r' || k === 'R') {
                P.gira(p, ev.shiftKey ? -pasGir : pasGir);
                acaba(i, 'gira');
            } else if ((k === 'f' || k === 'F') && op.mirall) {
                P.reflecteix(p);
                acaba(i, 'mirall');
            } else return;
            ev.preventDefault();
        }
        svg.addEventListener('keydown', tecla);

        // ── Animació (posa amb anima) ─────────────────────────────────────
        var animacio = null;
        function posa(noves, o) {
            o = o || {};
            noves = noves.map(P.copia);
            if (arrel.Gest) arrel.Gest.amaga(svg);
            if (animacio) arrel.cancelAnimationFrame(animacio);
            animacio = null;
            var mateixes =
                noves.length === peces.length &&
                noves.every(function (p) {
                    return perId(p.id) >= 0 && P.vertexs(p).length === P.vertexs(peces[perId(p.id)]).length;
                });
            if (!o.anima || !mateixes || menysMoviment() || !arrel.requestAnimationFrame) {
                peces = noves;
                crea();
                desa(o.causa);
                return;
            }
            var de = {},
                a = {};
            noves.forEach(function (p) {
                de[p.id] = P.vertexs(peces[perId(p.id)]);
                a[p.id] = P.vertexs(p);
            });
            var t0 = null,
                ms = o.ms || 700;
            var pas1 = function (t) {
                if (t0 === null) t0 = t;
                var s = Math.min(1, (t - t0) / ms);
                s = s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2;
                noves.forEach(function (p) {
                    var V = de[p.id].map(function (q, j) {
                        return [q[0] + (a[p.id][j][0] - q[0]) * s, q[1] + (a[p.id][j][1] - q[1]) * s];
                    });
                    nodes[p.id].setAttribute('points', punts(V));
                });
                if (s < 1) animacio = arrel.requestAnimationFrame(pas1);
                else {
                    animacio = null;
                    peces = noves;
                    crea();
                    desa(o.causa);
                }
            };
            animacio = arrel.requestAnimationFrame(pas1);
        }

        crea();
        desa(null);

        return {
            peces: function () {
                return peces.map(P.copia);
            },
            posa: posa,
            gira: function (id, g) {
                var i = perId(id);
                if (i < 0) return;
                P.gira(peces[i], g === undefined ? pasGir : g);
                acaba(i, 'gira');
            },
            reflecteix: function (id) {
                var i = perId(id);
                if (i < 0) return;
                P.reflecteix(peces[i]);
                acaba(i, 'mirall');
            },
            desfes: function () {
                aplica(hist.desfes(), 'desfes');
            },
            refes: function () {
                aplica(hist.refes(), 'refes');
            },
            potDesfer: hist.potDesfer,
            potRefer: hist.potRefer,
            grups: { fons: gFons, peces: gPeces, sobre: gSobre, model: arrelG },
            element: el,
            destrueix: function () {
                if (animacio) arrel.cancelAnimationFrame(animacio);
                svg.removeEventListener('pointerdown', baixa);
                svg.removeEventListener('pointermove', mouPunter);
                svg.removeEventListener('pointerup', puja);
                svg.removeEventListener('pointercancel', puja);
                svg.removeEventListener('keydown', tecla);
                svg.removeChild(arrelG);
                svg.classList.remove('peces-taulell');
            },
        };
    }

    arrel.PecesSVG = { munta: munta };
})(typeof self !== 'undefined' ? self : this);
