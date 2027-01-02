import { useEffect, useState } from 'react';

import { buildNetwork, type Network } from '../routing/engine';
import { placesOf, type Place } from '../routing/places';
import { getResortData } from '../services/resortData';
import type { ResortSlug } from '../types';

export interface Routing {
  net: Network;
  places: Place[];
}

const ready = new Map<ResortSlug, Routing>();

/** The resort's routing network. Null for the moment it takes to build it. */
export function useRouting(slug: ResortSlug | undefined): Routing | null {
  const [, setBuilt] = useState(0);
  useEffect(() => {
    if (!slug || ready.has(slug)) return;
    // Let the page appear first: building blocks everything else.
    const timer = setTimeout(() => {
      const net = buildNetwork(getResortData(slug));
      ready.set(slug, { net, places: placesOf(net) });
      setBuilt((n) => n + 1);
    }, 50);
    return () => clearTimeout(timer);
  }, [slug]);
  return (slug && ready.get(slug)) ?? null;
}
