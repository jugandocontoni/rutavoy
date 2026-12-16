(function() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, activo = false, hablando = false, reanudar = false;
  let idiomaActual = 'en-US', manosLibres = false;
  let onComandoLocal = null, onTranscripcion = null, onEstado = null;

  function norm(txt) {
    return String(txt || '').toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function detectarComando(t) {
    if (/^(repetir|repite|repitelo|otra vez)$/.test(t)) return 'repetir';
    if (/^(mas despacio|despacio|lento|mas lento)$/.test(t)) return 'despacio';
    if (/^(siguiente|pasa|avanza|otra)$/.test(t)) return 'siguiente';
    if (/^(pista|ayuda|como suena)$/.test(t)) return 'pista';
    if (/^(traducir|traduce|que significa|significado)$/.test(t)) return 'traducir';
    if (/^(pausar|pausa|silencio|para|detener)$/.test(t)) return 'pausar';
    return null;
  }

  function asegurar() {
    if (!SR) return null;
    if (rec) return rec;
    rec = new SR();
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onstart = function() { activo = true; if (onEstado) onEstado('escuchando', idiomaActual); };
    rec.onresult = function(ev) {
      const bruto = (ev.results && ev.results[0] && ev.results[0][0]) ? ev.results[0][0].transcript : '';
      const limpio = norm(bruto);
      if (!limpio) return;
      const cmd = detectarComando(limpio);
      if (cmd && onComandoLocal) { onComandoLocal(cmd, bruto); return; }
      if (onTranscripcion) onTranscripcion(bruto, idiomaActual);
    };
    rec.onerror = function() { activo = false; if (onEstado) onEstado('reposo', idiomaActual); };
    rec.onend = function() {
      activo = false;
      if (onEstado) onEstado('reposo', idiomaActual);
      if (manosLibres && !hablando) setTimeout(function() { if (manosLibres && !hablando && !activo) iniciar(idiomaActual); }, 250);
    };
    return rec;
  }

  function iniciar(lang) {
    if (lang) idiomaActual = lang;
    const inst = asegurar();
    if (!inst) { if (onEstado) onEstado('no-soportado', idiomaActual); return false; }
    if (hablando) { reanudar = true; return false; }
    if (activo) { try { inst.stop(); } catch (_) {} return false; }
    try { inst.lang = idiomaActual; inst.start(); return true; } catch (_) { return false; }
  }

  function detener() {
    manosLibres = false; reanudar = false;
    if (rec && activo) { try { rec.stop(); } catch (_) {} }
  }

  function hablar(texto, lang, rate) {
    if (!('speechSynthesis' in window) || !texto) return;
    reanudar = activo || manosLibres;
    hablando = true;
    if (rec && activo) { try { rec.stop(); } catch (_) {} }
    try { window.speechSynthesis.cancel(); } catch (_) {}
    const utt = new SpeechSynthesisUtterance(String(texto));
    utt.lang = lang || 'en-US';
    utt.rate = rate || 1.0;
    utt.onend = function() {
      hablando = false;
      if (reanudar) { reanudar = false; setTimeout(function() { if (!hablando && !activo) iniciar(idiomaActual); }, 220); }
    };
    utt.onerror = function() { hablando = false; };
    window.speechSynthesis.speak(utt);
  }

  window.VoiceEngine = {
    norm: norm, iniciar: iniciar, detener: detener, hablar: hablar,
    setManosLibres: function(v) { manosLibres = Boolean(v); },
    setIdioma: function(lang) { idiomaActual = lang || 'en-US'; },
    configurar: function(o) { onComandoLocal = o.onComandoLocal; onTranscripcion = o.onTranscripcion; onEstado = o.onEstado; }
  };
})();
