import React from 'react';
import { TooltipProvider } from '@/components/primitives/tooltip.jsx';
import { ThemeMenu } from '@/components/layout/Header.jsx';
import { buildLabel } from '@/config/buildInfo.js';
import { getDeploymentConfig } from '@/config/deploymentConfig.js';
import { SIGN_IN_COPY } from '@/content/login.js';
import { cn } from '@/lib/utils.js';

// The frame shared by the pages people see before the app: sign-in, first-run
// setup and "Set your own password" (docs/DESIGN.md §9.1). Only static,
// bundled product information and deployment config appear here; nothing
// comes from the API.

/** The product mark: a square with the section sign, the clause signature of the product. */
export function ProductMark() {
  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="grid size-7 shrink-0 place-items-center bg-foreground font-mono text-base font-medium text-background"
      >
        §
      </span>
      <span className="text-sm font-semibold text-foreground">{SIGN_IN_COPY.productName}</span>
    </div>
  );
}

/** Version and build, where it runs, and the deployment's privacy and terms links. */
export function AuthFooter({ className }) {
  const { privacyUrl, termsUrl } = getDeploymentConfig();
  const linkClass = 'underline-offset-4 hover:text-foreground hover:underline';
  // Two short lines rather than one that wraps at a random separator.
  return (
    <footer className={cn('grid gap-1 text-xs text-muted-foreground', className)}>
      <span className="font-mono">{buildLabel()}</span>
      <span className="flex flex-wrap items-center gap-x-2">
        <span>{SIGN_IN_COPY.selfHosted}</span>
        {privacyUrl && <><span aria-hidden="true">·</span><a href={privacyUrl} className={linkClass}>Privacy</a></>}
        {termsUrl && <><span aria-hidden="true">·</span><a href={termsUrl} className={linkClass}>Terms</a></>}
      </span>
    </footer>
  );
}

/** The light / dark / system menu, pinned to the top right of its panel. */
export function AuthThemeToggle() {
  return (
    <div className="absolute right-4 top-4 z-10">
      <ThemeMenu />
    </div>
  );
}

/**
 * The single-panel version of the frame, for first-run setup and "Set your
 * own password": the same mark, type and footer as the sign-in panel,
 * centred on the page. `width` is the panel's max width class.
 * `themeToggle`: false on "Set your own password", which RequireAuth renders
 * in place of the app; the theme is changed from the app once it opens.
 */
export function AuthPage({ width = 'max-w-[400px]', themeToggle = true, children }) {
  return (
    <TooltipProvider>
      <div className="relative flex min-h-dvh flex-col bg-background text-foreground">
        {themeToggle && <AuthThemeToggle />}
        <div className="flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
          <div className={cn('w-full', width)}>
            <ProductMark />
            {children}
          </div>
        </div>
        <AuthFooter className="justify-items-center px-4 pb-6 sm:px-6" />
      </div>
    </TooltipProvider>
  );
}
