(function() {
  const KEY = 'aprendoingles_estado_v1';
  const items = window.CURRICULUM || [];
  let estado = cargar();
  let actual = elegir(estado.nivel);

  function base() { return { nivel: 1, aciertos: 0, racha: 0, srs: {}, ultimas: [] }; }
  function cargar() {
    try { return Object.assign(base(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (_) { return base(); }
  }
  function guardar() { try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (_) {} }
  function $(id) { return document.getElementById(id); }

  function desbloqueado(n) {
    if (n === 1) return true;
    const prev = items.filter(function(i) { return i.nivel === n - 1; });
    const dom = prev.filter(function(i) { return estado.srs[i.id] && estado.srs[i.id].aciertos >= 1; }).length;
    return dom >= Math.min(3, prev.length);
  }

  function elegir(nivel, evitar) {
    const ahora = Date.now();
    const lista = items.filter(function(i) { return i.nivel === nivel; });
    if (!lista.length) return items[0] || null;
    const venc = lista.filter(function(i) {
      const s = estado.srs[i.id];
      return i.id !== evitar && s && s.proximoRepaso <= ahora;
    }).sort(function(a, b) {
      const sa = estado.srs[a.id], sb = estado.srs[b.id];
      return (sb.fallos - sb.aciertos) - (sa.fallos - sa.aciertos);
    });
    if (venc.length) return venc[0];
    const nuevos = lista.filter(function(i) { return i.id !== evitar && !estado.srs[i.id]; });
    if (nuevos.length) return nuevos[0];
    const otros = lista.filter(function(i) { return i.id !== evitar; });
    return otros.length ? otros[Math.floor(Math.random() * otros.length)] : lista[0];
  }

  function registrar(item, ok) {
    const s = estado.srs[item.id] || { aciertos: 0, fallos: 0, racha: 0, proximoRepaso: 0 };
    if (ok) {
      s.aciertos += 1; s.racha += 1;
      s.proximoRepaso = Date.now() + Math.min(7, Math.pow(2, s.racha - 1)) * 600000;
      estado.aciertos += 1; estado.racha += 1;
    } else {
      s.fallos += 1; s.racha = 0; s.proximoRepaso = Date.now() + 30000; estado.racha = 0;
    }
    estado.srs[item.id] = s;
    estado.ultimas = [item.en].concat(estado.ultimas.filter(function(x) { return x !== item.en; })).slice(0, 5);
    guardar();
  }

  function acento() { return $('sel-acento').value || 'en-US'; }
  function langEscucha() { return $('sel-idioma-escucha').value === 'es-ES' ? 'es-ES' : acento(); }

  function pintar() {
    $('ui-nivel').textContent = String(estado.nivel);
    $('ui-aciertos').textContent = String(estado.aciertos);
    $('ui-racha').textContent = String(estado.racha);
    const dom = Object.keys(estado.srs).filter(function(k) { return estado.srs[k] && estado.srs[k].aciertos >= 1; }).length;
    $('progreso-fill').style.width = (items.length ? Math.min(100, Math.round((dom / items.length) * 100)) : 0) + '%';
    document.querySelectorAll('.lvl-btn').forEach(function(b) {
      const n = Number(b.dataset.nivel);
      b.classList.toggle('active', n === estado.nivel);
      b.classList.toggle('locked', !desbloqueado(n));
    });
    if (!actual) return;
    const s = estado.srs[actual.id];
    $('ui-categoria').textContent = actual.cat;
    $('ui-estado-repaso').textContent = s ? ('Aciertos: ' + s.aciertos + ' · Fallos: ' + s.fallos) : 'Nuevo';
    $('ui-en').textContent = actual.en;
    $('ui-pron').textContent = actual.pron;
    $('ui-es').textContent = actual.es;
  }

  function evaluarLocal(txt) {
    const esp = window.VoiceEngine.norm(actual.en);
    const dic = window.VoiceEngine.norm(txt);
    const pEsp = esp ? esp.split(' ') : [];
    const pDic = dic ? dic.split(' ') : [];
    const acertadas = pEsp.filter(function(w) { return pDic.includes(w); });
    const faltan = pEsp.filter(function(w) { return !pDic.includes(w); });
    const pct = pEsp.length ? Math.round((acertadas.length / pEsp.length) * 100) : 0;
    const ok = pct >= 80;
    return {
      correcto: ok,
      puntuacion: pct,
      feedback_es: ok
        ? ('Muy bien (' + pct + '%). Coincide con "' + actual.en + '".')
        : ('Has acertado ' + acertadas.length + ' de ' + pEsp.length + ' palabras' + (faltan.length ? '. Falta pronunciar: ' + faltan.join(', ') + '.' : '.')),
      pronunciacion_tip: 'Guía fonética aproximada: ' + actual.pron,
      respuesta_en: actual.en
    };
  }

  async function comprobar(txt) {
    if (!actual || !txt) return;
    let res = null;
    /* Modo 100% local sin llamadas externas */
    if (!res) res = evaluarLocal(txt);
    registrar(actual, res.correcto);
    const box = $('ui-feedback');
    box.className = 'feedback ' + (res.correcto ? 'ok' : 'err');
    box.innerHTML = '<div><b>' + (res.correcto ? 'Bien hecho' : 'Sigue intentando') + ' (' + res.puntuacion + '/100)</b></div>' +
      '<div>' + res.feedback_es + '</div>' +
      (res.pronunciacion_tip ? '<div style="color:#fbbf24;margin-top:4px">' + res.pronunciacion_tip + '</div>' : '');
    pintar();
    window.VoiceEngine.hablar(res.feedback_es, 'es-ES', 1.0);
  }

  function cmd(c) {
    if (!actual) return;
    if (c === 'repetir') window.VoiceEngine.hablar(actual.en, acento(), 1.0);
    else if (c === 'despacio') window.VoiceEngine.hablar(actual.en, acento(), 0.75);
    else if (c === 'pista') window.VoiceEngine.hablar('Se pronuncia aproximado: ' + actual.pron, 'es-ES', 1.0);
    else if (c === 'traducir') window.VoiceEngine.hablar('Significa: ' + actual.es, 'es-ES', 1.0);
    else if (c === 'siguiente') { actual = elegir(estado.nivel, actual.id); $('ui-feedback').classList.add('hidden'); pintar(); }
    else if (c === 'pausar') { $('chk-manos-libres').checked = false; window.VoiceEngine.detener(); }
  }

  window.VoiceEngine.configurar({
    onComandoLocal: cmd,
    onTranscripcion: function(t) { $('inp-texto').value = t; comprobar(t); },
    onEstado: function(st, lang) {
      const b = $('btn-mic'), l = $('ui-escucha-estado');
      b.classList.toggle('listening', st === 'escuchando');
      if (st === 'escuchando') { b.textContent = '⏹ Escuchando (' + lang + ')...'; l.textContent = 'Habla ahora en ' + lang + '.'; }
      else if (st === 'no-soportado') { l.textContent = 'Usa Chrome, Edge o el cuadro de texto.'; }
      else { b.textContent = '🎤 Pulsar para hablar'; }
    }
  });

  $('btn-lento').onclick = function() { cmd('despacio'); };
  $('btn-normal').onclick = function() { cmd('repetir'); };
  $('btn-pista').onclick = function() { cmd('pista'); };
  $('btn-siguiente').onclick = function() { cmd('siguiente'); };
  $('btn-anterior').onclick = function() {
    const lista = items.filter(function(i) { return i.nivel === estado.nivel; });
    const idx = lista.findIndex(function(i) { return actual && i.id === actual.id; });
    actual = lista[(idx - 1 + lista.length) % lista.length];
    $('ui-feedback').classList.add('hidden'); pintar();
  };
  $('btn-mic').onclick = function() { window.VoiceEngine.iniciar(langEscucha()); };
  $('sel-acento').onchange = function() { window.VoiceEngine.setIdioma(langEscucha()); };
  $('sel-idioma-escucha').onchange = function() { window.VoiceEngine.setIdioma(langEscucha()); };
  $('chk-manos-libres').onchange = function(e) {
    window.VoiceEngine.setManosLibres(e.target.checked);
    if (e.target.checked) window.VoiceEngine.iniciar(langEscucha()); else window.VoiceEngine.detener();
  };
  $('form-texto').onsubmit = function(e) {
    e.preventDefault();
    const v = $('inp-texto').value.trim();
    if (!v) return;
    const n = window.VoiceEngine.norm(v);
    if (['repetir', 'despacio', 'mas despacio', 'siguiente', 'pista', 'traducir', 'pausar'].includes(n)) {
      cmd(n === 'mas despacio' ? 'despacio' : n); return;
    }
    comprobar(v);
  };
  document.querySelectorAll('.lvl-btn').forEach(function(b) {
    b.onclick = function() {
      const n = Number(b.dataset.nivel);
      if (!desbloqueado(n)) { window.VoiceEngine.hablar('Completa tres elementos del nivel anterior.', 'es-ES', 1.0); return; }
      estado.nivel = n; guardar(); actual = elegir(n); $('ui-feedback').classList.add('hidden'); pintar();
    };
  });
  $('btn-exportar').onclick = function() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' }));
    a.download = 'aprendoingles-progreso.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  $('inp-importar').onchange = function(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = function() { try { estado = Object.assign(base(), JSON.parse(String(r.result || '{}'))); guardar(); actual = elegir(estado.nivel); pintar(); } catch (_) {} };
    r.readAsText(f);
  };
  $('btn-reset').onclick = function() { estado = base(); guardar(); actual = elegir(1); $('ui-feedback').classList.add('hidden'); pintar(); };

  pintar();
})();

