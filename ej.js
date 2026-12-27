/* Giochi Computer Junior: il bambino su tutti i computer e gli interruttori dei giochi (Valerio 10/12/2026).
   Archivio su Google Drive (archivio-drive.gs). Va caricato PRIMA di ogni altro script, nel menu e in ogni gioco.
   Archivio spento o non raggiungibile: tutto funziona come prima, solo su questo computer. */
(function () {
  if (window.EJ && window.EJ.v) return;
  var BASE = ((document.currentScript || {}).src || '').replace(/[^\/]*$/, '') || '/giochi-junior/';
  var LS = localStorage, P = Storage.prototype, g = P.getItem, s = P.setItem, r = P.removeItem;
  var raw = {
    get: function (k) { try { return g.call(LS, k) } catch (e) { return null } },
    set: function (k, v) { try { s.call(LS, k, v) } catch (e) {} },
    del: function (k) { try { r.call(LS, k) } catch (e) {} }
  };
  function json(k, vuoto) { try { return JSON.parse(raw.get(k)) || vuoto } catch (e) { return vuoto } }

  /* indirizzo dell'archivio su Google Drive (app web di archivio-drive.gs). Vuoto = solo questo computer. */
  var ARCHIVIO = 'https://script.google.com/macros/s/AKfycbwpC6A9MKbyF810cSgtTBpUUHG-VrRM1czZtxNprzSMLsJBvnkW78nq5BpXKcfDDBbpbA/exec';
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) ARCHIVIO = location.origin + '/archivio';
  var PREFISSI = { mondo: 'mondo-', elementi: 'elementi-', tascabile: 'tascabile-', acqua: 'acqua-', cavalli: 'cavalli-', tesoro: 'tesoro-', uovo: 'uovo-', simmetria: 'simmetria-', sabbia: 'sabbia-', citta: 'citta-', battaglia: 'bn-', ponti: 'ponti-', computer: 'computer-', pixelart: 'pixelart-', robot: 'robot-', gara: 'gara-', catapulta: 'catapult', storia: 'storia-', torri: 'torri-', rocca: 'rocca-', alcatraz: 'alcatraz-', bottiglia: 'bottiglia-', corsa: 'corsa-', treno: 'treno', rami: 'rami-', luci: 'luci-', uova: 'uova-', scarico: 'scarico-', robottino: 'robottino-', capo: 'capo-', arena: 'arena-', arena: 'arena-', tangram: 'tangram-', faro: 'faro-', mostri: 'mostri-', microscopio: 'microscopio-', spia: 'spia-' };
  var NOMI = Object.keys(PREFISSI).map(function (k) { return PREFISSI[k] }).concat(['ej-premio-']).join('|'); /* ej-premio-apri-<gioco> / ej-premio-fine-<gioco>: lo decide l'insegnante per un bambino solo (21/12/2026) */
  var DI_GIOCO = new RegExp('^(' + NOMI + ')[^@]*$');          /* chiave di un gioco, senza bambino */
  var DI_BAMBINO = new RegExp('^((?:' + NOMI + ')[^@]*)@(.+)$'); /* chiave@bambino */

  /* ---------- ogni bambino ha le sue chiavi, e ogni modifica va in coda per l'archivio ---------- */
  var A = raw.get('ej-attivo'), timer = null;
  /* Corsa a ostacoli e Rocca Stellata salvano con nomi senza il prefisso del gioco: qui diventano del bambino e viaggiano
     con l'archivio, senza toccare i due giochi (Valerio 16/12/2026: «tutti i giochi devono ricordarti dove sei arrivato») */
  var ALTRI_NOMI = { 'fermaevai': 'corsa-fermaevai', 'magia-ec-done': 'rocca-done', 'magia-ec-tut': 'rocca-tut' };
  function nome(k) {
    if (!A) return k;
    var a = ALTRI_NOMI[k];
    if (!a) return DI_GIOCO.test(k) ? k + '@' + A : k;
    var n = a + '@' + A, vecchio = g.call(LS, k);
    /* quello salvato prima, uno solo per computer, passa al primo bambino che apre */
    if (vecchio !== null) { r.call(LS, k); if (g.call(LS, n) === null) { s.call(LS, n, vecchio); segna(n) } }
    return n;
  }
  function segna(k) {
    var m = DI_BAMBINO.exec(k); if (!m) return;
    var t = json('ej-t@' + m[2], {}), d = json('ej-d@' + m[2], {});
    t[m[1]] = Math.max(Date.now(), (t[m[1]] || 0) + 1); d[m[1]] = 1;
    raw.set('ej-t@' + m[2], JSON.stringify(t)); raw.set('ej-d@' + m[2], JSON.stringify(d));
    clearTimeout(timer); timer = setTimeout(function () { invia(m[2]) }, 1500);
  }
  P.getItem = function (k) { return g.call(this, this === LS ? nome(k) : k) };
  P.setItem = function (k, v) {
    if (this !== LS) return s.call(this, k, v);
    var n = nome(k), gioco = diBadge(n), era = gioco && finita(gioco, A);
    var prima = g.call(LS, n); s.call(LS, n, v); if (prima !== String(v)) segna(n);
    /* annuncio: quando l'attività diventa finita, o a ogni arrivo alla sua ultima schermata */
    if (gioco && gioco === QUI && finita(gioco, A) && (!era || n.indexOf('-finita') > 0)) annuncia(gioco);
  };
  P.removeItem = function (k) {
    if (this !== LS) return r.call(this, k);
    var n = nome(k), prima = g.call(LS, n); r.call(LS, n); if (prima !== null) segna(n);
  };

  /* ---------- archivio ---------- */
  /* niente intestazioni: così Google accetta la richiesta da un altro sito */
  function chiama(richiesta) {
    if (!ARCHIVIO) return Promise.reject(0);
    var testo = JSON.stringify(richiesta), stop = new AbortController();
    setTimeout(function () { stop.abort() }, 12000);
    return fetch(ARCHIVIO, { method: 'POST', body: testo, signal: stop.signal, keepalive: testo.length < 60000 })
      .then(function (x) { if (!x.ok) throw x.status; return x.json() })
      .then(function (x) { if (x.errore) throw x.errore; return x });
  }
  function bambino(id) { return json('ej-utenti', []).filter(function (u) { return u.id === id })[0] || {} }
  function invia(id) {
    var d = json('ej-d@' + id, {}), t = json('ej-t@' + id, {}), dati = {}, chiavi = Object.keys(d), u = bambino(id);
    if (!ARCHIVIO || !chiavi.length) return Promise.resolve();
    chiavi.forEach(function (k) { dati[k] = { v: raw.get(k + '@' + id), t: t[k] || 1 } });
    return chiama({ a: 'salva', id: id, nome: u.nome, cognome: u.cognome, segno: u.segnoNome, dati: dati }).then(function () {
      var ora = json('ej-d@' + id, {}), tOra = json('ej-t@' + id, {});
      chiavi.forEach(function (k) { if ((tOra[k] || 1) === dati[k].t) delete ora[k] });
      raw.set('ej-d@' + id, JSON.stringify(ora));
    }).catch(function () {});
  }
  function scarica(id, scheda) { /* scheda: già arrivata insieme al controllo del nome, non si richiede */
    return (scheda ? Promise.resolve(scheda) : chiama({ a: 'leggi', id: id })).then(function (x) {
      var t = json('ej-t@' + id, {}), d = json('ej-d@' + id, {});
      Object.keys(x.dati || {}).forEach(function (k) {
        var nuovo = x.dati[k];
        if (!DI_GIOCO.test(k) || nuovo.t <= (t[k] || 0)) return;
        if (nuovo.v === null) raw.del(k + '@' + id); else raw.set(k + '@' + id, nuovo.v);
        t[k] = nuovo.t; delete d[k];
      });
      raw.set('ej-t@' + id, JSON.stringify(t)); raw.set('ej-d@' + id, JSON.stringify(d));
      promossi(id);
      invia(id); /* quello che manca all'archivio parte da solo: il bambino non aspetta */
      return x;
    }).catch(function () { return null });
  }
  addEventListener('pagehide', function () { if (A) invia(A) });
  addEventListener('visibilitychange', function () { if (document.hidden && A) invia(A) });
  /* Ponti da 17 a 10 livelli (Valerio 23/12/2026: «Chi è già arrivato al 10°, appunto, devi sbloccargli i livelli perché è praticamente
     come se avesse finito»). Vale per i salvataggi di prima di DIECI: chi arriva al 10° dopo, lo deve giocare. */
  var DIECI = Date.parse('2026-12-23T17:05:00+01:00');
  function promossi(id) {
    var q = id ? '@' + id : '';
    var liv = +raw.get('ponti-liv' + q), fatti = json('ponti-fatti' + q, []);
    var t = id ? json('ej-t@' + id, {}) : {}, prima = function (k) { return id ? (t[k] || 0) < DIECI : !raw.get('ej-ponti-dieci') };
    /* arrivato al 10°: è fermo lì, oppure aveva superato il 9 ed è tornato indietro a rigiocare */
    var arrivato = (liv === 9 && prima('ponti-liv')) || (fatti.indexOf(8) >= 0 && prima('ponti-fatti'));
    if (!id) raw.set('ej-ponti-dieci', '1');
    if (raw.get('ponti-finita' + q) || !(liv >= 10 || fatti.some(function (n) { return n >= 9 }) || arrivato)) return;
    raw.set('ponti-fatti' + q, '[0,1,2,3,4,5,6,7,8,9]'); raw.set('ponti-finita' + q, '1');
    if (id) { segna('ponti-fatti@' + id); segna('ponti-finita@' + id) }
  }
  promossi(A);
  if (A) invia(A);

  /* ---------- gioco spento: si apre solo con il lucchetto aperto ---------- */
  var CARTELLE = { 'mondo-di-einstein': 'mondo', 'citta-degli-elementi': 'elementi', 'citta-tascabile': 'tascabile', 'mondo-sotto-vetro': 'acqua', 'corsa-dei-cavalli': 'cavalli', 'tesoro-in-fondo-al-mare': 'tesoro', 'uovo-express': 'uovo', 'giardino-a-specchio': 'simmetria', 'giu-la-sabbia': 'sabbia', 'citta-dei-costruttori': 'citta', 'battaglia-navale': 'battaglia', 'piccoli-ingegneri': 'ponti', 'pixel-art-cartesiana': 'pixelart',
    'come-funziona-il-computer': 'computer', 'laboratorio-dei-robot': 'robot', 'la-gara-pazza': 'gara', 'catapulte-matte': 'catapulta', 'la-storia-incacchiata': 'storia', 'torri-rotolanti': 'torri', 'rocca-stellata': 'rocca', 'fuga-da-alcatraz': 'alcatraz', 'bottiglia-motoscafo': 'bottiglia', 'corsa-a-ostacoli': 'corsa', 'il-treno-che-vola': 'treno', 'rami-code': 'rami', 'il-codice-delle-luci': 'luci', 'uova-di-dino-pazze': 'uova', 'robot-scarico': 'scarico', 'robottino-sparabolle': 'robottino', 'il-capo-delle-leggi': 'capo', 'arena-bulloni': 'arena', 'arena-bulloni': 'arena', 'tangram-magico': 'tangram', 'faro': 'faro', 'tavola-dei-mostri': 'mostri', 'microscopio': 'microscopio', 'spia-segreta': 'spia' };
  /* ---------- browser senza accelerazione grafica: i giochi vanno a scatti e si segnala, in tutti i giochi (Valerio 23/12/2026:
     «se un browser non ha un'accelerazione in tutti i giochi, devi segnalarmelo») ---------- */
  function senzaAccelerazione() {
    try {
      var x = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
      if (!x) return true;
      var i = x.getExtension('WEBGL_debug_renderer_info'), chi = i ? String(x.getParameter(i.UNMASKED_RENDERER_WEBGL)) : '';
      var via = x.getExtension('WEBGL_lose_context'); if (via) via.loseContext();
      return /swiftshader|llvmpipe|software|basic render/i.test(chi);
    } catch (e) { return false }
  }
  function avvisaScatti() {
    if (window.top !== window || sessionStorage.getItem('ej-scatti') || !senzaAccelerazione()) return;
    var a = document.createElement('div'); a.id = 'ej-scatti'; a.setAttribute('role', 'alert');
    a.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483647;width:min(640px,90vw);box-sizing:border-box;background:#FFF;border:8px solid #D6402F;border-radius:22px;padding:22px 26px;text-align:center;color:#2C2C2C;font:700 24px/1.35 system-ui,sans-serif;box-shadow:0 8px 40px rgba(0,0,0,.6)';
    a.innerHTML = '<div style="font-size:32px;font-weight:900;color:#D6402F">Chiama il maestro</div>'
      + '<div style="margin:10px 0">Questo browser è senza accelerazione grafica: i giochi vanno a scatti.</div>'
      + '<div style="font-size:18px;font-weight:600">Impostazioni del browser → Sistema → Usa accelerazione grafica → riavvia il browser.</div>'
      + '<button type="button" style="margin-top:16px;font:900 24px system-ui;background:#FFC300;border:4px solid #2C2C2C;border-radius:16px;padding:8px 26px;cursor:pointer">Va bene</button>';
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend'].forEach(function (e) { a.addEventListener(e, function (v) { v.stopPropagation() }) });
    a.querySelector('button').onclick = function () { sessionStorage.setItem('ej-scatti', '1'); a.remove() };
    document.body.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvisaScatti); else avvisaScatti();

  var QUI = CARTELLE[location.pathname.split('/')[1]];
  if (QUI) ascolta();
  /* EJ.admin(): vero se chi gioca è l'amministratore (account di Valerio con la sua password, o suo codice scritto nel lucchetto).
     Gli insegnanti (codice 4683) NON sono amministratori. È solo un segnale da leggere: non scrive nessun progresso (21/12/2026). */
  function admin() {
    try { if (sessionStorage.getItem('ej-admin') && (sessionStorage.getItem('ej-liv') || 'admin') === 'admin') return true } catch (e) {}
    try { var ac = JSON.parse(raw.get('ej-acc') || 'null'); if (ac && ac.id === A && Date.now() - ac.t < 8 * 3600 * 1000 && (A === 'valerio-quatrano' || A === 'valerio-quadrano')) return true } catch (x) {}
    return false;
  }
  function controlla() {
    var aperto = admin();
    var chiuso = json('ej-spenti', []).indexOf(QUI) >= 0;
    /* gioco in bozza (data-bozza nel menu): è il contrario, sta nell'elenco quando il maestro lo ha ACCESO (12/12/2026: Torri si apriva e tornava al menu) */
    if (['mondo', 'cavalli', 'torri', 'rami', 'uova', 'scarico', 'robottino', 'arena', 'tangram', 'faro', 'mostri', 'uovo', 'spia', 'simmetria', 'tesoro', 'tascabile', 'elementi', 'acqua'].indexOf(QUI) >= 0) chiuso = !chiuso;
    if (QUI && !aperto && chiuso) location.replace('/giochi-junior/');
  }
  function stato() {
    return chiama({ a: 'stato' }).then(function (x) { raw.set('ej-spenti', JSON.stringify(x.spenti || [])); controlla() }).catch(function () {});
  }
  controlla(); if (QUI) stato();
  /* «Da capo» nel menu: un'attività rimasta aperta (altra scheda o tasto Indietro) si ricarica invece di riscrivere il vecchio (Valerio 10/12/2026) */
  if (QUI && A) {
    var DACAPO = 'ej-daccapo-' + QUI + '@' + A, visto = raw.get(DACAPO);
    var ricontrolla = function () { if (raw.get(DACAPO) !== visto) location.reload() };
    addEventListener('storage', ricontrolla); addEventListener('pageshow', ricontrolla);
  }

  /* ---------- badge: quando un'attività è finita (una regola sola, la usa anche il menu) ---------- */
  var TUTTI = { battaglia: ['bn-fatti', 4], computer: ['computer-fatti', 8], ponti: ['ponti-fatti', 10] };
  function finita(gi, id) {
    var q = id ? '@' + id : '';
    if (gi === 'ponti') promossi(id);
    if (raw.get(gi + '-finita' + q)) return true;
    if (id && raw.get('ej-premio-fine-' + gi + q)) return true; /* segnato finito dall'insegnante */
    if (gi === 'robot') return +raw.get('robot-fatti@' + (id || 'ospite')) >= 20;
    /* chi aveva già superato tutti i livelli di Corsa a ostacoli prima del badge ce l'ha */
    if (gi === 'corsa') { var c = json('corsa-fermaevai' + q, {}).b || []; return c.length >= 11 && c.every(Boolean) }
    /* la Città non ha un ultimo livello: finiti i 6 quadri del muratore e i 3 del fornaio */
    if (gi === 'citta') { var st = json('citta-quartiere' + q, {}).stelle || {}; return Object.keys(st).filter(function (k) { return /^[mf]\d+$/.test(k) }).length >= 9 }
    var x = TUTTI[gi]; return !!x && json(x[0] + q, []).length >= x[1];
  }
  function diBadge(n) {
    var m = /^(bn-fatti|computer-fatti|ponti-fatti|robot-fatti|citta-quartiere|(?:cavalli|bn|ponti|robot|computer|catapulta|gara|pixelart|storia|torri|rocca|alcatraz|bottiglia|corsa|treno|rami|luci|uova|scarico|robottino|capo|arena|tangram|faro|mostri|uovo|microscopio|sabbia|spia|acqua|simmetria|tesoro|tascabile|elementi|mondo)-finita)(?:@|$)/.exec(n);
    return !m ? null : m[1] === 'bn-fatti' || m[1] === 'bn-finita' ? 'battaglia' : m[1] === 'citta-quartiere' ? 'citta' : m[1].split('-')[0];
  }

  /* Corsa a ostacoli non si cambia (Valerio 16/12/2026: «il gioco è già online… devi solamente darmi il badge»):
     è finita quando compare la sua festa dell'ultimo livello (#win), e il badge lo consegna il menu */
  if (QUI === 'corsa') document.addEventListener('DOMContentLoaded', function () {
    var w = document.getElementById('win'); if (!w) return;
    new MutationObserver(function () { if (w.classList.contains('on')) localStorage.setItem('corsa-finita', '1') }).observe(w, { attributes: true, attributeFilter: ['class'] });
  });

  /* ---------- «Hai vinto il badge»: dopo la festa, quando le altre voci tacciono (Valerio 10/12/2026) ---------- */
  var suonano = [], fineSuoni = 0, ultimoSuono = 0, detti = {}, musiche = [], motori = [];
  function ascolta() {
    var M = window.HTMLMediaElement, B = window.AudioBufferSourceNode;
    if (M) { var play = M.prototype.play; M.prototype.play = function () { ultimoSuono = Date.now(); var dove = this.loop ? musiche : suonano; if (dove.indexOf(this) < 0) dove.push(this); return play.apply(this, arguments) } }
    if (B) { var via = B.prototype.start; B.prototype.start = function (q) { if (this.context && motori.indexOf(this.context) < 0) motori.push(this.context); if (!this.loop && this.buffer) { ultimoSuono = Date.now(); fineSuoni = Math.max(fineSuoni, ultimoSuono + this.buffer.duration * 1000) } return via.apply(this, arguments) } }
  }
  function parlano() {
    suonano = suonano.filter(function (a) { return !a.paused && !a.ended && !a.loop });
    return suonano.length > 0 || Date.now() < fineSuoni;
  }
  function annuncia(gi) {
    if (Date.now() - (detti[gi] || 0) < 120000) return; detti[gi] = Date.now();
    var da = Date.now(), zitto = 0, t = setInterval(function () {
      zitto = parlano() ? 0 : zitto + 500;
      var passato = Date.now() - da;
      if ((passato >= 5000 && zitto >= 4000) || passato >= 90000) { clearInterval(t); if (window.BADGE) mostra(gi); else carica(function () { mostra(gi) }) }
    }, 500);
  }
  /* ---------- consegna: casetta subito, poi il video di Einstein (Valerio 16/12/2026: «La consegna di Einstein è fondamentale,
     ci deve sempre essere» · «quando finisce il gioco mi devi dare la possibilità di tornare alla home della griglia») ---------- */
  var disegnata = window.PREMIAZIONE, consegnati = {};
  function conConsegna(b, base) { var si = disegnata.apply(this, arguments); if (si) consegna(b[0]); return si }
  try { Object.defineProperty(window, 'PREMIAZIONE', { configurable: true, get: function () { return disegnata ? conConsegna : undefined }, set: function (f) { disegnata = f === conConsegna ? disegnata : f } }) } catch (e) {}
  var CASA = '<svg width="58" height="52" viewBox="0 0 58 52" aria-hidden="true"><path d="M5 26L29 6L53 26M12 22V46H46V22M24 46V32H34V46" fill="none" stroke="#2C2C2C" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var FERMA = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend'];
  function fermaClic(el) { FERMA.forEach(function (e) { el.addEventListener(e, function (x) { x.stopPropagation() }) }) }
  function casetta(dentro) {
    var c = document.createElement('button'); c.type = 'button'; c.className = 'ej-casa'; c.setAttribute('aria-label', 'Torna ai giochi'); c.innerHTML = CASA;
    fermaClic(c); c.onclick = function () { location.href = BASE }; dentro.appendChild(c); return c;
  }
  function stile() {
    if (document.getElementById('ej-stile')) return;
    var st = document.createElement('style'); st.id = 'ej-stile';
    st.textContent = '.ej-casa{background:#FFC300;border:5px solid #F4F5E4;border-radius:22px;padding:6px 16px;cursor:pointer;box-shadow:0 3px 12px rgba(0,0,0,.5);line-height:0}'
      + 'body>.ej-casa{position:fixed;left:12px;top:12px;z-index:2147483646}'
      + '#ej-video{position:fixed;inset:0;z-index:2147483647;background:#2C2C2C;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3vh}'
      + '#ej-video video{width:min(1100px,94vw);height:min(72vh,53vw);background:#000;border:6px solid #FFC300;border-radius:18px}'
      + '#ej-video .sotto{display:flex;gap:44px;align-items:center}'
      + '#ej-video .ej-casa{padding:12px 46px}#ej-video .ej-casa.ora{animation:ejl 1.1s infinite alternate}'
      + '#ej-video .torna{background:none;border:4px solid #F4F5E4;border-radius:18px;padding:8px 18px;cursor:pointer;line-height:0}'
      /* lo stile dei bottoni di un gioco (Torri) non deve spostare o sovrapporre casetta e freccia */
      + '#ej-video .sotto>button{position:static!important;margin:0!important;transform:none!important;width:auto!important;height:auto!important;min-width:0!important;flex:0 0 auto}'
      + '#ej-video video{position:static!important;transform:none!important}'
      + '@keyframes ejl{to{box-shadow:0 0 34px 12px #FFC300}}';
    document.head.appendChild(st);
  }
  function consegna(gi) {
    if (Date.now() - (consegnati[gi] || 0) < 120000) return; consegnati[gi] = Date.now(); stile();
    var piccola = casetta(document.body), da = Date.now(), zitto = 0, t = setInterval(function () {
      zitto = parlano() ? 0 : zitto + 500;
      var passato = Date.now() - da;
      if ((passato >= 12000 && zitto >= 3000 && !document.getElementById('ej-badge')) || (passato >= 45000 && !document.getElementById('ej-badge'))) { clearInterval(t); piccola.remove(); einstein(gi) }
    }, 500);
    window.EJ.consegnaOra = function () { clearInterval(t); piccola.remove(); einstein(gi) };
  }
  function einstein(gi) {
    if (document.getElementById('ej-video')) return; stile();
    var muto = Date.now() - ultimoSuono > 90000;
    var ferme = musiche.filter(function (m) { return !m.paused }); ferme.forEach(function (m) { m.pause() });
    var sospesi = motori.filter(function (c) { return c.state === 'running' && c.suspend }); sospesi.forEach(function (c) { c.suspend() });
    var v = document.createElement('div'); v.id = 'ej-video'; v.setAttribute('role', 'dialog');
    v.innerHTML = '<video playsinline controls></video><div class="sotto"></div>';
    var film = v.querySelector('video'), sotto = v.querySelector('.sotto'), casa = casetta(sotto);
    var torna = document.createElement('button'); torna.type = 'button'; torna.className = 'torna'; torna.setAttribute('aria-label', 'Torna al gioco');
    torna.innerHTML = '<svg width="44" height="36" viewBox="0 0 56 44" aria-hidden="true"><path d="M6 22H46M30 6L46 22L30 38" fill="none" stroke="#F4F5E4" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    sotto.appendChild(torna);
    torna.onclick = function () { film.pause(); v.remove(); ferme.forEach(function (m) { m.play().catch(function () {}) }); sospesi.forEach(function (c) { c.resume() }); casetta(document.body) };
    fermaClic(v);
    function finito() { casa.classList.add('ora') }
    film.onended = finito; film.onerror = finito;
    document.body.appendChild(v);
    film.muted = muto; film.src = BASE + 'video/' + gi + '.mp4';
    film.play().catch(function () {});
  }
  function carica(poi) { var x = document.createElement('script'); x.src = BASE + 'badge.js'; x.onload = poi; document.head.appendChild(x) }
  function mostra(gi) {
    var b = (window.BADGE || []).filter(function (x) { return x[0] === gi })[0]; if (!b) return;
    /* premiazione disegnata dal gioco, nel suo stile (Valerio 12/12/2026): PREMIAZIONE(badge, indirizzo delle voci) → true se la fa lui */
    if (window.PREMIAZIONE && window.PREMIAZIONE(b, BASE)) return;
    stile();
    var v =document.createElement('div'); v.id = 'ej-badge'; v.setAttribute('role', 'dialog');
    v.innerHTML = '<style>#ej-badge{position:fixed;inset:0;z-index:2147483647;background:rgba(44,44,44,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3vh;font:900 34px "Segoe UI",sans-serif;color:#F4F5E4;text-align:center;padding:16px}'
      + '#ej-badge svg.competenza{width:min(620px,88vw);max-height:52vh;aspect-ratio:148/96;border:7px solid #FFC300;border-radius:22px;animation:ejb .6s ease-out}'
      + '#ej-badge b{color:#FFC300;font-size:44px}#ej-badge button{background:#FFC300;border:5px solid #F4F5E4;border-radius:22px;padding:10px 54px;cursor:pointer;animation:ejl 1.1s infinite alternate}'
      + '@keyframes ejb{from{transform:scale(.2) rotate(-12deg)}to{transform:none}}@keyframes ejl{to{box-shadow:0 0 34px 12px #FFC300}}</style>'
      + '<div>Hai vinto il badge:<br><b></b></div>' + b[2]
      + '<button type="button" aria-label="Avanti"><svg width="56" height="44" viewBox="0 0 56 44"><path d="M6 22H46M30 6L46 22L30 38" fill="none" stroke="#2C2C2C" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
    v.querySelector('b').textContent = b[1];
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend'].forEach(function (e) { v.addEventListener(e, function (x) { x.stopPropagation() }) });
    document.body.appendChild(v);
    /* se il gioco è muto (nessun suono nell'ultimo minuto e mezzo) resta zitto anche l'annuncio */
    var voce = null; if (Date.now() - ultimoSuono < 90000) { voce = new Audio(BASE + 'voci/badge-' + gi + '.mp3'); voce.play().catch(function () {}) }
    v.querySelector('button').onclick = function () { if (voce) voce.pause(); v.remove(); einstein(gi) };
    casetta(v).style.cssText = 'position:absolute;left:12px;top:12px';
  }

  /* ---------- casetta SEMPRE presente in ogni gioco, per tornare alla griglia (Valerio 19/12/2026: «è impossibile in questo momento…
     in tutti i giochi deve essere così… non è possibile che i bambini poi devono chiedere a me di tornare sulla griglia»).
     Solo disegni, nessuna scritta. Un tocco apre «Vuoi uscire?» con due grandi pulsanti (resta / esci): chi tocca per sbaglio non perde la partita.
     Il gioco può avere la sua casetta (Battaglia navale: #casa): allora questa non compare. ---------- */
  function casaSempre() {
    if (!QUI || document.getElementById('ej-home') || window.EJ_HOME_PROPRIA) return;
    stile();
    var st = document.createElement('style'); st.id = 'ej-home-stile';
    st.textContent = '#ej-home{position:fixed;left:10px;bottom:10px;z-index:2147483000;width:54px;height:54px;border-radius:50%;background:#FFC300;border:4px solid #2C2C2C;box-shadow:0 4px 0 #2C2C2C;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:.92;touch-action:manipulation}'
      + '#ej-home svg{width:30px;height:30px}'
      + '#ej-esci{position:fixed;inset:0;z-index:2147483500;background:rgba(44,44,44,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5vh}'
      + '#ej-esci .grande{width:min(150px,30vw);height:min(150px,30vw);border-radius:50%;border:8px solid #F4F5E4;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}'
      + '#ej-esci .resta{background:#FFC300;animation:ejl 1.1s infinite alternate}#ej-esci .esci{background:#F4F5E4}'
      + '#ej-esci .due{display:flex;gap:min(70px,8vw)}';
    document.head.appendChild(st);
    var cs = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 20L20 6l15 14" fill="none" stroke="#2C2C2C" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 18v16h20V18" fill="#fff" stroke="#2C2C2C" stroke-width="4" stroke-linejoin="round"/><rect x="17" y="24" width="7" height="10" fill="#2C2C2C"/></svg>';
    /* dove sta già un altro comando del gioco (volume in basso a sinistra nei Ponti, coordinate nella Città) la casetta si sposta di fianco */
    var SPOSTA = { ponti: 80, citta: 282 };
    if (SPOSTA[QUI]) st.textContent += '#ej-home{left:' + SPOSTA[QUI] + 'px}';
    var b = document.createElement('button'); b.type = 'button'; b.id = 'ej-home'; b.setAttribute('aria-label', 'Torna ai giochi'); b.innerHTML = cs; fermaClic(b);
    b.onclick = function () {
      if (document.getElementById('ej-esci')) return;
      var d = document.createElement('div'); d.id = 'ej-esci'; d.setAttribute('role', 'alertdialog');
      d.innerHTML = '<svg width="150" height="150" viewBox="0 0 40 40" aria-hidden="true"><path d="M5 20L20 6l15 14" fill="none" stroke="#F4F5E4" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 18v16h20V18" fill="#F4F5E4" stroke="#F4F5E4" stroke-width="3" stroke-linejoin="round"/><rect x="17" y="24" width="7" height="10" fill="#2C2C2C"/></svg>'
        + '<div class="due"><button type="button" class="grande esci" aria-label="Esci ai giochi"><svg width="90" height="70" viewBox="0 0 110 86" aria-hidden="true"><path d="M6 42L28 20l22 22" fill="none" stroke="#2C2C2C" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 40v34h32V40" fill="#fff" stroke="#2C2C2C" stroke-width="5" stroke-linejoin="round"/><path d="M62 44H100M86 28l16 16-16 16" fill="none" stroke="#2C2C2C" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
        + '<button type="button" class="grande resta" aria-label="Resta nel gioco"><svg width="70" height="70" viewBox="0 0 60 60" aria-hidden="true"><path d="M18 8L50 30L18 52Z" fill="#2C2C2C" stroke="#2C2C2C" stroke-width="6" stroke-linejoin="round"/></svg></button></div>';
      fermaClic(d); document.body.appendChild(d);
      d.querySelector('.resta').onclick = function () { d.remove() };
      d.querySelector('.esci').onclick = function () { location.href = BASE };
    };
    document.body.appendChild(b);
    /* mentre c'è la consegna di Einstein (ha la sua casetta) o la premiazione, questa si nasconde */
    setInterval(function () { b.style.display = document.getElementById('ej-video') ? 'none' : 'flex' }, 400);
  }
  if (QUI) { if (document.body) casaSempre(); else document.addEventListener('DOMContentLoaded', casaSempre); setTimeout(casaSempre, 1500) }

  /* ---------- ADMIN: vai a qualsiasi livello (Valerio 21/12/2026: «l'amministratore possa andare a qualsiasi livello») ----------
     Solo per l'amministratore (mai per insegnanti e bambini). Cambia SOLO il punto da cui il gioco riparte (chiave -liv / -punto)
     o apre l'indirizzo che il gioco ha già (?livello=, ?capitolo=): non scrive mai -finita né -fatti, quindi nessun progresso finto. */
  var SALTI = {
    catapulta: { k: 'catapulta-liv', n: 12, nome: 'Livello' },
    gara: { k: 'gara-liv', n: 12, nome: 'Livello' },
    storia: { k: 'storia-liv', n: 24, nome: 'Quadro' },
    scarico: { k: 'scarico-liv', n: 6, nome: 'Livello' },
    bottiglia: { k: 'bottiglia-punto', n: 6, nome: 'Parte' },
    pixelart: { k: 'pixelart-liv', n: 8, nome: 'Figura' },
    torri: { k: 'torri-liv', sez: [3, 5, 5, 5], nome: 'Quadro' },
    battaglia: { url: 'livello', da: 1, n: function () { return 4 }, nome: 'Livello' },
    alcatraz: { url: 'capitolo', da: 1, n: function () { return 6 }, nome: 'Capitolo' }
  };
  function pannelloAdmin() {
    var S = SALTI[QUI]; if (!S || document.getElementById('ej-adm') || !admin()) return;
    var voci = [];
    if (S.sez) S.sez.forEach(function (tot, s) { for (var q = 0; q < tot; q++) if (s || q) voci.push([s + ':' + q, 'Sezione ' + (s + 1) + ' · ' + S.nome + ' ' + (q + 1)]); });
    else if (S.url) { var tot = S.n(); for (var u = S.da; u < S.da + tot; u++) voci.push([String(u), S.nome + ' ' + u]) }
    else for (var i = 0; i < S.n; i++) voci.push([String(i), S.nome + ' ' + (i + 1)]);
    if (!voci.length) return;
    var att = S.url ? new URLSearchParams(location.search).get(S.url) : localStorage.getItem(S.k);
    var b = document.createElement('div'); b.id = 'ej-adm';
    b.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:2147483000;font:700 13px system-ui,sans-serif;background:#2C2C2C;color:#fff;border:3px solid #FFC300;border-radius:12px;padding:6px 8px;display:flex;gap:6px;align-items:center;opacity:.92';
    var s = document.createElement('select'); s.style.cssText = 'font:inherit;border-radius:6px;padding:3px';
    voci.forEach(function (v) { var o = document.createElement('option'); o.value = v[0]; o.textContent = v[1]; if (v[0] === att) o.selected = true; s.appendChild(o) });
    var g = document.createElement('button'); g.textContent = 'Vai'; g.style.cssText = 'font:inherit;background:#FFC300;border:0;border-radius:6px;padding:4px 10px;cursor:pointer';
    g.onclick = function () { if (S.url) { var q = new URLSearchParams(location.search); q.set(S.url, s.value); location.search = q.toString() } else { localStorage.setItem(S.k, s.value); location.reload() } };
    var t = document.createElement('span'); t.textContent = 'ADMIN'; t.style.color = '#FFC300';
    b.appendChild(t); b.appendChild(s); b.appendChild(g); document.body.appendChild(b);
  }
  if (QUI && SALTI[QUI]) { if (document.body) pannelloAdmin(); else document.addEventListener('DOMContentLoaded', pannelloAdmin); setTimeout(pannelloAdmin, 1500) }

  window.EJ = { v: 1, admin: admin, consegna: consegna, finita: finita, attivo: A, archivio: !!ARCHIVIO, raw: raw, json: json, chiama: chiama, invia: invia, scarica: scarica, stato: stato, segna: segna, prefissi: PREFISSI };
})();
