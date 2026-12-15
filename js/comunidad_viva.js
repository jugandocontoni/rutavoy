/* ===== MÓDULO COMUNIDAD VIVA: STOCK, TALLERES T, DISCORD VTC Y EXTRACTO PILOTO ===== */
(function() {
  function inyectarStockEnFichaNodo() {
    const modal = document.getElementById('modal-nodo');
    const body = document.getElementById('ficha-nodo-body') || document.getElementById('nodo-body');
    if (!modal || modal.classList.contains('hidden') || !body || document.getElementById('rv-stock-nodo-bar')) return;
    const titulo = body.querySelector('h3');
    if (!titulo || !Array.isArray(nodosCache)) return;
    const nomTxt = titulo.textContent.trim();
    const nodo = nodosCache.find(function(n) { return n.nombre && nomTxt.includes(n.nombre); });
    if (!nodo) return;
    const stock = Number(nodo.stock_pct != null ? nodo.stock_pct : 75);
    const altaDemanda = stock < 30;
    const div = document.createElement('div');
    div.id = 'rv-stock-nodo-bar';
    div.style.cssText = 'margin:8px 0;padding:8px 10px;border-radius:8px;background:rgba(15,23,42,0.85);border:1px solid ' + (altaDemanda ? '#f97316' : '#334155') + ';font-size:12px';
    div.innerHTML = '<div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>📦 Stock: <b>' + stock + '%</b></span>' + (altaDemanda ? '<b style="color:#fb923c">🔥 Alta Demanda (+30%)</b>' : '<span style="color:#4ade80">🟢 Estable</span>') + '</div><div style="height:6px;background:#020617;border-radius:99px;overflow:hidden"><div style="height:100%;width:' + Math.min(100, Math.max(5, stock)) + '%;background:' + (altaDemanda ? '#f97316' : '#22c55e') + '"></div></div>';
    titulo.insertAdjacentElement('afterend', div);
  }

  let ultimoApodoExtracto = '';
  async function actualizarExtractoPiloto() {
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
      const [resViajes, resComs] = await Promise.all([
        sb.from('rt_viajes').select('origen_nombre,destino_nombre,distancia_km,pago_piloto,carga,creado_at').eq('piloto_id', p.id).order('creado_at', { ascending: false }).limit(50),
        sb.from('rt_comisiones_log').select('tipo,establecimiento,piloto_apodo,detalle,importe,creado_en').eq('dueno_id', p.id).order('creado_en', { ascending: false }).limit(50)
      ]);
      const fmtFecha = function(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        return isNaN(d.getTime()) ? '' : d.toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      };
      const movs = [];
      (resViajes.data || []).forEach(function(v) {
        const cargaTxt = v.carga ? ' • Carga: ' + v.carga : '';
        movs.push({
          ts: new Date(v.creado_at || 0).getTime(),
          fecha: fmtFecha(v.creado_at),
          titulo: '🚛 Pago entrega: ' + (v.origen_nombre || '—') + ' ➔ ' + (v.destino_nombre || '—'),
          sub: (v.distancia_km || 0) + ' km' + cargaTxt,
          imp: Number(v.pago_piloto || 0)
        });
      });
      (resComs.data || []).forEach(function(cm) {
        const imp = Number(cm.importe || 0);
        const esGasto = imp < 0;
        const tipoU = String(cm.tipo || 'MOVIMIENTO').toUpperCase();
        const ico = tipoU === 'REPOSTAJE' ? '⛽' : tipoU === 'TALLER' ? '🔧' : '👑';
        const etiqueta = esGasto
          ? (tipoU === 'REPOSTAJE' ? 'Gasto gasolina' : tipoU === 'TALLER' ? 'Gasto taller' : 'Gasto ' + tipoU)
          : ('Comisión ' + (tipoU === 'REPOSTAJE' ? 'gasolina' : tipoU === 'TALLER' ? 'taller' : tipoU.toLowerCase()));
        const partes = [];
        if (!esGasto && cm.piloto_apodo) partes.push('Usuario: <b>' + cm.piloto_apodo + '</b>');
        if (cm.detalle) partes.push(cm.detalle);
        movs.push({
          ts: new Date(cm.creado_en || 0).getTime(),
          fecha: fmtFecha(cm.creado_en),
          titulo: ico + ' ' + etiqueta + ' • ' + (cm.establecimiento || '—'),
          sub: partes.join(' • ') || tipoU,
          imp: imp
        });
      });
      movs.sort(function(a, b) { return b.ts - a.ts; });
      const mon = typeof M === 'function' ? M() : 'R

  setInterval(inyectarStockEnFichaNodo, 900);
  setInterval(actualizarExtractoPiloto, 700);
})();


/* ===== BARRA DE DESGASTE VISIBLE EN CAMIÓN Y BOCADILLO DEL MAPA ===== */
(function() {
  let prevX = null, prevZ = null, kmAcum = 0, kmSinSubirDb = 0, desgPendienteDb = false;

  setInterval(async function() {
    if (typeof perfil === 'undefined' || !perfil || typeof sb === 'undefined') return;
    if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || !ultimaTelemetria.conectado) return;
    const cx = Number(ultimaTelemetria.x), cz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    if (isNaN(cx) || isNaN(cz)) return;

    if (prevX !== null && prevZ !== null && typeof distKmEts === 'function') {
      const d = distKmEts(prevX, prevZ, cx, cz);
      if (d > 0.01 && d < 15) {
        kmAcum += d;
        kmSinSubirDb += d;
        if (kmAcum >= 0.2) {
          const inc = Math.round((kmAcum / 60) * 100) / 100;
          kmAcum = 0;
          const baseActual = Math.max(Number(perfil.desgaste_acum || 0), Number(localStorage.getItem('rt_desgaste_local') || 0));
          const nuevo = Math.min(100, Math.round((baseActual + inc) * 100) / 100);
          perfil.desgaste_acum = nuevo;
          localStorage.setItem('rt_desgaste_local', String(nuevo));
          desgPendienteDb = true;
        }
      }
    }
    const velAct = Number(ultimaTelemetria.vel_kmh || 0);
    if (desgPendienteDb && (kmSinSubirDb >= 20.0 || velAct < 1)) {
      kmSinSubirDb = 0;
      desgPendienteDb = false;
      await sb.from('rt_pilotos').update({ desgaste_acum: Number(perfil.desgaste_acum || 0) }).eq('id', perfil.id);
    }
    prevX = cx;
    prevZ = cz;
  }, 3000);

  setInterval(function() {
    if (typeof perfil === 'undefined' || !perfil) return;
    const valDesg = Math.max(Number(perfil.desgaste_acum || 0), Number(localStorage.getItem('rt_desgaste_local') || 0));
    const desg = Math.min(100, Math.max(0, Math.round(valDesg * 10) / 10));
    const coste = Math.round(desg * 20);
    const col = desg >= 25 ? '#ef4444' : desg >= 10 ? '#f59e0b' : '#22c55e';

    const elCam = document.getElementById('ui-camion');
    if (elCam && elCam.parentElement) {
      let tagDesg = document.getElementById('ui-camion-desg');
      if (!tagDesg) {
        tagDesg = document.createElement('span');
        tagDesg.id = 'ui-camion-desg';
        tagDesg.style.cssText = 'margin-left:6px;padding:1px 6px;border-radius:5px;font-size:11px;font-weight:800';
        elCam.parentElement.appendChild(tagDesg);
      }
      tagDesg.style.background = 'rgba(15,23,42,0.9)';
      tagDesg.style.color = '#ffffff'; tagDesg.style.fontWeight = '900';
      tagDesg.textContent = '🔧 ' + desg + '% (' + coste + ' R$)';
    }

    document.querySelectorAll('.leaflet-popup-content').forEach(function(pop) {
      if (!pop.textContent.includes('Conductor:') || pop.querySelector('.rv-popup-desgaste')) return;
      const div = document.createElement('div');
      div.className = 'rv-popup-desgaste';
      div.style.cssText = 'margin-top:6px;padding-top:6px;border-top:1px solid #334155;color:#ffffff;font-weight:700';
      div.innerHTML =
        '<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px">' +
          '<span>🔧 Desgaste camión:</span>' +
          '<b style="color:#ffffff;font-weight:900">' + desg + '% (' + coste.toLocaleString('es-ES') + ' R$)</b>' +
        '</div>' +
        '<div style="height:7px;background:#1e293b;border-radius:99px;overflow:hidden">' +
          '<div style="height:100%;width:' + Math.max(5, desg) + '%;background:' + col + '"></div>' +
        '</div>';
      (pop.firstElementChild || pop).appendChild(div);
    });
  }, 400);
})();





