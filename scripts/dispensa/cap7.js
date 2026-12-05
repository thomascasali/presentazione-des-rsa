const L = require('./lib');
const { C, A, capitolo, sez, sub, p, ul, ol, m, ev, formula, tabella, ricorda, errore, nota, esempio, codice, codiceDa, domande, rimandi, it } = L;

const mod = (a, n) => ((a % n) + n) % n;

const PHP_CHIAVI = `<?php
function mcd(int $a, int $b): int {
    while ($b !== 0) { [$a, $b] = [$b, $a % $b]; }
    return $a;
}

function inverso(int $e, int $phi): int {
    [$r0, $r1] = [$phi, $e];
    [$t0, $t1] = [0, 1];
    while ($r1 !== 0) {
        $q = intdiv($r0, $r1);
        [$r0, $r1] = [$r1, $r0 - $q * $r1];
        [$t0, $t1] = [$t1, $t0 - $q * $t1];
    }
    return (($t0 % $phi) + $phi) % $phi;   // t può essere negativo
}

function generaChiavi(int $p, int $q, int $e): array {
    $n = $p * $q;
    $phi = ($p - 1) * ($q - 1);
    if (mcd($e, $phi) !== 1) { throw new InvalidArgumentException('e non è coprimo con phi'); }
    $d = inverso($e, $phi);
    return ['pub' => [$e, $n], 'priv' => [$d, $n]];
}`;
const PHP_CIFRA = `<?php
// potenzaModulare() è quella di square-and-multiply (sezione di approfondimento)
function cifra(int $m, array $pub): int {
    return potenzaModulare($m, $pub[0], $pub[1]);      // c = m^e mod n
}

function decifra(int $c, array $priv): int {
    return potenzaModulare($c, $priv[0], $priv[1]);    // m = c^d mod n
}`;

