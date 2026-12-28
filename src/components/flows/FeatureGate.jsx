import React from 'react';
import { Lock } from 'lucide-react';
import { MODULES } from '@/config/modules.js';
import { isModuleEnabled } from '@/config/deploymentConfig.js';
import { LockedState } from './LockedState.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/primitives/tooltip.jsx';

const LOCKED_HINT = 'Not enabled for your organization. Contact Humaineeti for access.';

/**
 * Renders `children` when the module is enabled for this deployment.
 * - Page mode (default): otherwise the module's LockedState, at the same URL.
 * - Inline mode: wraps one control; when locked it is disabled, shows a lock
 *   and explains why in a tooltip.
 * Only for module availability. Permission errors come from the server and
 * are shown as errors.
 */
export function FeatureGate({ module: moduleId, inline = false, children }) {
  if (isModuleEnabled(moduleId)) return children;
  const module = MODULES.find((candidate) => candidate.id === moduleId);
  if (!inline) return <LockedState module={module} />;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex items-center gap-1 text-muted-foreground" aria-disabled="true" tabIndex={0}>
          <Lock className="size-3.5" aria-hidden="true" />
          <span className="pointer-events-none opacity-[0.38]">{children}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent>{LOCKED_HINT}</TooltipContent>
    </Tooltip>
  );
}
