import React, { lazy } from 'react';
import { createHashRouter, Navigate } from 'react-router-dom';
import { LoginPage } from '../features/auth/LoginPage.jsx';
import { RequireAuth } from './RequireAuth.jsx';
import { SetupGate } from './SetupGate.jsx';
import { RegisterPage } from '../features/setup/RegisterPage.jsx';
import { AppShell } from '../components/layout/AppShell.jsx';
import { FeatureGate } from '../components/flows/FeatureGate.jsx';

// Every screen is its own chunk, loaded when first opened (docs/BUILD_REPORT.md).
// AppShell shows a quiet placeholder while a chunk loads.
const MonitorPage = lazy(() => import('../features/monitor/MonitorPage.jsx').then((module) => ({ default: module.MonitorPage })));
const DsarPage = lazy(() => import('../features/dsar/DsarPage.jsx').then((module) => ({ default: module.DsarPage })));
const ConsentManagerPage = lazy(() => import('../features/consent/ConsentManagerPage.jsx').then((module) => ({ default: module.ConsentManagerPage })));
const ScreensPage = lazy(() => import('../features/screens/ScreensPage.jsx').then((module) => ({ default: module.ScreensPage })));
const NoticesPage = lazy(() => import('../features/notices/NoticesPage.jsx').then((module) => ({ default: module.NoticesPage })));
const PoliciesPage = lazy(() => import('../features/notices/policies/PoliciesPage.jsx').then((module) => ({ default: module.PoliciesPage })));
const VaultPage = lazy(() => import('../features/vault/VaultPage.jsx').then((module) => ({ default: module.VaultPage })));
const VendorsPage = lazy(() => import('../features/vendors/VendorsPage.jsx').then((module) => ({ default: module.VendorsPage })));
const RopaPage = lazy(() => import('../features/ropa/RopaPage.jsx').then((module) => ({ default: module.RopaPage })));
const ClausesPage = lazy(() => import('../features/clauses/ClausesPage.jsx').then((module) => ({ default: module.ClausesPage })));
const RcaPage = lazy(() => import('../features/rca/RcaPage.jsx').then((module) => ({ default: module.RcaPage })));
const SettingsPage = lazy(() => import('../features/settings/SettingsPage.jsx').then((module) => ({ default: module.SettingsPage })));
const SettingsIndex = lazy(() => import('../features/settings/SettingsPage.jsx').then((module) => ({ default: module.SettingsIndex })));
const OrganizationTab = lazy(() => import('../features/settings/OrganizationTab.jsx').then((module) => ({ default: module.OrganizationTab })));
const ApplicationsTab = lazy(() => import('../features/settings/ApplicationsTab.jsx').then((module) => ({ default: module.ApplicationsTab })));
const UsersTab = lazy(() => import('../features/settings/UsersTab.jsx').then((module) => ({ default: module.UsersTab })));
const ApiKeysTab = lazy(() => import('../features/settings/ApiKeysTab.jsx').then((module) => ({ default: module.ApiKeysTab })));
const WebhooksTab = lazy(() => import('../features/settings/WebhooksTab.jsx').then((module) => ({ default: module.WebhooksTab })));
const AuditTab = lazy(() => import('../features/settings/AuditTab.jsx').then((module) => ({ default: module.AuditTab })));
const AiUsageTab = lazy(() => import('../features/settings/AiUsageTab.jsx').then((module) => ({ default: module.AiUsageTab })));
const RetentionTab = lazy(() => import('../features/settings/RetentionTab.jsx').then((module) => ({ default: module.RetentionTab })));
const AnalysisRunsTab = lazy(() => import('../features/settings/AnalysisRunsTab.jsx').then((module) => ({ default: module.AnalysisRunsTab })));
const SdkGuideTab = lazy(() => import('../features/settings/SdkGuideTab.jsx').then((module) => ({ default: module.SdkGuideTab })));
const ProfilePage = lazy(() => import('../features/profile/ProfilePage.jsx').then((module) => ({ default: module.ProfilePage })));
const AppearanceTab = lazy(() => import('../features/settings/AppearanceTab.jsx').then((module) => ({ default: module.AppearanceTab })));
const AboutTab = lazy(() => import('../features/settings/AboutTab.jsx').then((module) => ({ default: module.AboutTab })));
// The Help centre (docs/SCREEN_SPECS.md §14): its frame and each page are their own chunks.
const HelpCentre = lazy(() => import('../features/help/HelpCentre.jsx').then((module) => ({ default: module.HelpCentre })));
const HelpIndexPage = lazy(() => import('../features/help/HelpIndexPage.jsx').then((module) => ({ default: module.HelpIndexPage })));
const GettingStartedPage = lazy(() => import('../features/help/GettingStartedPage.jsx').then((module) => ({ default: module.GettingStartedPage })));
const GuidePage = lazy(() => import('../features/help/GuidePage.jsx').then((module) => ({ default: module.GuidePage })));
const GlossaryPage = lazy(() => import('../features/help/GlossaryPage.jsx').then((module) => ({ default: module.GlossaryPage })));
const ShortcutsPage = lazy(() => import('../features/help/ShortcutsPage.jsx').then((module) => ({ default: module.ShortcutsPage })));
const WhatsNewPage = lazy(() => import('../features/help/WhatsNewPage.jsx').then((module) => ({ default: module.WhatsNewPage })));
const HelpAboutPage = lazy(() => import('../features/help/HelpAboutPage.jsx').then((module) => ({ default: module.HelpAboutPage })));