;
      const htmlItems = movs.slice(0, 50).map(function(m) {
        const pos = m.imp >= 0;
        const fTxt = m.fecha ? ' • ' + m.fecha : '';
        return '<div class="item" style="font-size:12px;align-items:flex-start;gap:8px"><div><b>' + m.titulo + '</b><br><small style="color:var(--muted)">' + m.sub + fTxt + '</small></div><b style="white-space:nowrap;color:' + (pos ? 'var(--green)' : 'var(--red)') + '">' + (pos ? '+' : '') + m.imp.toLocaleString('es-ES') + ' ' + mon + '</b></div>';
      }).join('') || '<small style="color:var(--muted)">Sin movimientos registrados aún</small>';
      const cajas = body.querySelectorAll('.box');
      if (cajas.length > 0) {
        cajas[0].id = 'rv-extracto-piloto';
        cajas[0].style.maxHeight = '360px';
        cajas[0].style.overflowY = 'auto';
        cajas[0].innerHTML = '<h3>💰 Últimos 50 pagos, gastos y comisiones</h3>' + htmlItems;
      }
    } catch (_) {}
  }

  setInterval(inyectarStockEnFichaNodo, 900);
  setInterval(actualizarExtractoPiloto, 700);
})();


/* ===== BARRA DE DESGASTE VISIBLE EN CAMIÓN Y BOCADILLO DEL MAPA ===== */
(function() {
  let prevX = null, prevZ = null, kmAcum = 0, kmSinSubirDb = 0, desgPendienteDb = false;

  setInterval(async function() {
    if (typeof perfil === 'undefined' || !perfil || typeof sb === 'undefined') return;
    if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || !ultimaTelemetria.conectado) return;
    const cx = Number(ultimaTelemetria.x), cz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    if (isNaN(cx) || isNaN(cz)) return;

    if (prevX !== null && prevZ !== null && typeof distKmEts === 'function') {
      const d = distKmEts(prevX, prevZ, cx, cz);
      if (d > 0.01 && d < 15) {
        kmAcum += d;
        kmSinSubirDb += d;
        if (kmAcum >= 0.2) {
          const inc = Math.round((kmAcum / 60) * 100) / 100;
          kmAcum = 0;
          const baseActual = Math.max(Number(perfil.desgaste_acum || 0), Number(localStorage.getItem('rt_desgaste_local') || 0));
          const nuevo = Math.min(100, Math.round((baseActual + inc) * 100) / 100);
          perfil.desgaste_acum = nuevo;
          localStorage.setItem('rt_desgaste_local', String(nuevo));
          desgPendienteDb = true;
        }
      }
    }
    const velAct = Number(ultimaTelemetria.vel_kmh || 0);
    if (desgPendienteDb && (kmSinSubirDb >= 20.0 || velAct < 1)) {
      kmSinSubirDb = 0;
      desgPendienteDb = false;
      await sb.from('rt_pilotos').update({ desgaste_acum: Number(perfil.desgaste_acum || 0) }).eq('id', perfil.id);
    }
    prevX = cx;
    prevZ = cz;
  }, 3000);

  setInterval(function() {
    if (typeof perfil === 'undefined' || !perfil) return;
    const valDesg = Math.max(Number(perfil.desgaste_acum || 0), Number(localStorage.getItem('rt_desgaste_local') || 0));
    const desg = Math.min(100, Math.max(0, Math.round(valDesg * 10) / 10));
    const coste = Math.round(desg * 20);
    const col = desg >= 25 ? '#ef4444' : desg >= 10 ? '#f59e0b' : '#22c55e';

    const elCam = document.getElementById('ui-camion');
    if (elCam && elCam.parentElement) {
      let tagDesg = document.getElementById('ui-camion-desg');
      if (!tagDesg) {
        tagDesg = document.createElement('span');
        tagDesg.id = 'ui-camion-desg';
        tagDesg.style.cssText = 'margin-left:6px;padding:1px 6px;border-radius:5px;font-size:11px;font-weight:800';
        elCam.parentElement.appendChild(tagDesg);
      }
      tagDesg.style.background = 'rgba(15,23,42,0.9)';
      tagDesg.style.color = '#ffffff'; tagDesg.style.fontWeight = '900';
      tagDesg.textContent = '🔧 ' + desg + '% (' + coste + ' R$)';
    }

    document.querySelectorAll('.leaflet-popup-content').forEach(function(pop) {
      if (!pop.textContent.includes('Conductor:') || pop.querySelector('.rv-popup-desgaste')) return;
      const div = document.createElement('div');
      div.className = 'rv-popup-desgaste';
      div.style.cssText = 'margin-top:6px;padding-top:6px;border-top:1px solid #334155;color:#ffffff;font-weight:700';
      div.innerHTML =
        '<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px">' +
          '<span>🔧 Desgaste camión:</span>' +
          '<b style="color:#ffffff;font-weight:900">' + desg + '% (' + coste.toLocaleString('es-ES') + ' R$)</b>' +
        '</div>' +
        '<div style="height:7px;background:#1e293b;border-radius:99px;overflow:hidden">' +
          '<div style="height:100%;width:' + Math.max(5, desg) + '%;background:' + col + '"></div>' +
        '</div>';
      (pop.firstElementChild || pop).appendChild(div);
    });
  }, 400);
})();






