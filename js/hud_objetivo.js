/* RUTAVOY HUD espectacular: tarjeta de objetivo abajo, siempre visible
   cuando hay ruta de camión o carrera de taxi. */
(function () {
  var css = document.createElement("style");
  css.textContent = [
    "#rt-objetivo{position:fixed;bottom:108px;left:50%;transform:translateX(-50%);z-index:2147482999;min-width:420px;max-width:92vw;padding:14px 20px;border-radius:18px;background:linear-gradient(160deg,rgba(15,23,42,.97),rgba(30,41,59,.94));border:1.5px solid #38bdf8;box-shadow:0 18px 50px rgba(0,0,0,.85),0 0 24px rgba(56,189,248,.25);color:#f8fafc;font:700 13px Segoe UI,sans-serif;text-align:center;backdrop-filter:blur(6px);}",
    "#rt-objetivo .obj-tipo{font-size:10.5px;letter-spacing:2px;text-transform:uppercase;color:#7dd3fc;}",
    "#rt-objetivo .obj-dest{font-size:20px;font-weight:900;margin:2px 0;}",
    "#rt-objetivo .obj-det{font-size:12.5px;color:#cbd5e1;}",
    "#rt-objetivo .obj-pago{font-size:18px;font-weight:900;color:#4ade80;}",
    "#rt-objetivo .obj-saldo{font-size:11.5px;color:#94a3b8;margin-top:4px;}"
  ].join("\n");
  document.head.appendChild(css);

  function pintar() {
    var esTaxi = /taxi\.html$/i.test(location.pathname);
    var titulo = "", destino = "", detalle = "", pago = "";
    try {
      if (esTaxi) {
        var car = JSON.parse(localStorage.getItem("rt_carrera_taxi_ui") || "null");
        if (car && car.d && car.d.nombre) {
          titulo = car.fase === "llevar" ? "🚕 Lleva al pasajero a" : "🚕 Recoge al pasajero en";
          destino = (car.fase === "llevar" ? car.d.nombre : (car.o && car.o.nombre) || car.d.nombre);
          detalle = "Destino final: " + car.d.nombre;
          pago = "+" + Number(car.pago || 0).toLocaleString("es-ES") + " R$ al entregar";
        }
      } else {
        var c = JSON.parse(localStorage.getItem("rt_contrato_activo") || "null");
        if (c && c.destinoNom) {
          titulo = "🚛 Entrega en";
          destino = c.destinoNom;
          detalle = "Desde " + (c.origenNom || "") + " · " + c.km + " km";
          pago = "+" + Number(c.pago || 0).toLocaleString("es-ES") + " R$ al entregar";
        }
      }
    } catch (_) {}
    var el = document.getElementById("rt-objetivo");
    if (!destino) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("div"); el.id = "rt-objetivo"; document.body.appendChild(el); }
    var saldo = (typeof perfil !== "undefined" && perfil && perfil.saldo != null)
      ? "Saldo: " + Number(perfil.saldo).toLocaleString("es-ES") + " R$" : "";
    var html = '<div class="obj-tipo">' + titulo + '</div><div class="obj-dest">' + destino +
      '</div><div class="obj-det">' + detalle + '</div><div class="obj-pago">' + pago +
      '</div><div class="obj-saldo">' + saldo + "</div>";
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  setInterval(pintar, 1000);
  pintar();
})();
