import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { UserRound, Users } from 'lucide-react';
import { SettingsLayout, SettingsSection } from '@/components/layout/SettingsLayout.jsx';

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

/** Pretends the window is a phone (below 768px). */
function setPhoneScreen() {
  window.matchMedia = (query) => ({
    matches: query === '(max-width: 767px)' || query === '(max-width: 1023px)',
    media: query,
    addEventListener() {},
    removeEventListener() {}
  });
}

const SECTIONS = [
  { path: '/settings/profile', label: 'Profile', group: 'Account', description: 'Your name and password', icon: UserRound },
  { path: '/settings/appearance', label: 'Appearance', group: 'Account', description: 'Theme and motion' },
  { path: '/settings/users', label: 'Users', group: 'Organization', description: 'Invite and manage people', icon: Users },
  { path: '/settings/ai-usage', label: 'AI usage', group: 'Organization', description: 'Model spend this month' }
];

function renderSettings(path = '/settings/users') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SettingsLayout sections={SECTIONS} searchPlaceholder="Search settings">
        <SettingsSection title="Members" description="People who can sign in to this organization.">
          <p>Member table</p>
        </SettingsSection>
      </SettingsLayout>
    </MemoryRouter>
  );
}

describe('SettingsLayout', () => {
  it('lists sections under their group labels and marks the current route', () => {
    renderSettings('/settings/users');
    const nav = screen.getByRole('navigation', { name: 'Settings' });
    expect(within(nav).getByRole('group', { name: 'Account' })).toBeTruthy();
    const organization = within(nav).getByRole('group', { name: 'Organization' });

    const usersLink = within(organization).getByRole('link', { name: 'Users' });
    expect(usersLink.getAttribute('aria-current')).toBe('page');
    expect(usersLink.className).toContain('state-layer');
    expect(within(nav).getByRole('link', { name: 'Profile' }).getAttribute('aria-current')).toBeNull();
  });

  it('search filters sections by label or description, and hides empty groups', async () => {
    renderSettings();
    const nav = screen.getByRole('navigation', { name: 'Settings' });
    const search = within(nav).getByRole('searchbox', { name: 'Search settings' });

    await userEvent.type(search, 'invite');
    expect(within(nav).getByRole('link', { name: 'Users' })).toBeTruthy();
    expect(within(nav).queryByRole('link', { name: 'Profile' })).toBeNull();
    expect(within(nav).queryByRole('group', { name: 'Account' })).toBeNull();

    await userEvent.clear(search);
    await userEvent.type(search, 'THEME');
    expect(within(nav).getByRole('link', { name: 'Appearance' })).toBeTruthy();
    expect(within(nav).queryByRole('link', { name: 'Users' })).toBeNull();
  });

  it('shows "No settings match" when nothing matches', async () => {
    renderSettings();
    const nav = screen.getByRole('navigation', { name: 'Settings' });
    await userEvent.type(within(nav).getByRole('searchbox'), 'zzz');
    expect(within(nav).getByText('No settings match')).toBeTruthy();
    expect(within(nav).queryAllByRole('link')).toHaveLength(0);
  });

  it('renders the content in its own scroll region with SettingsSection headings', () => {
    const { container } = renderSettings();
    const content = container.querySelector('[data-scroll-region="settings-content"]');
    expect(content.className).toContain('overflow-y-auto');
    expect(content.className).toContain('min-h-0');
    const section = within(content).getByRole('region', { name: 'Members' });
    expect(within(section).getByText('People who can sign in to this organization.')).toBeTruthy();
    expect(within(section).getByText('Member table')).toBeTruthy();
  });

  it('on a phone folds the sub-navigation behind a button naming the open section', async () => {
    setPhoneScreen();
    renderSettings('/settings/users');
    const toggle = screen.getByRole('button', { name: 'Settings Users' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    const nav = screen.getByRole('navigation', { hidden: true, name: 'Settings' });
    expect(nav.className).toContain('hidden');
    expect(toggle.getAttribute('aria-controls')).toBe(nav.id);

    await userEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(nav.className).not.toContain('hidden');

    // Following a link folds it again.
    await userEvent.click(within(nav).getByRole('link', { name: 'Profile' }));
    expect(screen.getByRole('button', { name: 'Settings Profile' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('at desktop width shows the sub-navigation column with no fold button', () => {
    renderSettings('/settings/users');
    expect(screen.queryByRole('button', { name: /^Settings / })).toBeNull();
    expect(screen.getByRole('navigation', { name: 'Settings' }).className).toContain('w-60');
  });
});
