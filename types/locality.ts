export type LocalityType = 'city' | 'mountain' | 'countryside' | 'lake' | 'seaside';

export type LocalitySource = 'gps' | 'geocoding';

export type Locality = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
  elevationMeters?: number;
  population?: number;
  type?: LocalityType;
  source: LocalitySource;
};

