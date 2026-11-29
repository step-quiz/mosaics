/**
 * ============================================================================
 * PROJECTE: mosaics (Step Quiz, vanilla JS)
 * FITXER: tests/pla.test.js
 * ROL: Tests d'«Omple el pla» (js/motor/pla.js i js/motor/escher.js):
 *   1. Polígons regulars: costat 1, angle interior, el vèrtex V és el primer.
 *   2. El vèrtex: posant els polígons un darrere l'altre (com els botons
 *      «Afegeix»), cada configuració que ha de tancar tanca; els pentàgons
 *      deixen un forat (3) o se solapen (4); una peça que no toca el punt
 *      compta com a solta. Cada repte té la seva resposta, i les que tanquen
 *      però no es demanen tenen un missatge.
 *   3. Els mosaics regulars i semiregulars: mostrejant la finestra, cada
 *      punt és dins d'un sol polígon, i al voltant d'un vèrtex hi ha la
 *      configuració que diu el nom.
 *   4. La peça d'Escher: amb 300 deformacions a l'atzar per moviment, quan la
 *      vora no es creua, les còpies omplen la finestra sense forats ni
 *      solapaments (mostreig independent, punt dins de polígon).
 * ÚS: node tests/pla.test.js
 * ============================================================================
 */
'use strict';
const { suite, ok, eq, finish } = require('./harness');
const Pl = require('../js/motor/pla.js');
const E = require('../js/motor/escher.js');
const P = require('../js/motor/peces.js');
const Atzar = require('../js/motor/atzar.js');

const dins = (pol, x, y) => {
    let r = false;
    for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
        const a = pol[i],
            b = pol[j];
        if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
    }
    return r;
};
/** Polígons posats al voltant de V un darrere l'altre, com els botons «Afegeix». */
const posa = seq => {
    let th = 0;
    return seq.map(n => {
        const p = Pl.regular(n, [0, 0], th);
        th += (Pl.angleInterior(n) * Math.PI) / 180;
        return p;
    });
};

suite('1. Polígons regulars');
for (const n of [3, 4, 5, 6, 8]) {
    const p = Pl.regular(n, [0, 0], 0.3);
    const costats = p.map((q, i) => Math.hypot(p[(i + 1) % n][0] - q[0], p[(i + 1) % n][1] - q[1]));
    ok(
        `${n} costats: tots de llargada 1`,
        costats.every(c => Math.abs(c - 1) < 1e-9)
    );
    const s = Pl.sector(p, [0, 0]);
    ok(
        `${n} costats: l'angle al vèrtex és ${Pl.angleInterior(n)}°`,
        Math.abs((s.amplada * 180) / Math.PI - Pl.angleInterior(n)) < 1e-9
    );
    ok(`${n} costats: en sentit antihorari`, P.areaSignada(p) > 0);
}

suite('2. Al voltant del vèrtex');
{
    for (const [seq, suma] of [
        [[3, 3, 3, 3, 3, 3], 360],
        [[4, 4, 4, 4], 360],
        [[6, 6, 6], 360],
        [[4, 8, 8], 360],
        [[3, 6, 3, 6], 360],
        [[3, 3, 3, 3, 6], 360],
        [[3, 3, 3, 4, 4], 360],
        [[3, 12, 12].filter(n => n !== 12), 60],
    ]) {
        const v = Pl.vertex(posa(seq), [0, 0]);
        if (suma === 360)
            ok(`${seq.join('.')}: tanca`, v.tanca && !v.solapen && v.alV === seq.length, JSON.stringify(v));
    }
    const v3 = Pl.vertex(posa([5, 5, 5]), [0, 0]),
        v4 = Pl.vertex(posa([5, 5, 5, 5]), [0, 0]);
    ok('3 pentàgons: no tanca, queda un forat (324°)', !v3.tanca && !v3.solapen && v3.suma === 324);
    ok('4 pentàgons: se solapen (432°)', v4.solapen && !v4.tanca);
    ok(
        'el mateix polígon dues vegades: se solapen',
        Pl.vertex([Pl.regular(4, [0, 0], 0), Pl.regular(4, [0, 0], 0)], [0, 0]).solapen
    );
    ok(
        'un quadrat girat 45° dins d’un altre: se solapen',
        Pl.vertex([Pl.regular(4, [0, 0], 0), Pl.regular(4, [0, 0], Math.PI / 4)], [0, 0]).solapen
    );
    const solta = posa([4, 4, 4]).concat([Pl.regular(4, [5, 5], 0)]);
    eq('una peça lluny del punt: solta', Pl.avalua('V2', solta, [0, 0]).estat, 'soltes');
    const casos = [
        ['V1', [3, 3, 3, 3, 3, 3], 'fet'],
        ['V2', [4, 4, 4, 4], 'fet'],
        ['V3', [6, 6, 6], 'fet'],
        ['V4', [5, 5, 5], 'forat'],
        ['V4', [5, 5, 5, 5], 'solapen'],
        ['V5', [8, 4, 8], 'fet'],
        ['V5', [4, 4, 4, 4], 'nomesQuadrats'],
        ['V5', [4, 8], 'forat'],
        ['V6', [6, 3, 6, 3], 'fet'],
        ['V6', [3, 3, 6, 6], 'noEsRepeteix'],
        ['V6', [3, 3, 3, 3, 6], 'xato'],
        ['V6', [3, 3, 3, 3, 3, 3], 'nomesTriangles'],
        ['V6', [6, 6, 6], 'nomesHexagons'],
        ['V2', [3, 3], 'paleta'],
        ['V1', [], 'buit'],
    ];
    for (const [id, seq, estat] of casos)
        eq(`${id} amb ${seq.join('.') || 'res'}: ${estat}`, Pl.avalua(id, posa(seq), [0, 0]).estat, estat);
    ok('V4 és l’únic repte impossible', Pl.IDS.filter(id => Pl.REPTES[id].impossible).join() === 'V4');
    ok(
        '3.6.3.6 = 6.3.6.3 (girat) i 3.3.4.3.4 ≠ 3.3.3.4.4',
        Pl.mateixaConfig([3, 6, 3, 6], [6, 3, 6, 3]) && !Pl.mateixaConfig([3, 3, 4, 3, 4], [3, 3, 3, 4, 4])
    );
    // Si l'alumne arrossega una peça (motor comú) i la torna a deixar al punt, el vèrtex encaixa exacte
    const peces = posa([4, 4, 4]).map((f, i) => P.peca(f, { id: 'q' + i }));
    const nova = P.peca(Pl.regular(4, [0, 0], Math.PI * 1.5), { id: 'nova' });
    P.mou(nova, 0.13, -0.08);
    P.encaixa(peces.concat([nova]), 3, { xarxa: 0, punts: [[0, 0]], tol: 0.35 });
    ok(
        'una peça deixada a prop del punt hi encaixa i tanca',
        Pl.vertex(peces.concat([nova]).map(P.vertexs), [0, 0]).tanca
    );
}

