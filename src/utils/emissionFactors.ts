import type { ActivityCategory, EmissionCalculationResult, EmissionRegion } from '../types/index.ts';

export interface FactorDefinition {
  key: string;
  label: string;
  category: ActivityCategory;
  unit: string;
  baseFactor: number; // kg CO2e per unit
  source: string;
  notes?: string;
  fuelMultipliers?: Record<string, number>;
}

export const REGION_LABELS: Record<EmissionRegion, { name: string; electricityFactor: number; source: string }> = {
  GLOBAL: {
    name: 'Global Average',
    electricityFactor: 0.436,
    source: 'IEA Global Grid Average 2024',
  },
  US: {
    name: 'United States',
    electricityFactor: 0.371,
    source: 'US EPA eGRID 2024',
  },
  UK: {
    name: 'United Kingdom',
    electricityFactor: 0.207,
    source: 'UK DESNZ / DEFRA 2024',
  },
  EU: {
    name: 'European Union',
    electricityFactor: 0.251,
    source: 'EEA EU-27 Grid Factor 2024',
  },
  IN: {
    name: 'India',
    electricityFactor: 0.716,
    source: 'CEA India Baseline v20 2024',
  },
};

export const TRANSPORT_FACTORS: FactorDefinition[] = [
  {
    key: 'Car',
    label: 'Car',
    category: 'transportation',
    unit: 'km',
    baseFactor: 0.171,
    source: 'UK DESNZ / DEFRA 2024 (average passenger car)',
    notes: 'Per vehicle-km divided across passengers when carpooling.',
    fuelMultipliers: {
      Petrol: 1.0,
      Diesel: 0.99,
      Hybrid: 0.68,
      CNG: 0.82,
      LPG: 0.91,
    },
  },
  {
    key: 'Motorcycle',
    label: 'Motorcycle',
    category: 'transportation',
    unit: 'km',
    baseFactor: 0.114,
    source: 'UK DESNZ / DEFRA 2024 (average motorbike)',
    fuelMultipliers: {
      Petrol: 1.0,
      Electric: 0.25,
    },
  },
  {
    key: 'Bus',
    label: 'Bus',
    category: 'transportation',
    unit: 'km',
    baseFactor: 0.089,
    source: 'UK DESNZ / DEFRA 2024 (local bus per passenger-km)',
  },
  {
    key: 'Train',
    label: 'Train',
    category: 'transportation',
    unit: 'km',
    baseFactor: 0.035,
    source: 'UK DESNZ / DEFRA 2024 (national rail per passenger-km)',
  },
  {
    key: 'Metro',
    label: 'Metro',
    category: 'transportation',
    unit: 'km',
    baseFactor: 0.028,
    source: 'UK DESNZ / DEFRA 2024 (urban rail / tram per passenger-km)',
  },
  {
    key: 'Electric vehicle',
    label: 'Electric vehicle',
    category: 'transportation',
    unit: 'km',
    baseFactor: 0.051,
    source: 'DEFRA / IEA 2024 (EV electricity scaled by region)',
    notes: 'Scaled automatically using the selected regional grid factor.',
  },
  {
    key: 'Flight',
    label: 'Flight',
    category: 'transportation',
    unit: 'km',
    baseFactor: 0.246,
    source: 'UK DESNZ / DEFRA 2024 (short-haul incl. radiative forcing)',
  },
  {
    key: 'Bicycle',
    label: 'Bicycle',
    category: 'transportation',
    unit: 'km',
    baseFactor: 0,
    source: 'Zero direct operational emissions',
  },
  {
    key: 'Walking',
    label: 'Walking',
    category: 'transportation',
    unit: 'km',
    baseFactor: 0,
    source: 'Zero direct operational emissions',
  },
];

export const FOOD_FACTORS: FactorDefinition[] = [
  {
    key: 'Beef',
    label: 'Beef',
    category: 'food',
    unit: 'kg',
    baseFactor: 27.0,
    source: 'Poore & Nemecek (2018) / Our World in Data (retail median)',
  },
  {
    key: 'Chicken',
    label: 'Chicken',
    category: 'food',
    unit: 'kg',
    baseFactor: 6.9,
    source: 'Poore & Nemecek (2018) / FAO GLEAM',
  },
  {
    key: 'Fish',
    label: 'Fish',
    category: 'food',
    unit: 'kg',
    baseFactor: 5.4,
    source: 'Poore & Nemecek (2018) (farmed/wild average)',
  },
  {
    key: 'Dairy',
    label: 'Dairy',
    category: 'food',
    unit: 'kg',
    baseFactor: 3.2,
    source: 'Poore & Nemecek (2018) (mixed milk/yogurt/cheese avg)',
  },
  {
    key: 'Vegetables',
    label: 'Vegetables',
    category: 'food',
    unit: 'kg',
    baseFactor: 0.8,
    source: 'Poore & Nemecek (2018) (field-grown average)',
  },
  {
    key: 'Fruits',
    label: 'Fruits',
    category: 'food',
    unit: 'kg',
    baseFactor: 0.9,
    source: 'Poore & Nemecek (2018) (mixed seasonal fruit)',
  },
  {
    key: 'Grains',
    label: 'Grains',
    category: 'food',
    unit: 'kg',
    baseFactor: 1.4,
    source: 'Poore & Nemecek (2018) (wheat/oats/rice blended avg)',
  },
  {
    key: 'Plant-based meals',
    label: 'Plant-based meals',
    category: 'food',
    unit: 'serving',
    baseFactor: 0.75,
    source: 'WRI Cool Food Pledge 2024 (typical plant-forward meal)',
  },
  {
    key: 'Other',
    label: 'Other',
    category: 'food',
    unit: 'serving',
    baseFactor: 2.1,
    source: 'EcoTrack mixed meal reference estimate',
  },
];

