/* ===== MÓDULO COMUNIDAD VIVA: CONVOY EN VIVO, MEGAPROYECTO, OFERTA/DEMANDA Y DISCORD VTC ===== */
(function() {
  let megaProyectoActivo = null;
  let convoyDetectado = false;
  let companerosConvoy = [];

  // 1. Cargar Mega-Proyecto Comunitario activo desde Supabase
  async function cargarMegaProyecto() {
    if (typeof sb === 'undefined') return;
    try {
      const { data } = await sb.from('rt_megaproyectos').select('*').eq('activo', true).limit(1).maybeSingle();
      if (data) {
        megaProyectoActivo = data;
        window._rvMegaProyecto = data;
        renderWidgetMegaProyecto();
      }
    } catch (_) {}
  }

  function renderWidgetMegaProyecto() {
    if (!megaProyectoActivo) return;
    const panelDer = document.querySelector('aside.sidebar');
    if (!panelDer) return;
    let box = document.getElementById('rv-megaproyecto-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'rv-megaproyecto-box';
      box.className = 'box';
      box.style.cssText = 'border:1px solid #38bdf8;background:rgba(14,165,233,0.08);margin-top:8px';
      const cobroLog = document.getElementById('cobro-log');
      if (cobroLog && cobroLog.parentNode === panelDer) {
        panelDer.insertBefore(box, cobroLog.nextSibling);
      } else {
        panelDer.appendChild(box);
      }
    }
    const obj = Math.max(1, Number(megaProyectoActivo.toneladas_objetivo || 2500));
    const act = Math.min(obj, Number(megaProyectoActivo.toneladas_actuales || 0));
    const pct = Math.min(100, Math.round((act / obj) * 100));
    const bonusTxt = '+' + Math.round(Number(megaProyectoActivo.bonus_pct || 0.25) * 100) + '%';
    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px">' +
        '<b style="color:#38bdf8;font-size:12px">🌍 Mega-Proyecto Comunitario</b>' +
        '<span class="pill" style="background:rgba(16,185,129,0.2);color:#4ade80;font-weight:800">' + bonusTxt + ' extra</span>' +
      '</div>' +
      '<div style="font-size:12px;font-weight:700;color:#f8fafc;margin:4px 0">' + (megaProyectoActivo.titulo || '') + '</div>' +
      '<div style="height:8px;background:#0f172a;border-radius:99px;overflow:hidden;border:1px solid #1e293b;margin:5px 0">' +
        '<div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#0284c7,#38bdf8)"></div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--muted)">' +
        '<span>📦 ' + act.toLocaleString('es-ES') + ' / ' + obj.toLocaleString('es-ES') + ' t (' + pct + '%)</span>' +
        '<button type="button" class="btn btn-cyan btn-sm" onclick="if(typeof fijarDestinoManual===\'function\')fijarDestinoManual(\'' + (megaProyectoActivo.destino_codigo || '') + '\')">🎯 Ir (' + (megaProyectoActivo.destino_nombre || '') + ')</button>' +
      '</div>';
  }

  // 2. Detección automática de Convoy en ruta (<= 3 km de otro piloto RUTAVOY)
  function comprobarConvoyEnVivo() {
    if (typeof perfil === 'undefined' || !perfil || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || !ultimaTelemetria.conectado) return;
    if (typeof distKmEts !== 'function') return;
    const miX = Number(ultimaTelemetria.x), miZ = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    if (isNaN(miX) || isNaN(miZ)) return;

    const listaRadar = (typeof radarGlobalCache !== 'undefined' && Array.isArray(radarGlobalCache)) ? radarGlobalCache : [];
    const cercanos = [];
    for (let i = 0; i < listaRadar.length; i++) {
      const r = listaRadar[i];
      if (!r || r.piloto_id === perfil.id || r.x == null || r.y == null) continue;
      const d = distKmEts(miX, miZ, Number(r.x), Number(r.y));
      if (d <= 3.0) {
        cercanos.push({ apodo: r.apodo || 'Piloto', km: d.toFixed(1) });
      }
    }

    convoyDetectado = cercanos.length > 0;
    companerosConvoy = cercanos;
    window._rvConvoyActivo = convoyDetectado;

    const hud = document.getElementById('rv-hud-viaje');
    if (hud) {
      let badgeConvoy = document.getElementById('hud-convoy-badge');
      if (convoyDetectado) {
        if (!badgeConvoy) {
          badgeConvoy = document.createElement('span');
          badgeConvoy.id = 'hud-convoy-badge';
          badgeConvoy.style.cssText = 'background:rgba(16,185,129,0.22);border:1px solid #4ade80;color:#4ade80;padding:2px 7px;border-radius:6px;font-weight:800;font-size:11px';
          hud.appendChild(badgeConvoy);
        }
        badgeConvoy.textContent = '🚛 Convoy (+15%): ' + cercanos.map(function(x) { return x.apodo; }).join(', ');
      } else if (badgeConvoy) {
        badgeConvoy.remove();
      }
    }
  }

  // 3. Envío de anuncio automático a Webhook de Discord de la VTC al completar entrega
  window.rtNotificarDiscordVtc = async function(resumenViaje) {
    try {
      if (typeof perfil === 'undefined' || !perfil || !perfil.vtc_id || typeof sb === 'undefined') return;
      const { data: vtc } = await sb.from('rt_vtcs').select('nombre,tag,webhook_discord').eq('id', perfil.vtc_id).maybeSingle();
      if (!vtc || !vtc.webhook_discord || !vtc.webhook_discord.startsWith('https://discord.com')) return;
      await fetch(vtc.webhook_discord, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'RUTAVOY — ' + (vtc.nombre || 'VTC'),
          embeds: [{
            title: '🚛 Entrega Completada en RUTAVOY',
            color: 16434453,
            fields: [
              { name: 'Conductor', value: String(perfil.apodo || 'Piloto'), inline: true },
              { name: 'Ruta', value: String(resumenViaje.ruta || '-'), inline: true },
              { name: 'Ganancia Neta', value: '+' + Number(resumenViaje.total || 0).toLocaleString('es-ES') + ' R$', inline: true }
            ],
            footer: { text: 'rutavoy.com — Economía Persistente ETS2' }
          }]
        })
      });
    } catch (_) {}
  };

  setInterval(comprobarConvoyEnVivo, 3000);
  setInterval(cargarMegaProyecto, 45000);
  setTimeout(cargarMegaProyecto, 2500);
})();
  function comprobarTallerCercano() {
    if (typeof perfil === 'undefined' || !perfil || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || !ultimaTelemetria.conectado) return;
    if (typeof distKmEts !== 'function' || !Array.isArray(nodosCache)) return;
    const miX = Number(ultimaTelemetria.x), miZ = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    const hud = document.getElementById('rv-hud-viaje');
    if (!hud || isNaN(miX) || isNaN(miZ)) return;
    const taller = nodosCache.find(function(n) {
      return String(n.cat || '').toUpperCase() === 'TALLER' && n.x != null && distKmEts(miX, miZ, Number(n.x), Number(n.y)) <= 1.5;
    });
    let btn = document.getElementById('rv-btn-reparar-taller');
    if (taller) {
      if (!btn) {
        btn = document.createElement('button');
        btn.id = 'rv-btn-reparar-taller';
        btn.type = 'button';
        btn.className = 'btn btn-sm';
        btn.style.cssText = 'background:#dc2626;color:#fff;font-weight:800;border:1px solid #fecaca';
        btn.onclick = function() { window.rtRepararEnTaller(taller.codigo); };
        hud.appendChild(btn);
      }
      btn.textContent = '🔧 Reparar en ' + (taller.nombre || 'Taller') + ' (Math.max(20, Math.round(Number(perfil.desgaste_acum || 0) * 40)) R$)';
    } else if (btn) {
      btn.remove();
    }
  }

  function inyectarConfigDiscordVtc() {
    const tabVtc = document.getElementById('tab-vtc');
    if (!tabVtc || tabVtc.classList.contains('hidden') || document.getElementById('rv-vtc-discord-box')) return;
    if (typeof perfil === 'undefined' || !perfil || !perfil.vtc_id) return;
    const box = document.createElement('div');
    box.id = 'rv-vtc-discord-box';
    box.className = 'box';
    box.style.cssText = 'margin-top:10px;border:1px solid #6366f1;background:rgba(99,102,241,0.08)';
    box.innerHTML =
      '<b style="color:#a5b4fc;font-size:13px">📣 Webhook de Discord de la VTC</b>' +
      '<div style="display:flex;gap:6px;margin-top:6px">' +
        '<input id="inp-vtc-webhook" type="url" placeholder="Pega URL del Webhook de Discord" style="flex:1">' +
        '<button type="button" class="btn btn-cyan btn-sm" onclick="window.rtGuardarWebhookVtc()">💾 Guardar</button>' +
      '</div>';
    tabVtc.appendChild(box);
  }

  window.rtGuardarWebhookVtc = async function() {
    const inp = document.getElementById('inp-vtc-webhook');
    if (!inp || !perfil || !perfil.vtc_id) return;
    const { error } = await sb.from('rt_vtcs').update({ webhook_discord: inp.value.trim() || null }).eq('id', perfil.vtc_id);
    if (typeof toast === 'function') toast(error ? 'Solo el fundador/admin puede editar el Webhook.' : '✅ Webhook de Discord guardado.', error ? 'err' : 'ok');
  };

  setInterval(comprobarTallerCercano, 3000);
  setInterval(inyectarStockEnFichaNodo, 800);
  setInterval(inyectarConfigDiscordVtc, 1200);
})();


