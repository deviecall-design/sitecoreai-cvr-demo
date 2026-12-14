import type { NextRequest } from 'next/server';
import {
  getLocationContext,
  getPersonalizeGeoData,
  getVercelGeolocation,
  resolveLocation,
  type CvrGeolocation,
} from '@/lib/geolocation';

const makeRequest = ({
  geo = {},
  query,
  cookie,
  pathname = '/',
}: {
  geo?: CvrGeolocation;
  query?: string;
  cookie?: string;
  pathname?: string;
} = {}): NextRequest =>
  ({
    nextUrl: {
      pathname,
      searchParams: new URLSearchParams(query),
      locale: undefined,
      defaultLocale: undefined,
    },
    headers: new Headers({
      ...(geo.city ? { 'x-vercel-ip-city': geo.city } : {}),
      ...(geo.country ? { 'x-vercel-ip-country': geo.country } : {}),
      ...(geo.region ? { 'x-vercel-ip-country-region': geo.region } : {}),
    }),
    cookies: {
      get: (name: string) =>
        name === 'cvr_location' && cookie ? { name, value: cookie } : undefined,
    },
  }) as unknown as NextRequest;

describe('Vercel IP geolocation location resolution', () => {
  it('handles a NextRequest without NextURL locale configuration', () => {
    const request = makeRequest();

    expect(request.nextUrl.locale).toBeUndefined();
    expect(request.nextUrl.defaultLocale).toBeUndefined();
    expect(getLocationContext(request).locale).toBe('en');
  });

  it('uses English as the default locale for requests with no detected location', () => {
    expect(resolveLocation({}).locale).toBe('en');
  });
  it('maps Sydney to the English Sydney experience', () => {
    const request = makeRequest({
      geo: { city: 'Sydney', country: 'AU', region: 'NSW' },
    });

    expect(getLocationContext(request)).toEqual({
      experience: 'Sydney',
      locale: 'en',
      override: undefined,
      geo: { city: 'Sydney', country: 'AU', region: 'New South Wales' },
    });
  });

  it('maps Melbourne to the English Melbourne experience', () => {
    const request = makeRequest({
      geo: { city: 'Melbourne', country: 'AU', region: 'VIC' },
    });

    expect(getLocationContext(request)).toEqual({
      experience: 'Melbourne',
      locale: 'en',
      override: undefined,
      geo: { city: 'Melbourne', country: 'AU', region: 'Victoria' },
    });
  });

  it('maps Tokyo to the Japanese Tokyo experience', () => {
    const request = makeRequest({
      geo: { city: 'Tokyo', country: 'JP', region: 'Tokyo' },
    });

    expect(getLocationContext(request)).toEqual({
      experience: 'Tokyo',
      locale: 'ja',
      override: undefined,
      geo: { city: 'Tokyo', country: 'JP', region: 'Tokyo' },
    });
  });

  it('uses the Default English experience for other locations', () => {
    const request = makeRequest({
      geo: { city: 'Seattle', country: 'US', region: 'WA' },
    });

    expect(getLocationContext(request).experience).toBe('Default');
    expect(getLocationContext(request).locale).toBe('en');
  });

  it('falls back safely when geolocation data is missing', () => {
    const request = makeRequest();

    expect(getVercelGeolocation(request)).toEqual({});
    expect(getLocationContext(request)).toEqual({
      experience: 'Default',
      locale: 'en',
      override: undefined,
      geo: {},
    });
  });

  it('supports a manual location query and cookie override', () => {
    expect(
      getLocationContext(makeRequest({ query: 'location=sydney' })).experience
    ).toBe('Sydney');
    expect(
      getLocationContext(makeRequest({ cookie: 'tokyo' })).locale
    ).toBe('ja');
  });

  it('uses the override geolocation fields for the Personalize callback', () => {
    expect(resolveLocation({}, 'Melbourne').geo).toEqual({
      city: 'Melbourne',
      country: 'AU',
      region: 'Victoria',
    });
  });

  it('passes expected country, region and city values to Personalize', () => {
    expect(
      getPersonalizeGeoData(
        makeRequest({
          geo: { city: 'Sydney', country: 'AU', region: 'NSW' },
        })
      )
    ).toEqual({
      city: 'Sydney',
      country: 'AU',
      region: 'New South Wales',
    });

    expect(
      getPersonalizeGeoData(
        makeRequest({
          geo: { city: 'Melbourne', country: 'AU', region: 'VIC' },
        })
      )
    ).toEqual({
      city: 'Melbourne',
      country: 'AU',
      region: 'Victoria',
    });

    expect(
      getPersonalizeGeoData(
        makeRequest({
          geo: { city: 'Tokyo', country: 'JP', region: 'Tokyo' },
        })
      )
    ).toEqual({
      city: 'Tokyo',
      country: 'JP',
      region: 'Tokyo',
    });
  });

  it('ignores invalid query overrides and retains a valid cookie override', () => {
    expect(
      getLocationContext(
        makeRequest({ query: 'location=invalid', cookie: 'melbourne' })
      ).experience
    ).toBe('Melbourne');
  });
});
