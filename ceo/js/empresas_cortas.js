// RUTAVOY CEO (oculto): empresas densas para rutas pequenas de prueba (50-200 km).
// Cada par es productor -> cliente que necesita ese material, para cargar y descargar sin salir de Andalucia y alrededores.
const P = (id, nombre, ciudad, sector, coords, produce, pagoKm, buyCost, precioCompra) => ({
    id, nombre, ciudad, sector, coords, precioCompra, comprada: false,
    produce, necesita: null, stock: 140, stockMateria: 0, stockProducto: 140,
    buyCost, sellPrice: buyCost + 2600, precioVenta: buyCost + 2600, pagoKm,
    beneficioPasivoHora: Math.round(precioCompra / 130)
});
const C = (id, nombre, ciudad, sector, coords, necesita, precioCompra) => ({
    id, nombre, ciudad, sector, coords, precioCompra, comprada: false,
    produce: null, necesita, demanda: 160, stockMateria: 20, stockProducto: 0,
    precioCompraMateria: 5200, sellPrice: 7800, beneficioPasivoHora: Math.round(precioCompra / 140)
});

export const EMPRESAS_CORTAS = [
    P('bebidas_cordoba', 'Embotelladora Guadalquivir', 'Córdoba', 'Bebidas', [-4.795, 37.875], 'Bebidas Refrescantes', 22, 2400, 42000),
    C('dist_bebidas_ecija', 'Distribuidora de Bebidas Écija', 'Écija (Sevilla)', 'Distribución Bebidas', [-5.082, 37.541], 'Bebidas Refrescantes', 34000),

    P('huerta_la_carlota', 'Huerta Vega del Guadalquivir', 'La Carlota (Córdoba)', 'Alimentación / Hortalizas', [-4.932, 37.684], 'Hortalizas Frescas', 20, 2100, 36000),
    C('merca_sevilla', 'Central Alimentaria MercaSevilla', 'Sevilla', 'Alimentación', [-5.962, 37.421], 'Hortalizas Frescas', 58000),

    P('granja_leche_pozoblanco', 'Granja Láctea Los Pedroches', 'Pozoblanco (Córdoba)', 'Lácteos', [-4.848, 38.377], 'Leche a Granel', 24, 2600, 39000),
    C('envasadora_andujar', 'Envasadora Láctea Andújar', 'Andújar (Jaén)', 'Lácteos', [-4.051, 37.941], 'Leche a Granel', 44000),

    P('carnica_lucena', 'Cárnica Subbética', 'Lucena (Córdoba)', 'Alimentación / Carne', [-4.485, 37.408], 'Carne Refrigerada', 34, 4200, 52000),
    C('plataforma_frio_malaga', 'Plataforma del Frío Málaga', 'Málaga', 'Alimentación Refrigerada', [-4.455, 36.705], 'Carne Refrigerada', 56000),

    P('pescado_huelva', 'Lonja y Congelados de Huelva', 'Huelva', 'Pescado Congelado', [-6.954, 37.257], 'Pescado Congelado', 32, 4000, 50000),
    C('dist_congelados_sevilla', 'Distribuidora Congelados Sevilla', 'Sevilla Este', 'Alimentación Congelada', [-5.918, 37.402], 'Pescado Congelado', 54000),

    P('panaderia_antequera', 'Panificadora Industrial Antequera', 'Antequera (Málaga)', 'Panadería Industrial', [-4.562, 37.019], 'Productos de Panadería', 21, 2300, 38000),
    C('super_granada', 'Plataforma Supermercados Granada', 'Granada', 'Supermercado', [-3.615, 37.196], 'Productos de Panadería', 52000),

    P('bodega_jerez', 'Bodegas y Cervezas Jerez', 'Jerez de la Frontera (Cádiz)', 'Bebidas / Vino y Cerveza', [-6.137, 36.686], 'Vino y Cerveza', 28, 3400, 61000),
    C('hosteleria_sevilla', 'Suministros Hostelería Sevilla', 'Dos Hermanas (Sevilla)', 'Hostelería', [-5.923, 37.283], 'Vino y Cerveza', 46000),

    P('citricos_palma', 'Cítricos Vega Alta', 'Palma del Río (Córdoba)', 'Fruta Cítrica', [-5.283, 37.702], 'Naranjas y Limones', 20, 2200, 37000),
    C('zumos_cordoba', 'Fábrica de Zumos Córdoba', 'Córdoba Este', 'Alimentación / Zumos', [-4.724, 37.904], 'Naranjas y Limones', 45000),

    P('conservas_puente_genil', 'Conservera Puente Genil', 'Puente Genil (Córdoba)', 'Conservas', [-4.769, 37.391], 'Conservas Vegetales', 23, 2700, 41000),
    C('dist_alimentaria_jaen', 'Distribuidora Alimentaria Jaén', 'Jaén', 'Alimentación', [-3.791, 37.779], 'Conservas Vegetales', 43000),

    P('piensos_osuna', 'Fábrica de Piensos Osuna', 'Osuna (Sevilla)', 'Piensos', [-5.104, 37.238], 'Pienso para Ganado', 19, 2000, 35000),
    C('granjas_utrera', 'Cooperativa Ganadera Utrera', 'Utrera (Sevilla)', 'Ganadería', [-5.782, 37.181], 'Pienso para Ganado', 33000),

    P('fertilizantes_huelva', 'Fertilizantes Polo Químico Huelva', 'Huelva', 'Químicos / Fertilizantes', [-6.918, 37.272], 'Fertilizantes', 30, 3800, 72000),
    C('agro_dos_hermanas', 'Suministros Agrícolas Dos Hermanas', 'Dos Hermanas (Sevilla)', 'Agricultura', [-5.905, 37.301], 'Fertilizantes', 40000),

    P('plasticos_linares', 'Plásticos Industriales Linares', 'Linares (Jaén)', 'Plásticos', [-3.637, 38.095], 'Envases de Plástico', 25, 2900, 47000),
    C('envasado_granada', 'Centro de Envasado Granada', 'Atarfe (Granada)', 'Envasado', [-3.682, 37.222], 'Envases de Plástico', 42000),

    P('carton_alcala_real', 'Papelera y Cartón Alcalá la Real', 'Alcalá la Real (Jaén)', 'Papel y Cartón', [-3.923, 37.462], 'Cajas de Cartón', 21, 2300, 39000),
    C('paqueteria_malaga', 'Centro Paquetería Málaga', 'Málaga', 'Paquetería', [-4.472, 36.681], 'Cajas de Cartón', 55000),

    P('auto_martos', 'Componentes Automoción Martos', 'Martos (Jaén)', 'Automoción', [-3.971, 37.721], 'Componentes de Automoción', 40, 5200, 78000),
    C('recambios_cordoba', 'Plataforma Recambios Córdoba', 'Córdoba', 'Automoción / Recambios', [-4.751, 37.892], 'Componentes de Automoción', 51000),

    P('ceramica_bailen', 'Cerámica y Ladrillos Bailén', 'Bailén (Jaén)', 'Construcción / Cerámica', [-3.775, 38.091], 'Ladrillos y Cerámica', 22, 2500, 43000),
    C('obra_ciudad_real', 'Almacén de Obra Ciudad Real', 'Ciudad Real', 'Construcción', [-3.926, 38.984], 'Ladrillos y Cerámica', 48000),

    P('electronica_granada', 'Electrónica y Electrodomésticos Granada', 'Granada', 'Electrónica', [-3.598, 37.158], 'Electrónica y Electrodomésticos', 44, 5600, 82000),
    C('tiendas_almeria', 'Cadena Tiendas Almería', 'Almería', 'Comercio / Electrónica', [-2.463, 36.834], 'Electrónica y Electrodomésticos', 57000),

    P('solar_motril', 'Paneles Solares Motril', 'Motril (Granada)', 'Energía Solar', [-3.519, 36.745], 'Paneles Solares', 38, 4900, 76000),
    C('instalaciones_malaga', 'Instalaciones Solares Málaga', 'Málaga Oeste', 'Energía Solar', [-4.512, 36.712], 'Paneles Solares', 53000),

    P('contenedores_algeciras', 'Paquetería y Contenedores Algeciras', 'Algeciras (Cádiz)', 'Paquetería Internacional', [-5.449, 36.127], 'Paquetería Internacional', 27, 3200, 69000),
    C('reparto_marbella', 'Centro Reparto Marbella', 'Marbella (Málaga)', 'Paquetería', [-4.886, 36.510], 'Paquetería Internacional', 50000),

    P('limpieza_merida', 'Químicos de Limpieza Mérida', 'Mérida (Badajoz)', 'Químicos / Limpieza', [-6.343, 38.916], 'Productos de Limpieza', 26, 3000, 46000),
    C('suministros_cordoba', 'Suministros Industriales Córdoba', 'Córdoba', 'Suministros', [-4.808, 37.861], 'Productos de Limpieza', 44000),

    P('baterias_cartagena', 'Baterías y Energía Cartagena', 'Cartagena (Murcia)', 'Baterías', [-0.984, 37.599], 'Baterías Industriales', 42, 5400, 84000),
    C('talleres_almeria', 'Red Talleres y Energía Almería', 'Almería', 'Automoción / Energía', [-2.481, 36.852], 'Baterías Industriales', 52000)
];
