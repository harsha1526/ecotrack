import { ActivityTrackerModule } from '../components/ActivityTrackerModule.tsx';

export function EnergyPage() {
  return (
    <ActivityTrackerModule
      category="energy"
      title="Household Energy Tracking"
      subtitle="Record electricity (kWh), LPG, natural gas, and other heating fuels. Electricity factors automatically adjust to your configured regional grid."
      heroImage="/src/assets/images/tracking_energy_solar_1798020460243.jpg"
      heroAlt="Matte dark rooftop solar panels on a modern timber residence"
      naturalPromptPlaceholder="e.g. Used 9.5 kWh of electricity today"
    />
  );
}
