// The shadcn Card primitive, adapted to the square, flat system
// (docs/DESIGN.md §2.4, §3, §5).
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { Card, CardHeader, CardTitle, CardContent } from '../../../src/components/primitives/card.jsx';

afterEach(cleanup);

describe('Card', () => {
  it('is square, flat and uses the card tokens', () => {
    const { container } = render(
      <Card>
        <CardHeader><CardTitle>Open requests</CardTitle></CardHeader>
        <CardContent>Body</CardContent>
      </Card>
    );
    const card = container.firstElementChild;
    expect(card.className).toContain('bg-card');
    expect(card.className).toContain('border-border');
    expect(card.className).not.toMatch(/rounded|shadow/);
    expect(screen.getByText('Open requests').className).toContain('text-lg');
  });
});
