/**
 * ============================================================================
 * PROJECTE: mosaics (Step Quiz, vanilla JS)
 * FITXER: js/ui/textos.js
 * ROL: Tots els textos que veu l'alumne a Aprèn, Taller i Classifica. Curts:
 *      com a molt unes 40 paraules a la vegada. Els errors diuen QUIN és
 *      l'error i amb quina eina es comprova; no donen mai la resposta.
 * ARQUITECTURA: Dades (window.MosaicsTextos); també es carrega amb Node (tests).
 * DEPENDÈNCIES: cap
 * ============================================================================
 */
(function (arrel, fabrica) {
    'use strict';
    var api = fabrica();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else arrel.MosaicsTextos = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    return {
        regla: 'Un moviment compta si la sanefa queda exactament igual, colors inclosos.',

        // ── Aprèn ──────────────────────────────────────────────────────────
        llicons: {
            translacio: {
                nom: 'Translació',
                explica: 'La translació mou la F sense girar-la ni capgirar-la. Totes les parts es mouen igual.',
                params: { dx: 'Cap a la dreta', dy: 'Cap amunt' },
                nanses: 'Arrossega la F de color.',
                bonic: 'La F s’ha mogut, però mira cap al mateix costat.',
            },
            gir: {
                nom: 'Gir',
                explica: 'El gir fa voltar la F al voltant d’un punt, el centre. El centre no es mou.',
                params: { angle: 'Angle (°)', cx: 'Centre: x', cy: 'Centre: y' },
                nanses: 'Arrossega el centre (◆) i després la nansa (●) per girar.',
                bonic: 'La F està girada, però no està capgirada: es pot llegir.',
            },
            mirall: {
                nom: 'Simetria',
                explica: 'La simetria és com un mirall: la F queda capgirada, a la mateixa distància de l’eix.',
                params: { angle: 'Angle de l’eix (°)', px: 'Eix: x', py: 'Eix: y' },
                nanses: 'Arrossega els dos punts (●) de l’eix.',
                bonic: 'Cada punt de la F i el seu reflex són a la mateixa distància de l’eix.',
            },
            lliscament: {
                nom: 'Lliscament',
                explica: 'El lliscament és una simetria i, després, una translació al llarg del mateix eix.',
                params: { angle: 'Angle de l’eix (°)', px: 'Eix: x', py: 'Eix: y', despl: 'Desplaçament' },
                nanses: 'Arrossega els dos punts (●) de l’eix i la fletxa (▶) del desplaçament.',
                bonic: 'Com les petjades quan camines: un peu, l’altre peu, sempre endavant.',
            },
        },
        repte: (n, total) => `Repte ${n} de ${total}`,
        repteControls: 'Fes que la F de color tapi la F de punts. Fes servir els controls.',
        repteNanses: 'Ara, sense controls: fes que la F de color tapi la F de punts.',
        encara: 'Encara no la tapa del tot.',
        encertat: 'Molt bé! Les dues F coincideixen.',
        seguentRepte: 'Repte següent',
        seguentLlico: 'Lliçó següent',
        llicoFeta: 'Lliçó acabada.',
        totesFetes: 'Has fet les quatre lliçons. Ara pots fer la teva sanefa al Taller.',
        ambControls: 'Prefereixo els controls',
        llegendaApren: 'Gris: la F original. Punts: on ha d’anar. Color: la teva còpia.',

        // ── Taller ─────────────────────────────────────────────────────────
        eines: { traç: 'Traç a mà', poligon: 'Polígon' },
        instruccioTraç: 'Dibuixa amb el dit o el ratolí dins del quadrat.',
        instruccioPoligon: 'Toca els vèrtexs un a un. Toca el primer per tancar el polígon.',
        teclat: 'Teclat: fletxes per moure el cursor, Retorn per posar un punt, Esc per deixar-ho.',
        desfes: 'Desfés',
        esborraTot: 'Esborra-ho tot',
        tancaPoligon: 'Tanca el polígon',
        models: 'Models',
        colors: ['Vermell', 'Blau', 'Ocre', 'Verd'],
        motiuBuit: 'El quadrat és buit: dibuixa-hi alguna cosa o tria un model.',
        triaGrup: 'Tria com es repeteix',
        mostraSimetries: 'Mostra les simetries',
        llegenda: {
            mirall: 'mirall',
            lliscament: 'eix de lliscament',
            gir2: 'centre de gir de 180°',
        },
        exporta: 'Desa la imatge (PNG)',
        imprimeix: 'Imprimeix per pintar',
        titolImpres: (curt, nom) => `Sanefa ${curt}: ${nom}`,
        peuImpres: 'Pinta la sanefa. Perquè les simetries es mantinguin, les còpies han de tenir els mateixos colors.',
        simetriaDeMes: 'El teu motiu ja és simètric: la sanefa té més simetries que les del tipus triat.',

        // ── Classifica ─────────────────────────────────────────────────────
        sanefa: (i, n) => `Sanefa ${i} de ${n}`,
        provaEines:
            'Prova els moviments amb les eines. Si la còpia transparent coincideix amb la sanefa, el moviment compta.',
        eina: { gir: 'Gir', mirall: 'Mirall', lliscament: 'Lliscament', cap: 'Treu la còpia' },
        einaInstr: {
            gir: 'Toca el centre del gir.',
            mirall: 'Toca dos punts de l’eix del mirall.',
            mirall2: 'Ara toca el segon punt de l’eix.',
            lliscament: 'Toca dos punts de l’eix. Després arrossega per lliscar.',
            lliscament2: 'Ara toca el segon punt de l’eix.',
            lliscament3: 'Arrossega (o fes servir el control) per lliscar la còpia al llarg de l’eix.',
        },
        angleGir: 'Angle',
        desplacament: 'Desplaçament',
        copiaGir: g => `Còpia girada ${g}°. Coincideix?`,
        copiaMirall: 'Còpia reflectida. Coincideix?',
        copiaLliscament: 'Còpia reflectida i desplaçada. Coincideix?',
        provaAmb: eina => `Prova-ho amb: ${eina}`,
        si: 'Sí',
        no: 'No',
        respostes: 'Les teves respostes',
        canvia: 'Canvia',
        resultat: (curt, nom) => `Segons les teves respostes, és la sanefa ${curt}: ${nom}.`,
        be: 'Correcte! Mira-hi totes les simetries.',
        revisa: pregunta => `Revisa «${pregunta}».`,
        revisaEina: eina => `Comprova-ho amb l’eina «${eina}».`,
        seguentSanefa: 'Sanefa següent',
        acaba: 'Acaba',
        final: (n, primera) => `Has classificat ${n} sanefes. ${primera} a la primera.`,
        unesAltres: 'Unes altres 7 sanefes',
        senseCodi: 'Aquesta activitat no dona codi.',
        fotosAviat: 'Aviat: fotos de sanefes reals de Barcelona.',

        // ── Omple el pla ───────────────────────────────────────────────────
        pla: {
            vertex: {
                explica:
                    'Envolta el punt vermell de polígons regulars fins a tancar-lo: sense forats i sense que se solapin. Si creus que no es pot, digues-ho.',
                ajuda: 'Cada botó posa el polígon tocant el punt, a continuació de l’últim. També pots arrossegar les peces i tocar-les per girar-les.',
                reptes: {
                    V1: { nom: 'Triangles', consigna: 'Envolta el punt només amb triangles equilàters.' },
                    V2: { nom: 'Quadrats', consigna: 'Envolta el punt només amb quadrats.' },
                    V3: { nom: 'Hexàgons', consigna: 'Envolta el punt només amb hexàgons regulars.' },
                    V4: { nom: 'Pentàgons', consigna: 'Envolta el punt només amb pentàgons regulars.' },
                    V5: { nom: 'Octàgons i quadrats', consigna: 'Envolta el punt amb octàgons i quadrats.' },
                    V6: { nom: 'Triangles i hexàgons', consigna: 'Envolta el punt amb triangles i hexàgons.' },
                },
                noms: { 3: 'un triangle', 4: 'un quadrat', 5: 'un pentàgon', 6: 'un hexàgon', 8: 'un octàgon' },
                afegeix: nom => `Afegeix ${nom}`,
                treu: 'Treu l’últim',
                comenca: 'Torna a començar',
                noEsPot: 'No es pot fer',
                pecaEtiqueta: (nom, i) => `Peça ${i}: ${nom}`,
                estats: {
                    forat: 'Encara queda un forat al voltant del punt.',
                    solapen: 'Hi ha peces que se solapen al voltant del punt.',
                    soltes: 'Hi ha alguna peça que no toca el punt.',
                    paleta: 'En aquest repte no hi va aquest polígon.',
                    nomesQuadrats: 'Tanca, però només amb quadrats. Fes-ho amb octàgons i quadrats.',
                    nomesTriangles: 'Tanca, però només amb triangles. Fes-ho amb triangles i hexàgons junts.',
                    nomesHexagons: 'Tanca, però només amb hexàgons. Fes-ho amb triangles i hexàgons junts.',
                    xato: 'Tanca, i també omple el pla, però és un mosaic més difícil. Ara prova d’alternar triangles i hexàgons.',
                    noEsRepeteix:
                        'Tanca el vèrtex, però en aquest ordre no es pot fer igual a tots els vèrtexs. Prova un altre ordre.',
                },
                fet: {
                    V1: '6 triangles: 6 · 60° = 360°. Així omplen el pla.',
                    V2: '4 quadrats: 4 · 90° = 360°, com el panot de la flor de Barcelona.',
                    V3: '3 hexàgons: 3 · 120° = 360°, com el panot de Gaudí del passeig de Gràcia.',
                    V4: 'Cada angle d’un pentàgon regular fa 108°: amb 3 queda un forat i amb 4 se solapen. No es pot.',
                    V5: '90° + 135° + 135° = 360°. És un dibuix molt habitual als terres de rajola hidràulica.',
                    V6: '60° + 120° + 60° + 120° = 360°, i a tots els vèrtexs igual.',
                },
                fetTitol: 'Fet!',
                noEsPotMal: 'Sí que es pot. Torna-ho a provar.',
                noEsPotAviat: 'Prova-ho primer: posa’n uns quants i mira què passa.',
                mosaic: 'Així omple el pla:',
            },
            escher: {
                explica:
                    'Mou els punts dels dos costats de color. Els altres dos costats canvien sols: són la seva còpia amb un moviment. Per això les peces sempre encaixen.',
                modes: { translacio: 'Translació', gir: 'Gir de 90°', lliscament: 'Lliscament' },
                ajudaModes: {
                    translacio: 'El costat esquerre es copia a la dreta, i el de sota, a dalt.',
                    gir: 'El costat esquerre gira 90° fins a sota, i el de dalt, fins a la dreta.',
                    lliscament: 'El costat esquerre es copia a la dreta capgirat, i el de sota, a dalt.',
                },
                costats: { A: 'esquerre', Bsota: 'de sota', Bdalt: 'de dalt' },
                punt: (costat, i) => `Punt ${i} del costat ${costat}`,
                exemple: 'Un exemple',
                quadrat: 'Torna al quadrat',
                creua: 'La vora es creua amb ella mateixa: així les peces se solaparien. Mou el punt enrere.',
                teclat: 'Arrossega els punts. Amb el teclat: Tab tria un punt i les fletxes el mouen.',
                historia:
                    'M. C. Escher (1898–1972) va estudiar els mosaics de l’Alhambra i va fer peixos, ocells i llangardaixos que omplen el pla d’aquesta manera.',
            },
        },
    };
});
