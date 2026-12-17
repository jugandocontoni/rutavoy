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
    const baseKm = (typeof CFG !== 'undefined' && CFG && Number(CFG.pago_km || CFG.tarifa_km))
      ? Number(CFG.pago_km || CFG.tarifa_km)
      : 12;
    return Math.max(500, Math.round(km * baseKm * (esOtroJugador ? 1.2 : 1.0)));
  }

  function fijarEnMapa(codigo) {
    if (typeof fijarDestinoManual === 'function') {
      fijarDestinoManual(codigo);
    } else if (typeof window.fijarDestinoManual === 'function') {
      window.fijarDestinoManual(codigo);
    }
  }

  window.rvCadenaPerfilFabrica = perfilFabrica;

  window.rvIniciarRecogidaCercana = function(retrasoMs) {
    setTimeout(function() {
      const empresas = listarEmpresas();
      if (empresas.length < 2) return;
      const pos = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria)
        ? ultimaTelemetria
        : (window.ultimaTelemetria || null);
      const origen = pos && typeof distKmEts === 'function'
        ? empresas.slice().sort(function(a, b) {
            return distKmEts(pos.x, pos.y, a.x, a.y) - distKmEts(pos.x, pos.y, b.x, b.y);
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
        const km = typeof distKmEts === 'function'
          ? Math.max(1, Math.round(distKmEts(origen.x, origen.y, n.x, n.y)))
          : 100;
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
        const resto = candidatas.filter(function(c) { return !usadas.has(c.nodo.codigo); });
        const rJug = resto.filter(function(c) { return c.esOtroJugador; });
        pick = (rJug.length ? rJug : resto)[0] || null;
      }
      if (pick) usadas.add(pick.nodo.codigo);
      return pick;
    }

    const corta = elegir(0, 450);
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
      expira: Date.now() + 60000
    };

    const frases = opciones.map(function(op, i) {
      const dueno = op.esOtroJugador ? 'de otro piloto' : 'del sistema';
      return 'Opción ' + (i + 1) + ', ' + op.tipo + ', a ' + op.nodo.nombre + ', ' +
        op.km + ' kilómetros ' + dueno + ', ganas ' + op.premio.toLocaleString('es-ES') + ' créditos R$';
    });

    if (window.rvVoiceCopilot && typeof window.rvVoiceCopilot.speak === 'function') {
      window.rvVoiceCopilot.wakeWindowUntil = Date.now() + 60000;
      window.rvVoiceCopilot.speak(
        'Carga completada de ' + material + ' en ' + origen.nombre + '. ' +
        frases.join('. ') + '. Di oye uno, oye dos u oye tres.'
      );
    }
  };

  setInterval(function() {
    const est = window._rvCadenaActiva;
    if (!est || est.fase !== 'recogida' || est.cargado || !est.origen) return;
    const pos = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria)
      ? ultimaTelemetria
      : (window.ultimaTelemetria || null);
    if (!pos || typeof distKmEts !== 'function') return;
    const dKm = distKmEts(pos.x, pos.y, est.origen.x, est.origen.y);
    if (dKm <= 0.3) {
      est.cargado = true;
      est.fase = 'eligiendo_destino';
      window.rvOfrecerDestinosParaMaterial(est.origen, est.material);
    }
  }, 2000);
})();