import { ActivityTrackerModule } from '../components/ActivityTrackerModule.tsx';

export function FoodPage() {
  return (
    <ActivityTrackerModule
      category="food"
      title="Food Consumption Tracking"
      subtitle="Track meals and groceries across meat, fish, dairy, produce, grains, and plant-based dishes using Poore & Nemecek (2018) and WRI reference factors."
      heroImage="/src/assets/images/tracking_food_sustainable_1798020461738.jpg"
      heroAlt="Seasonal organic vegetables, heirloom grains, and chickpeas in ceramic bowls"
      naturalPromptPlaceholder="e.g. Had 2 plant-based grain bowls for lunch"
    />
  );
}