suite('3. Els mosaics');
{
    const f = { x0: -3, y0: -3, x1: 3, y1: 3 };
    for (const id of Object.keys(Pl.MOSAICS)) {
        const ps = Pl.mosaic(id, f);
        let mal = 0,
            n = 0;
        for (let x = -2.9863; x < 3; x += 0.0731)
            for (let y = -2.9709; y < 3; y += 0.0677) {
                n++;
                if (ps.filter(p => dins(p.punts, x, y)).length !== 1) mal++;
            }
        ok(`${id}: cada punt de la finestra és dins d’un sol polígon (${n} punts)`, mal === 0, `${mal} malament`);
        // un vèrtex que no és a la vora: la configuració del nom
        const tots = ps.map(p => p.punts);
        const v = tots
            .flat()
            .filter(q => Math.abs(q[0]) < 1.5 && Math.abs(q[1]) < 1.5)
            .map(q =>
                Pl.vertex(
                    tots.filter(p => Pl.sector(p, q)),
                    q
                )
            )
            .find(e => e.tanca);
        ok(
            `${id}: a un vèrtex del mig hi ha ${id}`,
            v && Pl.mateixaConfig(v.config, id.split('.').map(Number)),
            v && v.config.join('.')
        );
    }
    for (const id of Pl.IDS) {
        const m = Pl.REPTES[id].mosaic;
        ok(`${id}: el mosaic del repte existeix (o és impossible)`, Pl.REPTES[id].impossible ? !m : !!Pl.MOSAICS[m]);
    }
}

suite('4. La peça d’Escher');
{
    const at = Atzar.crea('escher-test');
    const f = { x0: -1, y0: -1.5, x1: 3, y1: 2.5 };
    for (const mode of E.MODES) {
        ok(
            `${mode}: el quadrat i l’exemple no es creuen`,
            E.simple(E.vora(mode, E.inicials(mode))) && E.simple(E.vora(mode, E.exemple(mode)))
        );
        let bones = 0,
            mal = [];
        for (let k = 0; k < 300 && mal.length < 3; k++) {
            const l = E.inicials(mode);
            for (const c of ['A', 'B'])
                l[c] = l[c].map(q => [q[0] + 0.7 * at.real() - 0.35, q[1] + 0.7 * at.real() - 0.35]);
            const pol = E.vora(mode, l);
            if (!E.simple(pol)) continue;
            bones++;
            const cps = E.copies(mode, f).map(c => pol.map(p => E.aplica(c.g, p)));
            for (let x = f.x0 + 0.0137; x < f.x1; x += 0.0931)
                for (let y = f.y0 + 0.0291; y < f.y1; y += 0.0877) {
                    const n = cps.filter(p => dins(p, x, y)).length;
                    if (n !== 1) {
                        mal.push(`${k}: (${x.toFixed(2)}, ${y.toFixed(2)}) hi ha ${n}`);
                        x = Infinity;
                        break;
                    }
                }
        }
        ok(`${mode}: moltes peces deformades i bones (${bones})`, bones > 100);
        ok(`${mode}: cap forat ni solapament al mosaic`, !mal.length, mal.join(' | '));
    }
    const l = E.inicials('translacio');
    l.A = [
        [0.6, 0.6],
        [0, 0.5],
        [0.6, 0.4],
    ]; // el costat esquerre fa una llaçada
    ok('una vora que es creua no és simple', !E.simple(E.vora('translacio', l)));
}

finish('OMPLE EL PLA');
