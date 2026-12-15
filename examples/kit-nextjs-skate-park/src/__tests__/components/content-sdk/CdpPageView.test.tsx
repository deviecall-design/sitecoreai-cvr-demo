import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

const mockGetPageVariantId = jest.fn(
  (_pageId: string, _language: string, _variantId: string, _scope?: string) =>
    'page-variant-id'
);
const mockPageView = jest.fn((_args: unknown) => Promise.resolve());

jest.mock('@sitecore-content-sdk/nextjs', () => ({
  CdpHelper: {
    getPageVariantId: (pageId: string, language: string, variantId: string, scope?: string) =>
      mockGetPageVariantId(pageId, language, variantId, scope),
  },
  useSitecore: jest.fn(),
}));

jest.mock('@sitecore-content-sdk/events', () => ({
  pageView: (args: unknown) => mockPageView(args),
}));

import { useSitecore } from '@sitecore-content-sdk/nextjs';
import CdpPageView from '../../../components/content-sdk/CdpPageView';

describe('CdpPageView', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('handles a null layout context after a no-match personalization response', () => {
    (useSitecore as jest.Mock).mockReturnValue({
      page: {
        layout: {
          sitecore: {
            context: null,
            route: {
              itemId: 'route-item',
              itemLanguage: 'en',
              name: 'Home',
            },
          },
        },
        siteName: 'skate-park',
        mode: { isNormal: true },
      },
    });

    expect(() => render(<CdpPageView />)).not.toThrow();
    expect(mockGetPageVariantId).not.toHaveBeenCalled();
    expect(mockPageView).not.toHaveBeenCalled();
  });

  it('preserves event creation for a genuine variant match', () => {
    (useSitecore as jest.Mock).mockReturnValue({
      page: {
        layout: {
          sitecore: {
            context: { variantId: 'sydney-variant-id' },
            route: {
              itemId: 'route-item',
              itemLanguage: 'en',
              name: 'Home',
            },
          },
        },
        siteName: 'skate-park',
        mode: { isNormal: true },
      },
    });

    render(<CdpPageView />);

    expect(mockGetPageVariantId).toHaveBeenCalledWith(
      'route-item',
      'en',
      'sydney-variant-id',
      ''
    );
  });
});
