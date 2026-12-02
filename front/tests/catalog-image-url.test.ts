import { describe, expect, it } from 'vitest';

import { getImagePath } from '../src/features/dashboard/components/CatalogCard';

describe('getImagePath', () => {
  it('returns the absolute HTTPS URL for Cloudinary images', () => {
    const url = 'https://res.cloudinary.com/example-cloud/image/upload/v123/webyugi/cards/card.png';
    expect(getImagePath(url)).toBe(url);
  });

  it('keeps supporting legacy backend upload paths', () => {
    expect(getImagePath('/uploads/cartas/card.png')).toBe('/uploads/cartas/card.png');
    expect(getImagePath('https://api.example.com/uploads/cartas/card.png?cache=1')).toBe(
      '/uploads/cartas/card.png?cache=1',
    );
  });

  it('rejects non-HTTPS and unrelated external image URLs', () => {
    expect(getImagePath('http://res.cloudinary.com/example/image/upload/card.png')).toBeNull();
    expect(getImagePath('https://example.com/card.png')).toBeNull();
  });
});
