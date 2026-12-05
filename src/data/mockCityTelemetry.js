// Data jaringan tol (expressways) & pin sensor 3D
// Ketinggian permukaan ekstrusi blok pulau (dalam meter)
export const ISLAND_EXTRUSION_HEIGHT = 420;

// Simulasi Jaringan Jalan Tol Utama Singapura (ditempatkan tepat di atas permukaan blok 3D)
export const EXPRESSWAY_NETWORK = [
  {
    id: 'PIE-WEST-CENTRAL',
    name: 'Pan Island Expressway (PIE) - West/Central',
    status: 'smooth', // #00ff66
    speedKmh: 84,
    path: [
      [103.638, 1.334, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.685, 1.341, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.725, 1.347, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.768, 1.342, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.805, 1.331, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.842, 1.326, ISLAND_EXTRUSION_HEIGHT + 8],
    ],
  },
  {
    id: 'PIE-CONGESTED-SECTOR',
    name: 'Pan Island Expressway (PIE) - Kallang Sector',
    status: 'congested', // #ff2a55
    speedKmh: 22,
    path: [
      [103.842, 1.326, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.872, 1.323, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.898, 1.332, ISLAND_EXTRUSION_HEIGHT + 8],
    ],
  },
  {
    id: 'PIE-EAST',
    name: 'Pan Island Expressway (PIE) - Changi Link',
    status: 'smooth',
    speedKmh: 88,
    path: [
      [103.898, 1.332, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.935, 1.344, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.972, 1.352, ISLAND_EXTRUSION_HEIGHT + 8],
    ],
  },
  {
    id: 'ECP-CORRIDOR',
    name: 'East Coast Parkway (ECP)',
    status: 'smooth',
    speedKmh: 81,
    path: [
      [103.856, 1.292, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.895, 1.301, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.938, 1.312, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.978, 1.336, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.988, 1.354, ISLAND_EXTRUSION_HEIGHT + 8],
    ],
  },
  {
    id: 'AYE-CORRIDOR',
    name: 'Ayer Rajah Expressway (AYE)',
    status: 'smooth',
    speedKmh: 79,
    path: [
      [103.655, 1.322, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.715, 1.318, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.765, 1.302, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.812, 1.282, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.848, 1.286, ISLAND_EXTRUSION_HEIGHT + 8],
    ],
  },
  {
    id: 'CTE-CONGESTED',
    name: 'Central Expressway (CTE) - CBD Core',
    status: 'congested',
    speedKmh: 19,
    path: [
      [103.838, 1.288, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.844, 1.312, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.852, 1.342, ISLAND_EXTRUSION_HEIGHT + 8],
    ],
  },
  {
    id: 'CTE-NORTH-SLE',
    name: 'Central / Seletar Expressway (CTE-SLE)',
    status: 'smooth',
    speedKmh: 85,
    path: [
      [103.852, 1.342, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.846, 1.382, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.812, 1.418, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.778, 1.434, ISLAND_EXTRUSION_HEIGHT + 8],
    ],
  },
  {
    id: 'BKE-CORRIDOR',
    name: 'Bukit Timah Expressway (BKE)',
    status: 'smooth',
    speedKmh: 82,
    path: [
      [103.778, 1.345, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.774, 1.385, ISLAND_EXTRUSION_HEIGHT + 8],
      [103.772, 1.436, ISLAND_EXTRUSION_HEIGHT + 8],
    ],
  },
];

// Titik Sensor Strategis & 3D Floating Markers
export const STRATEGIC_SENSORS = [
  {
    id: 'NODE-MBS',
    code: 'SEC-01',
    name: 'Marina Bay Financial Hub',
    category: 'Smart Grid & CBD Core',
    coordinates: [103.8585, 1.2838],
    metrics: { load: '78%', aqi: '24 Good', status: 'OPTIMAL' },
    color: [0, 212, 255],
  },
  {
    id: 'NODE-CAG',
    code: 'SEC-02',
    name: 'Changi Aviation & Logistics',
    category: 'Airspace & Autonomous Port',
    coordinates: [103.9894, 1.3592],
    metrics: { load: '91%', aqi: '19 Good', status: 'ACTIVE' },
    color: [0, 255, 136],
  },
  {
    id: 'NODE-JRG',
    code: 'SEC-03',
    name: 'Jurong Industrial & Tuas Megaport',
    category: 'Heavy Telemetry & Energy',
    coordinates: [103.7021, 1.3185],
    metrics: { load: '84%', aqi: '31 Good', status: 'OPTIMAL' },
    color: [0, 212, 255],
  },
  {
    id: 'NODE-WDL',
    code: 'SEC-04',
    name: 'Woodlands Northern Gateway',
    category: 'Cross-Border Customs AI',
    coordinates: [103.7745, 1.4425],
    metrics: { load: '67%', aqi: '22 Good', status: 'OPTIMAL' },
    color: [0, 255, 136],
  },
  {
    id: 'NODE-SNT',
    code: 'SEC-05',
    name: 'Sentosa Coastal Surveillance',
    category: 'Maritime & Microgrid',
    coordinates: [103.8285, 1.2494],
    metrics: { load: '52%', aqi: '18 Good', status: 'STANDBY' },
    color: [0, 212, 255],
  },
];