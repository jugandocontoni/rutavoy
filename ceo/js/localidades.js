/* RUTAVOY CEO (oculto): localidades de Espana con sugerencias para fundar empresa.
   Datos: [nombre, lng, lat, poblacion aprox., provincia]. Tipo y zoom segun poblacion. */
(function () {
  var RAW = [
    // Andalucia densa: Almeria
    ['Almería',-2.4597,36.8381,200000,'Almería'],['Roquetas de Mar',-2.614,36.764,100000,'Almería'],['El Ejido',-2.812,36.776,85000,'Almería'],['Níjar',-2.207,36.966,31000,'Almería'],['Vera',-1.869,37.247,18000,'Almería'],['Mojácar',-1.851,37.139,7000,'Almería'],['Huércal-Overa',-1.941,37.39,20000,'Almería'],['Albox',-2.147,37.39,12000,'Almería'],['Vélez-Rubio',-2.075,37.65,7000,'Almería'],['Berja',-2.948,36.846,13000,'Almería'],['Adra',-3.023,36.748,25000,'Almería'],['Tabernas',-2.393,37.05,4000,'Almería'],['Sorbas',-2.11,37.098,2500,'Almería'],['Carboneras',-1.897,36.997,8000,'Almería'],['Garrucha',-1.822,37.178,9000,'Almería'],['Cuevas del Almanzora',-1.882,37.297,15000,'Almería'],['Fiñana',-2.84,37.17,2000,'Almería'],['Gérgal',-2.54,37.12,1000,'Almería'],['Laujar de Andarax',-2.89,36.995,1600,'Almería'],['Alhama de Almería',-2.57,36.96,3700,'Almería'],
    // Cadiz
    ['Cádiz',-6.288,36.527,113000,'Cádiz'],['Jerez de la Frontera',-6.137,36.686,213000,'Cádiz'],['Algeciras',-5.45,36.14,122000,'Cádiz'],['San Fernando',-6.197,36.466,94000,'Cádiz'],['El Puerto de Santa María',-6.237,36.6,89000,'Cádiz'],['Chiclana de la Frontera',-6.149,36.419,86000,'Cádiz'],['Sanlúcar de Barrameda',-6.354,36.778,69000,'Cádiz'],['La Línea de la Concepción',-5.348,36.161,63000,'Cádiz'],['Puerto Real',-6.188,36.529,42000,'Cádiz'],['Rota',-6.359,36.617,29000,'Cádiz'],['Arcos de la Frontera',-5.814,36.749,31000,'Cádiz'],['Barbate',-5.917,36.192,22000,'Cádiz'],['Conil de la Frontera',-6.088,36.279,23000,'Cádiz'],['Tarifa',-5.605,36.014,18000,'Cádiz'],['Los Barrios',-5.493,36.184,24000,'Cádiz'],['San Roque',-5.384,36.21,33000,'Cádiz'],['Ubrique',-5.446,36.677,16000,'Cádiz'],['Villamartín',-5.641,36.863,12000,'Cádiz'],['Medina Sidonia',-5.927,36.458,12000,'Cádiz'],['Vejer de la Frontera',-5.966,36.254,13000,'Cádiz'],['Olvera',-5.267,36.936,8000,'Cádiz'],['Grazalema',-5.366,36.759,2000,'Cádiz'],['Zahara de la Sierra',-5.39,36.84,1400,'Cádiz'],['Setenil de las Bodegas',-5.181,36.862,2700,'Cádiz'],
    // Cordoba
    ['Córdoba',-4.779,37.888,325000,'Córdoba'],['Lucena',-4.485,37.408,43000,'Córdoba'],['Puente Genil',-4.769,37.391,30000,'Córdoba'],['Montilla',-4.638,37.586,23000,'Córdoba'],['Priego de Córdoba',-4.195,37.439,22000,'Córdoba'],['Palma del Río',-5.283,37.702,21000,'Córdoba'],['Cabra',-4.427,37.474,20000,'Córdoba'],['Baena',-4.327,37.615,19000,'Córdoba'],['Pozoblanco',-4.848,38.377,17000,'Córdoba'],['Peñarroya-Pueblonuevo',-5.268,38.301,11000,'Córdoba'],['La Carlota',-4.932,37.684,14000,'Córdoba'],['Aguilar de la Frontera',-4.657,37.516,13000,'Córdoba'],['Fernán Núñez',-4.723,37.672,9600,'Córdoba'],['Castro del Río',-4.482,37.69,7700,'Córdoba'],['Bujalance',-4.382,37.896,7300,'Córdoba'],['Villanueva de Córdoba',-4.625,38.321,8600,'Córdoba'],['Hinojosa del Duque',-5.148,38.5,6600,'Córdoba'],['Rute',-4.372,37.323,9700,'Córdoba'],['Iznájar',-4.309,37.257,4200,'Córdoba'],['Zuheros',-4.316,37.543,600,'Córdoba'],['Almedinilla',-4.093,37.44,2400,'Córdoba'],['Montoro',-4.377,38.023,9400,'Córdoba'],['Adamuz',-4.526,38.026,4000,'Córdoba'],['Alcaracejos',-4.97,38.38,1500,'Córdoba'],
    // Granada
    ['Granada',-3.598,37.177,233000,'Granada'],['Motril',-3.518,36.746,59000,'Granada'],['Almuñécar',-3.69,36.734,27000,'Granada'],['Armilla',-3.625,37.133,24000,'Granada'],['Baza',-2.774,37.49,20000,'Granada'],['Guadix',-3.134,37.3,18000,'Granada'],['Loja',-4.151,37.168,20000,'Granada'],['Maracena',-3.625,37.206,22000,'Granada'],['Las Gabias',-3.667,37.128,22000,'Granada'],['Santa Fe',-3.719,37.19,15000,'Granada'],['Huéscar',-2.54,37.81,7000,'Granada'],['Órgiva',-3.424,36.902,5600,'Granada'],['Lanjarón',-3.482,36.919,3500,'Granada'],['Pampaneira',-3.362,36.94,300,'Granada'],['Capileira',-3.358,36.962,600,'Granada'],['Montefrío',-4.013,37.321,5400,'Granada'],['Alhama de Granada',-3.989,37.003,5900,'Granada'],['Salobreña',-3.59,36.744,12000,'Granada'],['Dúrcal',-3.566,36.987,7000,'Granada'],['Íllora',-3.881,37.288,10000,'Granada'],['Cúllar',-2.569,37.582,4000,'Granada'],['Galera',-2.55,37.742,1000,'Granada'],
    // Huelva
    ['Huelva',-6.95,37.261,143000,'Huelva'],['Lepe',-7.203,37.254,28000,'Huelva'],['Almonte',-6.519,37.262,25000,'Huelva'],['Moguer',-6.838,37.274,22000,'Huelva'],['Isla Cristina',-7.326,37.2,21000,'Huelva'],['Ayamonte',-7.406,37.215,21000,'Huelva'],['Punta Umbría',-6.968,37.183,15000,'Huelva'],['Bollullos Par del Condado',-6.537,37.338,14000,'Huelva'],['Cartaya',-7.153,37.288,20000,'Huelva'],['Valverde del Camino',-6.754,37.573,12000,'Huelva'],['Aracena',-6.561,37.894,8000,'Huelva'],['Cortegana',-6.82,37.906,4600,'Huelva'],['Jabugo',-6.734,37.917,2200,'Huelva'],['Alájar',-6.666,37.875,800,'Huelva'],['Minas de Riotinto',-6.596,37.693,3700,'Huelva'],['Nerva',-6.55,37.724,5000,'Huelva'],['Trigueros',-6.83,37.385,7800,'Huelva'],['Niebla',-6.679,37.362,4000,'Huelva'],['Palos de la Frontera',-6.894,37.232,12000,'Huelva'],['Gibraleón',-6.969,37.375,13000,'Huelva'],
    // Jaen
    ['Jaén',-3.79,37.779,113000,'Jaén'],['Linares',-3.636,38.095,57000,'Jaén'],['Andújar',-4.051,37.941,37000,'Jaén'],['Úbeda',-3.371,38.011,34000,'Jaén'],['Martos',-3.967,37.721,24000,'Jaén'],['Alcalá la Real',-3.923,37.463,22000,'Jaén'],['Baeza',-3.468,37.994,16000,'Jaén'],['Bailén',-3.778,38.096,17000,'Jaén'],['Torredonjimeno',-3.956,37.767,14000,'Jaén'],['Villacarrillo',-3.087,38.115,11000,'Jaén'],['La Carolina',-3.615,38.275,15000,'Jaén'],['Mancha Real',-3.606,37.786,11000,'Jaén'],['Torredelcampo',-3.902,37.778,14000,'Jaén'],['Alcaudete',-4.086,37.588,10000,'Jaén'],['Cazorla',-2.999,37.914,7000,'Jaén'],['Segura de la Sierra',-2.651,38.297,1700,'Jaén'],['Siles',-2.58,38.39,2200,'Jaén'],['Orcera',-2.721,38.318,1700,'Jaén'],['Beas de Segura',-2.89,38.251,5000,'Jaén'],['Quesada',-3.066,37.845,5000,'Jaén'],['Huelma',-3.454,37.648,5700,'Jaén'],['Jódar',-3.354,37.844,11000,'Jaén'],
    // Malaga
    ['Málaga',-4.421,36.721,578000,'Málaga'],['Marbella',-4.882,36.51,150000,'Málaga'],['Mijas',-4.637,36.596,89000,'Málaga'],['Fuengirola',-4.624,36.54,82000,'Málaga'],['Vélez-Málaga',-4.1,36.778,85000,'Málaga'],['Torremolinos',-4.5,36.62,68000,'Málaga'],['Benalmádena',-4.516,36.599,73000,'Málaga'],['Estepona',-5.147,36.428,73000,'Málaga'],['Ronda',-5.167,36.742,34000,'Málaga'],['Antequera',-4.559,37.019,41000,'Málaga'],['Rincón de la Victoria',-4.279,36.716,51000,'Málaga'],['Alhaurín de la Torre',-4.568,36.666,43000,'Málaga'],['Coín',-4.756,36.659,25000,'Málaga'],['Nerja',-3.875,36.745,22000,'Málaga'],['Archidona',-4.388,37.095,8000,'Málaga'],['Campillos',-4.863,37.048,8500,'Málaga'],['Álora',-4.704,36.825,13000,'Málaga'],['Frigiliana',-3.895,36.791,3400,'Málaga'],['Comares',-4.251,36.85,1400,'Málaga'],['Júzcar',-5.172,36.625,200,'Málaga'],['Genalguacil',-5.235,36.543,400,'Málaga'],['Ardales',-4.846,36.876,2500,'Málaga'],['Tolox',-4.91,36.685,2200,'Málaga'],['Torrox',-3.952,36.758,17000,'Málaga'],
    // Sevilla
    ['Sevilla',-5.992,37.389,684000,'Sevilla'],['Dos Hermanas',-5.923,37.283,140000,'Sevilla'],['Alcalá de Guadaíra',-5.843,37.339,76000,'Sevilla'],['Utrera',-5.781,37.181,51000,'Sevilla'],['Mairena del Aljarafe',-6.047,37.344,47000,'Sevilla'],['Écija',-5.082,37.541,40000,'Sevilla'],['Los Palacios y Villafranca',-5.924,37.161,38000,'Sevilla'],['La Rinconada',-5.976,37.487,39000,'Sevilla'],['Camas',-6.033,37.403,27000,'Sevilla'],['Carmona',-5.642,37.471,29000,'Sevilla'],['Morón de la Frontera',-5.451,37.122,27000,'Sevilla'],['Lebrija',-6.077,36.919,27000,'Sevilla'],['San Juan de Aznalfarache',-6.037,37.362,22000,'Sevilla'],['Marchena',-5.417,37.33,19000,'Sevilla'],['Osuna',-5.103,37.237,17000,'Sevilla'],['Arahal',-5.546,37.262,19000,'Sevilla'],['Estepa',-4.879,37.292,12000,'Sevilla'],['Lora del Río',-5.527,37.657,18000,'Sevilla'],['Constantina',-5.62,37.876,5800,'Sevilla'],['Cazalla de la Sierra',-5.762,37.929,4500,'Sevilla'],['Alanís',-5.712,38.028,1700,'Sevilla'],['Guadalcanal',-5.82,38.135,2600,'Sevilla'],['El Pedroso',-5.764,37.852,2000,'Sevilla'],['Fuentes de Andalucía',-5.346,37.467,7000,'Sevilla'],['La Puebla de Cazalla',-5.312,37.225,11000,'Sevilla'],['Pilas',-6.303,37.302,14000,'Sevilla'],['Coria del Río',-6.053,37.286,31000,'Sevilla'],['Sanlúcar la Mayor',-6.193,37.387,14000,'Sevilla'],['Olivares',-6.156,37.418,9700,'Sevilla'],
    // Capitales y grandes ciudades del resto de Espana
    ['Madrid',-3.703,40.417,3300000,'Madrid'],['Barcelona',2.174,41.385,1600000,'Barcelona'],['Valencia',-0.376,39.47,800000,'Valencia'],['Zaragoza',-0.877,41.649,675000,'Zaragoza'],['Murcia',-1.13,37.992,460000,'Murcia'],['Palma',2.65,39.569,420000,'Illes Balears'],['Bilbao',-2.935,43.263,345000,'Bizkaia'],['Alicante',-0.481,38.346,337000,'Alicante'],['Valladolid',-4.724,41.652,298000,'Valladolid'],['Vigo',-8.722,42.24,293000,'Pontevedra'],['Gijón',-5.661,43.532,271000,'Asturias'],['A Coruña',-8.396,43.362,245000,'A Coruña'],['Vitoria-Gasteiz',-2.673,42.847,257000,'Álava'],['Oviedo',-5.849,43.361,220000,'Asturias'],['Santa Cruz de Tenerife',-16.251,28.463,209000,'Santa Cruz de Tenerife'],['Pamplona',-1.644,42.817,203000,'Navarra'],['Santander',-3.81,43.462,172000,'Cantabria'],['Donostia-San Sebastián',-1.981,43.318,188000,'Gipuzkoa'],['Burgos',-3.696,42.34,175000,'Burgos'],['Albacete',-1.86,38.995,173000,'Albacete'],['Castellón de la Plana',-0.05,39.986,174000,'Castellón'],['Logroño',-2.445,42.466,151000,'La Rioja'],['Badajoz',-6.97,38.88,151000,'Badajoz'],['Salamanca',-5.664,40.97,144000,'Salamanca'],['Lleida',0.62,41.617,140000,'Lleida'],['Tarragona',1.245,41.119,136000,'Tarragona'],['León',-5.57,42.599,124000,'León'],['Toledo',-4.024,39.862,85000,'Toledo'],['Ciudad Real',-3.927,38.984,75000,'Ciudad Real'],['Guadalajara',-3.167,40.633,87000,'Guadalajara'],['Cuenca',-2.137,40.07,55000,'Cuenca'],['Ávila',-4.7,40.657,58000,'Ávila'],['Segovia',-4.109,40.942,52000,'Segovia'],['Soria',-2.469,41.764,40000,'Soria'],['Palencia',-4.534,42.009,78000,'Palencia'],['Zamora',-5.744,41.503,61000,'Zamora'],['Huesca',-0.408,42.14,53000,'Huesca'],['Teruel',-1.107,40.345,36000,'Teruel'],['Cáceres',-6.372,39.476,96000,'Cáceres'],['Mérida',-6.343,38.916,59000,'Badajoz'],['Lugo',-7.556,43.009,98000,'Lugo'],['Ourense',-7.863,42.336,105000,'Ourense'],['Pontevedra',-8.644,42.431,83000,'Pontevedra'],['Girona',2.821,41.979,104000,'Girona'],['Las Palmas de Gran Canaria',-15.413,28.123,380000,'Las Palmas'],['Ceuta',-5.354,35.889,83000,'Ceuta'],['Melilla',-2.938,35.292,87000,'Melilla'],['Cartagena',-0.984,37.6,216000,'Murcia'],['Elche',-0.699,38.266,234000,'Alicante'],['Terrassa',2.008,41.563,224000,'Barcelona'],['Sabadell',2.108,41.546,216000,'Barcelona'],['Badalona',2.245,41.45,223000,'Barcelona'],['Móstoles',-3.865,40.323,207000,'Madrid'],['Alcalá de Henares',-3.37,40.482,195000,'Madrid'],['Fuenlabrada',-3.794,40.284,195000,'Madrid'],['Leganés',-3.763,40.328,188000,'Madrid'],['Getafe',-3.733,40.305,183000,'Madrid'],['Alcorcón',-3.824,40.345,172000,'Madrid']
  ];
  function tipoDe(pob) { return pob >= 50000 ? 'Ciudad' : pob >= 3000 ? 'Pueblo' : 'Aldea'; }
  function zoomDe(pob) { return pob >= 200000 ? 5 : pob >= 50000 ? 6.5 : pob >= 15000 ? 8 : pob >= 4000 ? 9.5 : 11; }
  var LOCALIDADES = RAW.map(function (r) {
    return { nombre: r[0], coords: [r[1], r[2]], poblacion: r[3], provincia: r[4], tipo: tipoDe(r[3]), minZoom: zoomDe(r[3]) };
  });
  window.CEO_LOCALIDADES = LOCALIDADES;

  function km(a, b) {
    if (window.getDistanceMeters) return window.getDistanceMeters(a, b) / 1000;
    var dx = (a[0] - b[0]) * 85, dy = (a[1] - b[1]) * 111;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function fmt(n) { return Math.round(n).toLocaleString('es-ES'); }
  function demanda(emp) { return window.ceoDemandaEmpresa ? window.ceoDemandaEmpresa(emp) : 0; }

  // Catalogo de empresas fundables: material que venden (produce) o que necesitan.
  var CATALOGO = [
    { clave: 'almazara', nombre: 'Almazara', sector: 'Almazara / Aceite', produce: 'Aceite de Oliva Virgen', necesita: 'Aceituna a Granel', coste: 40000, pasivo: 380, pagoKm: 26 },
    { clave: 'aserradero', nombre: 'Aserradero', sector: 'Madera', produce: 'Tablones de Madera', necesita: null, coste: 25000, pasivo: 210, pagoKm: 22 },
    { clave: 'fabrica_muebles', nombre: 'Fábrica de Muebles', sector: 'Industria del Mueble', produce: 'Muebles Terminados', necesita: 'Tablones de Madera', coste: 50000, pasivo: 450, pagoKm: 30 },
    { clave: 'tienda_muebles', nombre: 'Tienda de Muebles', sector: 'Tienda Muebles', produce: null, necesita: 'Muebles Terminados', coste: 35000, pasivo: 330, pagoKm: 28 },
    { clave: 'distribuidora', nombre: 'Distribuidora Alimentaria', sector: 'Distribución Alimentaria', produce: null, necesita: 'Hortalizas Frescas', coste: 36000, pasivo: 340, pagoKm: 24 },
    { clave: 'huerta', nombre: 'Huerta y Envasado', sector: 'Alimentación / Hortalizas', produce: 'Hortalizas Frescas', necesita: null, coste: 32000, pasivo: 300, pagoKm: 20 },
    { clave: 'panificadora', nombre: 'Panificadora', sector: 'Panadería Industrial', produce: 'Productos de Panadería', necesita: null, coste: 34000, pasivo: 310, pagoKm: 21 },
    { clave: 'supermercado', nombre: 'Plataforma Supermercados', sector: 'Supermercado', produce: null, necesita: 'Productos de Panadería', coste: 48000, pasivo: 420, pagoKm: 24 },
    { clave: 'embotelladora', nombre: 'Embotelladora', sector: 'Bebidas', produce: 'Bebidas Refrescantes', necesita: null, coste: 42000, pasivo: 360, pagoKm: 22 },
    { clave: 'hosteleria', nombre: 'Suministros Hostelería', sector: 'Hostelería', produce: null, necesita: 'Bebidas Refrescantes', coste: 38000, pasivo: 350, pagoKm: 24 },
    { clave: 'almacen_construccion', nombre: 'Almacén de Construcción', sector: 'Construcción', produce: null, necesita: 'Cemento Envasado', coste: 44000, pasivo: 390, pagoKm: 26 },
    { clave: 'cementera', nombre: 'Cementera', sector: 'Cemento', produce: 'Cemento Envasado', necesita: 'Piedra Caliza', coste: 65000, pasivo: 520, pagoKm: 28 },
    { clave: 'cantera', nombre: 'Cantera', sector: 'Cantera / Piedra', produce: 'Piedra Caliza', necesita: null, coste: 38000, pasivo: 320, pagoKm: 24 },
    { clave: 'paqueteria', nombre: 'Centro de Paquetería', sector: 'Paquetería', produce: null, necesita: 'Paquetería y Mensajería', coste: 40000, pasivo: 370, pagoKm: 26 },
    { clave: 'logistica', nombre: 'Plataforma Logística', sector: 'Logística', produce: 'Paquetería y Mensajería', necesita: null, coste: 46000, pasivo: 400, pagoKm: 26 }
  ];

  function sugerencias(loc, empresas) {
    var cerca = empresas.map(function (e) { return { e: e, km: km(loc.coords, e.coords) }; })
      .filter(function (x) { return x.km <= 120; }).sort(function (a, b) { return a.km - b.km; });
    var out = [];
    CATALOGO.forEach(function (c) {
      var score = 0, motivos = [];
      var similares = cerca.filter(function (x) { return x.e.sector === c.sector; });
      var distSimilar = similares.length ? similares[0].km : 999;
      if (distSimilar < 25) score -= 60; else if (distSimilar > 70) { score += 18; motivos.push('no hay nada parecido a menos de ' + Math.round(Math.min(distSimilar, 120)) + ' km'); }
      if (c.produce) {
        var clientes = cerca.filter(function (x) { return x.e.necesita === c.produce; });
        var demandaCerca = clientes.reduce(function (m, x) { return Math.max(m, demanda(x.e)); }, 0);
        var productores = cerca.filter(function (x) { return x.e.produce === c.produce; });
        var distProd = productores.length ? productores[0].km : 999;
        if (clientes.length) { score += 25 + demandaCerca * 0.5; motivos.push(clientes.length + ' empresa(s) cerca necesitan ' + c.produce + (demandaCerca >= 45 ? ' y la demanda está al ' + demandaCerca + '%' : '')); }
        if (distProd > 70 && clientes.length) { score += 20; motivos.push('el productor más cercano está a ' + Math.round(Math.min(distProd, 120)) + '+ km: hueco de cadena'); }
        if (!clientes.length) score -= 25;
      }
      if (c.necesita) {
        var proveedores = cerca.filter(function (x) { return x.e.produce === c.necesita; });
        var stockCerca = proveedores.reduce(function (s, x) { return s + (x.e.stockProducto || x.e.stock || 0); }, 0);
        if (proveedores.length) { score += 22 + Math.min(20, stockCerca / 12); motivos.push(proveedores.length + ' productor(es) de ' + c.necesita + ' a ' + Math.round(proveedores[0].km) + ' km con stock para venderte'); }
        else score -= 18;
        if (loc.poblacion >= 50000) { score += 12; motivos.push('hay ' + fmt(loc.poblacion) + ' habitantes: clientes de sobra'); }
      }
      if (loc.tipo === 'Aldea' && c.coste > 50000) score -= 15;
      var coste = Math.round(c.coste * (loc.poblacion >= 200000 ? 1.25 : loc.poblacion >= 50000 ? 1.1 : loc.tipo === 'Aldea' ? 0.85 : 1) / 500) * 500;
      out.push({ cfg: c, score: Math.round(score), motivos: motivos, coste: coste });
    });
    return out.sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
  }

  function fundar(loc, sug) {
    var state = window.rutavoyState, empresas = window.rutavoyEmpresas || [];
    if (!state) return;
    if (state.money < sug.coste) { window.showToast('❌ Necesitas ' + fmt(sug.coste) + ' R$ y tienes ' + fmt(state.money) + ' R$'); return; }
    state.money -= sug.coste;
    var c = sug.cfg;
    var emp = {
      id: 'emp_' + Date.now(), nombre: c.nombre + ' de ' + loc.nombre, ciudad: loc.nombre + ' (' + loc.provincia + ')',
      sector: c.sector, coords: [loc.coords[0] + 0.012, loc.coords[1] + 0.008],
      precioCompra: sug.coste, comprada: true, produce: c.produce, necesita: c.necesita,
      stock: c.produce ? 90 : 0, stockMateria: c.necesita ? 35 : 0, stockProducto: c.produce ? 90 : 0,
      pagoKm: c.pagoKm, buyCost: 2600, sellPrice: 5200, precioVenta: 5200,
      beneficioPasivoHora: c.pasivo
    };
    empresas.push(emp);
    if (window.rutavoyCreateNode) window.rutavoyCreateNode(emp);
    if (window.rutavoyRenderLists) window.rutavoyRenderLists();
    if (window.rutavoySaveAll) window.rutavoySaveAll();
    window.showToast('🎉 ' + emp.nombre + ' fundada por ' + fmt(sug.coste) + ' R$');
    if (window.rutavoySpeak) window.rutavoySpeak('Empresa fundada en ' + loc.nombre + ': ' + emp.nombre + '. Ya fabrica y entra en la economía viva.');
    abrirFicha(loc);
  }

  function abrirFicha(loc) {
    var empresas = window.rutavoyEmpresas || [];
    var panel = document.getElementById('company-inspector');
    if (!panel) return;
    panel.classList.remove('hidden');
    document.getElementById('insp-name').textContent = (loc.tipo === 'Ciudad' ? '🏙️ ' : loc.tipo === 'Pueblo' ? '🏘️ ' : '🏡 ') + loc.nombre;
    var cerca = empresas.map(function (e) { return { e: e, km: km(loc.coords, e.coords) }; })
      .filter(function (x) { return x.km <= 60; }).sort(function (a, b) { return a.km - b.km; });
    var demandaCerca = cerca.filter(function (x) { return x.e.necesita && demanda(x.e) >= 45; });
    var fila = function (k, v) { return '<div class="insp-row"><span>' + k + '</span><strong>' + v + '</strong></div>'; };
    var h = fila('Tipo:', loc.tipo + ' · ' + loc.provincia) + fila('👥 Población aprox.:', fmt(loc.poblacion));
    h += '<div class="card" style="margin-top:10px;border-left-color:#38bdf8;"><strong>🏭 Empresas cercanas (60 km): ' + cerca.length + '</strong>';
    h += cerca.length ? cerca.slice(0, 5).map(function (x) {
      return '<div style="font-size:.8rem;margin-top:4px;">• ' + x.e.nombre + ' <span style="color:#94a3b8;">(' + Math.round(x.km) + ' km' + (x.e.comprada ? ' · tuya' : '') + ')</span></div>';
    }).join('') : '<p class="hint">Ninguna todavía: terreno libre para tu imperio.</p>';
    h += '</div>';
    if (demandaCerca.length) {
      h += '<div class="card" style="border-left-color:#ef4444;"><strong>🔥 Demanda cerca sin cubrir</strong>' +
        demandaCerca.slice(0, 3).map(function (x) {
          return '<div style="font-size:.8rem;margin-top:4px;">⚠️ ' + x.e.nombre + ' necesita ' + x.e.necesita + ' (demanda ' + demanda(x.e) + '%, a ' + Math.round(x.km) + ' km)</div>';
        }).join('') + '</div>';
    }
    h += '<h3 style="margin:12px 0 6px;color:#fbbf24;font-size:.95rem;">💡 Sugerencias para abrir aquí</h3>';
    var sugs = sugerencias(loc, empresas);
    h += sugs.map(function (s, i) {
      var c = s.cfg;
      return '<div class="card" style="border-left-color:#facc15;"><strong>' + (i + 1) + '. ' + c.nombre + ' de ' + loc.nombre + '</strong>' +
        '<div style="font-size:.8rem;color:#cbd5e1;margin-top:4px;">' +
        (c.produce ? '📦 Vendería: <b>' + c.produce + '</b><br>' : '') +
        (c.necesita ? '📥 Necesitaría: <b>' + c.necesita + '</b><br>' : '') +
        '💶 Coste estimado: <b>' + fmt(s.coste) + ' R$</b> · beneficio ~' + c.pasivo + ' R$/h<br>' +
        '🧭 Por qué: ' + (s.motivos.length ? s.motivos.join('; ') : 'buena ubicación para crecer') + '.</div>' +
        '<button class="btn-success" data-fundar="' + i + '">🏗️ Fundar aquí (' + fmt(s.coste) + ' R$)</button></div>';
    }).join('');
    var body = document.getElementById('insp-body');
    body.innerHTML = h;
    body.querySelectorAll('[data-fundar]').forEach(function (btn) {
      btn.onclick = function () { fundar(loc, sugs[Number(btn.dataset.fundar)]); };
    });
  }
  window.ceoAbrirLocalidad = abrirFicha;

  function init() {
    var map = window.rutavoyMap;
    if (!map || !window.maplibregl) { setTimeout(init, 400); return; }
    var style = document.createElement('style');
    style.textContent = '.loc-marker{display:flex;align-items:center;gap:4px;cursor:pointer;user-select:none;white-space:nowrap}' +
      '.loc-dot{border-radius:50%;background:#f8fafc;border:2px solid #0ea5e9;box-shadow:0 1px 5px rgba(0,0,0,.7);flex:none}' +
      '.loc-marker:hover .loc-dot{background:#facc15}' +
      '.loc-label{font:700 11px Segoe UI,sans-serif;color:#f8fafc;text-shadow:0 1px 3px #000,0 0 6px rgba(0,0,0,.8);pointer-events:none}' +
      '.loc-ciudad .loc-dot{width:11px;height:11px}.loc-ciudad .loc-label{font-size:13px}' +
      '.loc-pueblo .loc-dot{width:8px;height:8px}.loc-aldea .loc-dot{width:6px;height:6px;border-color:#a3e635}.loc-aldea .loc-label{font-size:10px;font-weight:600}';
    document.head.appendChild(style);
    var marcadores = LOCALIDADES.map(function (loc) {
      var el = document.createElement('div');
      el.className = 'loc-marker loc-' + loc.tipo.toLowerCase();
      el.title = loc.nombre + ' (' + loc.tipo + ', ' + fmt(loc.poblacion) + ' hab.) — pincha para ver sugerencias';
      el.innerHTML = '<span class="loc-dot"></span><span class="loc-label">' + loc.nombre + '</span>';
      el.addEventListener('click', function (e) { e.stopPropagation(); abrirFicha(loc); });
      var marker = new maplibregl.Marker({ element: el, anchor: 'left' }).setLngLat(loc.coords).addTo(map);
      return { loc: loc, el: el, marker: marker };
    });
    function actualizarZoom() {
      var z = map.getZoom();
      marcadores.forEach(function (m) { m.el.style.display = z >= m.loc.minZoom ? 'flex' : 'none'; });
    }
    map.on('zoom', actualizarZoom);
    map.on('zoomend', actualizarZoom);
    actualizarZoom();
    window.ceoLocalidadesCount = LOCALIDADES.length;
  }
  init();
})();
