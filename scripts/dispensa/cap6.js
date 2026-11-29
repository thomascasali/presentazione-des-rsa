const L = require('./lib');
const { C, capitolo, sez, sub, p, ul, ol, m, ev, formula, tabella, ricorda, errore, nota, esempio, codice, domande, rimandi, it, raw } = L;

const g = (b, n) => b.match(new RegExp('.{1,' + n + '}', 'g')).join(' ');
const pesoUno = (b) => b.split('').filter((x) => x === '1').length;
const durata = (s) => {
  const f = (x) => (x >= 100 ? it(Math.round(x)) : x.toFixed(1).replace('.', ','));
  if (s < 60) return f(s) + ' secondi';
  if (s < 3600) return f(s / 60) + ' minuti';
  if (s < 86400) return f(s / 3600) + ' ore';
  if (s < 86400 * 365) return f(s / 86400) + ' giorni';
  return f(s / 86400 / 365) + ' anni';
};

module.exports = () => capitolo(6, 'DES',
  'Come un computer cifra un messaggio: un solo esempio, «CIAO BOB», seguito dall\'inizio alla fine dentro il DES, fino ai cifrari di oggi.', () => {
  // ---- l'esempio di tutto il capitolo (stessi valori delle slide del modulo 6) ----
  const MSG = 'CIAO BOB', CHIAVE = 'CHIAVE01';
  const MH = C.testoAHex(MSG), KH = C.testoAHex(CHIAVE);
  const T = C.des.traccia(MH, KH);
  const CIF = T.output;
  if (CIF !== '0EBA1ED3441FD127') throw new Error('cap6: cifrato di CIAO BOB');
  if (C.hexATesto(C.des.decifra(CIF, KH)) !== MSG) throw new Error('cap6: decifratura');
  const SK = C.des.sottochiavi(KH);
  const TB = C.des.tabelle;
  const r1 = T.round[0], f1 = r1.f;
  const s2 = f1.sbox[1];
  if (s2.ingresso !== '001001' || s2.riga !== 1 || s2.colonna !== 4 || s2.valore !== 15) throw new Error('cap6: S2');
  const hx = (b) => C.bitAHex(b);
  const bin8 = (n) => n.toString(2).padStart(8, '0');
  const hex2 = (n) => n.toString(16).toUpperCase().padStart(2, '0');
  const car = Array.from(MSG);
  const pc = (c) => c.charCodeAt(0);

  // effetto valanga
  const MSG2 = 'CIAO BOC';
  const CIF2 = C.des.cifra(C.testoAHex(MSG2), KH);
  const dIn = pesoUno(C.xor(C.hexABit(MH), C.hexABit(C.testoAHex(MSG2))));
  const dOut = pesoUno(C.xor(C.hexABit(CIF), C.hexABit(CIF2)));
  if (dIn !== 1 || dOut !== 37) throw new Error('cap6: valanga ' + dIn + '/' + dOut);

  // ECB e CBC su due blocchi uguali
  const IV = '1122334455667788';
  const due = C.testoAHex(MSG + MSG);
  const b1 = due.slice(0, 16), b2 = due.slice(16);
  const ecb = [C.des.cifra(b1, KH), C.des.cifra(b2, KH)];
  const cbc1 = C.des.cifra(hx(C.xor(C.hexABit(b1), C.hexABit(IV))), KH);
  const cbc2 = C.des.cifra(hx(C.xor(C.hexABit(b2), C.hexABit(cbc1))), KH);
  if (ecb[0] !== ecb[1] || cbc1 === cbc2 || ecb[0] !== CIF) throw new Error('cap6: ecb/cbc');

  // 3DES con tre chiavi uguali = DES singolo
  if (C.des.tripleCifra(MH, KH, KH, KH) !== CIF) throw new Error('cap6: 3des');

  // forza bruta
  const spazio = 2 ** 56;
  const ritmi = [['1 milione di chiavi al secondo', 1e6], ['1 miliardo di chiavi al secondo', 1e9], ['92 miliardi di chiavi al secondo (la velocità di Deep Crack, dato EFF)', 92e9]];

  // S-DES per il riquadro finale
  const TS = C.sdes.traccia('01110010', '1010000010');
  if (TS.output !== '01110111') throw new Error('cap6: sdes');

  // un giro: verifica A xor F xor F
  const avanti = hx(C.xor(r1.L, f1.p));
  const indietro = hx(C.xor(C.hexABit(avanti), f1.p));
  if (avanti !== hx(r1.nuovaR) || indietro !== hx(r1.L)) throw new Error('cap6: xor giro 1');

  const CMD_OPENSSL = "printf 'CIAO BOB' | openssl enc -des-ede3 -nopad \\\n  -K " + KH.repeat(3) + ' | xxd -p';
  const CMD_PHP = "echo bin2hex(openssl_encrypt('CIAO BOB', 'des-ede-ecb', 'CHIAVE01CHIAVE01',\n  OPENSSL_RAW_DATA | OPENSSL_ZERO_PADDING));";

  return [
    // ------------------------------------------------------------------
    sez('Perché serve il DES'),
    p('I cifrari visti finora (Cesare, Vigenère, trasposizione) lavorano sulle <b>lettere</b> e si rompono con le frequenze o provando tutte le chiavi. I computer, invece, lavorano sui <b>bit</b>: serve un cifrario pensato per loro.'),
    p('Negli anni \'70 il governo degli Stati Uniti chiede uno <b>standard pubblico</b>, uguale per tutti: uffici, banche e aziende devono potersi capire tra loro. Nasce il <b>DES</b> (Data Encryption Standard), adottato come standard federale nel 1977.'),
    ricorda('Chiunque può leggere come funziona il DES. Il segreto è solo la chiave. È il principio di Kerckhoffs: la sicurezza sta nella chiave, non nel nascondere l\'algoritmo.', 'Idea chiave'),

    sez('L\'esempio di tutto il capitolo'),
    p(`Seguiremo un solo esempio dall'inizio alla fine. Alice scrive il messaggio «${MSG}», lo cifra con la chiave «${CHIAVE}» e manda il risultato a Bob, che lo rilegge. Il cifrato, scritto in esadecimale, è ${ev(CIF)}: 16 cifre, cioè 64 bit.`),
    tabella(['Alice', 'Scatola DES', 'Cifrato', 'Bob'], [[`scrive «${MSG}»`, `chiave «${CHIAVE}»`, CIF, `rilegge «${MSG}»`]], { mono: true, center: true, stretta: true }),
    p('Ora apriamo la scatola un pezzo alla volta. Tutti i numeri che seguono sono calcolati con le stesse funzioni usate dalla simulazione del modulo.'),

    // ------------------------------------------------------------------
    sez('Dal testo ai bit'),
    p('Il DES non vede lettere: vede bit. Ogni carattere ha un codice (ASCII), che si scrive in esadecimale e poi in 8 bit. Per la <b>C</b>: codice 67, esadecimale 43, bit 01000011.'),
    tabella(['Carattere', ...car.map((c) => (c === ' ' ? 'spazio' : c))], [
      ['Codice ASCII', ...car.map((c) => String(pc(c)))],
      ['Esadecimale', ...car.map((c) => hex2(pc(c)))],
      ['8 bit', ...car.map((c) => bin8(pc(c)))],
    ], { mono: true, center: true, stretta: true }),
    p(`Il messaggio ha <b>8 caratteri = 64 bit</b>: è esattamente un blocco del DES. In esadecimale: ${m(MH)}.`),
    p(`La chiave «${CHIAVE}» si trasforma allo stesso modo: ${m(KH)}. Dei suoi 64 bit ne contano solo <b>56</b>: l'ultimo bit di ogni byte è di controllo e il DES lo ignora.`),

    // ------------------------------------------------------------------
    sez('L\'idea: tre ingredienti già visti'),
    p('Il DES non inventa ricette nuove: combina tre operazioni che conosci già.'),
    tabella(['Ingrediente', 'Che cosa fa', 'Dove l\'hai già visto'], [
      ['<b>Mescolare</b> (trasposizione)', 'Cambia l\'ordine dei bit.', 'Cifrario a trasposizione, capitolo 4'],
      ['<b>Sostituire</b> (tabelle S-box)', 'Cambia i valori usando una tabella.', 'Cesare e Vigenère, capitoli 1-3'],
      ['<b>XOR con la chiave</b>', 'Mescola i bit del messaggio con quelli della chiave.', 'Cifrari moderni, capitolo 5'],
    ].map((r) => r.map(raw))),
    p('Il DES ripete questi tre ingredienti <b>16 volte</b>. Ogni ripetizione si chiama <b>giro</b> (in inglese «round»). Un solo mescolamento si annulla facilmente; sedici giri alternati, senza la chiave, sono molto difficili da disfare.'),

    // ------------------------------------------------------------------
    sez('Un giro con i numeri veri'),
    p('Prima del giro 1 i 64 bit si rimescolano una volta, in modo fisso e uguale per tutti (la «permutazione iniziale»). Poi il blocco si taglia in due metà da 32 bit: la sinistra L₀ e la destra R₀.'),
    tabella(['Dopo il rimescolo iniziale', 'Sinistra L₀ (32 bit)', 'Destra R₀ (32 bit)'], [[g(T.ip, 8), hx(T.L0), hx(T.R0)]], { mono: true, center: true, stretta: true }),
    p('In ogni giro succedono due cose:'),
    ul([
      'la <b>destra</b> passa invariata e diventa la nuova sinistra;',
      'la <b>destra</b> entra anche nel frullatore F insieme alla chiave del giro; il risultato si mescola con XOR con la <b>sinistra</b> e diventa la nuova destra.',
    ]),
    formula('L<sub>nuova</sub> = R<sub>vecchia</sub> &nbsp;&nbsp;&nbsp; R<sub>nuova</sub> = L<sub>vecchia</sub> ⊕ F(R<sub>vecchia</sub>, chiave del giro)'),
    p('Questo schema si chiama <b>rete di Feistel</b>. Per ora F è una scatola chiusa: la apriamo nella prossima sezione.'),
    esempio('il giro 1 di «CIAO BOB»', [
      p(`La chiave del giro 1 è ${m(hx(r1.K))} (48 bit). F riceve R₀ = ${m(hx(r1.R))} e restituisce ${m(hx(f1.p))}.`),
      ol([
        `Si fa lo XOR con la sinistra: ${m(hx(f1.p))} ⊕ ${m(hx(r1.L))} = ${ev(hx(r1.nuovaR))}. Questa è la nuova destra R₁.`,
        `La nuova sinistra è la vecchia destra: L₁ = ${ev(hx(r1.uscita.L))}.`,
      ]),
      tabella(['', 'Sinistra', 'Destra'], [['Prima del giro 1', hx(r1.L), hx(r1.R)], ['Dopo il giro 1', hx(r1.uscita.L), hx(r1.uscita.R)]], { mono: true, center: true }),
    ].join('')),

    // ------------------------------------------------------------------
    sez('Dentro il frullatore F'),
    p('Il frullatore F (la «funzione F» del DES) riceve la destra, 32 bit, e la chiave del giro, 48 bit. Lavora in quattro passi:'),
    ol([
      '<b>Allarga</b>: da 32 a 48 bit, ripetendo alcuni bit (tabella E, «espansione»).',
      '<b>XOR</b> con la chiave del giro.',
      '<b>Otto tabelle di sostituzione</b> (S-box): ognuna prende 6 bit e ne restituisce 4.',
      '<b>Rimescola</b> i 32 bit ottenuti (tabella P, «permutazione»).',
    ]),
    esempio('F nel giro 1', [
      ol([
        `R₀ allargato a 48 bit: ${m(g(f1.e, 6))}.`,
        `XOR con la chiave del giro: ${m(g(f1.xorChiave, 6))}. I 48 bit si leggono a gruppi di 6: uno per ognuna delle otto tabelle.`,
        'Ogni gruppo di 6 bit entra nella propria tabella ed esce un gruppo da 4 bit (la riga evidenziata, S2, è spiegata subito sotto).',
      ]),
      tabella(['Tabella', 'Ingresso (6 bit)', 'Riga', 'Colonna', 'Valore', 'Uscita (4 bit)'], f1.sbox.map((s, i) => ['S' + (i + 1), s.ingresso, String(s.riga), String(s.colonna), String(s.valore), s.uscita]), { mono: true, center: true, evRiga: (r, i) => i === 1 }),
      p(`Le otto uscite affiancate sono 32 bit: ${m(g(f1.uscitaS, 4))} = ${m(hx(f1.uscitaS))}. Dopo l'ultimo rimescolo si ottiene ${ev(hx(f1.p))}, che è proprio l'uscita di F usata nel giro 1.`),
    ].join('')),
    sub('Come si legge una tabella di sostituzione (S2)'),
    p(`Prendiamo la seconda tabella, S2, che nel giro 1 riceve ${m(s2.ingresso)}. Il <b>primo e l'ultimo bit</b> (${m(s2.ingresso[0])} e ${m(s2.ingresso[5])}) formano il numero di <b>riga</b>: ${m(s2.ingresso[0] + s2.ingresso[5])} = ${s2.riga}. I <b>quattro bit centrali</b> (${m(s2.ingresso.slice(1, 5))}) formano la <b>colonna</b>: ${m(s2.ingresso.slice(1, 5))} = ${s2.colonna}. Come a battaglia navale: all'incrocio si trova il valore ${ev(String(s2.valore))}, che in 4 bit è ${ev(s2.uscita)}.`),
    tabella(['S2', ...Array.from({ length: 16 }, (_, i) => String(i))], [0, 1, 2, 3].map((r) => ['riga ' + r, ...TB.S[1].slice(r * 16, r * 16 + 16).map(String)]), { mono: true, center: true, stretta: true, ev: (i, j) => i === s2.riga && j === s2.colonna + 1 }),
    p('Non serve imparare le tabelle a memoria: serve capire il meccanismo. Le otto tabelle sono l\'unica parte che non è un semplice rimescolamento: sono scelte apposta per rendere l\'uscita imprevedibile. Poiché entrano 6 bit ed escono 4, F perde informazione e non si può invertire. Il giro si può invertire lo stesso, come vedremo.'),

    // ------------------------------------------------------------------
    sez('I 16 giri e il cifrato'),
    p('Si ripete lo stesso giro 16 volte, ogni volta con la propria chiave del giro. La tabella mostra le due metà dopo ciascun giro (esadecimale): ogni nuova sinistra è la destra della riga precedente, ogni nuova destra è la vecchia sinistra mescolata con F.'),
    tabella(['Giro', 'Sinistra L', 'Destra R', 'Giro', 'Sinistra L', 'Destra R'],
      [['inizio', hx(T.L0), hx(T.R0), '', '', '']].concat(Array.from({ length: 8 }, (_, i) => [String(i + 1), hx(T.round[i].uscita.L), hx(T.round[i].uscita.R), String(i + 9), hx(T.round[i + 8].uscita.L), hx(T.round[i + 8].uscita.R)])),
      { mono: true, center: true }),
    p(`Dopo il giro 16 le due metà si scambiano (${m(hx(T.preuscita))}) e un ultimo rimescolo dei bit, l'inverso di quello iniziale, produce il cifrato.`),
    ricorda(`«${MSG}» con la chiave «${CHIAVE}» diventa <b>${CIF}</b>. Dopo 16 giri il blocco non somiglia più al messaggio: le lettere sono sparite.`, 'Il risultato'),

    // ------------------------------------------------------------------
    sez('Le chiavi dei giri'),
    p('La chiave da 56 bit utili non si usa tale e quale. A ogni giro i suoi bit ruotano di uno o due posti e se ne scelgono 48: si ottengono <b>16 chiavi dei giri</b> da 48 bit, una diversa per ogni giro. Se tutti i giri usassero la stessa chiave, ognuno farebbe la stessa cosa e il cifrario sarebbe più facile da rompere.'),
    tabella(['Giro', 'Chiave del giro (hex)', 'Giro', 'Chiave del giro (hex)'], Array.from({ length: 8 }, (_, i) => [String(i + 1), hx(SK[i].k), String(i + 9), hx(SK[i + 8].k)]), { mono: true, center: true }),
    p('I dettagli (come si scelgono e si ruotano i bit) non servono per capire il DES; si trovano nel modulo di approfondimento.'),

    // ------------------------------------------------------------------
    sez('Decifrare: la stessa macchina al contrario'),
    p('Per decifrare non serve una macchina diversa: si usa la <b>stessa scatola</b> con le stesse 16 chiavi, ma in ordine inverso (dalla 16 alla 1). Bob riceve il cifrato, lo passa nella scatola e rilegge il messaggio.'),
    p(`Il motivo è lo XOR: farlo due volte con la stessa cosa annulla l'effetto, A ⊕ F ⊕ F = A (proprietà vista nel capitolo 5). Nel giro 1: ${m(hx(r1.L))} ⊕ ${m(hx(f1.p))} = ${m(avanti)}, e rifacendo lo XOR con lo stesso F si ottiene ${m(avanti)} ⊕ ${m(hx(f1.p))} = ${ev(indietro)}, di nuovo la sinistra di partenza.`),
    p(`Per questo F non deve essere invertibile: basta saperla ricalcolare. Con il cifrato ${m(CIF)} e la chiave «${CHIAVE}» Bob ottiene ${m(MH)}, cioè «${MSG}». Con una chiave sbagliata, anche di poco, ottiene solo bit senza senso.`),

    // ------------------------------------------------------------------
    sez('Effetto valanga'),
    p(`Cambiamo una sola lettera: «${MSG2}» invece di «${MSG}». La B (01000010) diventa C (01000011): cambia <b>un solo bit</b> su 64 del messaggio.`),
    tabella(['Messaggio', 'Chiave', 'Cifrato (hex)'], [[MSG, CHIAVE, CIF], [MSG2, CHIAVE, CIF2]], { mono: true, center: true }),
    p(`I due cifrati differiscono in ${ev(String(dOut))} bit su 64, circa la metà. Chi vede due cifrati non può capire che i messaggi di partenza erano quasi uguali. È l'<b>effetto valanga</b>, lo scopo dei 16 giri. Vale anche per la chiave: cambiare un solo carattere dà un cifrato completamente diverso.`),

    // ------------------------------------------------------------------
    sez('Messaggi più lunghi: ECB e CBC'),
    p('Il DES cifra <b>8 caratteri alla volta</b>. Un messaggio più lungo si taglia in blocchi; se l\'ultimo è incompleto si riempie con byte di riempimento (padding). Resta da decidere come trattare i blocchi uno dopo l\'altro.'),
    p(`Prendiamo «${MSG + MSG}»: due blocchi identici.`),
    tabella(['Modalità', 'Come funziona', 'Blocco 1', 'Blocco 2'], [
      [raw('<b>ECB</b> (Electronic Codebook)'), 'Ogni blocco si cifra da solo.', ecb[0], ecb[1]],
      [raw('<b>CBC</b> (Cipher Block Chaining)'), 'Prima di cifrare, ogni blocco si mescola con XOR con il cifrato del blocco precedente.', cbc1, cbc2],
    ], { ev: (i, j) => i === 0 && j >= 2 }),
    p('In <b>ECB</b> i due blocchi uguali producono due cifrati uguali: chi guarda vede la ripetizione (in un\'immagine cifrata in ECB si riconoscono ancora i contorni). In <b>CBC</b> i cifrati sono diversi, anche se il testo è uguale.'),
    p(`Per il primo blocco, in CBC, serve un <b>valore iniziale</b> (IV, «initialization vector»). Qui vale ${m(IV)} solo per poter rifare il calcolo; nella realtà è casuale, cambia a ogni messaggio e viaggia in chiaro insieme al cifrato.`),
    errore('ECB è il modo più semplice e il peggiore: non va usato per dati reali.', 'Attenzione'),

    // ------------------------------------------------------------------
    sez('Il punto debole: 56 bit'),
    p('La chiave ha 56 bit utili: 2<sup>56</sup> = 72.057.594.037.927.936 chiavi possibili, circa 72 milioni di miliardi. Sembrava enorme negli anni \'70. È la stessa idea della forza bruta del Cesare (là le chiavi erano 25): si provano tutte. Il tempo dipende dalla velocità:'),
    tabella(['Velocità di ricerca', 'Tempo per provarle tutte'], ritmi.map(([n, r]) => [n, durata(spazio / r)])),
    p('In media la chiave si trova dopo aver provato metà delle chiavi, quindi in metà del tempo indicato.'),
    sub('Deep Crack, 1998'),
    p('Nel 1998 la Electronic Frontier Foundation (EFF) costruisce <b>Deep Crack</b>, una macchina dedicata, per meno di 250.000 dollari. Trova la chiave di una sfida pubblica in circa <b>56 ore</b>; nel 1999, insieme a distributed.net, una seconda sfida cade in circa 22 ore.'),
    p('Il DES non ha difetti nascosti: è la chiave a essere troppo corta per i computer di oggi.'),

    // ------------------------------------------------------------------
    sez('Dopo il DES: 3DES e AES'),
    p('Il <b>3DES</b> (Triple DES) applica il DES tre volte con chiavi diverse: cifra con K1, decifra con K2, cifra con K3. Stessa macchina, chiave più lunga (fino a 168 bit, sicurezza effettiva circa 112). Ma è lento, con blocchi ancora da 64 bit: oggi è in pensione.'),
    p(`Perché «decifra» al centro? Con K1 = K2 = K3 le tre operazioni si annullano a due a due e resta il DES singolo: i sistemi vecchi continuano a funzionare. Con la chiave «${CHIAVE}» ripetuta tre volte il 3DES dà lo stesso cifrato dell'esempio, ${m(CIF)}. Ci servirà tra poco.`),
    p('L\'<b>AES</b> (Advanced Encryption Standard) è lo standard dal 2001, scelto con un concorso pubblico: vince l\'algoritmo Rijndael. Blocchi da 128 bit, chiavi da 128 a 256 bit. Si usa oggi in HTTPS, Wi-Fi, telefoni e dischi cifrati.'),
    p('Il problema che resta è un altro: come fanno Alice e Bob a scambiarsi la chiave? La risposta arriva con RSA, nei capitoli 7-9.'),

    // ------------------------------------------------------------------
    sez('Dal DES all\'AES: cosa resta, cosa cambia'),
    p('Chi ha capito un giro del DES ha capito come ragiona anche l\'AES. Il punto di questo capitolo è il <b>funzionamento</b>, non l\'algoritmo in sé.'),
    ricorda(ul([
      'tabelle di sostituzione;',
      'mescolamento dei bit;',
      'XOR con la chiave del giro;',
      'tanti giri;',
      'effetto valanga;',
      'blocchi e modalità (ECB, CBC).',
    ]), 'Restano le idee'),
    p('Cambiano i numeri e l\'organizzazione del blocco:'),
    tabella(['', 'DES (1977)', 'AES (2001)'], [
      ['Blocco', '64 bit (8 caratteri)', '128 bit (16 caratteri)'],
      ['Chiave', '56 bit', '128, 192 o 256 bit'],
      ['Giri', '16', '10, 12 o 14'],
      ['Come tratta il blocco', 'due metà che si scambiano (rete di Feistel)', 'una griglia 4 × 4 di byte'],
      ['Forza bruta', 'chiave trovata in 56 ore (1998)', 'fuori portata per qualunque computer di oggi'],
    ]),
    p('Ogni giro dell\'AES ha quattro passi con nomi propri: SubBytes (sostituisci), ShiftRows (sposta le righe), MixColumns (mescola le colonne), AddRoundKey (XOR con la chiave del giro). Sono gli stessi ingredienti con nomi diversi. Si spiega il DES e non direttamente l\'AES perché il DES si racconta tutto con bit, tabelle e XOR, mentre dentro l\'AES il mescolamento delle colonne usa un\'aritmetica sui byte più pesante.'),
    p('<b>L\'AES non è un DES migliorato: è un progetto nuovo con gli stessi ingredienti.</b>'),

    // ------------------------------------------------------------------
    sez('Provalo da terminale'),
    p('Si può rifare l\'esempio con OpenSSL, senza riscrivere l\'algoritmo. OpenSSL 3 non offre più il DES singolo senza il modulo «legacy»: si usa il 3DES con la stessa chiave ripetuta tre volte, che dà lo stesso risultato. Da riga di comando:'),
    codice(CMD_OPENSSL, 'terminale'),
    p(`La risposta è ${ev(CIF.toLowerCase())}, il cifrato dell'esempio. In PHP, in una riga:`),
    codice(CMD_PHP, 'cifra.php'),
    p('Con il padding disattivato (<code>-nopad</code>, <code>OPENSSL_ZERO_PADDING</code>) il messaggio deve essere lungo esattamente 8 byte, come «CIAO BOB». Nella pratica si lascia il padding attivo e si usa AES.'),

    // ------------------------------------------------------------------
    nota([
      '<p>Questo capitolo segue un solo filo e salta i dettagli. Chi vuole approfondire trova:</p>',
      ul([
        '<b>DES completo</b>: le tabelle di permutazione (IP, E, P, PC-1, PC-2), tutte e otto le tabelle di sostituzione, il calcolo passo passo delle chiavi dei giri, il codice PHP commentato. Nelle <a href="../modulo-6-des/slide-approfondimento.html">slide di approfondimento</a> e nel <a href="../modulo-6-des/simulazione-des.html">simulatore DES</a>.',
        `<b>S-DES</b>: la versione in miniatura del DES (blocco 8 bit, chiave 10 bit, 2 giri, 2 tabelle di sostituzione), abbastanza piccola da farla a mano. Ad esempio, con chiave 1010000010 il blocco 01110010 diventa ${TS.output}. Si prova con il <a href="../modulo-6-des/gioco-sdes-a-mano.html">gioco S-DES a mano</a>.`,
      ]),
    ].join(''), 'Per approfondire'),

    ricorda(ul([
      'Il testo diventa <b>bit</b>: 8 caratteri = un blocco da 64 bit.',
      'Il blocco si divide in <b>due metà</b>; per 16 giri si mescola, si sostituisce e si fa XOR con la chiave.',
      'La chiave genera <b>16 chiavi dei giri</b>; per decifrare si usano al contrario.',
      'Un bit cambiato dà un cifrato tutto diverso (<b>effetto valanga</b>); i messaggi lunghi si cifrano in CBC, non in ECB.',
      'Con 56 bit la forza bruta funziona (Deep Crack, 1998): oggi si usa <b>AES</b>.',
    ])),

    domande([
      `Scrivi in esadecimale il messaggio «${MSG}»: che codice ha la O? Quanti bit sono 8 caratteri?`,
      'Quali sono i tre ingredienti ripetuti in ogni giro? In quale capitolo hai già visto ciascuno?',
      'Scrivi le due formule di un giro (nuova sinistra, nuova destra). Quale delle due metà passa invariata?',
      'Una tabella di sostituzione riceve 011011: quale riga e quale colonna si leggono?',
      'Perché per decifrare si usano le stesse chiavi in ordine inverso? Perché F non deve essere invertibile?',
      'Cambiando un solo bit del messaggio cambia circa metà del cifrato. Come si chiama questo effetto? Perché è utile?',
      'Che differenza c\'è tra ECB e CBC? Perché il valore iniziale non deve essere segreto, ma deve cambiare a ogni messaggio?',
      'Quante chiavi ha il DES? Perché nel 1998 Deep Crack lo rese insicuro? Cosa si usa oggi?',
    ]),
    rimandi([
      ['../modulo-6-des/slide.html', 'Slide del modulo 6', 'l\'esempio «CIAO BOB» dall\'inizio alla fine'],
      ['../modulo-6-des/slide-approfondimento.html', 'Slide di approfondimento', 'DES completo con tutte le tabelle'],
      ['../modulo-6-des/simulazione-des.html', 'Simulatore DES: 16 giri', ''],
      ['../modulo-6-des/simulazione-sdes.html', 'Simulatore S-DES passo per passo', 'con input libero'],
      ['../modulo-6-des/gioco-sdes-a-mano.html', 'Gioco: S-DES a mano', 'chiave e blocco casuali, verifica a ogni passo'],
      ['../schede/sdes-a-mano.html', 'Scheda S-DES a mano', 'da stampare'],
      ['../lab-php/07-des-openssl/scheda.html', 'Lab PHP 07: DES e OpenSSL', 'openssl_encrypt, ECB contro CBC'],
      ['../quiz/quiz.html?modulo=6', 'Quiz del modulo 6', ''],
    ]),
  ].join('\n');
});
