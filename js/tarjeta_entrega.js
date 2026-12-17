(function() {
  let ultimaEntrega = null;
  let ocultarTimer = null;

  function textoSeguro(v, respaldo) {
    const s = String(v == null ? '' : v).trim();
    return s || respaldo;
  }

  function rectRedondeado(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function dibujarTarjetaCanvas(datos) {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext('2d');

    const fondo = ctx.createLinearGradient(0, 0, 1200, 675);
    fondo.addColorStop(0, '#070b14');
    fondo.addColorStop(0.55, '#0f172a');
    fondo.addColorStop(1, '#111827');
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, 1200, 675);

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
    ctx.lineWidth = 3;
    rectRedondeado(ctx, 36, 36, 1128, 603, 28);
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.font = '900 34px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText('RUTAVOY', 80, 108);

    const dano = Number(datos.dano || 0);
    const limpio = dano <= 0.1;
    ctx.fillStyle = limpio ? 'rgba(34, 197, 94, 0.18)' : 'rgba(56, 189, 248, 0.16)';
    rectRedondeado(ctx, 810, 72, 310, 48, 24);
    ctx.fill();
    ctx.fillStyle = limpio ? '#4ade80' : '#38bdf8';
    ctx.font = '800 20px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText(limpio ? '0% DAÑO · LIMPIA' : 'DAÑO: ' + dano.toFixed(1) + '%', 842, 103);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 22px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText('ALBARÁN DE ENTREGA COMPLETADA', 80, 178);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 50px "Inter", "Segoe UI", Arial, sans-serif';
    const trayecto = textoSeguro(datos.origen, 'Origen') + '  →  ' + textoSeguro(datos.destino, 'Destino');
    ctx.fillText(trayecto.slice(0, 38), 80, 252);

    const tarjetas = [
      { label: 'DISTANCIA', valor: Math.round(Number(datos.km || 0)).toLocaleString('es-ES') + ' km', color: '#38bdf8' },
      { label: 'COBRADO', valor: '+' + Math.round(Number(datos.premio || 0)).toLocaleString('es-ES') + ' R$', color: '#4ade80' },
      { label: 'CAMIÓN', valor: textoSeguro(datos.camion, 'ETS2').slice(0, 18), color: '#fde047' }
    ];

    tarjetas.forEach(function(item, i) {
      const bx = 80 + i * 356;
      const by = 320;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
      rectRedondeado(ctx, bx, by, 330, 155, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 18px "Inter", "Segoe UI", Arial, sans-serif';
      ctx.fillText(item.label, bx + 26, by + 48);

      ctx.fillStyle = item.color;
      ctx.font = '900 34px "Inter", "Segoe UI", Arial, sans-serif';
      ctx.fillText(item.valor, bx + 26, by + 112);
    });

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 24px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText('Conductor: ' + textoSeguro(datos.piloto, 'Piloto'), 80, 565);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 24px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText('rutavoy.com · ETS2 en vivo', 810, 565);

    return canvas;
  }

  function descargarPng(canvas, datos) {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    const slug = textoSeguro(datos.destino, 'entrega').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = 'rutavoy-' + slug + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function crearBarra() {
    let barra = document.getElementById('rv-tarjeta-bar');
    if (barra) return barra;
    barra = document.createElement('div');
    barra.id = 'rv-tarjeta-bar';
    barra.style.cssText = 'position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:99999;display:none;align-items:center;gap:8px;padding:8px 12px;border-radius:12px;background:rgba(9,13,22,0.92);border:1px solid rgba(250,204,21,0.45);box-shadow:0 14px 32px rgba(0,0,0,0.5);color:#f8fafc;font-size:12px;font-weight:700;';

    const label = document.createElement('span');
    label.id = 'rv-tarjeta-txt';
    label.textContent = 'Tarjeta lista';

    const btnDesc = document.createElement('button');
    btnDesc.type = 'button';
    btnDesc.textContent = 'Descargar PNG';
    btnDesc.style.cssText = 'padding:5px 10px;border:0;border-radius:8px;background:#facc15;color:#0f172a;font-weight:900;font-size:11.5px;cursor:pointer;';
    btnDesc.onclick = function() {
      if (!ultimaEntrega) return;
      descargarPng(dibujarTarjetaCanvas(ultimaEntrega), ultimaEntrega);
    };

    const btnCopy = document.createElement('button');
    btnCopy.type = 'button';
    btnCopy.textContent = 'Copiar imagen';
    btnCopy.style.cssText = 'padding:5px 10px;border:0;border-radius:8px;background:#0284c7;color:#fff;font-weight:800;font-size:11.5px;cursor:pointer;';
    btnCopy.onclick = function() {
      if (!ultimaEntrega) return;
      const canvas = dibujarTarjetaCanvas(ultimaEntrega);
      if (navigator.clipboard && typeof window.ClipboardItem === 'function') {
        canvas.toBlob(function(blob) {
          if (!blob) return;
          navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]).then(function() {
            if (typeof toast === 'function') toast('Tarjeta PNG copiada al portapapeles', 'ok');
          }, function() {
            descargarPng(canvas, ultimaEntrega);
          });
        }, 'image/png');
      } else {
        descargarPng(canvas, ultimaEntrega);
      }
    };

    const btnCerrar = document.createElement('button');
    btnCerrar.type = 'button';
    btnCerrar.textContent = '×';
    btnCerrar.style.cssText = 'background:none;border:0;color:#94a3b8;font-size:16px;font-weight:900;cursor:pointer;padding:0 4px;';
    btnCerrar.onclick = function() { barra.style.display = 'none'; };

    barra.appendChild(label);
    barra.appendChild(btnDesc);
    barra.appendChild(btnCopy);
    barra.appendChild(btnCerrar);
    document.body.appendChild(barra);
    return barra;
  }

  window.rvMostrarTarjetaEntrega = function(datos) {
    ultimaEntrega = Object.assign({
      piloto: (typeof perfil !== 'undefined' && perfil && perfil.apodo) ? perfil.apodo : 'Piloto',
      camion: (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.camion)
        || ((typeof perfil !== 'undefined' && perfil && perfil.camion_actual) || 'ETS2'),
      dano: (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ? Number(ultimaTelemetria.dano_carga || 0) : 0
    }, datos || {});

    const barra = crearBarra();
    const txt = document.getElementById('rv-tarjeta-txt');
    if (txt) {
      txt.textContent = textoSeguro(ultimaEntrega.origen, 'Origen') + ' → ' + textoSeguro(ultimaEntrega.destino, 'Destino');
    }
    barra.style.display = 'flex';
    if (datos && datos.autoDescargar) {
      descargarPng(dibujarTarjetaCanvas(ultimaEntrega), ultimaEntrega);
    }
    if (ocultarTimer) clearTimeout(ocultarTimer);
    ocultarTimer = setTimeout(function() { barra.style.display = 'none'; }, 45000);
  };
})();