import type { ResortData, ResortSlug } from '../types';

// Map data for a resort, bundled with the app so it works without a signal.
// `require` sits inside the function so the file (about 1.5 MB) is only read
// when a map or route needs it, not at startup.
export function getResortData(slug: ResortSlug): ResortData {
  switch (slug) {
    case 'les-3-vallees':
      return require('../data/osm/les-3-vallees.json') as ResortData;
  }
}
