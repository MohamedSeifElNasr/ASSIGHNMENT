/**
 * Realistic consumer-electronics supply chain.
 * Deliberate risk stories baked into the data:
 *  - C1 (A7 Neural Processor) is single-sourced from TSM Foundry (TW)
 *  - C10 (Power Management IC) is single-sourced from Penang Semicon (MY)
 *  - C17 is a certified substitute of C1 — disrupting TSM cascades to it
 *  - Penang Semicon quietly supplies parts used by ALL six products
 */

export const countries = [
  { code: "TW", name: "Taiwan", riskIndex: 0.62 },
  { code: "CN", name: "China", riskIndex: 0.55 },
  { code: "KR", name: "South Korea", riskIndex: 0.28 },
  { code: "JP", name: "Japan", riskIndex: 0.2 },
  { code: "DE", name: "Germany", riskIndex: 0.15 },
  { code: "US", name: "United States", riskIndex: 0.22 },
  { code: "VN", name: "Vietnam", riskIndex: 0.4 },
  { code: "MY", name: "Malaysia", riskIndex: 0.35 },
  { code: "MX", name: "Mexico", riskIndex: 0.3 },
];

export const suppliers = [
  {
    id: "S1",
    name: "TSM Foundry",
    tier: 1,
    reliabilityScore: 0.92,
    country: "TW",
  },
  {
    id: "S2",
    name: "Shenzhen Micro Parts",
    tier: 2,
    reliabilityScore: 0.78,
    country: "CN",
  },
  {
    id: "S3",
    name: "Seoul Electronics",
    tier: 1,
    reliabilityScore: 0.9,
    country: "KR",
  },
  {
    id: "S4",
    name: "Bavaria Batteries",
    tier: 1,
    reliabilityScore: 0.95,
    country: "DE",
  },
  {
    id: "S5",
    name: "Mekong Assembly",
    tier: 2,
    reliabilityScore: 0.72,
    country: "VN",
  },
  {
    id: "S6",
    name: "Osaka Sensors",
    tier: 1,
    reliabilityScore: 0.88,
    country: "JP",
  },
  {
    id: "S7",
    name: "Detroit Metals",
    tier: 2,
    reliabilityScore: 0.8,
    country: "US",
  },
  {
    id: "S8",
    name: "Penang Semicon",
    tier: 2,
    reliabilityScore: 0.75,
    country: "MY",
  },
  {
    id: "S9",
    name: "Guangzhou Cables",
    tier: 3,
    reliabilityScore: 0.65,
    country: "CN",
  },
  {
    id: "S10",
    name: "Monterrey Plastics",
    tier: 3,
    reliabilityScore: 0.7,
    country: "MX",
  },
];

export const factories = [
  {
    id: "F1",
    name: "Hsinchu Fab 12",
    capacity: 100000,
    supplier: "S1",
    country: "TW",
  },
  {
    id: "F2",
    name: "Shenzhen Plant 3",
    capacity: 50000,
    supplier: "S2",
    country: "CN",
  },
  {
    id: "F3",
    name: "Gumi Line A",
    capacity: 80000,
    supplier: "S3",
    country: "KR",
  },
  {
    id: "F4",
    name: "Munich Cell Line",
    capacity: 40000,
    supplier: "S4",
    country: "DE",
  },
  {
    id: "F5",
    name: "Hanoi Assembly 2",
    capacity: 60000,
    supplier: "S5",
    country: "VN",
  },
  {
    id: "F6",
    name: "Kyoto Sensor Works",
    capacity: 30000,
    supplier: "S6",
    country: "JP",
  },
  {
    id: "F7",
    name: "Detroit Stamping",
    capacity: 45000,
    supplier: "S7",
    country: "US",
  },
  {
    id: "F8",
    name: "Penang Fab 2",
    capacity: 70000,
    supplier: "S8",
    country: "MY",
  },
  {
    id: "F9",
    name: "Guangzhou Wire Line",
    capacity: 55000,
    supplier: "S9",
    country: "CN",
  },
  {
    id: "F10",
    name: "Monterrey Molding",
    capacity: 35000,
    supplier: "S10",
    country: "MX",
  },
];

