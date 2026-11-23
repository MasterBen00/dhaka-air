export interface Area {
  id: string
  name: string
  bn: string
  lat: number
  lon: number
}

/** Dhaka as a whole (city centre) plus a handful of neighbourhoods, by approximate centre point. */
export const AREAS: Area[] = [
  { id: 'dhaka', name: 'Dhaka', bn: 'ঢাকা', lat: 23.8103, lon: 90.4125 },
  { id: 'gulshan', name: 'Gulshan', bn: 'গুলশান', lat: 23.7925, lon: 90.4078 },
  { id: 'dhanmondi', name: 'Dhanmondi', bn: 'ধানমন্ডি', lat: 23.7461, lon: 90.3742 },
  { id: 'mirpur', name: 'Mirpur', bn: 'মিরপুর', lat: 23.8223, lon: 90.3654 },
  { id: 'uttara', name: 'Uttara', bn: 'উত্তরা', lat: 23.8759, lon: 90.3795 },
  { id: 'motijheel', name: 'Motijheel', bn: 'মতিঝিল', lat: 23.733, lon: 90.4172 },
  { id: 'old-dhaka', name: 'Old Dhaka', bn: 'পুরান ঢাকা', lat: 23.7104, lon: 90.4074 },
  { id: 'savar', name: 'Savar', bn: 'সাভার', lat: 23.8583, lon: 90.2667 },
]

export const DEFAULT_AREA = 'dhaka'
export const findArea = (id: string | null | undefined) => AREAS.find((a) => a.id === id)
