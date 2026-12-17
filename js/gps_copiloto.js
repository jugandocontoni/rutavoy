/* ===== COPILOTO GPS INTELIGENTE TIPO GOOGLE MAPS (PARTE A) ===== */
(function() {
  let prevX = null, prevZ = null;
  let ultimoAvisoCruce = 0;
  let ultimoAvisoNecesidad = 0;
  let ultimoAvisoVel = 0;
  let danoPrevio = 0;
  let paradaObjetivo = null;
  let recordatorioCercanoHecho = false;
  let saludoRutaHecho = false;

  // Calcula si un punto (nx, nz) está a la izquierda o derecha respecto a nuestro vector de avance (vx, vz)
  function calcularLado(px, pz, vx, vz, nx, nz) {
    const dx = nx - px;
    const dz = nz - pz;
    // En coordenadas ETS2 (X este, Z sur), el producto cruzado (vx * dz - vz * dx) determina derecha/izquierda
    const cruz = (vx * dz) - (vz * dx);
    return cruz >= 0 ? 'a la derecha' : 'a la izquierda';
  }

  // Busca la gasolinera o área más cercana por delante del camión
  function buscarParadaEnRuta(px, pz, vx, vz) {
    if (!Array.isArray(nodosCache)) return null;
    let mejor = null;
    let menorDist = 90; // Máximo 90 km reales por delante

    nodosCache.forEach(function(n) {
      if (n.categoria !== 'GASOLINERA' && n.categoria !== 'AREA' && n.categoria !== 'BASE') return;
      const nx = Number(n.x), nz = Number(n.y);
      const dx = nx - px, dz = nz - pz;
      const distKm = (Math.hypot(dx, dz) * 19) / 1000;
      if (distKm < 0.8 || distKm > menorDist) return;

      // Producto escalar > 0 asegura que está POR DELANTE y no detrás
      const delante = (dx * vx) + (dz * vz);
      if (delante > 0) {
        menorDist = distKm;
        mejor = {
          nodo: n,
          km: Math.round(distKm),
          lado: calcularLado(px, pz, vx, vz, nx, nz)
        };
      }
    });
    return mejor;
  }

  window._gpsCopilotoTick = function() {
    if (!window.rtVozActiva || !perfil || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    const nombre = (perfil.apodo || 'conductor').split('_')[0];
    const px = Number(ultimaTelemetria.x);
    const pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    const vel = Number(ultimaTelemetria.vel_kmh || 0);
    const dano = Number(ultimaTelemetria.dano_carga || 0);

    if (isNaN(px) || isNaN(pz)) return;

    // 1. Detectar daño nuevo en la carga
    if (ultimaTelemetria.viaje_activo && dano > danoPrevio + 0.5) {
      danoPrevio = dano;
      window.rtHablarAhora('Cuidado ' + nombre + ', la mercancía ha sufrido daños. Daño actual al ' + Math.round(dano) + ' por ciento.', true);
    } else if (!ultimaTelemetria.viaje_activo) {
      danoPrevio = 0;
      saludoRutaHecho = false;
    }

    // 2. Saludo al arrancar ruta
    if (ultimaTelemetria.viaje_activo && vel > 15 && !saludoRutaHecho && typeof destinoManualCod !== 'undefined' && destinoManualCod && nodosMap[destinoManualCod]) {
      saludoRutaHecho = true;
      window.rtHablarAhora('Iniciando guiado GPS hacia ' + (nodosMap[destinoManualCod].nombre || destinoManualCod) + ', ' + nombre + '. Buen viaje.', true);
    }

    // 3. Aviso de exceso de velocidad (> 93 km/h)
    if (vel > 93 && Date.now() - ultimoAvisoVel > 120000) {
      ultimoAvisoVel = Date.now();
    }

    // Calcular vector de dirección real del camión
    if (prevX === null || prevZ === null) { prevX = px; prevZ = pz; return; }
    const mvX = px - prevX;
    const mvZ = pz - prevZ;
    if (Math.hypot(mvX, mvZ) > 3) {
      prevX = px;
      prevZ = pz;
      window._rtVectorCamion = { px: px, pz: pz, vx: mvX, vz: mvZ, nombre: nombre };
    }
  };
})();

/* ===== COPILOTO GPS INTELIGENTE (PARTE B: CRUCES Y PARADAS) ===== */
(function() {
  let paradaObjetivo = null;
  let recordatorioCercano = false;
  let ultimoAvisoParada = 0;
  let ultimoCruceAnunciado = '';

  function revisarNecesidadesYCruces() {
    if (typeof window._gpsCopilotoTick === 'function') window._gpsCopilotoTick();
    const v = window._rtVectorCamion;
    if (!v || !window.rtVozActiva || !perfil) return;

    const e = Number(perfil.energia ?? 100);
    const h = Number(perfil.hambre ?? 100);
    const s = Number(perfil.sed ?? 100);
    const comb = Number(ultimaTelemetria.comb_l || 100);

    // Determinar necesidad prioritaria
    let motivo = '';
    if (comb > 0 && comb < 80) motivo = 'repostar combustible';
    else if (e < 35) motivo = 'descansar porque estás cansado';
    else if (s < 35) motivo = 'parar a beber algo';
    else if (h < 35) motivo = 'parar a comer algo';

    // Si hay necesidad, buscar parada por delante con lado (izquierda/derecha)
    if (motivo) {
      if (!paradaObjetivo && Array.isArray(nodosCache)) {
        let mejor = null, minD = 90;
        nodosCache.forEach(function(n) {
          if (n.categoria !== 'GASOLINERA' && n.categoria !== 'AREA' && n.categoria !== 'BASE') return;
          const nx = Number(n.x), nz = Number(n.y);
          const dx = nx - v.px, dz = nz - v.pz;
          const distKm = (Math.hypot(dx, dz) * 19) / 1000;
          if (distKm >= 1 && distKm < minD && ((dx * v.vx) + (dz * v.vz)) > 0) {
            minD = distKm;
            const lado = ((v.vx * dz) - (v.vz * dx)) >= 0 ? 'a la derecha' : 'a la izquierda';
            mejor = { cod: n.codigo, nombre: n.nombre || n.codigo, nx: nx, nz: nz, lado: lado };
          }
        });
        if (mejor) {
          paradaObjetivo = mejor;
          recordatorioCercano = false;
          ultimoAvisoParada = 0;
        }
      }

      if (paradaObjetivo) {
        const dx = paradaObjetivo.nx - v.px, dz = paradaObjetivo.nz - v.pz;
        const kmRest = Math.round((Math.hypot(dx, dz) * 19) / 1000);
        const sigueDelante = ((dx * v.vx) + (dz * v.vz)) > 0;

        if (!sigueDelante || kmRest > 95) {
          paradaObjetivo = null; // Ya la pasamos, buscar la siguiente
        } else if (kmRest <= 4 && !recordatorioCercano) {
          recordatorioCercano = true;
          window.rtHablarAhora(v.nombre + ', atención, a ' + Math.max(1, kmRest) + ' kilómetros ' + paradaObjetivo.lado + ' tienes ' + paradaObjetivo.nombre + ' para ' + motivo + '.', true);
        } else if (kmRest > 4 && Date.now() - ultimoAvisoParada > 90000) {
          ultimoAvisoParada = Date.now();
          window.rtHablarAhora(v.nombre + ', debes ' + motivo + '. A ' + kmRest + ' kilómetros ' + paradaObjetivo.lado + ' tienes ' + paradaObjetivo.nombre + '.', true);
        }
      }
    } else {
      paradaObjetivo = null;
      recordatorioCercano = false;
    }
  }

  setInterval(revisarNecesidadesYCruces, 3000);
})();

/* ===== ENTREGA AUTÓNOMA MANDADA POR RUTAVOY (IGNORA DESTINO ETS2) ===== */
(function() {
  let cobroAutonomoEnCurso = false;

  setInterval(async function() {
    if (cobroAutonomoEnCurso || !perfil || !sb || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    if (!ultimaTelemetria.viaje_activo) return;
    if (typeof destinoManualCod === 'undefined' || !destinoManualCod || typeof nodosMap === 'undefined' || !nodosMap[destinoManualCod]) return;

    const dest = nodosMap[destinoManualCod];
    const vel = Number(ultimaTelemetria.vel_kmh || 0);
    const px = Number(ultimaTelemetria.x), pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    if (isNaN(px) || isNaN(pz) || dest.x == null) return;

    // Distancia al destino fijado en RUTAVOY (en km reales)
    const distDestinoKm = distKmEts(px, pz, dest.x, dest.y);

    // Calcular km reales desde el origen fijado en RUTAVOY
    const codOrigen = localStorage.getItem('rt_origen_fijo') || (origenViaje && origenViaje.codigo) || perfil.ubicacion;
    const orig = nodosMap[codOrigen];
    const kmRuta = orig ? Math.round(distKmEts(orig.x, orig.y, dest.x, dest.y)) : Math.round(Number(ultimaTelemetria.km_viaje || 0) * 19);

    // Si estamos dentro del destino fijado en RUTAVOY (< 3.5 km) y casi parados (< 4 km/h) tras hacer ruta (>= 25 km)
    if (distDestinoKm <= 1.0 && vel < 4 && kmRuta >= 25) {
      cobroAutonomoEnCurso = true;
      try {
        toast('🏁 Llegada a ' + (dest.nombre || destinoManualCod) + '. Procesando pago en RUTAVOY...', 'info');
        const _estCadGp = window._rvCadenaActiva || null;
        const _kmGpCheck = (window._rvRutaTarifaFija && Number(window._rvRutaTarifaFija.km) > 0)
          ? Number(window._rvRutaTarifaFija.km)
          : Number((typeof perfil !== 'undefined' && perfil && perfil.km_fijados) || 0);
        if ((_estCadGp && (_estCadGp.fase === 'recogida' || _estCadGp.fase === 'eligiendo_destino')) || _kmGpCheck < 50) {
          return;
        }
        const { data, error } = await sb.rpc('rt_registrar_viaje', {
          p_origen: codOrigen,
          p_destino: destinoManualCod,
          p_km: kmRuta,
          p_dano: Number(ultimaTelemetria.dano_carga || 0),
          p_vel_max: Number(ultimaTelemetria.vel_max_viaje || 85),
          p_carga: ultimaTelemetria.carga || 'Mercancía RUTAVOY',
          p_peso_t: Number(ultimaTelemetria.peso_t || 15)
        });

        if (!error && data) {
          localStorage.removeItem('rt_origen_fijo');
          fetch('http://127.0.0', { method: 'POST' }).catch(() => {});
          const box = document.getElementById('cobro-log');
          const msg = document.getElementById('cobro-msg');
          if (box) box.classList.remove('hidden');
          if (msg) msg.textContent = '✅ Entrega oficial en ' + (dest.nombre || destinoManualCod) + ' (' + kmRuta + ' km) cobrada con éxito.';
          if (window.rtHablarAhora) window.rtHablarAhora('Entrega completada en ' + (dest.nombre || destinoManualCod) + '. Pago ingresado en tu cuenta.', true);
          if (typeof cargarPerfil === 'function') await cargarPerfil();
          destinoManualCod = '';
        } else if (error) {
          toast('⚠️ Error al cobrar ruta RUTAVOY: ' + error.message, 'err');
        }
      } finally {
        setTimeout(function() { cobroAutonomoEnCurso = false; }, 15000);
      }
    }
  }, 3000);
})();

/* ===== CHECKLIST PRE-VIAJE POR VOZ DEL COPILOTO ===== */
(function() {
  let todoListoAnunciado = false;

  function evaluarChecklistPreViaje() {
    const nombre = (perfil && perfil.apodo) ? perfil.apodo.split('_')[0] : 'conductor';
    const faltan = [];

    const conectado = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.conectado);
    const conCarga = (conectado && ultimaTelemetria.viaje_activo);
    const destCod = (typeof destinoManualCod !== 'undefined') ? destinoManualCod : '';
    const destObj = (destCod && typeof nodosMap !== 'undefined') ? nodosMap[destCod] : null;
    const destNombre = destObj ? (destObj.nombre || destCod) : destCod;

    if (!conectado) faltan.push('conectar el puente con el simulador');
    else if (!conCarga) faltan.push('enganchar un remolque en el juego');

    if (!destNombre) faltan.push('fijar un destino en el mapa');

    if (conectado && Number(ultimaTelemetria.comb_l || 0) < 150) {
      faltan.push('repostar combustible porque vas en reserva');
    }

    if (perfil) {
      const e = Number(perfil.energia ?? 100);
      const h = Number(perfil.hambre ?? 100);
      const s = Number(perfil.sed ?? 100);
      if (e < 40 || h < 40 || s < 40) {
        faltan.push('pasar por un área de servicio para comer, beber o descansar');
      }
      if (Number(perfil.desgaste || 0) > 40) {
        faltan.push('reparar el camión en un taller');
      }
    }

    return { nombre: nombre, faltan: faltan, destNombre: destNombre, listo: faltan.length === 0 };
  }

  // Reemplazar el clic del botón Voz GPS para que haga el chequeo nada más activarlo
  setInterval(function() {
    const bVoz = document.getElementById('btn-toggle-voz');
    if (bVoz && !bVoz.dataset.checklistHook) {
      bVoz.dataset.checklistHook = '1';
      bVoz.onclick = function() {
        window.rtVozActiva = !window.rtVozActiva;
        localStorage.setItem('rt_voz_gps', window.rtVozActiva ? '1' : '0');
        bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
        bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';

        if (window.rtVozActiva) {
          const chk = evaluarChecklistPreViaje();
          if (chk.listo) {
            todoListoAnunciado = true;
            window.rtHablarAhora('Hola ' + chk.nombre + '. Tienes todo perfecto. Puedes comenzar tu viaje a ' + chk.destNombre + '. Buena ruta.', true);
          } else {
            todoListoAnunciado = false;
            const listaTxt = chk.faltan.join(', y ');
            window.rtHablarAhora('Hola ' + chk.nombre + ', ¿preparado para tu viaje? Te falta aún hacer esto: ' + listaTxt + '.', true);
          }
          toast('🔊 Copiloto activado', 'ok');
        } else {
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          toast('🔇 Copiloto silenciado', 'info');
        }
      };
    }

    // Vigilar mientras estés parado: en cuanto completes lo que faltaba, te avisa automáticamente
    if (window.rtVozActiva && typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) {
      const vel = Number(ultimaTelemetria.vel_kmh || 0);
      const chk = evaluarChecklistPreViaje();
      if (!chk.listo) {
        todoListoAnunciado = false;
      } else if (chk.listo && !todoListoAnunciado && vel < 5) {
        todoListoAnunciado = true;
        window.rtHablarAhora(chk.nombre + ', tienes todo perfecto. Puedes comenzar tu viaje a ' + chk.destNombre + '.', true);
      }
    }
  }, 1500);
})();

/* ===== ALERTA DE VOZ SI ARRANCAS SIN TENER TODO LISTO ===== */
(function() {
  let alertaArranqueDada = false;

  setInterval(function() {
    if (!window.rtVozActiva || !perfil || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    if (!ultimaTelemetria.conectado) return;

    const vel = Number(ultimaTelemetria.vel_kmh || 0);

    // Si detiene el camión por completo, reactivar la vigilancia para el próximo arranque
    if (vel < 2) {
      alertaArranqueDada = false;
      return;
    }

    // Si supera 12 km/h y aún no se ha dado el aviso en este arranque
    if (vel > 12 && !alertaArranqueDada) {
      const nombre = (perfil.apodo || 'conductor').split('_')[0];
      const faltan = [];

      const conCarga = Boolean(ultimaTelemetria.viaje_activo);
      const destCod = (typeof destinoManualCod !== 'undefined') ? destinoManualCod : '';
      const destObj = (destCod && typeof nodosMap !== 'undefined') ? nodosMap[destCod] : null;
      const destNombre = destObj ? (destObj.nombre || destCod) : destCod;

      if (!conCarga) faltan.push('enganchar un remolque en el juego');
      if (!destNombre) faltan.push('fijar un destino en el mapa');
      if (Number(ultimaTelemetria.comb_l || 0) < 150) faltan.push('repostar combustible');

      const e = Number(perfil.energia ?? 100);
      const h = Number(perfil.hambre ?? 100);
      const s = Number(perfil.sed ?? 100);
      if (e < 40 || h < 40 || s < 40) faltan.push('comer, beber o descansar en un área de servicio');
      if (Number(perfil.desgaste || 0) > 40) faltan.push('reparar el camión en un taller');

      if (faltan.length > 0) {
        alertaArranqueDada = true;
        const listaTxt = faltan.join(', y ');
        window.rtHablarAhora(nombre + ', te falta aún esto para poder hacer tu viaje de transporte: ' + listaTxt + '.', true);
        toast('⚠️ Salida incompleta: falta ' + listaTxt, 'warn');
      } else {
        alertaArranqueDada = true;
      }
    }
  }, 1500);
})();


/* ===== FIJAR PRECIO VISUAL DE LA RUTA EN CURSO ===== */
(function() {
  let textoRutaFijo = '';
  setInterval(function() {
    const el = document.getElementById('ruta-est');
    if (!el) return;
    const enRuta = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.viaje_activo && typeof destinoManualCod !== 'undefined' && destinoManualCod);
    if (enRuta) {
      if (!textoRutaFijo && el.textContent && el.textContent.includes('R$')) {
        textoRutaFijo = el.textContent;
      } else if (textoRutaFijo && el.textContent !== textoRutaFijo) {
        el.textContent = textoRutaFijo;
      }
    } else {
      textoRutaFijo = '';
    }
  }, 500);
})();

/* ===== BLINDAJE TOTAL DE ORIGEN, DESTINO Y PRECIO ACORDADO ===== */
(function() {
  // Capturar el momento exacto en que se fija una ruta
  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('button');
    if (btn && (btn.textContent || '').includes('Fijar')) {
      setTimeout(function() {
        if (typeof origenViaje !== 'undefined' && origenViaje && origenViaje.codigo) {
          localStorage.setItem('rt_origen_fijo', origenViaje.codigo);
        }
        if (typeof destinoManualCod !== 'undefined' && destinoManualCod) {
          localStorage.setItem('rt_destino_fijo', destinoManualCod);
        }
        const el = document.getElementById('ruta-est');
        if (el && el.textContent && el.textContent.includes('R$')) {
          localStorage.setItem('rt_texto_ruta_fijo', el.textContent);
        }
      }, 300);
    }
  }, true);

  setInterval(function() {
    const origGuardado = localStorage.getItem('rt_origen_fijo');
    const destGuardado = localStorage.getItem('rt_destino_fijo');
    const textoGuardado = localStorage.getItem('rt_texto_ruta_fijo');

    // Si hay una ruta fija activa, impedir que el mapa o paradas intermedias la cambien
    if (origGuardado && typeof nodosMap !== 'undefined' && nodosMap[origGuardado]) {
      if (typeof origenViaje !== 'undefined' && (!origenViaje || origenViaje.codigo !== origGuardado)) {
        origenViaje = nodosMap[origGuardado];
      }
      if (destGuardado && typeof destinoManualCod !== 'undefined' && !destinoManualCod) {
        destinoManualCod = destGuardado;
      }
      const el = document.getElementById('ruta-est');
      if (el && textoGuardado && el.textContent !== textoGuardado) {
        el.textContent = textoGuardado;
      }
    }

    // Si ya se cobró el viaje (viaje_listo o caja de cobro visible sin viaje activo), liberar
    const cobroBox = document.getElementById('cobro-log');
    if (cobroBox && !cobroBox.classList.contains('hidden') && typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && !ultimaTelemetria.viaje_activo) {
      localStorage.removeItem('rt_origen_fijo');
      localStorage.removeItem('rt_destino_fijo');
      localStorage.removeItem('rt_texto_ruta_fijo');
    }
  }, 400);
})();