export const components = [
  {
    id: "C1",
    name: "A7 Neural Processor",
    partNumber: "NPU-A7-001",
    criticality: "high",
  },
  {
    id: "C2",
    name: "OLED Display Panel",
    partNumber: "DSP-OLED-61",
    criticality: "high",
  },
  {
    id: "C3",
    name: "Lithium Battery Cell",
    partNumber: "BAT-LI-4400",
    criticality: "high",
  },
  {
    id: "C4",
    name: "Camera Sensor Module",
    partNumber: "CAM-IMX-12",
    criticality: "medium",
  },
  {
    id: "C5",
    name: "5G Modem Chip",
    partNumber: "MOD-5G-X9",
    criticality: "high",
  },
  {
    id: "C6",
    name: "Aluminum Chassis",
    partNumber: "CHS-AL-7000",
    criticality: "low",
  },
  {
    id: "C7",
    name: "USB-C Controller",
    partNumber: "IOC-USC-3",
    criticality: "medium",
  },
  {
    id: "C8",
    name: "Wi-Fi Antenna",
    partNumber: "ANT-WIFI-6E",
    criticality: "medium",
  },
  {
    id: "C9",
    name: "Haptic Motor",
    partNumber: "HAP-LRA-8",
    criticality: "low",
  },
  {
    id: "C10",
    name: "Power Management IC",
    partNumber: "PMIC-9307",
    criticality: "high",
  },
  {
    id: "C11",
    name: "Memory Module 8GB",
    partNumber: "MEM-LP5-8G",
    criticality: "high",
  },
  {
    id: "C12",
    name: "Copper Wiring Harness",
    partNumber: "WIR-CU-22",
    criticality: "low",
  },
  {
    id: "C13",
    name: "Glass Cover",
    partNumber: "GLS-CER-9",
    criticality: "low",
  },
  {
    id: "C14",
    name: "Speaker Assembly",
    partNumber: "SPK-ARR-2",
    criticality: "low",
  },
  {
    id: "C15",
    name: "Thermal Paste",
    partNumber: "THM-PST-1",
    criticality: "low",
  },
  {
    id: "C17",
    name: "R7 Recovery Processor",
    partNumber: "NPU-R7-002",
    criticality: "medium",
  },
];

export const products = [
  { id: "P1", name: "Nova Laptop Pro", category: "Laptop", price: 1499 },
  { id: "P2", name: "Pulse Smartphone X", category: "Smartphone", price: 999 },
  { id: "P3", name: "Aero Drone S", category: "Drone", price: 799 },
  { id: "P4", name: "Home Hub Mini", category: "Smart Home", price: 129 },
  { id: "P5", name: "Wave Earbuds", category: "Audio", price: 199 },
  { id: "P6", name: "Titan Tablet", category: "Tablet", price: 899 },
];

/** (Product)-[:CONTAINS {quantity}]->(Component) */
export const contains = [
  ["P1", "C1", 1],
  ["P1", "C2", 1],
  ["P1", "C3", 1],
  ["P1", "C6", 1],
  ["P1", "C7", 2],
  ["P1", "C8", 1],
  ["P1", "C10", 1],
  ["P1", "C11", 1],
  ["P1", "C12", 1],
  ["P1", "C15", 1],
  ["P2", "C1", 1],
  ["P2", "C2", 1],
  ["P2", "C3", 1],
  ["P2", "C4", 2],
  ["P2", "C5", 1],
  ["P2", "C9", 1],
  ["P2", "C10", 1],
  ["P2", "C11", 1],
  ["P2", "C13", 1],
  ["P2", "C14", 1],
  ["P3", "C1", 1],
  ["P3", "C3", 1],
  ["P3", "C4", 1],
  ["P3", "C5", 1],
  ["P3", "C8", 2],
  ["P3", "C9", 4],
  ["P3", "C10", 1],
  ["P4", "C5", 1],
  ["P4", "C7", 1],
  ["P4", "C8", 1],
  ["P4", "C10", 1],
  ["P4", "C14", 2],
  ["P5", "C3", 1],
  ["P5", "C8", 2],
  ["P5", "C9", 1],
  ["P5", "C10", 1],
  ["P5", "C14", 2],
  ["P5", "C17", 1],
  ["P6", "C1", 1],
  ["P6", "C2", 1],
  ["P6", "C3", 1],
  ["P6", "C4", 1],
  ["P6", "C10", 1],
  ["P6", "C11", 1],
  ["P6", "C13", 1],
];

/** (Component)-[:SUPPLIED_BY {leadTimeDays, unitCost, contractStatus}]->(Supplier) */
export const suppliedBy = [
  ["C1", "S1", 60, 120, "active"], // single source — flagship risk
  ["C2", "S3", 30, 55, "active"],
  ["C3", "S4", 21, 18, "active"],
  ["C3", "S5", 28, 14, "active"],
  ["C4", "S6", 35, 22, "active"],
  ["C4", "S8", 40, 20, "expiring"],
  ["C5", "S1", 50, 40, "active"],
  ["C5", "S8", 55, 38, "negotiating"],
  ["C6", "S7", 14, 25, "active"],
  ["C6", "S10", 18, 20, "active"],
  ["C7", "S8", 25, 6, "active"],
  ["C8", "S9", 12, 3, "active"],
  ["C8", "S5", 15, 3.5, "active"],
  ["C9", "S6", 20, 4, "active"],
  ["C9", "S2", 24, 3, "active"],
  ["C10", "S8", 40, 9, "active"], // single source — high criticality
  ["C11", "S3", 26, 30, "active"],
  ["C12", "S9", 10, 5, "active"],
  ["C12", "S7", 12, 6, "active"],
  ["C13", "S10", 16, 8, "active"],
  ["C14", "S5", 22, 7, "active"],
  ["C15", "S7", 8, 2, "active"],
  ["C17", "S2", 30, 85, "active"],
];

/** (Component)-[:SUBSTITUTE_OF]->(Component) — matched undirected in queries */
export const substitutes = [["C1", "C17"]];

export default {
  countries,
  suppliers,
  factories,
  components,
  products,
  contains,
  suppliedBy,
  substitutes,
};
