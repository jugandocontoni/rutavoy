(function() {
  const INSUMOS = [
    { id: 'acero', produce: 'bobinas de acero', necesita: 'maquinaria y chasis' },
    { id: 'madera', produce: 'tablones tratados', necesita: 'muebles y embalajes' },
    { id: 'componentes', produce: 'componentes electrónicos', necesita: 'bobinas de acero' },
    { id: 'grano', produce: 'cereal y harina', necesita: 'envases alimentarios' },
    { id: 'quimicos', produce: 'resinas industriales', necesita: 'componentes electrónicos' },
    { id: 'alimentos', produce: 'alimentos refrigerados', necesita: 'cereal y harina' }
  ];

  function hashTexto(txt) {
    const s = String(txt || '');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function perfilFabrica(nodo) {
    const idx = hashTexto(nodo && (nodo.codigo || nodo.nombre)) % INSUMOS.length;
    return INSUMOS[idx];
  }

  function listarEmpresas() {
    if (typeof nodosCache === 'undefined' || !Array.isArray(nodosCache)) return [];
    return nodosCache.filter(function(n) {
      return n && String(n.cat || '').toUpperCase() === 'EMPRESA' &&
        Number.isFinite(Number(n.x)) && Number.isFinite(Number(n.y));
    });
  }

  function calcPremio(km, esOtroJugador) {
    const c = (typeof CFG !== 'undefined' && CFG) ? CFG : {};
    const t1 = Number(c.tramo1_km || 300);
    const t2 = Number(c.tramo2_km || 900);
    const t3 = Number(c.tramo3_km || 2000);
    const p2 = Number(c.tramo2_pct || 0.55);
    const p3 = Number(c.tramo3_pct || 0.30);
    const p4 = Number(c.tramo4_pct || 0.15);
    const kmEf = km <= t1
      ? km
      : km <= t2
        ? t1 + (km - t1) * p2
        : km <= t3
          ? t1 + (t2 - t1) * p2 + (km - t2) * p3
          : t1 + (t2 - t1) * p2 + (t3 - t2) * p3 + (km - t3) * p4;
    let multFlota = 1.0;
    try {
      const camNom = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.camion)
        || (typeof perfil !== 'undefined' && perfil && perfil.camion_actual)
        || '';
      if (camNom && typeof detectarCamionFlota === 'function') {
        const fl = detectarCamionFlota(camNom);
        if (fl && Number(fl.mult) > 0) multFlota = Number(fl.mult);
      }
    } catch (_) {}
    const pagoBase = Math.min(
      Number(c.tope_base || 65000),
      Math.round((Number(c.tarifa_fija || 350) + kmEf * Number(c.tarifa_km || 6.8)) * multFlota * Number(c.mult_evento || 1.0))
    );
    const bonoJugador = esOtroJugador
      ? Math.min(Number(c.piloto_area_tope || 15000), Math.round(pagoBase * Number(c.piloto_area_pct || 0.20)))
      : 0;
    return pagoBase + bonoJugador;
  }

  function fijarEnMapa(codigo) {
    if (typeof fijarDestinoManual === 'function') {
      fijarDestinoManual(codigo);
    } else if (typeof window.fijarDestinoManual === 'function') {
      window.fijarDestinoManual(codigo);
    }
  }

  function obtenerPosCamion() {
    const t = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria)
      ? ultimaTelemetria
      : (window.ultimaTelemetria || null);
    if (t) {
      const tx = Number(t.x);
      const ty = Number(t.z != null ? t.z : t.y);
      if (Number.isFinite(tx) && Number.isFinite(ty)) return { x: tx, y: ty };
    }
    if (typeof miMarker !== 'undefined' && miMarker && typeof miMarker.getLatLng === 'function') {
      const ll = miMarker.getLatLng();
      if (ll && Number.isFinite(ll.lng) && Number.isFinite(ll.lat)) {
        const cfg = (typeof CFG !== 'undefined' && CFG) ? CFG : {};
        const x1 = Number(cfg.tile_x1 ?? -94621.8047), x2 = Number(cfg.tile_x2 ?? 68698.48);
        const y1 = Number(cfg.tile_y1 ?? -75039.13), y2 = Number(cfg.tile_y2 ?? 88281.15);
        return {
          x: x1 + (Number(ll.lng) / 256) * (x2 - x1),
          y: y1 + (-Number(ll.lat) / 256) * (y2 - y1)
        };
      }
    }
    if (typeof perfil !== 'undefined' && perfil && Number.isFinite(Number(perfil.x)) && Number.isFinite(Number(perfil.y))) {
      return { x: Number(perfil.x), y: Number(perfil.y) };
    }
    return null;
  }

  function distanciaNodo(pos, nodo) {
    if (!pos || !nodo) return Infinity;
    const nx = Number(nodo.x);
    const ny = Number(nodo.y);
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return Infinity;
    if (typeof distKmEts === 'function') {
      const d = Number(distKmEts(pos.x, pos.y, nx, ny));
      if (Number.isFinite(d)) return d;
    }
    return (Math.hypot(nx - pos.x, ny - pos.y) * 19) / 1000;
  }

  window.rvCadenaPerfilFabrica = perfilFabrica;

  window.rvIniciarRecogidaCercana = function(retrasoMs) {
    setTimeout(function() {
      const empresas = listarEmpresas();
      if (empresas.length < 2) return;
      const pos = obtenerPosCamion();
      const origen = pos
        ? empresas.slice().sort(function(a, b) {
            return distanciaNodo(pos, a) - distanciaNodo(pos, b);
          })[0]
        : empresas[0];
      const pf = perfilFabrica(origen);
      window._rvCadenaActiva = {
        fase: 'recogida',
        origen: origen,
        material: pf.produce,
        cargado: false
      };
      fijarEnMapa(origen.codigo);
      if (window.rvVoiceCopilot && typeof window.rvVoiceCopilot.speak === 'function') {
        window.rvVoiceCopilot.speak(
          'Primera parada: recoge ' + pf.produce + ' en ' + origen.nombre +
          '. Al entrar en menos de 300 metros se cargará automáticamente y te daré tres fábricas destino.'
        );
      }
    }, Number(retrasoMs || 0));
  };

  window.rvOfrecerDestinosParaMaterial = function(origen, material) {
    const empresas = listarEmpresas();
    if (empresas.length < 2 || !origen) return;
    const miId = (typeof perfil !== 'undefined' && perfil && perfil.id) ? perfil.id : null;
    const candidatas = empresas
      .filter(function(n) { return n.codigo !== origen.codigo; })
      .map(function(n) {
        const pf = perfilFabrica(n);
        const necesitaEste = pf.necesita === material;
        const esOtroJugador = Boolean(n.dueno_id && n.dueno_id !== miId);
        let km = typeof distKmEts === 'function'
          ? Math.max(1, Math.round(distKmEts(origen.x, origen.y, n.x, n.y)))
          : 100;
        if (typeof calcularRutasAlternativas === 'function') {
          try {
            const rs = calcularRutasAlternativas(origen.x, origen.y, n.x, n.y);
            if (rs && rs[0] && Number(rs[0].km) > 0) km = Math.round(Number(rs[0].km));
          } catch (_) {}
        }
        return {
          nodo: n,
          km: km,
          necesitaEste: necesitaEste,
          esOtroJugador: esOtroJugador,
          premio: calcPremio(km, esOtroJugador)
        };
      });

    const usadas = new Set();
    function elegir(minKm, maxKm) {
      const enRango = candidatas.filter(function(c) {
        return !usadas.has(c.nodo.codigo) && c.km >= minKm && c.km <= maxKm;
      });
      const jugConDemanda = enRango.filter(function(c) { return c.esOtroJugador && c.necesitaEste; });
      const jug = enRango.filter(function(c) { return c.esOtroJugador; });
      const sisConDemanda = enRango.filter(function(c) { return c.necesitaEste; });
      const pool = jugConDemanda.length ? jugConDemanda : (jug.length ? jug : (sisConDemanda.length ? sisConDemanda : enRango));
      let pick = pool[Math.floor(Math.random() * pool.length)] || null;
      if (!pick) {
        const resto = candidatas.filter(function(c) { return !usadas.has(c.nodo.codigo) && c.km >= 50; });
        const rJug = resto.filter(function(c) { return c.esOtroJugador; });
        pick = (rJug.length ? rJug : resto)[0] || null;
      }
      if (pick) usadas.add(pick.nodo.codigo);
      return pick;
    }

    const corta = elegir(50, 450);
    const media = elegir(451, 1100);
    const larga = elegir(1101, 99999);
    const opciones = [
      corta ? Object.assign({ tipo: 'corta' }, corta) : null,
      media ? Object.assign({ tipo: 'media' }, media) : null,
      larga ? Object.assign({ tipo: 'larga' }, larga) : null
    ].filter(Boolean);
    if (!opciones.length) return;

    window._rvPropuestasRuta = {
      origen: origen,
      material: material,
      opciones: opciones,
      expira: Date.now() + 180000
    };

    const frases = opciones.map(function(op, i) {
      const dueno = op.esOtroJugador ? 'de otro piloto' : 'del sistema';
      return 'Opción ' + (i + 1) + ', ' + op.tipo + ', a ' + op.nodo.nombre + ', ' +
        op.km + ' kilómetros ' + dueno + ', ganas ' + op.premio.toLocaleString('es-ES') + ' créditos R$';
    });

    setTimeout(function() {
      if (window.rvVoiceCopilot && typeof window.rvVoiceCopilot.speak === 'function') {
        window.rvVoiceCopilot.wakeWindowUntil = Date.now() + 180000;
        window.rvVoiceCopilot.speak(
          'Carga completada de ' + material + ' en ' + origen.nombre + '. ' +
          frases.join('. ') + '. Di oye uno, oye dos u oye tres.',
          true
        );
      }
    }, 2800);
  };

  setInterval(function() {
    const est = window._rvCadenaActiva;
    if (!est || est.fase !== 'recogida' || est.cargado || !est.origen) return;
    const pos = obtenerPosCamion();
    if (!pos) return;
    const dKm = distanciaNodo(pos, est.origen);
    if (dKm <= 0.3) {
      est.cargado = true;
      est.fase = 'eligiendo_destino';
      window.rvOfrecerDestinosParaMaterial(est.origen, est.material);
    }
  }, 2000);

  let ultimoDanoEts = null;
  function leerDanoCamionEts(t) {
    if (!t || typeof t !== 'object') return null;
    const candidatos = [
      t.dano_camion, t.dano_total, t.dano,
      t.dano_motor, t.dano_transmision, t.dano_chasis, t.dano_cabina, t.dano_ruedas
    ].map(Number).filter(function(v) { return Number.isFinite(v) && v >= 0; });
    if (!candidatos.length) return null;
    const maxVal = Math.max.apply(null, candidatos);
    return maxVal <= 1 ? maxVal * 100 : maxVal;
  }

  setInterval(function() {
    const t = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria)
      ? ultimaTelemetria
      : (window.ultimaTelemetria || null);
    const danoAct = leerDanoCamionEts(t);
    if (danoAct === null) return;
    if (ultimoDanoEts !== null && ultimoDanoEts >= 2 && (ultimoDanoEts - danoAct) >= 1.5 && danoAct <= 0.5) {
      if (typeof perfil !== 'undefined' && perfil) {
        perfil.desgaste_acum = 0;
        if (typeof sb !== 'undefined' && sb && perfil.id) {
          sb.from('rt_pilotos').update({ desgaste_acum: 0 }).eq('id', perfil.id).then(function() {}, function() {});
        }
      }
      try { localStorage.setItem('rt_desgaste_local', '0'); } catch (_) {}
      if (window.rvVoiceCopilot && typeof window.rvVoiceCopilot.speak === 'function') {
        window.rvVoiceCopilot.speak('Reparación detectada en ETS2. Desgaste en RUTAVOY puesto a cero.', true);
      }
    }
    ultimoDanoEts = danoAct;
  }, 2000);

  const talleresNodoAvisados = {};
  setInterval(function() {
    if (typeof nodosCache === 'undefined' || !Array.isArray(nodosCache)) return;
    const pos = obtenerPosCamion();
    if (!pos) return;
    const desg = Math.min(100, Math.max(
      Number((typeof perfil !== 'undefined' && perfil && perfil.desgaste_acum) || 0),
      Number(localStorage.getItem('rt_desgaste_local') || 0)
    ));
    if (desg < 1) return;
    const taller = nodosCache.find(function(n) {
      if (!n || String(n.cat || '').toUpperCase() !== 'TALLER') return false;
      const d = distanciaNodo(pos, n);
      return Number.isFinite(d) && d <= 0.3;
    });
    if (!taller) return;
    const ahora = Date.now();
    const key = String(taller.codigo || taller.nombre);
    if (talleresNodoAvisados[key] && (ahora - talleresNodoAvisados[key]) < 600000) return;
    talleresNodoAvisados[key] = ahora;
    const coste = Math.max(10, Math.round(desg * 20));
    window._rvPropuestaTaller = { taller: taller, desgaste: desg, coste: coste, expira: ahora + 30000 };
    if (window.rvVoiceCopilot && typeof window.rvVoiceCopilot.speak === 'function') {
      window.rvVoiceCopilot.wakeWindowUntil = ahora + 30000;
      window.rvVoiceCopilot.speak(
        'Tienes ' + (Math.round(desg * 10) / 10) + ' por ciento de desgaste junto a ' + taller.nombre +
        '. Reparar aquí cuesta ' + coste + ' créditos R$. Di sí o acepto.',
        true
      );
    }
  }, 2500);

  let ultimoCombL = null;
  let ultimoPeajeAcum = null;
  let ultimoPeajeTs = '';
  let cobroGastoEnCurso = false;

  async function aplicarCobroEts(tipo, importe, detalle, fraseVoz) {
    const imp = Math.round(Number(importe || 0));
    if (cobroGastoEnCurso || imp <= 0 || typeof sb === 'undefined' || !sb) return;
    cobroGastoEnCurso = true;
    try {
      const res = await sb.rpc('rt_cobrar_gasto_ets', {
        p_tipo: tipo,
        p_importe: imp,
        p_detalle: detalle || ''
      });
      const d = res && res.data;
      if (d && d.ok) {
        if (typeof perfil !== 'undefined' && perfil) {
          perfil.saldo = Number(d.nuevo_saldo);
        }
        if (typeof cargarPerfil === 'function') await cargarPerfil();
        if (window.rvVoiceCopilot && typeof window.rvVoiceCopilot.speak === 'function') {
          window.rvVoiceCopilot.speak(fraseVoz.replace('{IMPORTE}', String(d.cobrado)), true);
        }
      }
    } catch (_) {
    } finally {
      cobroGastoEnCurso = false;
    }
  }

  setInterval(function() {
    const t = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria)
      ? ultimaTelemetria
      : (window.ultimaTelemetria || null);
    if (!t || typeof t !== 'object') return;

    const combAct = Number(t.comb_l != null ? t.comb_l : (t.combustible_l != null ? t.combustible_l : NaN));
    if (Number.isFinite(combAct) && combAct >= 0) {
      if (ultimoCombL !== null && (combAct - ultimoCombL) >= 3 && (combAct - ultimoCombL) <= 1500) {
        const litros = Math.round(combAct - ultimoCombL);
        const precioL = (typeof CFG !== 'undefined' && CFG && Number(CFG.precio_litro) > 0)
          ? Number(CFG.precio_litro)
          : 1.85;
        const costeComb = Math.max(1, Math.round(litros * precioL));
        aplicarCobroEts(
          'COMBUSTIBLE',
          costeComb,
          litros + ' L repostados en ETS2',
          'Repostaje de ' + litros + ' litros. Cobrados {IMPORTE} créditos R$.'
        );
      }
      ultimoCombL = combAct;
    }

    const peajeEvento = Number(
      t.peaje_coste != null ? t.peaje_coste
      : (t.ultimo_peaje != null ? t.ultimo_peaje
      : (t.toll_amount != null ? t.toll_amount : NaN))
    );
    const peajeMarca = String(t.peaje_ts || t.toll_ts || (Number.isFinite(peajeEvento) ? peajeEvento : ''));
    if (Number.isFinite(peajeEvento) && peajeEvento > 0 && peajeMarca && peajeMarca !== ultimoPeajeTs) {
      ultimoPeajeTs = peajeMarca;
      aplicarCobroEts(
        'PEAJE',
        Math.round(peajeEvento),
        'Peaje de autopista en ETS2',
        'Peaje de autopista pagado: {IMPORTE} créditos R$.'
      );
    } else {
      const peajeAcum = Number(t.peajes_total != null ? t.peajes_total : (t.peaje != null ? t.peaje : NaN));
      if (Number.isFinite(peajeAcum) && peajeAcum >= 0) {
        if (ultimoPeajeAcum !== null && peajeAcum > ultimoPeajeAcum) {
          const difPeaje = Math.round(peajeAcum - ultimoPeajeAcum);
          aplicarCobroEts(
            'PEAJE',
            difPeaje,
            'Peaje de autopista en ETS2',
            'Peaje de autopista pagado: {IMPORTE} créditos R$.'
          );
        }
        ultimoPeajeAcum = peajeAcum;
      }
    }
  }, 2000);
})();