export const ENERGY_FACTORS: FactorDefinition[] = [
  {
    key: 'Electricity',
    label: 'Electricity',
    category: 'energy',
    unit: 'kWh',
    baseFactor: 0.436,
    source: 'Regional grid factor (default: IEA Global 2024)',
    notes: 'Automatically adjusted to your selected emission region.',
  },
  {
    key: 'LPG',
    label: 'LPG',
    category: 'energy',
    unit: 'kg',
    baseFactor: 2.983,
    source: 'IPCC 2006 / DEFRA 2024 (liquefied petroleum gas)',
  },
  {
    key: 'Natural gas',
    label: 'Natural gas',
    category: 'energy',
    unit: 'kWh',
    baseFactor: 0.183,
    source: 'UK DESNZ / DEFRA 2024 (gross CV)',
  },
  {
    key: 'Other energy',
    label: 'Other household energy',
    category: 'energy',
    unit: 'kWh',
    baseFactor: 0.25,
    source: 'US EPA / EcoTrack blended heating reference',
  },
];

export const ALL_FACTORS: FactorDefinition[] = [
  ...TRANSPORT_FACTORS,
  ...FOOD_FACTORS,
  ...ENERGY_FACTORS,
];

export function calculateEmissionLocal(params: {
  category: ActivityCategory;
  activityType: string;
  quantity: number;
  passengers?: number;
  fuelType?: string;
  region?: EmissionRegion;
}): EmissionCalculationResult {
  const region: EmissionRegion = params.region ?? 'GLOBAL';
  const regionMeta = REGION_LABELS[region] ?? REGION_LABELS.GLOBAL;
  const qty = Math.max(0, Number(params.quantity) || 0);
  const passengers = Math.max(1, Math.round(Number(params.passengers) || 1));

  const catalog =
    params.category === 'transportation'
      ? TRANSPORT_FACTORS
      : params.category === 'food'
      ? FOOD_FACTORS
      : ENERGY_FACTORS;

  const def = catalog.find((f) => f.key.toLowerCase() === params.activityType.toLowerCase()) ?? catalog[0];

  let factor = def.baseFactor;
  let source = def.source;
  let notes = 'Calculated using documented emission factor. Value is an estimate in kg CO₂e.';

  if (params.category === 'energy' && def.key === 'Electricity') {
    factor = regionMeta.electricityFactor;
    source = regionMeta.source;
    notes = `Adjusted to ${regionMeta.name} electricity grid intensity (${factor.toFixed(3)} kg CO₂e/kWh).`;
  } else if (params.category === 'transportation' && def.key === 'Electric vehicle') {
    const ratio = regionMeta.electricityFactor / REGION_LABELS.GLOBAL.electricityFactor;
    factor = Number((def.baseFactor * ratio).toFixed(4));
    source = `${def.source} · ${regionMeta.name} grid`;
    notes = `EV operational emissions scaled for ${regionMeta.name} grid electricity.`;
  } else if (params.category === 'transportation' && params.fuelType && def.fuelMultipliers?.[params.fuelType]) {
    factor = Number((def.baseFactor * def.fuelMultipliers[params.fuelType]).toFixed(4));
    source = `${def.source} · ${params.fuelType}`;
  }

  let effectiveFactor = factor;
  let co2Emission = qty * factor;

  // Divide car emissions per passenger when carpooling
  if (params.category === 'transportation' && (def.key === 'Car' || def.key === 'Electric vehicle') && passengers > 1) {
    effectiveFactor = Number((factor / passengers).toFixed(4));
    co2Emission = (qty * factor) / passengers;
    notes = `${notes} Shared across ${passengers} passengers.`;
  }

  return {
    co2Emission: Number(co2Emission.toFixed(2)),
    emissionFactor: Number(effectiveFactor.toFixed(4)),
    unit: def.unit,
    emissionSource: source,
    calculationMethod: 'factor',
    notes,
  };
}
