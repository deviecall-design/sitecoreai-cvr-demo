import type { NextRequest } from 'next/server';

export type CvrExperience = 'Sydney' | 'Melbourne' | 'Tokyo' | 'Default';

export type CvrGeolocation = {
  city?: string;
  country?: string;
  region?: string;
};

export type CvrLocationContext = {
  experience: CvrExperience;
  locale: 'en' | 'ja';
  geo: CvrGeolocation;
  override: CvrExperience | undefined;
};

const OVERRIDE_COOKIE = 'cvr_location';
const LOCATION_QUERY_PARAM = 'location';
const LEGACY_LOCATION_QUERY_PARAM = 'cvr_location';

const AUSTRALIAN_STATE_NAMES: Record<string, string> = {
  act: 'Australian Capital Territory',
  nsw: 'New South Wales',
  nt: 'Northern Territory',
  qld: 'Queensland',
  sa: 'South Australia',
  tas: 'Tasmania',
  vic: 'Victoria',
  wa: 'Western Australia',
};

const normalizeRegion = (country: string | undefined, region: string | undefined): string | undefined => {
  if (!region) {
    return undefined;
  }

  if (country?.toUpperCase() === 'AU') {
    const normalizedRegion = region.trim().toLowerCase();
    return AUSTRALIAN_STATE_NAMES[normalizedRegion] ?? region.trim();
  }

  return region.trim();
};

const normalizeOverride = (value: string | null | undefined): CvrExperience | undefined => {
  switch (value?.trim().toLowerCase()) {
    case 'sydney':
      return 'Sydney';
    case 'melbourne':
      return 'Melbourne';
    case 'tokyo':
      return 'Tokyo';
    case 'default':
      return 'Default';
    default:
      return undefined;
  }
};

const decodeHeader = (value: string | null): string | undefined => {
  if (!value) {
    return undefined;
  }

  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return undefined;
  }

  try {
    return decodeURIComponent(trimmedValue);
  } catch {
    return trimmedValue;
  }
};

export const getManualLocationOverride = (request: NextRequest): CvrExperience | undefined => {
  const queryOverride = normalizeOverride(
    request.nextUrl.searchParams.get(LOCATION_QUERY_PARAM)
  );
  if (queryOverride) {
    return queryOverride;
  }

  const legacyQueryOverride = normalizeOverride(
    request.nextUrl.searchParams.get(LEGACY_LOCATION_QUERY_PARAM)
  );
  if (legacyQueryOverride) {
    return legacyQueryOverride;
  }

  return normalizeOverride(request.cookies.get(OVERRIDE_COOKIE)?.value);
};

export const getVercelGeolocation = (request: NextRequest): CvrGeolocation => {
  const city = decodeHeader(request.headers.get('x-vercel-ip-city'));
  const country = decodeHeader(request.headers.get('x-vercel-ip-country'))?.toUpperCase();
  const rawRegion = decodeHeader(
    request.headers.get('x-vercel-ip-country-region') ??
      request.headers.get('x-vercel-ip-country-region-name')
  );
  const region = normalizeRegion(country, rawRegion);

  return {
    ...(city ? { city } : {}),
    ...(country ? { country } : {}),
    ...(region ? { region } : {}),
  };
};

export const resolveLocation = (
  geo: CvrGeolocation,
  override?: CvrExperience
): CvrLocationContext => {
  if (override) {
    if (override === 'Sydney') {
      return {
        experience: 'Sydney',
        locale: 'en',
        override,
          geo: { city: 'Sydney', country: 'AU', region: 'New South Wales' },
      };
    }
    if (override === 'Melbourne') {
      return {
        experience: 'Melbourne',
        locale: 'en',
        override,
          geo: { city: 'Melbourne', country: 'AU', region: 'Victoria' },
      };
    }
    if (override === 'Tokyo') {
      return {
        experience: 'Tokyo',
        locale: 'ja',
        override,
        geo: { city: 'Tokyo', country: 'JP', region: 'Tokyo' },
      };
    }
    return { experience: 'Default', locale: 'en', override, geo: {} };
  }

  const city = geo.city?.trim().toLowerCase();
  const country = geo.country?.trim().toUpperCase();

  if (country === 'AU' && city === 'sydney') {
    return {
      experience: 'Sydney',
      locale: 'en',
      override: undefined,
      geo: { ...geo, city: 'Sydney' },
    };
  }
  if (country === 'AU' && city === 'melbourne') {
    return {
      experience: 'Melbourne',
      locale: 'en',
      override: undefined,
      geo: { ...geo, city: 'Melbourne' },
    };
  }
  if (country === 'JP' && city === 'tokyo') {
    return {
      experience: 'Tokyo',
      locale: 'ja',
      override: undefined,
      geo: { ...geo, city: 'Tokyo' },
    };
  }
  return { experience: 'Default', locale: 'en', override: undefined, geo };
};

export const getLocationContext = (request: NextRequest): CvrLocationContext =>
  resolveLocation(getVercelGeolocation(request), getManualLocationOverride(request));

export const getPersonalizeGeoData = (request: NextRequest): CvrGeolocation =>
  getLocationContext(request).geo;

