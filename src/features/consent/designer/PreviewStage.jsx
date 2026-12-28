import React from 'react';
import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { HostPageMock } from './HostPageMock.jsx';

// The stage keeps its own colours whatever the app theme (TC-THEME-04): it
// re-declares the tokens of src/styles/tokens.css, light or dark as the host
// page being imitated, so the classes inside resolve to those values.
const HOST_TOKENS = {
  light: {
    '--background': '0.985 0.002 85',
    '--foreground': '0.22 0.012 60',
    '--card': '1 0 0',
    '--muted': '0.965 0.004 80',
    '--muted-foreground': '0.50 0.012 60',
    '--border': '0.905 0.006 75',
    '--border-alpha': '1',
    '--input': '0.655 0.006 75',
    '--input-alpha': '1',
    colorScheme: 'light'
  },
  dark: {
    '--background': '0.165 0.006 60',
    '--foreground': '0.93 0.006 80',
    '--card': '0.195 0.006 60',
    '--muted': '0.235 0.007 60',
    '--muted-foreground': '0.70 0.010 70',
    '--border': '1 0 0',
    '--border-alpha': '0.1',
    '--input': '1 0 0',
    '--input-alpha': '0.34',
    colorScheme: 'dark'
  }
};

function BrowserBar({ appName }) {
  return (
    <div aria-hidden="true" className="flex h-8 shrink-0 items-center gap-2 border-b border-border bg-card px-3">
      <span className="flex gap-1"><span className="size-2 bg-border" /><span className="size-2 bg-border" /><span className="size-2 bg-border" /></span>
      <span className="mx-auto flex h-5 min-w-0 max-w-[70%] flex-1 items-center justify-center gap-1 bg-muted px-2 text-xs text-muted-foreground">
        <Lock className="size-3 shrink-0" />
        <span className="truncate">{appName || 'your app'}</span>
      </span>
    </div>
  );
}

function PhoneBar() {
  return (
    <div aria-hidden="true" className="flex h-7 shrink-0 items-center justify-between bg-card px-4 text-xs font-medium tabular-nums text-foreground">
      <span>9:41</span>
      <span className="flex items-end gap-0.5"><span className="h-1.5 w-1 bg-foreground" /><span className="h-2 w-1 bg-foreground" /><span className="h-2.5 w-1 bg-foreground" /><span className="ml-1 h-2.5 w-4 border border-foreground" /></span>
    </div>
  );
}

/**
 * The preview stage: a desktop window or a phone, the host page inside it,
 * and the widget over it (a centred screen or a dock) or inside its form
 * (an embedded form). The SDK draws its overlay `position: absolute`
 * (PREVIEW_CSS), so it covers this stage and nothing else.
 *
 * @param {'desktop'|'mobile'} device
 * @param {'light'|'dark'} hostTheme
 * @param {'center'|'bottom'|'inline'} placement
 * @param {'pane'|'large'} size
 * @param {React.ReactNode} widget  the SdkPreview
 */
export function PreviewStage({ device, hostTheme, placement, appName, widget, size = 'pane' }) {
  const isPhone = device === 'mobile';
  const wide = size === 'large' && !isPhone;
  const height = isPhone || size === 'large' ? 640 : 560;
  return (
    <div data-device-frame={device} data-host-theme={hostTheme} style={HOST_TOKENS[hostTheme]}
      className={cn('mx-auto flex flex-col bg-background text-foreground',
        isPhone ? 'w-[360px] max-w-full border-[6px] border-foreground' : 'w-full border border-border')}>
      {isPhone ? <PhoneBar /> : <BrowserBar appName={appName} />}
      <div className="relative isolate overflow-hidden" style={{ height }}>
        <div className="h-full overflow-y-auto" data-scroll-region="preview-host">
          <HostPageMock appName={appName} layout={placement === 'inline' ? 'form' : 'page'} wide={wide}
            slot={placement === 'inline' ? widget : null} />
        </div>
        {/* A layer the size of the stage: the widget's overlay or dock is
            positioned against it, and the preview box fills it. */}
        {placement !== 'inline' && <div className="absolute inset-0 [&>[data-sdk-preview]]:h-full">{widget}</div>}
      </div>
    </div>
  );
}
