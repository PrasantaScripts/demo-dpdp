import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ChevronDown, Lock, PanelLeftClose, PanelLeftOpen, Settings } from 'lucide-react';
import { MODULES, MODULE_GROUPS, moduleForPath } from '@/config/modules.js';
import { getDeploymentConfig, isModuleEnabled } from '@/config/deploymentConfig.js';
import { useRailCounts } from '@/hooks/useRailCounts.js';
import { useGraphMeta } from '@/hooks/useGraphMeta.js';
import { graphLine } from '@/lib/graphLine.js';
import { formatExact, formatRelative } from '@/lib/relativeTime.js';
import { ScrollArea } from '@/components/primitives/scroll-area.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/primitives/tooltip.jsx';
import { HelpMenu } from '@/components/flows/HelpMenu.jsx';
import { ApplicationSwitcher } from './ApplicationSwitcher.jsx';
import { cn } from '@/lib/utils.js';

const GROUPS_STORAGE_KEY = 'dpdp.nav.closedGroups';

function readClosedGroups() {
  try { return JSON.parse(window.localStorage.getItem(GROUPS_STORAGE_KEY) || '[]'); } catch { return []; }
}

/** One nav row: icon, label, count badge or lock. Tooltip with the label when collapsed. */
function NavItem({ to, label, icon: Icon, count, urgent, locked, collapsed }) {
  // A module's own sub-pages (/screens belongs to Consent manager) keep it selected.
  const { pathname } = useLocation();
  const ownsCurrentPage = moduleForPath(pathname)?.path === to;
  const link = (
    <NavLink
      to={to}
      className={({ isActive }) => cn(
        'state-layer flex h-8 items-center gap-2.5 px-2 text-sm text-sidebar-foreground',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        (isActive || ownsCurrentPage) && 'bg-sidebar-accent font-medium text-foreground',
        locked && 'text-muted-foreground'
      )}
      data-locked={locked ? 'true' : undefined}
      aria-label={collapsed ? (locked ? `${label} (not enabled)` : label) : undefined}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {!collapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
      {!collapsed && locked && <Lock className="size-3.5 shrink-0" aria-label="Not enabled" />}
      {!collapsed && !locked && count > 0 && (
        <span
          className={cn(
            'inline-flex h-5 min-w-5 items-center justify-center px-1 text-xs tabular-nums',
            urgent ? 'bg-critical text-critical-on-solid' : 'bg-muted text-muted-foreground'
          )}
          aria-label={`${count} open`}
        >
          {count}
        </span>
      )}
    </NavLink>
  );
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{locked ? `${label} · not enabled` : label}</TooltipContent>
    </Tooltip>
  );
}

/** "Lineage graph · synced 3 days ago" with the run details in a tooltip. */
function GraphStatus({ collapsed }) {
  const graph = useGraphMeta();
  if (collapsed) return null;
  const synced = graph?.run_id && graph.scanned_on;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <p className="truncate px-2 text-xs text-muted-foreground" tabIndex={0}>
          {synced ? (
            <>
              <span data-shape="round" className="mr-1.5 inline-block size-1.5 rounded-full bg-success align-middle" aria-hidden="true" />
              Lineage graph · synced {formatRelative(graph.scanned_on)}
            </>
          ) : 'No analysis run yet'}
        </p>
      </TooltipTrigger>
      <TooltipContent side="right">
        {synced ? `${graphLine(graph)} (${formatExact(graph.scanned_on)})` : 'Push an analysis run to build the lineage graph.'}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * `inSheet`: shown in the narrow-screen navigation sheet, whose own close
 * button sits where the collapse toggle would be.
 */
export function Sidebar({ collapsed, onToggleCollapsed, inSheet = false }) {
  const counts = useRailCounts();
  const organization = useSelector((state) => state.auth.organization);
  const [closedGroups, setClosedGroups] = useState(readClosedGroups);
  const config = getDeploymentConfig();
  const organisationName = organization?.name || config.organisationName;

  function toggleGroup(groupId) {
    setClosedGroups((current) => {
      const next = current.includes(groupId) ? current.filter((id) => id !== groupId) : [...current, groupId];
      try { window.localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(next)); } catch { /* not remembered */ }
      return next;
    });
  }

  return (
    <nav
      aria-label="Main"
      // In the sheet, the sheet's own edge is the border (no two touching borders).
      className={cn('flex h-full min-h-0 flex-col border-sidebar-border bg-sidebar', !inSheet && 'border-r')}
    >
      <div
        className={cn(
          'flex shrink-0 items-center gap-1 border-b border-sidebar-border px-2',
          // Collapsed, the app tile and the toggle stack, so the row grows to hold both.
          collapsed ? 'flex-col justify-center py-1.5' : 'h-12',
          inSheet && 'pr-14'
        )}
      >
        <div className="min-w-0 flex-1"><ApplicationSwitcher collapsed={collapsed} /></div>
        {!inSheet && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleCollapsed}
                className="state-layer grid size-8 shrink-0 place-items-center text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-expanded={!collapsed}
              >
                {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">{collapsed ? 'Expand sidebar' : 'Collapse sidebar'}</TooltipContent>
          </Tooltip>
        )}
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="grid gap-3 px-2 py-3">
          {MODULE_GROUPS.map((group) => {
            const groupModules = MODULES.filter((module) => module.group === group.id);
            const isClosed = !collapsed && closedGroups.includes(group.id);
            return (
              <div key={group.id} className="grid gap-0.5">
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex h-6 items-center gap-1 px-2 text-left text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-expanded={!isClosed}
                  >
                    {group.label}
                    <ChevronDown className={cn('size-3 transition-transform duration-150', isClosed && '-rotate-90')} aria-hidden="true" />
                  </button>
                )}
                {!isClosed && groupModules.map((module) => (
                  <NavItem
                    key={module.id}
                    to={module.path}
                    label={module.label}
                    icon={module.icon}
                    count={module.countKey ? counts[module.countKey] : 0}
                    urgent={false}
                    locked={!isModuleEnabled(module.id)}
                    collapsed={collapsed}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </ScrollArea>

      <div className="grid shrink-0 gap-1 border-t border-sidebar-border px-2 py-2">
        <NavItem to="/settings" label="Settings" icon={Settings} collapsed={collapsed} />
        <HelpMenu collapsed={collapsed} />
        <GraphStatus collapsed={collapsed} />
        {!collapsed && organisationName && (
          <p className="flex items-center gap-2 truncate px-2 pt-1 text-xs text-muted-foreground" title={organisationName}>
            {config.organisationLogo && <img src={config.organisationLogo} alt="" className="size-4 object-contain" />}
            {organisationName}
          </p>
        )}
        {!collapsed && <p className="truncate px-2 text-xs text-muted-foreground">Demo · sample data</p>}
      </div>
    </nav>
  );
}
