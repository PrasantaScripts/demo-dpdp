import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { PageBody, PageHeader, ScreenLayout } from '@/components/layout/PageHeader.jsx';

afterEach(cleanup);

describe('PageHeader', () => {
  it('renders the left-hand tools and the actions, without repeating the page title', () => {
    render(
      <PageHeader actions={<button type="button">New request</button>}>
        <button type="button">All requests</button>
      </PageHeader>
    );
    expect(screen.getByRole('button', { name: 'New request' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'All requests' })).toBeTruthy();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('is sticky by default and can opt out', () => {
    const { container, rerender } = render(<PageHeader actions={<span>Action</span>} />);
    const header = container.querySelector('[data-slot="page-header"]');
    expect(header.className).toContain('sticky');
    expect(header.className).toContain('flex-wrap');

    rerender(<PageHeader sticky={false} actions={<span>Action</span>} />);
    expect(container.querySelector('[data-slot="page-header"]').className).not.toContain('sticky');
  });

  it('ScreenLayout fills its parent and PageBody takes the remaining height', () => {
    const { container } = render(
      <ScreenLayout data-testid="screen">
        <PageHeader />
        <PageBody scroll>content</PageBody>
      </ScreenLayout>
    );
    const screenRoot = screen.getByTestId('screen');
    expect(screenRoot.className).toContain('h-full');
    expect(screenRoot.className).toContain('min-h-0');
    const body = container.querySelector('[data-slot="page-body"]');
    expect(body.className).toContain('flex-1');
    expect(body.className).toContain('min-h-0');
    expect(body.className).toContain('overflow-y-auto');
  });
});
