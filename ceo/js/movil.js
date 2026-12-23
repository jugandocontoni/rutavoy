
(function(){
 // Cerrar ventana inicial de base sin obligar a elegir, y no repetirla si ya hay partida o la cerro
 var obs=new MutationObserver(function(){
   document.querySelectorAll('button').forEach(function(b){
     if(b.id==='ceo-base-ok' && !b.dataset.cierre){
       b.dataset.cierre='1';
       var caja=b.parentElement;
       if(localStorage.getItem('rt_ceo_base_cerrada')==='1'){caja.remove();return;}
       var x=document.createElement('button');x.textContent='✖';x.title='Cerrar por ahora';caja.style.maxHeight='88dvh';caja.style.overflowY='auto';
       x.style.cssText='position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:1px solid #475569;background:#1e293b;color:#fff;font-size:20px;font-weight:900;cursor:pointer;z-index:2';caja.style.position='fixed';
       x.onclick=function(){localStorage.setItem('rt_ceo_base_cerrada','1');caja.remove();if(window.rutavoySaveAll)window.rutavoySaveAll();};
       b.after(x);
     }
   });
 });
 obs.observe(document.body,{childList:true,subtree:true});
 // Guardar partida al salir/ocultar en movil
 function guardar(){try{if(window.rutavoySaveAll)window.rutavoySaveAll();}catch(e){}}
 window.addEventListener('pagehide',guardar);
 document.addEventListener('visibilitychange',function(){if(document.hidden)guardar();});
 setInterval(guardar,5000);

 // Mapa de primeras: sin paneles tapando y forzando su carga al abrir
 [0,300,1000,2500].forEach(function(ms){setTimeout(function(){
   document.body.classList.remove('ceo-tab-equipo','ceo-tab-controles');
   var i=document.getElementById('company-inspector');if(i)i.classList.add('hidden');
   window.dispatchEvent(new Event('resize'));
   if(window.rutavoyMap&&window.rutavoyMap.resize)window.rutavoyMap.resize();
 },ms);});
 if(window.innerWidth>820)return;
 var bar=document.createElement('nav');bar.id='ceo-mobile-tabs';
 bar.innerHTML='<button data-tab="mapa" class="active">🗺️<br>Mapa</button><button data-tab="equipo">👥<br>Equipo</button><button data-tab="controles">🎛️<br>Controles</button><button data-tab="cerrar">✖<br>Cerrar</button>';
 document.body.appendChild(bar);
 function set(tab){
   document.body.classList.remove('ceo-tab-equipo','ceo-tab-controles');
   if(tab==='equipo')document.body.classList.add('ceo-tab-equipo');
   if(tab==='controles')document.body.classList.add('ceo-tab-controles');
   if(tab==='cerrar'||tab==='mapa'){var i=document.getElementById('company-inspector');if(i)i.classList.add('hidden');}
   bar.querySelectorAll('button').forEach(function(b){b.classList.toggle('active',b.dataset.tab===tab)});
   setTimeout(function(){window.dispatchEvent(new Event('resize'))},60);
 }
 bar.addEventListener('click',function(e){var b=e.target.closest('button');if(b)set(b.dataset.tab)});
})();
