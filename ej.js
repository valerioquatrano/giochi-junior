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
  var PREFISSI = { citta: 'citta-', battaglia: 'bn-', ponti: 'ponti-', computer: 'computer-', pixelart: 'pixelart-', robot: 'robot-', gara: 'gara-', catapulta: 'catapult', storia: 'storia-', torri: 'torri-', rocca: 'rocca-', alcatraz: 'alcatraz-', bottiglia: 'bottiglia-', corsa: 'corsa-' };
  var NOMI = Object.keys(PREFISSI).map(function (k) { return PREFISSI[k] }).join('|');
  var DI_GIOCO = new RegExp('^(' + NOMI + ')[^@]*$');          /* chiave di un gioco, senza bambino */
  var DI_BAMBINO = new RegExp('^((?:' + NOMI + ')[^@]*)@(.+)$'); /* chiave@bambino */

  /* ---------- ogni bambino ha le sue chiavi, e ogni modifica va in coda per l'archivio ---------- */
  var A = raw.get('ej-attivo'), timer = null;
  function nome(k) { return A && DI_GIOCO.test(k) ? k + '@' + A : k }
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
  function scarica(id) {
    return chiama({ a: 'leggi', id: id }).then(function (x) {
      var t = json('ej-t@' + id, {}), d = json('ej-d@' + id, {});
      Object.keys(x.dati || {}).forEach(function (k) {
        var nuovo = x.dati[k];
        if (!DI_GIOCO.test(k) || nuovo.t <= (t[k] || 0)) return;
        if (nuovo.v === null) raw.del(k + '@' + id); else raw.set(k + '@' + id, nuovo.v);
        t[k] = nuovo.t; delete d[k];
      });
      raw.set('ej-t@' + id, JSON.stringify(t)); raw.set('ej-d@' + id, JSON.stringify(d));
      return invia(id).then(function () { return x });
    }).catch(function () { return null });
  }
  addEventListener('pagehide', function () { if (A) invia(A) });
  addEventListener('visibilitychange', function () { if (document.hidden && A) invia(A) });
  if (A) invia(A);

  /* ---------- gioco spento: si apre solo con il lucchetto aperto ---------- */
  var CARTELLE = { 'citta-dei-costruttori': 'citta', 'battaglia-navale': 'battaglia', 'piccoli-ingegneri': 'ponti', 'pixel-art-cartesiana': 'pixelart',
    'come-funziona-il-computer': 'computer', 'laboratorio-dei-robot': 'robot', 'la-gara-pazza': 'gara', 'catapulte-matte': 'catapulta', 'la-storia-incacchiata': 'storia', 'torri-rotolanti': 'torri', 'rocca-stellata': 'rocca', 'fuga-da-alcatraz': 'alcatraz', 'bottiglia-motoscafo': 'bottiglia', 'corsa-a-ostacoli': 'corsa' };
  var QUI = CARTELLE[location.pathname.split('/')[1]];
  if (QUI) ascolta();
  function controlla() {
    var aperto = false; try { aperto = !!sessionStorage.getItem('ej-admin') } catch (e) {}
    var chiuso = json('ej-spenti', []).indexOf(QUI) >= 0;
    /* gioco in bozza (data-bozza nel menu): è il contrario, sta nell'elenco quando il maestro lo ha ACCESO (12/12/2026: Torri si apriva e tornava al menu) */
    if (['torri'].indexOf(QUI) >= 0) chiuso = !chiuso;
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
  var TUTTI = { battaglia: ['bn-fatti', 4], computer: ['computer-fatti', 10], ponti: ['ponti-fatti', 24] };
  function finita(gi, id) {
    var q = id ? '@' + id : '';
    if (raw.get(gi + '-finita' + q)) return true;
    if (gi === 'robot') return +raw.get('robot-fatti@' + (id || 'ospite')) >= 20;
    /* la Città non ha un ultimo livello: finiti i 6 quadri del muratore e i 3 del fornaio */
    if (gi === 'citta') { var st = json('citta-quartiere' + q, {}).stelle || {}; return Object.keys(st).filter(function (k) { return /^[mf]\d+$/.test(k) }).length >= 9 }
    var x = TUTTI[gi]; return !!x && json(x[0] + q, []).length >= x[1];
  }
  function diBadge(n) {
    var m = /^(bn-fatti|computer-fatti|ponti-fatti|robot-fatti|citta-quartiere|(?:catapulta|gara|pixelart|storia|torri|rocca|alcatraz|bottiglia|corsa)-finita)(?:@|$)/.exec(n);
    return !m ? null : m[1] === 'bn-fatti' ? 'battaglia' : m[1] === 'citta-quartiere' ? 'citta' : m[1].split('-')[0];
  }

  /* Corsa a ostacoli non si cambia (Valerio 16/12/2026: «il gioco è già online… devi solamente darmi il badge»):
     è finita quando compare la sua festa dell'ultimo livello (#win), e il badge lo consegna il menu */
  if (QUI === 'corsa') document.addEventListener('DOMContentLoaded', function () {
    var w = document.getElementById('win'); if (!w) return;
    new MutationObserver(function () { if (w.classList.contains('on')) localStorage.setItem('corsa-finita', '1') }).observe(w, { attributes: true, attributeFilter: ['class'] });
  });

  /* ---------- «Hai vinto il badge»: dopo la festa, quando le altre voci tacciono (Valerio 10/12/2026) ---------- */
  var suonano = [], fineSuoni = 0, ultimoSuono = 0, detti = {};
  function ascolta() {
    var M = window.HTMLMediaElement, B = window.AudioBufferSourceNode;
    if (M) { var play = M.prototype.play; M.prototype.play = function () { ultimoSuono = Date.now(); if (!this.loop && suonano.indexOf(this) < 0) suonano.push(this); return play.apply(this, arguments) } }
    if (B) { var via = B.prototype.start; B.prototype.start = function (q) { if (!this.loop && this.buffer) { ultimoSuono = Date.now(); fineSuoni = Math.max(fineSuoni, ultimoSuono + this.buffer.duration * 1000) } return via.apply(this, arguments) } }
  }
  function parlano() {
    suonano = suonano.filter(function (a) { return !a.paused && !a.ended && !a.loop });
    return suonano.length > 0 || Date.now() < fineSuoni;
  }
  function annuncia(gi) {
    if (detti[gi]) return; detti[gi] = 1;
    var da = Date.now(), zitto = 0, t = setInterval(function () {
      zitto = parlano() ? 0 : zitto + 500;
      var passato = Date.now() - da;
      if ((passato >= 5000 && zitto >= 4000) || passato >= 90000) { clearInterval(t); if (window.BADGE) mostra(gi); else carica(function () { mostra(gi) }) }
    }, 500);
  }
  function carica(poi) { var x = document.createElement('script'); x.src = BASE + 'badge.js'; x.onload = poi; document.head.appendChild(x) }
  function mostra(gi) {
    var b = (window.BADGE || []).filter(function (x) { return x[0] === gi })[0]; if (!b) return;
    /* premiazione disegnata dal gioco, nel suo stile (Valerio 12/12/2026): PREMIAZIONE(badge, indirizzo delle voci) → true se la fa lui */
    if (window.PREMIAZIONE && window.PREMIAZIONE(b, BASE)) return;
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
    v.querySelector('button').onclick = function () { if (voce) voce.pause(); v.remove() };
  }

  window.EJ = { v: 1, finita: finita, attivo: A, archivio: !!ARCHIVIO, raw: raw, json: json, chiama: chiama, invia: invia, scarica: scarica, stato: stato, segna: segna, prefissi: PREFISSI };
})();
