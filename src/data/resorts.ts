import type { Resort } from '../types';
import summary from './osm/summary.json';

const les3Vallees = summary['les-3-vallees'];

// The pickable catalog. Les 3 Vallées has real map data, and its numbers come
// from that data (npm run pull-resort). The others are placeholders without a
// map yet. IDs are saved in user accounts: never renumber them.
export const RESORTS: Resort[] = [
  {
    id: 6,
    slug: 'les-3-vallees',
    name: les3Vallees.name,
    country: les3Vallees.country,
    runs: les3Vallees.runKm,
    lifts: les3Vallees.lifts,
    difficulty: 'All levels',
    downloaded: true,
  },
  { id: 1, name: 'Zermatt', country: '🇨🇭 Switzerland', runs: 360, lifts: 52, difficulty: 'All levels', downloaded: false },
  { id: 2, name: 'Verbier', country: '🇨🇭 Switzerland', runs: 410, lifts: 42, difficulty: 'Advanced', downloaded: false },
  { id: 3, name: 'Chamonix', country: '🇫🇷 France', runs: 170, lifts: 49, difficulty: 'Expert', downloaded: false },
  { id: 4, name: "Cortina d'Ampezzo", country: '🇮🇹 Italy', runs: 140, lifts: 34, difficulty: 'All levels', downloaded: false },
  { id: 5, name: 'Kitzbühel', country: '🇦🇹 Austria', runs: 200, lifts: 57, difficulty: 'All levels', downloaded: false },
];
