/* Giochi Computer Junior: il bambino su tutti i computer e gli interruttori dei giochi (Valerio 10/12/2026).
   Archivio su Google Drive (archivio-drive.gs). Va caricato PRIMA di ogni altro script, nel menu e in ogni gioco.
   Archivio spento o non raggiungibile: tutto funziona come prima, solo su questo computer. */
(function () {
  if (window.EJ && window.EJ.v) return;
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
  var PREFISSI = { citta: 'citta-', battaglia: 'bn-', ponti: 'ponti-', computer: 'computer-', pixelart: 'pixelart-', robot: 'robot-', gara: 'gara-', catapulta: 'catapult', storia: 'storia-' };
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
    var n = nome(k), prima = g.call(LS, n); s.call(LS, n, v); if (prima !== String(v)) segna(n);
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
    'come-funziona-il-computer': 'computer', 'laboratorio-dei-robot': 'robot', 'la-gara-pazza': 'gara', 'catapulte-matte': 'catapulta', 'la-storia-incacchiata': 'storia' };
  var QUI = CARTELLE[location.pathname.split('/')[1]];
  function controlla() {
    var aperto = false; try { aperto = !!sessionStorage.getItem('ej-admin') } catch (e) {}
    if (QUI && !aperto && json('ej-spenti', []).indexOf(QUI) >= 0) location.replace('/giochi-junior/');
  }
  function stato() {
    return chiama({ a: 'stato' }).then(function (x) { raw.set('ej-spenti', JSON.stringify(x.spenti || [])); controlla() }).catch(function () {});
  }
  controlla(); if (QUI) stato();

  window.EJ = { v: 1, attivo: A, archivio: !!ARCHIVIO, raw: raw, json: json, chiama: chiama, invia: invia, scarica: scarica, stato: stato, segna: segna, prefissi: PREFISSI };
})();