/* ===== EXTRACTO ÚLTIMOS PAGOS Y COMISIONES EN FICHA DEL PILOTO ===== */
(function() {
  let ultimoApodoExtracto = '';
  setInterval(async function() {
    const modal = document.getElementById('modal-piloto');
    const body = document.getElementById('ficha-piloto-body');
    if (!modal || modal.classList.contains('hidden') || !body || typeof sb === 'undefined') return;
    const h3 = body.querySelector('h3');
    if (!h3) return;
    const apodoAct = h3.textContent.replace(/^[^\w\d]+/, '').trim();
    if (!apodoAct || (document.getElementById('rv-extracto-piloto') && ultimoApodoExtracto === apodoAct)) return;
    ultimoApodoExtracto = apodoAct;

    try {
      const { data: p } = await sb.from('rt_pilotos').select('id').ilike('apodo', apodoAct).maybeSingle();
      if (!p) return;
      const { data: viajes } = await sb.from('rt_viajes').select('*').eq('piloto_id', p.id).order('creado_at', { ascending: false }).limit(12);
      const { data: coms } = await sb.from('rt_comisiones_log').select('*').eq('dueno_id', p.id).order('creado_en', { ascending: false }).limit(15);

      const movs = [];
      (viajes || []).forEach(function(v) {
        movs.push({
          ts: new Date(v.creado_at || 0).getTime(),
          titulo: '🚛 Entrega: ' + (v.origen_nombre || '') + ' -> ' + (v.destino_nombre || ''),
          sub: (v.distancia_km || 0) + ' km',
          imp: Number(v.pago_piloto || 0)
        });
      });
      (coms || []).forEach(function(cm) {
        const esG = Number(cm.importe || 0) < 0;
        const ico = cm.tipo === 'REPOSTAJE' ? '⛽' : cm.tipo === 'TALLER' ? '🔧' : '👑';
        movs.push({
          ts: new Date(cm.creado_en || 0).getTime(),
          titulo: ico + ' ' + (esG ? cm.tipo : 'Comisión ' + cm.tipo) + ' • ' + (cm.establecimiento || ''),
          sub: (esG ? '' : 'Usuario: <b>' + (cm.piloto_apodo || '') + '</b> • ') + (cm.detalle || ''),
          imp: Number(cm.importe || 0)
        });
      });
      movs.sort(function(a, b) { return b.ts - a.ts; });

      const mon = typeof M === 'function' ? M() : 'R$';
      const htmlItems = movs.slice(0, 18).map(function(m) {
        const pos = m.imp >= 0;
        return '<div class="item" style="font-size:12px"><div><b>' + m.titulo + '</b><br><small style="color:var(--muted)">' + m.sub + '</small></div><b style="color:' + (pos ? 'var(--green)' : 'var(--red)') + '">' + (pos ? '+' : '') + m.imp.toLocaleString('es-ES') + ' ' + mon + '</b></div>';
      }).join('') || '<small style="color:var(--muted)">Sin movimientos registrados aún</small>';

      const cajas = body.querySelectorAll('.box');
      if (cajas.length > 0) {
        cajas[0].id = 'rv-extracto-piloto';
        cajas[0].style.maxHeight = '260px';
        cajas[0].style.overflowY = 'auto';
        cajas[0].innerHTML = '<h3>💰 Últimos pagos y comisiones</h3>' + htmlItems;
      }
    } catch (_) {}
  }, 600);
})();
