// apps/web/src/lib/plant-catalog.ts
import type { PlantLifecycle } from '@org/shared';

// One plant in the catalog.
export interface PlantCatalogItem {
  // Unique ID. Do not change it later, even if the name changes.
  id: string;
  // Display name. This is saved as `species`.
  name: string;
  // Scientific (Latin) name.
  latinName: string;
  // How long the plant lives: 'annual', 'biennial' or 'perennial'.
  lifecycle: PlantLifecycle;
  // Minimum soil moisture in %. Below this value, the plant needs water.
  moistureLimit: number;
}

// Fixed list of 20 ornamental flowers and plants.
// The frontend only reads this list. Nothing is loaded or saved.
export const PLANT_CATALOG = [
  { id: 'fialka', name: 'African violet', latinName: 'Saintpaulia ionantha', lifecycle: 'perennial', moistureLimit: 40 },
  { id: 'orchidej', name: 'Orchid', latinName: 'Phalaenopsis', lifecycle: 'perennial', moistureLimit: 30 },
  { id: 'pelargonie', name: 'Geranium', latinName: 'Pelargonium zonale', lifecycle: 'perennial', moistureLimit: 25 },
  { id: 'kaktus', name: 'Cactus', latinName: 'Echinopsis', lifecycle: 'perennial', moistureLimit: 10 },
  { id: 'melokaktus', name: 'Melon cactus', latinName: 'Melocactus', lifecycle: 'perennial', moistureLimit: 10 },
  { id: 'frangipani', name: 'Frangipani', latinName: 'Plumeria rubra', lifecycle: 'perennial', moistureLimit: 30 },
  { id: 'hortenzie', name: 'Hydrangea', latinName: 'Hydrangea macrophylla', lifecycle: 'perennial', moistureLimit: 55 },
  { id: 'kamelie', name: 'Camellia', latinName: 'Camellia japonica', lifecycle: 'perennial', moistureLimit: 45 },
  { id: 'azalka', name: 'Azalea', latinName: 'Rhododendron simsii', lifecycle: 'perennial', moistureLimit: 50 },
  { id: 'begonie', name: 'Begonia', latinName: 'Begonia rex-cultorum', lifecycle: 'perennial', moistureLimit: 45 },
  { id: 'anturium', name: 'Anthurium', latinName: 'Anthurium andraeanum', lifecycle: 'perennial', moistureLimit: 40 },
  { id: 'kalanchoe', name: 'Kalanchoe', latinName: 'Kalanchoe blossfeldiana', lifecycle: 'perennial', moistureLimit: 15 },
  { id: 'gerbera', name: 'Gerbera', latinName: 'Gerbera jamesonii', lifecycle: 'perennial', moistureLimit: 40 },
  { id: 'echeveria', name: 'Echeveria', latinName: 'Echeveria elegans', lifecycle: 'perennial', moistureLimit: 10 },
  { id: 'petunie', name: 'Petunia', latinName: 'Petunia × hybrida', lifecycle: 'annual', moistureLimit: 45 },
  { id: 'pelargonieVonna', name: 'Scented geranium', latinName: 'Pelargonium graveolens', lifecycle: 'perennial', moistureLimit: 25 },
  { id: 'zinie', name: 'Zinnia', latinName: 'Zinnia elegans', lifecycle: 'annual', moistureLimit: 40 },
  { id: 'krasnoocko', name: 'Busy Lizzie', latinName: 'Impatiens walleriana', lifecycle: 'annual', moistureLimit: 55 },
  { id: 'chryzantema', name: 'Chrysanthemum', latinName: 'Chrysanthemum × morifolium', lifecycle: 'perennial', moistureLimit: 45 },
  { id: 'tulipan', name: 'Tulip', latinName: 'Tulipa gesneriana', lifecycle: 'perennial', moistureLimit: 35 },
] as const satisfies readonly PlantCatalogItem[];

// Union of all valid catalog IDs, for type checks.
export type PlantCatalogId = (typeof PLANT_CATALOG)[number]['id'];

// Find a plant by its ID. Returns undefined if the ID does not exist.
export const findPlantInCatalog = (id: string): PlantCatalogItem | undefined =>
  PLANT_CATALOG.find((plant) => plant.id === id);

// Find a plant by its display name.
// Useful for plants saved before the catalog existed.
export const findPlantByName = (name: string): PlantCatalogItem | undefined =>
  PLANT_CATALOG.find((plant) => plant.name === name);
