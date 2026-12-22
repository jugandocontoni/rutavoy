export const EMPRESAS_ANDALUCIA = [
    {
        id: 'aserradero_cordoba',
        nombre: 'Aserradero Sierra Morena',
        ciudad: 'Córdoba (Pol. Chinales)',
        sector: 'Madera',
        coords: [-4.7645, 37.9048], // Coordenadas reales polígono industrial Córdoba
        precioCompra: 28000,
        comprada: false,
        produce: 'Tablones de Madera',
        necesita: null,
        stock: 60,
        precioVenta: 450,
        beneficioPasivoHora: 180
    },
    {
        id: 'fabrica_muebles_alcala',
        nombre: 'Fábrica de Muebles Guadaíra',
        ciudad: 'Alcalá de Guadaíra (Sevilla)',
        sector: 'Industria del Mueble',
        coords: [-5.8442, 37.3445], // Coordenadas reales Polígono La Red / Alcalá
        precioCompra: 55000,
        comprada: false,
        produce: 'Muebles Terminados',
        necesita: 'Tablones de Madera',
        stockMateria: 20,
        stockProducto: 30,
        precioCompraMateria: 850,
        precioVenta: 1400,
        beneficioPasivoHora: 420
    },
    {
        id: 'tienda_muebles_sevilla',
        nombre: 'Centro Hogar Sevilla Norte',
        ciudad: 'Polígono Store / Enlace A-92 (Sevilla)',
        sector: 'Comercio Minorista',
        coords: [-5.9285, 37.3625],
        precioCompra: 40000,
        comprada: false,
        produce: null,
        necesita: 'Muebles Terminados',
        demanda: 100,
        precioCompraMateria: 2450,
        beneficioPasivoHora: 310
    },
    {
        id: 'almazara_jaen',
        nombre: 'Almazara Cooperativa Picual',
        ciudad: 'Jaén (Pol. Los Olivares)',
        sector: 'Alimentación / Aceite',
        coords: [-3.7845, 37.7982],
        precioCompra: 48000,
        comprada: false,
        produce: 'Aceite de Oliva Virgen',
        necesita: null,
        stock: 80,
        precioVenta: 1100,
        beneficioPasivoHora: 350
    },
    {
        id: 'puerto_algeciras',
        nombre: 'Terminal Logística Puerto Algeciras',
        ciudad: 'Algeciras (Cádiz)',
        sector: 'Importación / Combustible',
        coords: [-5.4385, 36.1315],
        precioCompra: 95000,
        comprada: false,
        produce: 'Contenedores / Diésel',
        necesita: null,
        stock: 150,
        precioVenta: 900,
        beneficioPasivoHora: 750
    },
    {
        id: 'centro_logistico_malaga',
        nombre: 'Hub Logístico Guadalhorce',
        ciudad: 'Málaga',
        sector: 'Distribución',
        coords: [-4.4825, 36.6895],
        precioCompra: 62000,
        comprada: false,
        produce: null,
        necesita: 'Aceite de Oliva Virgen',
        demanda: 120,
        precioCompraMateria: 2200,
        beneficioPasivoHora: 490
    }
];