// SetupGate wraps everything: until the organization is registered, every
// page shows the first-run setup page (/register); after that, /register
// goes to the sign-in page (2026-11-12).
// Demo build: hash routes (#/monitor), so a static host never answers a
// refreshed page with a 404.
export const router = createHashRouter([{
  element: <SetupGate />,
  children: [
  { path: '/register', element: <RegisterPage /> },
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/', element: <Navigate to="/monitor" replace /> },
          { path: '/monitor', element: <FeatureGate module="monitor"><MonitorPage /></FeatureGate> },
          { path: '/dsar', element: <FeatureGate module="dsar"><DsarPage /></FeatureGate> },
          { path: '/consent', element: <FeatureGate module="consent"><ConsentManagerPage /></FeatureGate> },
          { path: '/screens', element: <FeatureGate module="consent"><ScreensPage /></FeatureGate> },
          { path: '/notices', element: <FeatureGate module="notices"><NoticesPage /></FeatureGate> },
          { path: '/notices/policies', element: <FeatureGate module="notices"><PoliciesPage /></FeatureGate> },
          { path: '/vault', element: <FeatureGate module="vault"><VaultPage /></FeatureGate> },
          { path: '/vendors', element: <FeatureGate module="vendors"><VendorsPage /></FeatureGate> },
          { path: '/ropa', element: <FeatureGate module="ropa"><RopaPage /></FeatureGate> },
          { path: '/clauses', element: <FeatureGate module="clauses"><ClausesPage /></FeatureGate> },
          { path: '/rca', element: <FeatureGate module="rca"><RcaPage /></FeatureGate> },
          {
            path: '/help',
            element: <HelpCentre />,
            children: [
              { index: true, element: <HelpIndexPage /> },
              { path: 'getting-started', element: <GettingStartedPage /> },
              { path: 'guides/:guideId', element: <GuidePage /> },
              { path: 'glossary', element: <GlossaryPage /> },
              { path: 'shortcuts', element: <ShortcutsPage /> },
              { path: 'whats-new', element: <WhatsNewPage /> },
              { path: 'about', element: <HelpAboutPage /> }
            ]
          },
          // My profile (opened from the user menu in the header) and Settings
          // share the settings frame; their paths are unchanged.
          {
            element: <SettingsPage />,
            children: [
              { path: '/profile', element: <ProfilePage /> },
              {
                path: '/settings',
                children: [
                  { index: true, element: <SettingsIndex /> },
                  { path: 'analysis-runs', element: <AnalysisRunsTab /> },
                  { path: 'organization', element: <OrganizationTab /> },
                  { path: 'applications', element: <ApplicationsTab /> },
                  { path: 'users', element: <UsersTab /> },
                  { path: 'api-keys', element: <ApiKeysTab /> },
                  { path: 'webhooks', element: <WebhooksTab /> },
                  { path: 'audit', element: <AuditTab /> },
                  { path: 'ai-usage', element: <AiUsageTab /> },
                  { path: 'retention', element: <RetentionTab /> },
                  { path: 'sdk-guide', element: <SdkGuideTab /> },
                  { path: 'appearance', element: <AppearanceTab /> },
                  { path: 'about', element: <AboutTab /> }
                ]
              }
            ]
          }
        ]
      }
    ]
  },
  { path: '*', element: <Navigate to="/" replace /> }
  ]
}]);
