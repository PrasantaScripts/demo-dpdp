import React from 'react';
import { useSelector } from 'react-redux';
import { usePageMeta } from '@/hooks/usePageMeta.js';
import { useCurrentApp } from '@/hooks/useCurrentApp.js';
import { ScreenLayout, PageHeader, PageBody } from '@/components/layout/PageHeader.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { Skeleton } from '@/components/primitives/skeleton.jsx';
import { hasPermission } from '@/lib/permissions.js';
import { loadFailedTitle } from '@/lib/errorCopy.js';
import { DOCUMENT_KINDS } from '@/lib/policies.js';
import { NoticeDesignTabs } from '../NoticeDesignTabs.jsx';
import { DocumentCard } from './DocumentCard.jsx';
import { LegitimateUsesCard } from './LegitimateUsesCard.jsx';
import { usePoliciesData } from './usePoliciesData.js';

// Notice design → Policies & legal (/notices/policies, 2026-12-22;
// docs/spec-deviations.md P-1..P-6): the application's privacy policy, terms
// and cookie policy, each opt-in, and its uses without consent. Published
// documents show under "More information" on its consent screens.

const CRUMB = 'Policy documents · uses without consent · S.5 · S.7';

export function PoliciesPage() {
  usePageMeta({ title: 'Notice design', crumb: CRUMB });
  const [currentApp] = useCurrentApp();
  const applicationId = useSelector((state) => state.session.currentAppId);
  const me = useSelector((state) => state.auth?.user);
  // The same permissions as notices: content_edit writes, final_approval publishes.
  const canEdit = hasPermission(me, 'content_edit');
  const canPublish = hasPermission(me, 'final_approval');
  const data = usePoliciesData(applicationId);

  let body;
  if (!applicationId) {
    body = <EmptyState title="No application selected" description="Policy documents belong to an application. Choose one at the top of the page." />;
  } else if (data.status === 'error') {
    body = (
      <EmptyState variant="error" title={loadFailedTitle('the policy documents')}
        description="Check your connection and try again." action={{ label: 'Retry', onClick: () => data.reload() }} />
    );
  } else if (data.status === 'loading' && !data.documents.privacy) {
    body = (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading the policy documents">
        {[0, 1, 2].map((index) => <Skeleton key={index} className="h-40 w-full" />)}
      </div>
    );
  } else {
    body = (
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-4">
        {DOCUMENT_KINDS.map((kind) => data.documents[kind] && (
          <DocumentCard key={kind} document={data.documents[kind]} applicationId={applicationId}
            canEdit={canEdit} canPublish={canPublish} screenLanguages={data.screenLanguages} onChange={data.replaceDocument} />
        ))}
        {data.documents.legitimate_uses && (
          <LegitimateUsesCard document={data.documents.legitimate_uses} purposes={data.purposes} applicationId={applicationId}
            canEdit={canEdit} canPublish={canPublish} onChange={data.replaceDocument} onPurposeChange={data.replacePurpose} />
        )}
      </div>
    );
  }

  return (
    <ScreenLayout>
      <PageHeader>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <NoticeDesignTabs />
          <p className="max-w-[720px] text-sm text-muted-foreground">
            {`What ${currentApp?.name || 'this application'}'s consent screens link to under “More information”. Each document is opt-in: link to your own page, or write it here.`}
          </p>
        </div>
      </PageHeader>
      <PageBody scroll className="p-4 md:p-6">
        {body}
      </PageBody>
    </ScreenLayout>
  );
}