module.exports = () => capitolo(7, 'RSA',
  'Il cifrario a chiave pubblica: chiavi, cifratura, firma digitale e perché non si rompe.', () => {
  // esempio principale: p = 3, q = 11, e = 3
  const K = C.rsa.genera(3n, 11n, 3n);
  if (K.n !== 33n || K.phi !== 20n || K.d !== 7n) throw new Error('cap7: chiavi 3/11');
  const G = (x) => { const t = String(x); return t.length > 4 ? t.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') : t; };
  const div = (a, n) => `${G(a)} = ${G(a / n)} × ${G(n)} + ${G(a % n)}`;
  // d con la tabellina: primo multiplo di e che supera di uno un multiplo di phi
  const tab = []; let dT = 0n;
  for (let i = 1n; i <= K.phi; i++) { tab.push(K.e * i); if ((K.e * i) % K.phi === 1n) { dT = i; break; } }
  if (dT !== K.d || tab[tab.length - 1] !== 21n || C.inversoModulare(K.e, K.phi) !== K.d) throw new Error('cap7: tabellina');
  if (C.potenzaModulare(3n, 7n, 33n) !== 9n || 3n ** 7n !== 2187n || 2187n !== 66n * 33n + 9n) throw new Error('cap7: resto');
  // la parola CIAO, lettera per lettera (A = 1 ... Z = 26)
  const PAR = 'CIAO';
  const LET = Array.from(PAR).map((l) => {
    const mm = BigInt(l.charCodeAt(0) - 64), c = C.rsa.cifra(mm, K.pub);
    return { l, m: mm, me: mm ** K.e, c, cd: c ** K.d, back: C.rsa.decifra(c, K.priv) };
  });
  if (LET.map((x) => x.c).join() !== '27,3,1,9' || LET.some((x) => x.back !== x.m || x.cd % K.n !== x.back)) throw new Error('cap7: CIAO');
  if (LET[1].cd !== 2187n) throw new Error('cap7: 3^7');
  const fissi = []; for (let mm = 1n; mm <= 26n; mm++) if (C.rsa.cifra(mm, K.pub) === mm) fissi.push(String.fromCharCode(64 + Number(mm)));
  if (fissi.join(',') !== 'A,J,K,L,U,V,W') throw new Error('cap7: lettere fisse');
  // le potenze di 2 per 33: alla 21 si torna a 2
  const pot2 = Array.from({ length: 21 }, (_, i) => C.potenzaModulare(2n, BigInt(i + 1), K.n));
  if (pot2[20] !== 2n || pot2[10] !== 2n || pot2[9] !== 1n || pot2[19] !== 1n) throw new Error('cap7: potenze di 2');
  for (let mm = 1n; mm < K.n; mm++) if (C.potenzaModulare(mm, K.e * K.d, K.n) !== mm) throw new Error('cap7: alla 21 non si torna');
  // firma: Bob firma B = 2
  const MB = 2n, SB = C.rsa.firma(MB, K.priv);
  if (SB !== 29n || MB ** K.d !== 128n || SB ** K.e !== 24389n || 24389n % K.n !== MB || !C.rsa.verifica(SB, MB, K.pub)) throw new Error('cap7: firma');
  // attacco: fattorizzare 33
  const ft = C.fattorizza(K.n);
  if (ft.fattori.join() !== '3,11' || C.inversoModulare(K.e, (ft.fattori[0] - 1n) * (ft.fattori[1] - 1n)) !== K.d) throw new Error('cap7: attacco');
  const cifre2048 = (1n << 2048n).toString().length;
  const cifreRad = (1n << 1023n).toString().length;
  // per approfondire: l'esempio con 61 e 53
  const K2 = C.rsa.genera(61n, 53n, 17n);
  const M2 = 65n, C2 = C.rsa.cifra(M2, K2.pub);
  if (K2.n !== 3233n || K2.phi !== 3120n || K2.d !== 2753n || C2 !== 2790n || C.rsa.decifra(C2, K2.priv) !== M2) throw new Error('cap7: 61/53');
  const blocchi = ['0309', '0115'].map((b) => BigInt(b)), bc = blocchi.map((b) => C.rsa.cifra(b, K2.pub));
  if (blocchi.some((b, i) => C.rsa.decifra(bc[i], K2.priv) !== b)) throw new Error('cap7: blocchi');
  const KED2 = (K2.e * K2.d - 1n) / K2.phi;
  // esercizi di fine capitolo: p = 5, q = 7, e = 5
  const K3 = C.rsa.genera(5n, 7n, 5n), C3 = C.rsa.cifra(2n, K3.pub);
  if (K3.n !== 35n || K3.phi !== 24n || K3.d !== 5n || C3 !== 32n || C.rsa.decifra(C3, K3.priv) !== 2n) throw new Error('cap7: esercizi');
  // prodotto in modulo
  const tabProd = (n) => {
    const nums = Array.from({ length: n - 1 }, (_, i) => i + 1);
    return { head: ['×', ...nums.map(String)], rows: nums.map((a) => [String(a), ...nums.map((b) => String((a * b) % n))]), n };
  };
  const t7 = tabProd(7), t8 = tabProd(8);
  const inv7 = [1, 2, 3, 4, 5, 6].map((a) => [String(a), String([1, 2, 3, 4, 5, 6].find((x) => (a * x) % 7 === 1))]);
  // Euclide 3120, 17
  const passiEuc = []; { let a = 3120, b = 17; while (b) { const q = Math.floor(a / b), r = a % b; passiEuc.push([`${a} = ${q} · ${b} + ${r}`, String(a), String(b), String(q), String(r)]); a = b; b = r; } }
  const ee = C.euclideEsteso(3120n, 17n);
  const inv = C.inversoModulare(17n, 3120n);
  if (inv !== 2753n || (17n * inv) % 3120n !== 1n) throw new Error('cap7: inverso');
  const mn = (x) => String(x).replace('-', '−');
  const righeEE = ee.passi.map((s) => [String(s.i), s.q === null ? '—' : String(s.q), String(s.r), mn(s.s), mn(s.t)]);
  // phi
  const coprimi15 = []; for (let a = 1; a <= 15; a++) if (Number(C.mcd(a, 15)) === 1) coprimi15.push(a);
  // Eulero
  const eul = (a, n) => C.potenzaModulare(BigInt(a), 8n, BigInt(n));
  // square and multiply
  const pm = C.potenzaModularePassi(65n, 17n, 3233n);
  if (pm.risultato !== 2790n) throw new Error('cap7: potenza');
  const naive = (65n ** 17n).toString();
  const cifreRsa = Math.floor(2048 * 65537 * Math.log10(2)) + 1;
  const ftA = C.fattorizza(3233n), ftB = C.fattorizza(1000003n * 1000033n);

  if (pm.risultato !== C2) throw new Error('cap7: square-and-multiply');
  if (inv !== K2.d) throw new Error('cap7: d dell\'esempio 61/53');
  return [
    sez('Il problema della chiave condivisa'),
    p('Con un cifrario simmetrico mittente e destinatario hanno <b>la stessa chiave</b>. Ma come se la scambiano, se il canale non è sicuro? Ci sono due problemi: distribuire la chiave in modo sicuro, e gestire un numero di chiavi che cresce con il quadrato delle persone (n(n−1)/2, come si è visto nel capitolo 0: 4950 chiavi per 100 persone). La soluzione di RSA: due chiavi diverse, una pubblica e una privata.'),

    sez('Come nasce la chiave pubblica'),
    tabella(['Anno', 'Evento'], [
      ['1973', 'Clifford Cocks, al GCHQ britannico, ideò un sistema equivalente a RSA. Rimase segreto fino al 1997.'],
      ['1976', 'Diffie e Hellman (con Merkle) pubblicano «New Directions in Cryptography»: scambio di chiavi su canale pubblico.'],
      ['1977', 'Rivest, Shamir e Adleman, al MIT, inventano RSA. Descrizione formale nel 1978.'],
      ['2000', 'Scade il brevetto statunitense di RSA: l\'algoritmo diventa libero.'],
    ]),
    p('RSA sono le iniziali dei tre autori: Rivest, Shamir, Adleman. Diffie e Hellman propongono l\'idea e un metodo per accordarsi su una chiave; RSA è il primo cifrario a chiave pubblica pubblicato che serve anche per cifrare e firmare.'),

    sez('Due chiavi: una pubblica, una privata'),
    p('Bob genera le due chiavi e pubblica la chiave pubblica. Alice cifra il messaggio con la pubblica di Bob; il messaggio cifrato circola in chiaro sulla rete; solo Bob lo decifra con la sua privata.'),
    ul([
      '<b>Il lucchetto aperto</b>: la chiave pubblica è un lucchetto aperto. Chiunque può chiuderlo, solo Bob ha la chiave per riaprirlo.',
      '<b>Condizione</b>: dalla chiave pubblica non deve essere possibile ricavare quella privata (se non con un lavoro impraticabile).',
    ]),

    sez('Il resto della divisione'),
    p('Per RSA serve un solo calcolo nuovo, e lo fai già con l\'orologio: sono le 10, tra 5 ore non sono le 15 ma le 3. Hai tenuto il <b>resto</b> della divisione per 12 (15 = 1 × 12 + 3). Si scrive <b>15 mod 12 = 3</b>.'),
    p(`In RSA si fa lo stesso, con un numero n al posto di 12. Per esempio ${div(2187n, 33n)}, quindi ${ev('2187 mod 33 = 9')}. RSA usa solo due operazioni: <b>elevare a potenza</b> e <b>prendere il resto</b>. Il resto è sempre minore di n, quindi i numeri non scappano mai.`),

    sez('Le chiavi di Bob, con un esempio a mano'),
    p('Tutto il capitolo segue un solo esempio, abbastanza piccolo da farlo con la calcolatrice. Nella realtà p e q hanno più di 300 cifre. Bob prepara le chiavi in cinque passi.'),
    tabella(['Passo', 'Che cosa fa Bob', 'Nell\'esempio'], [
      ['1', 'Sceglie due numeri primi p e q e li tiene segreti', `p = 3, q = 11 (primi: ${C.isPrimo(3)}, ${C.isPrimo(11)})`],
      ['2', 'Li moltiplica: n = p × q (pubblico)', `n = 3 × 11 = ${K.n}`],
      ['3', 'Calcola φ = (p − 1) × (q − 1) (si legge «fi», segreto: serve conoscere p e q)', `φ = 2 × 10 = ${K.phi}`],
      ['4', 'Sceglie e: un numero senza divisori in comune con φ', `e = ${K.e} (con ${K.phi} va bene; 2 e 5 no)`],
      ['5', 'Trova d con la tabellina: e × d deve essere 1 in più di un multiplo di φ', `d = ${K.d}`],
    ]),
    p(`La tabellina del ${K.e}: ${tab.map((v, i) => `${K.e}×${i + 1} = ${v}`).join(', ')}. L'ultimo risultato, ${tab[tab.length - 1]} = ${K.phi} + 1, è 1 in più di un multiplo di ${K.phi}: quindi d = ${K.d}. Con e = 2 il passo 5 non funzionerebbe: 2 × d è sempre pari e non può valere 21, 41, 61…`),
    ricorda(`<b>Chiave pubblica</b> (la vedono tutti): e = ${K.e}, n = ${K.n}. <b>Chiave privata</b> (solo Bob): d = ${K.d}, n = ${K.n}. Bob butta via ${K.p}, ${K.q} e ${K.phi}: gli bastano d e n.`, 'Le due chiavi'),

    sez('Cifrare: Alice scrive «CIAO»'),
    formula(`Cifratura: <b>c = m<sup>e</sup> mod n</b> &nbsp;&nbsp;&nbsp; cioè: eleva alla ${K.e}, poi tieni il resto della divisione per ${K.n}`),
    p('Le lettere diventano numeri: A = 1, B = 2, … Z = 26, tutti minori di 33. Alice usa soltanto la chiave pubblica di Bob: chiunque potrebbe fare lo stesso calcolo.'),
    tabella(['Lettera', 'm', `m${'³'}`, 'Divisione per 33', 'Cifrato c'], LET.map((x) => [x.l, String(x.m), G(x.me), div(x.me, K.n), String(x.c)]), { mono: true, center: true }),
    p(`Alice spedisce ${ev(LET.map((x) => x.c).join(' '))}.`),
    errore(`Con numeri così piccoli alcune lettere non cambiano: ${fissi.join(', ')}. Inoltre ogni lettera dà sempre lo stesso numero: cifrare lettera per lettera è una <b>sostituzione monoalfabetica</b>, rompibile con le frequenze (capitolo 1). È un limite dell'esempio giocattolo.`),

    sez('Decifrare: Bob ritrova «CIAO»'),
    formula(`Decifratura: <b>m = c<sup>d</sup> mod n</b> &nbsp;&nbsp;&nbsp; cioè: eleva alla ${K.d}, poi tieni il resto della divisione per ${K.n}`),
    tabella(['c', `c${'⁷'}`, 'Divisione per 33', 'Numero', 'Lettera'], LET.map((x) => [String(x.c), G(x.cd), div(x.cd, K.n), String(x.back), x.l]), { mono: true, center: true }),
    p(`Per esempio ${m('3⁷ = 2187')}, e ${m(div(2187n, 33n))}: resto 9, cioè la lettera I (è il 2187 già visto). Chi intercetta ${LET.map((x) => x.c).join(' ')} conosce la chiave pubblica (${K.e} e ${K.n}), ma senza il ${K.d} non sa tornare indietro. Con numeri veri le potenze sarebbero enormi: il computer prende il resto a ogni passo (potenza modulare, nell'approfondimento).`),

    sez('Perché si torna indietro'),
    p(`Cifrare eleva alla ${K.e}, decifrare alla ${K.d}: in tutto si eleva alla ${K.e} × ${K.d} = ${K.e * K.d}. Prendiamo il numero 2 e scriviamo le sue potenze, tenendo sempre il resto per ${K.n}:`),
    tabella(['Potenza', ...pot2.slice(0, 11).map((_, i) => String(i + 1))], [['Resto', ...pot2.slice(0, 11).map(String)]], { mono: true, center: true }),
    tabella(['Potenza', ...pot2.slice(11).map((_, i) => String(i + 12))], [['Resto', ...pot2.slice(11).map(String)]], { mono: true, center: true }),
    p(`Per il 2 il giro si chiude già alla potenza 10 (resto 1). In generale con il resto per ${K.n} le potenze si ripetono ogni <b>${K.phi}</b> passi, e per alcuni numeri anche prima. Per questo alla potenza <b>${K.e * K.d} = ${K.phi} + 1</b> si ritrova il numero di partenza: ${ev('2²¹ mod 33 = ' + pot2[20])}. Vale per tutti i numeri da 1 a 32 (controllato uno per uno).`),
    ricorda(`Bob ha scelto d in modo che ${K.e} × ${K.d} sia 1 in più di un multiplo di ${K.phi}. Per questo cifrare e decifrare si annullano. E solo chi conosce p e q può calcolare ${K.phi}. Perché proprio ${K.phi} = (3 − 1) × (11 − 1)? È un teorema di Eulero: nell'approfondimento.`, 'Il trucco'),

    sez('La firma digitale: stesse chiavi, ruoli invertiti'),
    p('Se si applica la chiave <b>privata</b> al messaggio, chiunque può controllare il risultato con la chiave <b>pubblica</b>. Solo chi possiede d può produrre una firma che la chiave pubblica verifica: è la prova dell\'autore e dell\'integrità.'),
    tabella(['Passo', 'Operazione', 'Chiave'], [
      ['Firma', 's = m^d mod n', 'privata'],
      ['Invio', '(messaggio m, firma s)', ''],
      ['Verifica', 's^e mod n', 'pubblica'],
      ['Esito', 'se è uguale a m, la firma è autentica', ''],
    ]),
    p(`Bob firma la lettera B = ${MB}: ${MB}${'⁷'} = ${MB ** K.d}, e ${m(div(MB ** K.d, K.n))}, quindi la firma è ${ev(String(SB))}. Chiunque verifica: ${SB}${'³'} = ${G(SB ** K.e)}, e ${m(div(SB ** K.e, K.n))}, quindi ${ev(String(C.potenzaModulare(SB, K.e, K.n)))}, cioè B. Se qualcuno modifica m, la verifica fallisce. Funziona per lo stesso motivo di prima: in tutto si eleva alla ${K.e * K.d}.`),
    sub('Si firma l\'impronta, non il documento'),
    p('Firmare direttamente un documento lungo richiederebbe molti blocchi RSA, lenti. Si firma invece una sua <b>impronta</b> (hash) di lunghezza fissa. Chi riceve ricalcola l\'impronta, applica la chiave pubblica alla firma e confronta i due risultati (capitolo 8).'),
    sub('Chi può fare cosa'),
    tabella(['Obiettivo', 'Chi opera', 'Chiave usata', 'Chi controlla', 'Chiave usata'], [
      ['Riservatezza (cifrare)', 'Mittente', 'Pubblica del destinatario', 'Destinatario (decifra)', 'Privata del destinatario'],
      ['Autenticità (firmare)', 'Autore', 'Privata dell\'autore', 'Chiunque (verifica)', 'Pubblica dell\'autore'],
    ]),
    p('Tutti possono cifrare per Bob e verificare le firme di Bob: serve solo la sua chiave pubblica. Solo Bob può decifrare i messaggi per Bob e firmare a nome di Bob: serve la sua chiave privata. Cifrare e firmare si possono combinare: firma con la propria privata e cifra con la pubblica del destinatario.'),

    sez('Sicurezza: fattorizzare n'),
    p(`L'attaccante vede n = ${K.n} ed e = ${K.e}. Se fattorizza n ricava φ, poi d, e legge tutto. Con n = ${K.n} è immediato: dividendo per tentativi trova ${ev(ft.fattori.join(' × '))} dopo ${ft.tentativi} tentativi. Da lì φ = ${ft.fattori[0] - 1n} × ${ft.fattori[1] - 1n} = ${K.phi}, la tabellina del ${K.e} dà d = ${K.d}: la chiave privata, senza che Bob abbia fatto niente. Per numeri grandi d si trova con Euclide esteso (approfondimento in fondo al capitolo).`),
    sub('Con 2048 bit: un altro mondo'),
    tabella(['', 'Esempio', 'RSA-2048'], [
      ['Cifre di n', '2 (n = ' + K.n + ')', String(cifre2048)],
      ['Divisioni per tentativi (circa √n/2)', String(ft.tentativi), 'circa 10^' + (cifreRad - 1)],
    ], { mono: true }),
    p(`Anche a un miliardo di miliardi (10^18) di divisioni al secondo servirebbero circa 10^${cifreRad - 19} secondi. L\'età dell\'universo è circa 4·10^17 secondi. Esistono algoritmi molto più rapidi della divisione per tentativi, ma restano impraticabili a questa dimensione.`),
    sub('I record di fattorizzazione'),
    tabella(['Numero', 'Cifre', 'Bit', 'Fattorizzato', 'Calcolo'], [
      ['RSA-129', '129', '426', '1994', ''], ['RSA-768', '232', '768', '2009', ''], ['RSA-240', '240', '795', '2019', ''], ['RSA-250', '250', '829', '2020', '2.700 anni-core'],
      ['RSA-260', '260', '862', '3 set. 2026', '4.900 GPU-giorni'], ['RSA-896', '270', '896', '19 set. 2026', '30 GPU-anni'], ['RSA-2048', '617', '2048', 'non fattorizzato', ''],
    ], { mono: true, center: true }),
    p('Fino al 2020 il record era RSA-250, costato circa 2700 anni-core di calcolo su tanti computer. Nel settembre 2026 il record è salito in poche settimane. RSA-260 (862 bit) è stato fattorizzato il 3 settembre 2026 da Eric Lu (Cognition) con un programma per GPU scritto con l\'agente Devin, in circa 4900 GPU-giorni. RSA-896 (896 bit, 270 cifre) è stato fattorizzato il 19 settembre 2026 da Stephen A. Weis (Anthropic) con l\'aiuto di Claude: circa 30 GPU-anni, fino a 2048 GPU per circa 10 giorni, su capacità inutilizzata. Il record pubblico oggi è quindi <b>RSA-896</b>. Un RSA-2048 è molto più grande: la difficoltà cresce in modo rapidissimo con i bit. Fonti: sfide RSA Laboratories; annunci dei team di ricerca per i record fino al 2020; annunci di Eric Lu e di Stephen A. Weis per RSA-260 e RSA-896.'),
    sub('Cosa ha reso possibile il record'),
    p('In settembre il record è passato da 829 a 896 bit. Il merito è dell\'<b>hardware</b> (le GPU) e del <b>software scritto con l\'aiuto dell\'IA</b>. Non c\'è una matematica nuova: l\'algoritmo è lo stesso del 2020, il crivello dei campi di numeri.'),
    sub('L\'IA ha rotto RSA-2048?'),
    p('A fine novembre 2026 sui social è circolata la voce che un laboratorio di IA avesse rotto RSA-2048, rilanciata anche da una persona molto famosa. La risposta, per quanto si sa pubblicamente, è <b>no</b>: nessuna fattorizzazione di RSA-2048 è stata pubblicata. Una voce, anche se rilanciata da un personaggio noto, resta una voce. La prova sarebbe semplice: basterebbero i <b>due fattori primi</b> pubblicati. Chiunque può moltiplicarli e controllare che il risultato sia proprio il numero RSA-2048. Senza i fattori non c\'è nessuna prova pubblica. Ma il 2 dicembre 2026 è arrivato un avviso ufficiale, descritto qui sotto: il verdetto è quindi <b>nessuna rottura pubblica di RSA-2048, ma scoperte dell\'IA non rese pubbliche segnalate dalla NSA</b>.'),
    sub('2 dicembre 2026: l\'avviso della NSA'),
    ul([
      '<b>La NSA</b> scrive che le aziende di IA più avanzate le hanno comunicato, in modo responsabile, «scoperte recenti che impattano la sicurezza di alcuni sistemi crittografici in uso». Chiede ai sistemi di sicurezza nazionale di «accelerare immediatamente» il passaggio al post-quantistico e aggiunge che gli avversari raccolgono già dati cifrati per decifrarli in futuro.',
      '<b>Le aziende</b>: Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI e Oracle «sostengono con forza» la migrazione agli standard post-quantistici del NIST «il prima possibile». Non dicono chi abbia fatto le scoperte né quali siano: non sono pubbliche.',
      '<b>Il governo</b>: una dichiarazione congiunta di NSA, CISA e Office of the National Cyber Director dice che questi progressi «non rappresentano una minaccia immediata e diffusa».',
    ]),
    p('Le indicazioni della NSA non dicono che RSA sia stato rotto. Come soluzione temporanea suggeriscono chiavi più grandi, per esempio RSA a 3072 bit. Il CEO di Cloudflare, Matthew Prince, ha scritto di considerare a rischio tutto ciò che usa RSA o le curve ellittiche e di chiamare il post-quantistico «forse, più correttamente, post-IA»; Cloudflare ha anticipato al 2027 la sua migrazione completa. Non è noto se l\'avviso riguardi gli articoli di Anthropic sui reticoli del 30 novembre 2026.'),
    p('Applichiamo la lista di controllo (descritta più sotto): la <b>fonte primaria</b> c\'è; i <b>risultati verificabili</b> no, perché non sono pubblici; gli <b>esperti indipendenti</b> non servono per capire il tono, perché è lo stesso governo a parlare di minaccia non immediata. Conclusione: non si sa che cosa sia stato scoperto, ma tutti dicono di migrare adesso. Perché migrare se non c\'è una minaccia immediata? Perché si raccoglie oggi e si decifra domani, e la migrazione richiede anni.'),
    sub('Quanto manca a 2048 bit'),
    p('Con una stima del lavoro del crivello dei campi di numeri, e prendendo RSA-896 come unità, RSA-1024 costa circa 30 volte di più e RSA-2048 circa 35 miliardi di volte di più. Con 30 GPU-anni per RSA-896 si arriva a circa mille miliardi di GPU-anni. È una stima, ma basta per capire: l\'IA ha accelerato il lavoro portando il software sulle GPU, non ha cambiato la matematica. RSA-1024 va abbandonato. RSA-2048 regge, per quanto si sa pubblicamente: l\'avviso della NSA parla di scoperte non pubbliche, che questa stima non può includere.'),
    sub('Cosa ha fatto davvero l\'IA in crittografia'),
    ul([
      '<b>HAWK</b> (luglio 2026): trovato un attacco migliore a uno schema di firma post-quantistico candidato al concorso NIST. Per HAWK-256 lo sforzo per trovare la chiave scende da 2<sup>64</sup> a 2<sup>38</sup>. Lo schema non è in uso.',
      '<b>AES ridotto</b>: attacco a un AES-128 con 7 giri su 10, da 200 a 800 volte più veloce dei precedenti, ma servono 2<sup>105</sup> testi scelti: impraticabile. L\'AES completo è intatto.',
      '<b>Reticoli</b> (30 novembre 2026): quattro articoli teorici, con dimostrazioni verificate al computer. Riguardano la matematica di ML-KEM e ML-DSA, senza effetti alle dimensioni usate davvero. Di RSA non parlano.',
    ]),
    p('Tre risultati reali, <b>impatto pratico: nessuno</b>. Il principio di Kerckhoffs al lavoro: gli algoritmi sono pubblici e vengono messi alla prova, ora anche dall\'IA, prima di essere usati.'),
    sub('Come leggere una notizia di crittografia'),
    ol([
      '<b>Fonte primaria</b>: c\'è un articolo o un annuncio del gruppo che ha fatto il lavoro?',
      '<b>Risultati verificabili</b>: sono pubblicati? Per RSA: i due fattori primi.',
      '<b>Ripetibilità</b>: altri possono ripetere il risultato?',
      '<b>Esperti indipendenti</b>: che cosa dicono i crittografi che non hanno interessi in gioco?',
    ]),
    p('Il rischio vero è il «raccogli oggi, decifra domani»: chi registra dati cifrati ora potrà leggerli in futuro, con un computer quantistico o con scoperte non ancora pubbliche, come segnala la NSA. Per questo si migra al post-quantistico (ML-KEM), come spiegato nelle sezioni sull\'algoritmo di Shor e sulla crittografia post-quantistica.'),
    sub('Dimensioni consigliate'),
    tabella(['Modulo RSA', 'Sicurezza equivalente', 'Giudizio'], [
      ['1024 bit', '80 bit', 'Non più accettabile'], ['2048 bit', '112 bit', 'Minimo attuale'], ['3072 bit', '128 bit', 'Consigliato per i nuovi sistemi'], ['7680 bit', '192 bit', 'Alta sicurezza'], ['15360 bit', '256 bit', 'Massima sicurezza (poco pratico)'],
    ], { mono: true }),
    p('Valori della raccomandazione NIST SP 800-57. «Sicurezza equivalente» indica un lavoro paragonabile alla forza bruta su una chiave simmetrica di quella lunghezza. Per avere la stessa sicurezza di AES a 128 bit serve una chiave RSA di 3072 bit: un motivo in più per usare RSA solo dove serve.'),

    sez('RSA «da libro» è insicuro'),
    p('Se a ogni messaggio corrisponde sempre lo stesso cifrato (RSA <b>deterministico</b>), l\'attaccante può provare tutti i messaggi possibili con la chiave pubblica e confrontare i risultati con il cifrato intercettato. Con messaggi di poche possibilità («sì» o «no») basta provarli tutti.'),
    tabella(['Problemi dell\'RSA «da libro»', 'Rimedio: il padding'], [
      ['Deterministico: stessa m, stesso c', '<b>OAEP</b> per cifrare: aggiunge casualità e struttura (RFC 8017)'],
      ['Messaggi corti: se m^e < n basta una radice e-esima, senza modulo', '<b>PSS</b> per firmare (RFC 8017)'],
      ['Malleabile: dai cifrati si costruiscono altri cifrati validi', 'Si usa sempre una libreria collaudata (OpenSSL), mai codice scritto a mano'],
    ].map((r) => r.map((x) => L.raw(x)))),
    errore('Il nostro RSA giocattolo è ottimo per capire, ma non va mai usato per proteggere dati reali: numeri piccoli, nessun padding.', 'Attenzione'),

    sez('Il computer quantistico e l\'algoritmo di Shor'),
    p('Nel 1994 Peter Shor mostrò che un computer quantistico abbastanza grande potrebbe fattorizzare n in tempo polinomiale: RSA non reggerebbe. I computer quantistici attuali sono però lontanissimi dalle dimensioni richieste (le stime parlano di un numero enorme di qubit fisici corretti dagli errori): nessun risultato pubblico rompe oggi RSA-2048. Il NIST ha standardizzato nel 2024 i primi algoritmi di crittografia post-quantistica (FIPS 203, 204, 205). Dopo l\'avviso della NSA del 2 dicembre 2026 l\'invito non è più pianificare, ma migrare subito: la sezione seguente spiega come.'),

    sez('Crittografia post-quantistica'),
    sub('Cambiare il problema difficile'),
    p('RSA si regge sulla <b>fattorizzazione</b>, che l\'algoritmo di Shor risolverebbe in fretta su un computer quantistico. La crittografia post-quantistica non cambia la chiave: cambia il <b>problema difficile</b> su cui si appoggia. Usa problemi che, per quanto si sa, nemmeno un computer quantistico risolve in tempi ragionevoli.'),
    p('Il più usato è quello dei <b>reticoli</b>. Un reticolo è una griglia regolare di punti. Si prende un punto vicino alla griglia, spostato un poco da un «rumore», e si chiede qual è il punto della griglia più vicino. In 2 dimensioni è un gioco: si vede a occhio. Con una griglia storta in centinaia di dimensioni diventa impraticabile, anche per un computer quantistico (per quanto si sa).'),
    tabella(['Standard NIST (agosto 2024)', 'A cosa serve', 'Su cosa si basa'], [
      ['ML-KEM (FIPS 203)', 'Scambiare una chiave segreta', 'Reticoli'],
      ['ML-DSA (FIPS 204)', 'Firmare', 'Reticoli'],
      ['SLH-DSA (FIPS 205)', 'Firmare', 'Funzioni di hash'],
    ]),
    sub('Già in uso, e il prezzo'),
    p('Il post-quantistico non è un progetto futuro. <b>Chrome</b>, dalla versione 131 (fine 2024), negozia di default in TLS lo scambio ibrido X25519 + ML-KEM-768, e Cloudflare lo supporta. <b>Signal</b> usa PQXDH dal 2023; <b>iMessage</b> usa PQ3 dal 2024. Il prezzo sono le chiavi più grandi: una chiave pubblica ML-KEM-768 è di 1184 byte, contro i 256 byte di un modulo RSA-2048.'),
    sub('Lo schema ibrido: due lucchetti'),
    p('Come nella scatola con il doppio lucchetto del capitolo 0, la scatola ha due lucchetti di tipo diverso: uno classico (X25519) e uno post-quantistico (ML-KEM). I due segreti si combinano: per leggere bisogna rompere <b>entrambi</b>. Se l\'algoritmo nuovo, ancora giovane, avesse un difetto, resta la protezione di quello classico; se il classico cadesse, resta quella post-quantistica.'),
    sub('Perché adesso'),
    p('Chi registra oggi dati cifrati potrà leggerli in futuro («raccogli oggi, decifra domani»), e cambiare i sistemi richiede anni. Per questo la NSA, il 2 dicembre 2026, ha chiesto di accelerare, anche se la minaccia non è immediata. Il CEO di Cloudflare chiama il post-quantistico «forse, più correttamente, post-IA».'),

    sez('RSA e DES a confronto'),
    tabella(['', 'DES / AES (simmetrico)', 'RSA (asimmetrico)'], [
      ['Chiavi', 'Una sola, segreta, condivisa', 'Due: pubblica e privata'],
      ['Problema principale', 'Scambiare la chiave', 'Lentezza e dimensione dei numeri'],
      ['Velocità', 'Molto alta', 'Molto più bassa (ordini di grandezza)'],
      ['Messaggi', 'Lunghi quanto serve', 'Brevi: minori di n'],
      ['Usi tipici', 'Cifrare i dati', 'Scambiare chiavi, firmare'],
      ['Sicurezza', 'Forza bruta sulla chiave', 'Fattorizzazione di n'],
    ]),
    p('I due sistemi si completano: RSA risolve lo scambio della chiave, il cifrario simmetrico fa il lavoro pesante. È la crittografia ibrida del capitolo 8: così funzionano HTTPS e SSH.'),

    sez('Approfondimento: gli attrezzi della matematica'),
    p('Fin qui l\'esempio con 3 e 11 si è fatto con la calcolatrice. Questa parte riunisce la matematica completa che sta sotto RSA, un ingrediente alla volta, e la usa per rifare l\'esempio con numeri un po\' più grandi (p = 61, q = 53). Le slide di approfondimento (<a href="../modulo-7-rsa/slide-approfondimento.html">slide-approfondimento</a>) seguono lo stesso ordine.'),
    tabella(['Ingrediente', 'A che cosa serve'], [
      ['Aritmetica modulare', 'I numeri «girano», come su un orologio: tutti i calcoli di RSA sono resti'],
      ['MCD e numeri coprimi', 'Verificare che e sia utilizzabile (Euclide)'],
      ['Inverso modulare', 'Calcolare la chiave privata d (Euclide esteso)'],
      ['Funzione φ di Eulero', 'Il numero «segreto» φ(n) per n = p · q e il perché RSA funziona'],
      ['Potenza modulare', 'Cifrare e decifrare con numeri enormi (square-and-multiply)'],
      ['Funzione con botola', 'Facile in un verso, difficile nell\'altro: la sicurezza'],
    ]),
    sub('Resti e congruenze'),
    p('L\'orologio visto sopra, in notazione matematica:'),
    ul([
      '<b>a mod n</b> è il resto della divisione di a per n, sempre compreso tra 0 e n − 1.',
      '<b>a ≡ b (mod n)</b> («a è congruo a b modulo n») significa che a e b hanno lo stesso resto: stanno sulla stessa lancetta.',
    ]),
    tabella(['a', 'n', 'a mod n', 'Spiegazione'], [
      ['17', '5', String(mod(17, 5)), '17 = 3 · 5 + 2'],
      ['100', '7', String(mod(100, 7)), '100 = 14 · 7 + 2'],
      ['−3', '26', String(mod(-3, 26)), '−3 + 26 = 23 (resto sempre non negativo)'],
      ['3233', '61', String(mod(3233, 61)), '3233 = 53 · 61 + 0: 3233 è multiplo di 61'],
    ], { mono: true, center: true }),
    errore('Le funzioni <code>%</code> di PHP e JavaScript restituiscono un resto negativo se il dividendo è negativo (<code>-3 % 26</code> vale −3). Il resto matematico va ricavato con <code>(($a % $n) + $n) % $n</code>.'),

    sez('Calcolare in modulo senza numeri enormi'),
    p('Si può <b>ridurre prima</b> e calcolare dopo:'),
    formula('(a · b) mod n = ((a mod n) · (b mod n)) mod n'),
    p('La regola vale per somma, sottrazione e prodotto. La divisione no: per dividere serve l\'inverso, che vediamo tra poco.'),
    esempio('(123 · 456) mod 7', [
      p(`Strada lunga: 123 · 456 = ${it(123 * 456)}, poi ${it(123 * 456)} mod 7 = ${(123 * 456) % 7}. Strada breve: 123 mod 7 = ${123 % 7}, 456 mod 7 = ${456 % 7}, quindi (${123 % 7} · ${456 % 7}) mod 7 = ${((123 % 7) * (456 % 7)) % 7}. Il risultato è lo stesso, ma i numeri non crescono mai. Questa è la proprietà che permetterà di calcolare potenze enormi.`),
    ].join('')),

    sez('L\'inverso moltiplicativo e la tabella del prodotto'),
    p('L\'<b>inverso</b> di a modulo n è il numero x tale che <b>a · x ≡ 1 (mod n)</b>. È come «dividere per a»: in RSA serve per ricavare la chiave privata. Per esempio 3 · 5 = 15 ≡ 1 (mod 7), quindi l\'inverso di 3 modulo 7 è 5.'),
    ricorda('L\'inverso di a modulo n esiste se e solo se <b>MCD(a, n) = 1</b>, cioè se a e n sono coprimi.', 'Quando esiste'),
    p('Per vedere chi ha un inverso si cerca il numero 1 in ogni riga della tabella del prodotto. Modulo 7 (primo) ogni riga contiene un 1; modulo 8 le righe dei numeri pari non ne contengono.'),
    tabella(t7.head, t7.rows, { mono: true, center: true, stretta: true, ev: (i, j, c) => j > 0 && c === '1', didascalia: 'Tabella del prodotto modulo 7. Ogni numero ha un inverso: gli 1 sono evidenziati.' }),
    tabella(t8.head, t8.rows, { mono: true, center: true, stretta: true, ev: (i, j, c) => j > 0 && c === '1', didascalia: 'Tabella del prodotto modulo 8. I numeri pari (2, 4, 6) non hanno un 1 nella riga: non hanno inverso, perché non sono coprimi con 8.' }),

    sez('Numeri primi e coprimi'),
    ul([
      '<b>Primo</b>: ha solo due divisori, 1 e se stesso. 2, 3, 5, 7, 11, … 53, 61.',
      '<b>Coprimi</b>: due numeri sono coprimi se non hanno fattori in comune, cioè se hanno <b>MCD = 1</b>. 8 e 15 sono coprimi anche se nessuno dei due è primo.',
    ]),

    sez('Il massimo comun divisore'),
    p('MCD(a, b) è il più grande numero che divide sia a sia b. Il metodo della scuola scompone in fattori primi e prende quelli comuni: 36 = 2²·3² e 60 = 2²·3·5, quindi MCD = 2² · 3 = 12. Ma scomporre è lento per numeri grandi, e per RSA servono numeri con centinaia di cifre: bisogna calcolare il MCD <b>senza</b> fattorizzare.'),
    sub('L\'algoritmo di Euclide'),
    ricorda('MCD(a, b) = MCD(b, a mod b). Un numero che divide a e b divide anche il resto: si rimpicciolisce il problema finché il resto è zero. L\'ultimo resto diverso da zero è il MCD.', 'Idea di Euclide'),
    esempio('MCD(3120, 17)', [
      p('Si divide, si prende il resto, si scala di un posto (il divisore diventa dividendo, il resto diventa divisore):'),
      tabella(['Divisione', 'a', 'b', 'Quoziente', 'Resto'], passiEuc, { mono: true, center: true, ev: (i, j) => i === passiEuc.length - 2 && j === 4 }),
      p(`L'ultimo resto diverso da zero è 1: MCD(3120, 17) = ${ev('1')}. I due numeri sono coprimi.`),
    ].join('')),

    sez('Euclide esteso e l\'inverso'),
    p('Oltre al MCD, l\'algoritmo può fornire due interi <b>s</b> e <b>t</b> tali che <b>MCD(a, b) = a·s + b·t</b> (i coefficienti di Bézout). Si mantengono, accanto ai resti, due colonne s e t con la stessa regola dei resti: ogni riga si ottiene sottraendo, dalla riga di due posizioni prima, il quoziente per la riga precedente. Si parte da (r, s, t) = (a, 1, 0) e (b, 0, 1).'),
    esempio('i coefficienti di Bézout di 3120 e 17', [
      tabella(['Passo', 'Quoziente q', 'Resto r', 's', 't'], righeEE, { mono: true, center: true, ev: (i) => i === ee.passi.length - 2 }),
      p(`Nella penultima riga il resto è 1, con s = 2 e t = −367: ${ev('1 = 3120 · 2 + 17 · (−367)')}. Si verifica: 6240 − 6239 = 1.`),
    ].join('')),
    sub('Dall\'esteso all\'inverso'),
    p('Da 1 = 3120·s + 17·t, lavorando modulo 3120 il primo termine sparisce e resta 17·t ≡ 1: <b>t è l\'inverso di 17 modulo 3120</b>. Qui t = −367, che modulo 3120 vale 3120 − 367 = 2753.'),
    p(`Verifica: 17 · 2753 = ${it(17 * 2753)} = ${Math.floor(17 * 2753 / 3120)} · 3120 + ${(17 * 2753) % 3120}. Quindi ${ev('17⁻¹ ≡ 2753 (mod 3120)')}. È la chiave privata d dell\'esempio con 61 e 53, ripreso più avanti in questo capitolo.`),

    sez('La funzione φ di Eulero'),
    p('φ(n) è il numero di interi tra 1 e n che sono <b>coprimi</b> con n. Due regole bastano per RSA:'),
    ul(['φ(p) = p − 1 se p è primo;', 'φ(p · q) = (p − 1)(q − 1) se p e q sono primi distinti.']),
    p(`Esempio: φ(15) = φ(3·5) = 2 · 4 = 8, e infatti i numeri tra 1 e 15 coprimi con 15 sono ${coprimi15.join(', ')}: otto numeri. Per i numeri dell'esempio RSA, φ(3233) = φ(61·53) = 60 · 52 = ${60 * 52}.`),
    ricorda('Se <b>MCD(a, n) = 1</b> allora <b>a<sup>φ(n)</sup> ≡ 1 (mod n)</b> (teorema di Eulero).', 'La proprietà magica'),
    esempio('n = 15, φ(n) = 8', [
      p(`Per a = 2 (coprimo con 15): 2⁸ = 256 = 17 · 15 + 1, quindi 2⁸ ≡ ${eul(2, 15)} (mod 15). Per a = 3 e a = 5, invece, che non sono coprimi con 15 (hanno fattori in comune), la regola non vale: 3⁸ mod 15 = ${eul(3, 15)} e 5⁸ mod 15 = ${eul(5, 15)}, non 1.`),
    ].join('')),

    sez('Potenza modulare: square-and-multiply'),
    p('Cifrare con RSA significa calcolare m<sup>e</sup> mod n. La strada ingenua è calcolare prima la potenza e poi il resto. Con numeri veri è impraticabile:'),
    tabella(['Caso', 'Potenza', 'Cifre del risultato'], [
      ['65^17 (esempio giocattolo)', naive, String(naive.length)],
      ['m a 2048 bit, e = 65537', '(2^2048)^65537', 'circa ' + it(cifreRsa)],
    ], { mono: true }),
    p(`Con chiavi vere il numero intermedio avrebbe oltre ${it(cifreRsa)} cifre decimali, per ogni singola cifratura. Il risultato finale, invece, ha al massimo 617 cifre. La soluzione è ridurre modulo n a ogni moltiplicazione, così i numeri non superano mai n.`),
    p('Si scorre l\'esponente <b>in binario</b>. Per ogni bit, dal più significativo, si eleva al quadrato il risultato corrente; se il bit è 1 si moltiplica anche per la base. Ad ogni operazione si riduce modulo n. L\'esponente 17 in binario è 10001.'),
    esempio('65^17 mod 3233', [
      p(`Si parte da 1. Il risultato corrente si indica con r.`),
      tabella(['Bit', 'Dopo il quadrato', 'Moltiplico per 65?', 'r'], pm.passi.map((s) => [s.bit, String(s.dopoQuadrato), s.moltiplica ? `sì: ${s.dopoQuadrato} · 65 mod 3233` : 'no', String(s.valore)]), { mono: true, center: true }),
      p(`Risultato: 65¹⁷ mod 3233 = ${ev(String(pm.risultato))}. Sono bastati 5 quadrati e 2 moltiplicazioni invece di 16 moltiplicazioni: per esponenti grandi il risparmio è enorme (al più 2 · log₂ e operazioni).`),
    ].join('')),
    sub('In PHP'),
    codice(codiceDa('modulo-7-rsa/slide-approfondimento.html', 'CODICE_POT'), 'potenza-modulare.php'),
    p('Il bit meno significativo dell\'esponente si legge con <code>$esp &amp; 1</code>; <code>$esp &gt;&gt; 1</code> scarta il bit usato. Con interi a 64 bit la funzione è corretta finché <code>$mod</code> è sotto circa 3 miliardi (il prodotto <code>$risultato * $base</code> deve stare in un intero). Per numeri più grandi servono BigInt o la libreria GMP.'),

    sez('Facile in un verso, difficile nell\'altro'),
    p('Moltiplicare due primi è immediato. Ritrovare i due primi partendo dal prodotto richiede molti tentativi.'),
    tabella(['n', 'Fattori', 'Tentativi di divisione'], [
      ['3233', '53 · 61', String(ftA.tentativi)],
      [String(1000003 * 1000033), '1000003 · 1000033', it(ftB.tentativi)],
    ], { mono: true, center: true }),
    p('Con numeri di 13 cifre (due primi di 7 cifre) la divisione per tentativi richiede già mezzo milione di passi; ogni cifra in più moltiplica il lavoro. Esistono algoritmi migliori, ma restano impraticabili per i numeri di RSA.'),
    ricorda('Una funzione è <b>unidirezionale</b> se è facile da calcolare e difficile da invertire. È <b>con botola</b> se esiste un\'informazione speciale che rende facile anche l\'inversione. Dati p e q, calcolare n = p · q è facile; dato n, trovare p e q è difficile; ma chi conosce p e q ricava φ(n) e quindi d. Il segreto del proprietario della chiave è la botola.', 'Funzione unidirezionale con botola'),


    sez('RSA in dettaglio: p = 61, q = 53'),
    p('Ora si rifà l\'esempio con numeri più grandi, usando gli attrezzi appena visti: p = 61, q = 53, e = 17, quindi n = ' + K2.n + ' e φ = ' + K2.phi + '.'),
    sub('La chiave privata con Euclide esteso'),
    p(`Con φ = ${K2.phi} la tabellina del 17 sarebbe lunghissima: si usa Euclide esteso, già svolto sopra per MCD(3120, 17). Si ottiene d = 17⁻¹ mod ${K2.phi} = ${K2.d}. Verifica: 17 × ${K2.d} = ${K2.e * K2.d} = ${KED2} × ${K2.phi} + 1.`),
    sub('Cifrare con la potenza modulare'),
    p(`Per cifrare m = ${M2} si calcola ${M2}¹⁷ mod ${K2.n}: è l'esempio svolto in square-and-multiply (l'esponente 17 in binario è ${m(pm.esponenteBinario)}). Il risultato è ${ev(String(C2))}. Per decifrare si calcola ${C2}${'²⁷⁵³'} mod ${K2.n} = ${M2}: l'esponente ha 12 bit, bastano 12 quadrati e poche moltiplicazioni.`),
    sub('Perché funziona davvero: Eulero'),
    p(`Per il teorema di Eulero, se m è coprimo con n, m<sup>φ</sup> ≡ 1 (mod n). Poiché d è l'inverso di e modulo φ, si ha e · d = 1 + k · φ; qui ${K2.e * K2.d} = 1 + ${KED2} · ${K2.phi}. Allora (m<sup>e</sup>)<sup>d</sup> = m · (m<sup>φ</sup>)<sup>${KED2}</sup> ≡ m. Nell'esempio con 3 e 11 era lo stesso: e · d = 21 = 1 + 1 · 20.`),
    sub('Blocchi di due lettere'),
    p(`Con n = ${K2.n} una sola lettera (al massimo 26) sarebbe troppo poco: si uniscono due lettere in un blocco di due cifre ciascuna (A = 01 … Z = 26), il massimo è 2626 &lt; ${K2.n}. «CIAO» diventa i blocchi ${m('0309 0115')}, cioè ${m(blocchi.join(', '))}; cifrati con e = 17 danno ${m(bc.join(', '))} e decifrati tornano ${m(blocchi.join(', '))}.`),
    sub('Il codice PHP'),
    p('Il programma usa soltanto interi, quindi funziona per numeri piccoli. Per verificarlo: <code>cifra(65, [17, 3233])</code> deve dare ' + C2 + '; <code>decifra(' + C2 + ', [' + K2.d + ', 3233])</code> deve restituire 65.'),
    codice(PHP_CHIAVI, 'rsa-chiavi.php'),
    codice(PHP_CIFRA, 'rsa-uso.php'),

    ricorda(ul([
      '<b>Chiavi</b>: n = p·q, φ = (p−1)(q−1), e coprimo con φ, d = e⁻¹ mod φ.',
      '<b>Cifra</b> c = m<sup>e</sup> mod n; <b>decifra</b> m = c<sup>d</sup> mod n. Firma e verifica: ruoli invertiti.',
      'La sicurezza sta nella <b>difficoltà di fattorizzare n</b>; servono almeno 2048 bit e il padding.',
      '<b>Matematica</b>: si lavora con i resti; MCD con Euclide, inverso con Euclide esteso; <b>a<sup>φ(n)</sup> ≡ 1</b> per a coprimo con n; potenze con square-and-multiply.',
      'Il post-quantistico <b>cambia il problema difficile</b> (reticoli invece di fattorizzazione) e si usa in schema <b>ibrido</b>; si migra adesso per il «raccogli oggi, decifra domani».',
    ])),

    domande([
      'Con p = 5, q = 7 ed e = 5 calcola n, φ e d (con la tabellina). Verifica che e · d sia 1 in più di un multiplo di φ.',
      'Con le chiavi dell\'esercizio precedente cifra m = 2 e poi decifra il risultato. Scrivi ogni divisione con il resto.',
      'Perché per cifrare si usa la chiave pubblica del destinatario e per firmare la propria chiave privata? Che garanzia si ottiene nei due casi?',
      'Se un attaccante conosce n = 33 ed e = 3, che cosa gli manca per leggere i messaggi? Come può ottenerlo e perché non è fattibile con 2048 bit?',
      'Perché m deve essere minore di n? Perché cifrare la parola lettera per lettera, come negli esempi, è debole?',
      'Che cos\'è il padding OAEP e quale difetto dell\'RSA «da libro» risolve?',
      'Perché RSA non si usa per cifrare un intero file? Che cosa si fa in pratica?',
      'Che cosa cambia nel problema matematico difficile con la crittografia post-quantistica? Perché si usa uno schema ibrido?',
      'Se la NSA dice che la minaccia non è immediata, perché chiede comunque di migrare adesso? Che cosa significa «raccogli oggi, decifra domani»?',
      'Calcola 250 mod 7, (−11) mod 6 e 2^10 mod 11 ricorrendo, dove serve, alla riduzione prima del calcolo.',
      'Con l\'algoritmo di Euclide calcola MCD(462, 1071) scrivendo tutte le divisioni.',
      'Costruisci la tabella del prodotto modulo 9. Quali numeri hanno inverso? Perché gli altri no?',
      'Con Euclide esteso trova l\'inverso di 7 modulo 40 e verifica il risultato.',
      'Calcola φ(35) e φ(77). Quale proprietà di 35 e 77 hai usato?',
      'Calcola 7^13 mod 33 con square-and-multiply, scrivendo l\'esponente in binario e la tabella dei passi.',
      'Spiega perché per RSA si usa una funzione «con botola» e che cosa è la botola.',
    ]),
    rimandi([
      ['../modulo-7-rsa/slide.html', 'Slide del modulo 7', 'l\'esempio 3 e 11 dall\'inizio alla fine'],
      ['../modulo-7-rsa/slide-approfondimento.html', 'Slide di approfondimento', 'tutta la matematica di RSA: Euclide, Eulero, potenza modulare, blocchi, codice PHP'],
      ['../modulo-7-rsa/simulazione-rsa.html', 'Simulatore RSA giocattolo', 'cifra, decifra, firma; anche da smartphone'],
      ['../modulo-7-rsa/simulazione-euclide.html', 'Simulazione: Euclide, MCD e inverso', ''],
      ['../modulo-7-rsa/simulazione-potenza-modulare.html', 'Simulazione: potenza modulare', ''],
      ['../modulo-7-rsa/gioco-rsa-di-classe.html', 'Gioco: RSA di classe', 'ogni studente genera la coppia di chiavi'],
      ['../schede/rsa-di-classe.html', 'Scheda: RSA di classe', 'da stampare'],
      ['../schede/esercizi-matematica-rsa.html', 'Scheda: esercizi di matematica per RSA', 'Euclide, inverso e potenze su carta'],
      ['../lab-php/06-rsa-giocattolo/scheda.html', 'Lab PHP 06: RSA giocattolo', 'MCD, inverso, potenza modulare e attacco'],
      ['../quiz/quiz.html?modulo=7', 'Quiz del modulo 7', ''],
    ]),
  ].join('\n');
});
