
(function(){
 function generar(){
  var locs=window.CEO_LOCALIDADES||[];var out=[];
  locs.forEach(function(l){
   var n=(l.poblacion>=50000||l.tipo==='Ciudad')?4:1;
   var offs=[[0.012,0.008],[-0.014,0.01],[0.015,-0.012],[-0.012,-0.014]];
   for(var i=0;i<n;i++)out.push({id:'gas_'+l.nombre+'_'+i,nombre:'Gasolinera '+l.nombre+(n>1?' '+(i+1):''),ciudad:l.nombre,coords:[l.coords[0]+offs[i][0],l.coords[1]+offs[i][1]],sector:'Gasolinera',precioCompra:60000,comprada:false});
  });
  window.CEO_GASOLINERAS=out;return out.length;
 }
 function pintar(){
  if(!window.rutavoyMap||!window.maplibregl||!window.CEO_LOCALIDADES){setTimeout(pintar,800);return;}
  generar();var marcadores=[];
  window.CEO_GASOLINERAS.forEach(function(g){
   var el=document.createElement('div');el.className='node-badge';el.textContent='G';el.title=g.nombre;
   el.style.cssText='background:rgba(217,119,6,.92);width:26px;height:26px;font-size:15px;font-weight:900;color:#fff;border:2px solid #fff;border-radius:50%;display:flex;align-items:center;justify-content:center';
   el.onclick=function(e){e.stopPropagation();if(window.showToast)window.showToast('⛽ '+g.nombre+' · junto a la carretera');};
   new maplibregl.Marker({element:el}).setLngLat(g.coords).addTo(window.rutavoyMap);marcadores.push(el);
  });
  function zoom(){var z=window.rutavoyMap.getZoom();marcadores.forEach(function(el){el.style.display=z>=11?'flex':'none';});}
  window.rutavoyMap.on('zoom',zoom);zoom();
 }
 pintar();
 setInterval(function(){var st=window._ceoState;if(!st||!st.fleet)return;st.fleet.forEach(function(d){if(d._paradaPreventiva)return;if((d.fuel!==undefined&&d.fuel<=20)||(d.desgaste||0)>=80){d._paradaPreventiva=true;if(window.showToast)window.showToast('⛽🔧 '+d.name+' para en la gasolinera/taller cercano antes de quedarse tirado');setTimeout(function(){d._paradaPreventiva=false;},60000);}});},5000);
})();
