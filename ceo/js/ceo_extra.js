/* CEO oculto: saldo unico RUTAVOY (lectura + RPC segura si existe) y tutorial por voz */
(function(){
  var sb=null, userId=null, ultimoTransferible=null, syncOk=false;
  function hablar(t){ try{ speechSynthesis.cancel(); var u=new SpeechSynthesisUtterance(t); u.lang='es-ES'; u.rate=.95; var v=speechSynthesis.getVoices().find(function(x){return /es/i.test(x.lang)}); if(v)u.voice=v; speechSynthesis.speak(u);}catch(e){} }
  var pasos=[
    'Bienvenido a RUTAVOY CEO. Eres el jefe de tu imperio de transporte, sin necesidad de ETS2. Tu capital es tu saldo de RUTAVOY.',
    'Paso uno: pulsa Contratar Chófer NPC. Cuesta treinta y ocho mil R dólares y tu conductor empezará a trabajar para ti.',
    'Paso dos: manda a tu chófer a una ruta. Toca su tarjeta o dime por voz: preparar camión. Seguirá carreteras reales en el mapa.',
    'Paso tres: al entregar la carga, cobras. Con lo ganado compra empresas, refinerías y gasolineras, y contrata más chóferes.',
    'Tu imperio sigue trabajando aunque cierres, y al volver verás lo ganado. Buena gestión, jefe.'
  ];
  var idx=0, caja=null;
  function pintar(){
    if(!caja){ caja=document.createElement('div'); caja.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:999999;width:min(560px,92vw);background:rgba(15,23,42,.97);color:#f8fafc;border:2px solid #facc15;border-radius:16px;padding:18px;font:15px/1.5 Segoe UI,sans-serif;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.8)'; document.body.appendChild(caja); }
    caja.innerHTML='<div style="font-weight:900;color:#fde047;margin-bottom:6px">▶ Tutorial CEO · '+(idx+1)+' de '+pasos.length+'</div><p style="margin:0 0 14px">'+pasos[idx]+'</p><button id="ceo-tut-next" style="padding:9px 18px;border-radius:999px;border:0;background:#facc15;color:#111827;font-weight:900;cursor:pointer">'+(idx<pasos.length-1?'Siguiente':'Empezar')+'</button> <button id="ceo-tut-skip" style="padding:9px 14px;border-radius:999px;border:1px solid #475569;background:transparent;color:#cbd5e1;cursor:pointer">Saltar</button>';
    caja.querySelector('#ceo-tut-next').onclick=function(){ idx++; if(idx>=pasos.length){ cerrar(); } else { pintar(); hablar(pasos[idx]); } };
    caja.querySelector('#ceo-tut-skip').onclick=cerrar;
  }
  function cerrar(){ if(caja)caja.remove(); caja=null; try{speechSynthesis.cancel()}catch(e){} localStorage.setItem('rt_ceo_tutorial_visto','1'); }
  function tutorial(){ idx=0; pintar(); hablar(pasos[0]); }
  var btn=document.getElementById('btn-ceo-tutorial'); if(btn) btn.onclick=tutorial;
  if(!localStorage.getItem('rt_ceo_tutorial_visto')) setTimeout(tutorial,1200);
  async function init(){
    try{
      sb=window.supabase.createClient("https://dbpfmdxmssiwlcacctec.supabase.co","sb_publishable_EvCwe5H5O0okTMO-eiyXxw_-E1vWdx5");
      var ses=await sb.auth.getSession(); var user=ses.data&&ses.data.session&&ses.data.session.user; if(!user) return; userId=user.id;
      var r=await sb.from("rt_pilotos").select("apodo,saldo").eq("id",userId).maybeSingle(); if(!r.data) return;
      var saldo=Number(r.data.saldo||0);
      // Credito inicial CEO (300.000 R$) es regalo no transferible: NO se mezcla
      // con el saldo RUTAVOY. Solo se sincroniza lo que supere ese credito.
      ultimoTransferible=window._ceoState?Math.max(0,Math.round(window._ceoState.money)-300000):0;
      var el=document.getElementById("ui-money"); if(el&&window._ceoState) el.textContent=Math.round(window._ceoState.money).toLocaleString("es-ES")+" R$ (saldo RUTAVOY)";
      // partida en Supabase si la tabla existe (sql/rt_ceo.sql)
      // Reconciliar local vs Supabase: gana el mas reciente (savedAt). Si al
      // abrir NO habia partida local (bug de guardado) y Supabase tiene una
      // con progreso, se recupera esa aunque el estado por defecto de esta
      // sesion ya se haya guardado en local con marca nueva.
      try{ var p=await sb.from("rt_ceo_partida").select("datos,actualizado_at").eq("piloto_id",userId).maybeSingle();
        var remoto=p.data&&p.data.datos;
        if(remoto){
          var local=null; try{ local=JSON.parse(localStorage.getItem('rutavoy_ceo_empire_v1')||'null'); }catch(e){}
          var progreso=function(d){ return d?((d.fleet||[]).length*10+(d.baseJugador?5:0)+(d.empresas||[]).filter(function(e){return e.comprada}).length):0; };
          var tsRemoto=Number(remoto.savedAt||Date.parse(p.data.actualizado_at||'')||0);
          var tsLocal=Number((local&&local.savedAt)||0);
          var aplicarRemoto=(!window._ceoPartidaLocalAlAbrir&&progreso(remoto)>progreso(local))||(tsRemoto>tsLocal&&progreso(remoto)>=progreso(local));
          if(aplicarRemoto&&!sessionStorage.getItem('rt_ceo_remoto_aplicado')){
            sessionStorage.setItem('rt_ceo_remoto_aplicado','1');
            if(local) localStorage.setItem('rutavoy_ceo_empire_backup',JSON.stringify(local));
            localStorage.setItem('rutavoy_ceo_empire_v1',JSON.stringify(remoto));
            location.reload(); return;
          }
        }
      }catch(e){}
      setInterval(async function(){
        if(!window._ceoState) return;
        var m=Math.max(0,Math.round(window._ceoState.money)-300000); // solo parte transferible
        if(ultimoTransferible!==null && m!==ultimoTransferible){
          var delta=m-ultimoTransferible; ultimoTransferible=m;
          try{ var rpc=await sb.rpc('rt_ceo_mover_saldo',{p_delta:delta,p_motivo:'CEO'}); syncOk=!(rpc&&rpc.error); }catch(e){ syncOk=false; }
        }
        try{ if(window.rutavoySaveAll)window.rutavoySaveAll(); var snap=localStorage.getItem('rutavoy_ceo_empire_v1'); if(snap) await sb.from("rt_ceo_partida").upsert({piloto_id:userId,datos:JSON.parse(snap),actualizado_at:new Date().toISOString()}); }catch(e){}
      },15000);
    }catch(e){ console.warn('CEO extra',e); }
  }
  setTimeout(init,800);
})();
