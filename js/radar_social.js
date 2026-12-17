(function() {
  const pilotosVistos = new Set();
  let primeraCargaRadar = true;
  let ultimoEnvioMs = 0;
  let minimizado = false;

  function crearPanel() {
    if (document.getElementById('rv-radar-social')) return;
    const style = document.createElement('style');
    style.textContent = [
      '#rv-radar-social{position:fixed;right:12px;bottom:48px;width:276px;max-width:calc(100vw - 24px);z-index:920;background:rgba(9,13,22,0.74);backdrop-filter:blur(8px);border:1px solid rgba(56,189,248,0.28);border-radius:12px;color:#f1f5f9;font-size:12px;box-shadow:0 12px 28px rgba(0,0,0,0.45);overflow:hidden;display:none;}',
      'body.en-app #rv-radar-social{display:block;}',
      '#rv-radar-social .rv-rs-head{display:flex;align-items:center;justify-content:space-between;padding:7px 10px;background:rgba(15,23,42,0.85);border-bottom:1px solid rgba(255,255,255,0.08);font-weight:800;}',
      '#rv-radar-social .rv-rs-body{padding:8px;display:flex;flex-direction:column;gap:6px;}',
      '#rv-radar-social.min .rv-rs-body{display:none;}',
      '#rv-radar-social .rv-rs-pilotos{display:flex;flex-wrap:wrap;gap:4px;max-height:58px;overflow-y:auto;}',
      '#rv-radar-social .rv-rs-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 6px;border-radius:999px;background:rgba(30,41,59,0.9);border:1px solid rgba(148,163,184,0.25);}',
      '#rv-radar-social .rv-rs-name{background:none;border:0;color:#38bdf8;font-weight:700;font-size:11px;cursor:pointer;padding:0;}',
      '#rv-radar-social .rv-rs-ban{background:#991b1b;border:0;color:#fff;font-size:10px;font-weight:800;border-radius:4px;padding:1px 4px;cursor:pointer;}',
      '#rv-radar-social .rv-rs-chat{height:125px;overflow-y:auto;background:rgba(2,6,23,0.52);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:6px;display:flex;flex-direction:column;gap:4px;}',
      '#rv-radar-social .rv-rs-msg{line-height:1.3;word-break:break-word;}',
      '#rv-radar-social .rv-rs-sys{color:#facc15;font-size:11px;font-weight:700;}',
      '#rv-radar-social .rv-rs-form{display:flex;gap:4px;}',
      '#rv-radar-social .rv-rs-form input{flex:1;min-width:0;margin:0;padding:5px 7px;border-radius:7px;border:1px solid rgba(148,163,184,0.28);background:rgba(2,6,23,0.8);color:#f8fafc;font-size:11.5px;}',
      '#rv-radar-social .rv-rs-form button{padding:5px 9px;border-radius:7px;border:0;background:#0284c7;color:#fff;font-weight:800;font-size:11px;cursor:pointer;}'
    ].join('\n');
    document.head.appendChild(style);

    const box = document.createElement('aside');
    box.id = 'rv-radar-social';
    box.innerHTML = [
      '<div class="rv-rs-head"><span id="rv-rs-titulo">En ruta (0)</span><button id="rv-rs-toggle" type="button" style="background:none;border:0;color:#cbd5e1;font-weight:900;cursor:pointer">—</button></div>',
      '<div class="rv-rs-body">',
      '  <div id="rv-rs-pilotos" class="rv-rs-pilotos"></div>',
      '  <button id="rv-rs-pausa" type="button" style="display:none;width:100%;padding:5px 8px;border:0;border-radius:7px;background:#b91c1c;color:#fff;font-size:11px;font-weight:900;letter-spacing:.03em;cursor:pointer">PARAR CHAT</button>',
      '  <div id="rv-rs-chat" class="rv-rs-chat"></div>',
      '  <form id="rv-rs-form" class="rv-rs-form">',
      '    <input id="rv-rs-inp" type="text" maxlength="180" placeholder="Mensaje al mapa...">',
      '    <button type="submit">Enviar</button>',
      '  </form>',
      '</div>'
    ].join('');
    document.body.appendChild(box);

    document.getElementById('rv-rs-toggle').onclick = function() {
      minimizado = !minimizado;
      box.classList.toggle('min', minimizado);
      this.textContent = minimizado ? '+' : '—';
    };

    document.getElementById('rv-rs-pausa').onclick = async function() {
      if (!esAdmin() || typeof sb === 'undefined') return;
      const { data: pausado, error } = await sb.rpc('rt_admin_toggle_chat_global');
      if (error) {
        agregarAvisoSistema('No se pudo cambiar el estado del chat: ' + String(error.message || 'error'));
        return;
      }
      pintarBotonPausa(Boolean(pausado));
      agregarAvisoSistema(pausado ? 'Chat pausado por un administrador.' : 'Chat reactivado por un administrador.');
    };

    document.getElementById('rv-rs-form').onsubmit = async function(ev) {
      ev.preventDefault();
      if (typeof sb === 'undefined' || typeof perfil === 'undefined' || !perfil) return;
      const ahora = Date.now();
      if (ahora - ultimoEnvioMs < 3000) return;
      const inp = document.getElementById('rv-rs-inp');
      const txt = String(inp.value || '').trim().slice(0, 180);
      if (!txt) return;
      ultimoEnvioMs = ahora;
      inp.value = '';
      const { error } = await sb.from('rt_chat_mapa').insert({
        piloto_id: perfil.id,
        apodo: String(perfil.apodo || 'Piloto').slice(0, 40),
        mensaje: txt
      });
      if (error) {
        const msgErr = String(error.message || '');
        if (msgErr.includes('RV_CHAT_PAUSADO')) { agregarAvisoSistema('El chat está pausado temporalmente por un administrador.'); } else if (msgErr.includes('RV_LINK_AVISO_1')) {
          agregarAvisoSistema('Aviso: no se permiten enlaces. A la próxima no podrás escribir hasta revisión de un moderador.');
        } else if (msgErr.includes('RV_INSULTO_AVISO_1')) {
          agregarAvisoSistema('Aviso: evita insultos o palabrotas. A la próxima quedarás silenciado hasta revisión de soporte.');
        } else if (msgErr.includes('RV_CHAT_AUTO_SILENCIO') || msgErr.includes('RV_LINK_BAN_CHAT') || msgErr.includes('RV_CHAT_SILENCIADO')) {
          agregarAvisoSistema('Chat bloqueado para tu cuenta y enviado a soporte hasta que un moderador lo revise.');
        } else {
          agregarAvisoSistema('Error al enviar: ' + (msgErr || 'revisa rt_chat_mapa en Supabase'));
        }
        return;
      }
      cargarChat();
    };
  }

  function pintarBotonPausa(pausado) {
    const b = document.getElementById('rv-rs-pausa');
    if (!b) return;
    if (!esAdmin()) {
      b.style.display = 'none';
      return;
    }
    b.style.display = 'block';
    b.textContent = pausado ? 'ACTIVAR CHAT' : 'PARAR CHAT';
    b.style.background = pausado ? '#15803d' : '#b91c1c';
  }

  async function sincronizarEstadoPausa() {
    if (typeof sb === 'undefined' || typeof perfil === 'undefined' || !perfil) return;
    const { data } = await sb.from('rt_chat_estado').select('pausado').eq('id', 1).maybeSingle();
    const pausado = Boolean(data && data.pausado);
    pintarBotonPausa(pausado);
    const inp = document.getElementById('rv-rs-inp');
    if (inp) {
      inp.placeholder = (pausado && !esAdmin()) ? 'Chat pausado por moderación...' : 'Mensaje al mapa...';
    }
  }

  function esAdmin() {
    return typeof perfil !== 'undefined' && perfil && Boolean(perfil.es_admin);
  }

  function crearBotonNombre(apodo) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rv-rs-name';
    b.textContent = String(apodo || 'Piloto');
    b.onclick = function() {
      if (typeof abrirFichaPiloto === 'function') abrirFichaPiloto(String(apodo || ''));
    };
    return b;
  }

  function crearBotonBan(apodo, pilotoId) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rv-rs-ban';
    b.textContent = 'Ban';
    b.title = 'Banear piloto y borrar sus mensajes';
    b.onclick = async function() {
      if (!esAdmin()) return;
      if (typeof window.rtAdminBanearFicha === 'function') {
        await window.rtAdminBanearFicha(String(apodo || ''), pilotoId);
      }
      if (typeof sb !== 'undefined' && pilotoId) {
        await sb.from('rt_chat_mapa').delete().eq('piloto_id', pilotoId);
      }
      cargarChat();
    };
    return b;
  }

  function agregarAvisoSistema(texto) {
    const chat = document.getElementById('rv-rs-chat');
    if (!chat) return;
    const div = document.createElement('div');
    div.className = 'rv-rs-sys';
    div.textContent = texto;
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
  }

  async function actualizarPilotos() {
    if (typeof sb === 'undefined' || typeof perfil === 'undefined' || !perfil || document.hidden) return;
    const corte = new Date(Date.now() - 90000).toISOString();
    const { data } = await sb.from('rt_radar').select('piloto_id,apodo,camion,vel').gt('actualizado_at', corte);
    const filas = Array.isArray(data) ? data : [];
    const tit = document.getElementById('rv-rs-titulo');
    const cont = document.getElementById('rv-rs-pilotos');
    if (!tit || !cont) return;

    tit.textContent = 'En ruta (' + filas.length + ')';
    cont.innerHTML = '';

    filas.forEach(function(p) {
      const id = p.piloto_id;
      const nombre = String(p.apodo || 'Piloto');
      if (!primeraCargaRadar && id && id !== perfil.id && !pilotosVistos.has(id)) {
        agregarAvisoSistema('Se ha unido al mapa: ' + nombre);
        if (window.rvVoiceCopilot && typeof window.rvVoiceCopilot.speak === 'function') {
          window.rvVoiceCopilot.speak('Nuevo piloto en el mapa: ' + nombre + '.');
        }
      }
      if (id) pilotosVistos.add(id);

      const chip = document.createElement('span');
      chip.className = 'rv-rs-chip';
      chip.title = String(p.camion || '') + ' · ' + Math.round(Number(p.vel || 0)) + ' km/h';
      chip.appendChild(crearBotonNombre(nombre));
      if (esAdmin() && id !== perfil.id) {
        chip.appendChild(crearBotonBan(nombre, id));
      }
      cont.appendChild(chip);
    });
    primeraCargaRadar = false;
  }

  async function cargarChat() {
    if (typeof sb === 'undefined' || typeof perfil === 'undefined' || !perfil || document.hidden) return;
    await sincronizarEstadoPausa();
    const { data, error: errSel } = await sb
      .from('rt_chat_mapa')
      .select('id,piloto_id,apodo,mensaje,created_at')
      .order('created_at', { ascending: false })
      .limit(25);
    const chat = document.getElementById('rv-rs-chat');
    if (!chat) return;
    if (errSel) {
      chat.innerHTML = '';
      agregarAvisoSistema('Chat no disponible: ' + String(errSel.message || errSel.code || 'error'));
      return;
    }
    if (!Array.isArray(data)) return;

    chat.innerHTML = '';
    data.slice().reverse().forEach(function(m) {
      const row = document.createElement('div');
      row.className = 'rv-rs-msg';
      row.appendChild(crearBotonNombre(m.apodo));
      if (m.piloto_id !== perfil.id) {
        row.appendChild(document.createTextNode(' '));
        if (esAdmin()) {
          row.appendChild(crearBotonBan(m.apodo, m.piloto_id));
        } else {
          const rep = document.createElement('button');
          rep.type = 'button';
          rep.className = 'rv-rs-ban';
          rep.style.background = '#475569';
          rep.textContent = '!';
          rep.title = 'Reportar mensaje a soporte';
          rep.onclick = async function() {
            const { data: res } = await sb.rpc('rt_reportar_chat_mapa', {
              p_mensaje_id: m.id,
              p_reportado_id: m.piloto_id,
              p_reportado_apodo: String(m.apodo || 'Piloto'),
              p_extracto: String(m.mensaje || '').slice(0, 140)
            });
            if (res && res.silenciado) {
              agregarAvisoSistema('Reporte registrado: cuenta silenciada automáticamente hasta revisión de soporte.');
            } else {
              agregarAvisoSistema('Reporte enviado a soporte.');
            }
          };
          row.appendChild(rep);
        }
      }
      row.appendChild(document.createTextNode(': ' + String(m.mensaje || '')));
      chat.appendChild(row);
    });
    chat.scrollTop = chat.scrollHeight;
  }

  document.addEventListener('DOMContentLoaded', function() {
    crearPanel();
    setTimeout(function() { actualizarPilotos(); cargarChat(); }, 1800);
    setInterval(actualizarPilotos, 8000);
    setInterval(cargarChat, 5000);
  });
})();