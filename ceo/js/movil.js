
(function(){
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
