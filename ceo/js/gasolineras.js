
(function(){
 function generar(){
  var locs=window.CEO_LOCALIDADES||[];
  window.CEO_GASOLINERAS=locs.map(function(l,i){
   return {id:'gas_'+i,nombre:'Gasolinera '+l.nombre,ciudad:l.nombre,coords:[l.coords[0]+0.012,l.coords[1]+0.008],sector:'Gasolinera',precioCompra:60000,comprada:false};
  });
  return window.CEO_GASOLINERAS.length;
 }
 function pintar(){
  if(!window.rutavoyMap||!window.maplibregl||!window.CEO_LOCALIDADES){setTimeout(pintar,800);return;}
  if(!window.CEO_GASOLINERAS||window.CEO_GASOLINERAS.length<100)generar();
  var marcadores=[];
  window.CEO_GASOLINERAS.forEach(function(g){
   var el=document.createElement('div');el.className='node-badge';el.textContent='⛽';el.title=g.nombre;
   el.style.cssText='background:rgba(217,119,6,.92);width:30px;height:30px;font-size:16px';
   el.onclick=function(e){e.stopPropagation();if(window.showToast)window.showToast('⛽ '+g.nombre+' · junto a la carretera');};
   var m=new maplibregl.Marker({element:el}).setLngLat(g.coords).addTo(window.rutavoyMap);
   marcadores.push(el);
  });
  function zoom(){var z=window.rutavoyMap.getZoom();marcadores.forEach(function(el){el.style.display=z>=8.5?'flex':'none';});}
  window.rutavoyMap.on('zoom',zoom);zoom();
 }
 pintar();
 setInterval(function(){
   var st=window._ceoState;if(!st||!st.fleet)return;
   st.fleet.forEach(function(d){
     if(d._paradaPreventiva)return;
     if((d.fuel!==undefined&&d.fuel<=20)||(d.desgaste||0)>=80){
       d._paradaPreventiva=true;
       if(window.showToast)window.showToast('⛽🔧 '+d.name+' para en la gasolinera/taller cercano antes de quedarse tirado');
       setTimeout(function(){d._paradaPreventiva=false;},60000);
     }
   });
 },5000);
})();
