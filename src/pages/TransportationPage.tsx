import { ActivityTrackerModule } from '../components/ActivityTrackerModule.tsx';

export function TransportationPage() {
  return (
    <ActivityTrackerModule
      category="transportation"
      title="Transportation Tracking"
      subtitle="Log daily commutes, carpools, public transit, cycling, EV trips, and flights. Car and EV emissions divide per passenger when sharing rides."
      heroImage="/src/assets/images/tracking_mobility_ev_1798020460220.jpg"
      heroAlt="Modern electric commuter train beside green urban cycling lane"
      naturalPromptPlaceholder="e.g. Drove 18 km in a hybrid car with 2 passengers"
    />
  );
}
