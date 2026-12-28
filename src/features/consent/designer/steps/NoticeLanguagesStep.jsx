import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../components/primitives/button.jsx';
import { StatusBadge } from '../../../../components/display/StatusBadge.jsx';
import { decodeDisplayText } from '../../../../lib/decodeDisplayText.js';
import { normalizePurposeKey } from '../../../../lib/purposeKey.js';
import { LanguagePicker } from '../../LanguagePicker.jsx';
import { translationState } from '../screenModel.js';
import { StepIntro, StepSection } from './StepSection.jsx';

// Shown on buttons that cannot be used while Translate is running.
export const WAIT_FOR_TRANSLATION = 'Wait for the translation to finish';

const TRANSLATION_BADGE = {
  approved: { status: 'done', label: 'Complete' },
  stale: { status: 'stale', label: 'Out of date' },
  draft: { status: 'missing', label: 'Missing' },
  none: { status: 'missing', label: 'Missing' }
};

function NoticeRows({ screen, noticeByPurpose }) {
  if (screen.purposes.length === 0) {
    return <p className="text-sm text-muted-foreground">Add purposes first: each one brings the notice published for it.</p>;
  }
  return (
    <ul className="m-0 border border-border p-0">
      {screen.purposes.map((purpose) => {
        const notice = noticeByPurpose[normalizePurposeKey(purpose.key)];
        const published = notice && notice.version > 0;
        return (
          <li key={purpose.key} data-notice-row={purpose.key} className="flex list-none flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-4 py-2.5 last:border-b-0">
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-foreground">{decodeDisplayText(purpose.title)}</span>
              <span className="font-mono text-xs text-muted-foreground">{purpose.key}</span>
            </span>
            {published ? (
              <>
                <span className="text-sm text-foreground">{decodeDisplayText(notice.title)}</span>
                <StatusBadge status="published" label={`Published · v${notice.version}`} />
              </>
            ) : (
              <>
                <StatusBadge status="missing" label={notice ? 'Notice not published' : 'No notice'} />
                <Link to="/notices" className="text-sm text-primary underline decoration-1 underline-offset-4 hover:decoration-2">Publish it in Notice design</Link>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Step 3: the notice bound to each purpose, the languages, and Translate. */
export function NoticeLanguagesStep({ designer }) {
  const {
    screen, noticeByPurpose, chosenLanguages, otherLanguages, editScreen, runTranslation,
    busy, saving, translating
  } = designer;
  const englishOnly = !['hi', 'bn'].some((code) => screen.languages?.[code]);
  const translateBlocked = busy || saving || translating || chosenLanguages.length < 2;

  return (
    <div className="flex flex-col gap-8">
      <StepIntro title="Notice & languages">
        Every purpose links to the notice published for it, so people can read it from the screen (S.5(1)). The link is made for you.
      </StepIntro>

      <StepSection title="Notices" term="notice" description="Bound automatically: the published notice of each purpose.">
        <NoticeRows screen={screen} noticeByPurpose={noticeByPurpose} />
      </StepSection>

      <StepSection title="Languages" term="languages"
        description="Every language you offer must be translated before the screen can be published. Translation is automatic.">
        <div className="flex flex-wrap items-center gap-2">
          <LanguagePicker selected={screen.languages} onChange={(languages) => editScreen({ languages })} />
          <Button type="button" disabled={translateBlocked}
            title={translating ? WAIT_FOR_TRANSLATION : (chosenLanguages.length < 2 ? 'Tick a second language to translate' : '')}
            onClick={() => runTranslation()}>
            Translate
          </Button>
        </div>
        {chosenLanguages.length < 2 && (
          <p className="text-sm text-muted-foreground">English only. Tick another language above to translate the screen into it.</p>
        )}
        {otherLanguages.length > 0 && (
          <ul className="m-0 flex flex-wrap gap-x-4 gap-y-2 p-0" aria-label="Translation status">
            {otherLanguages.map((language) => {
              const badge = TRANSLATION_BADGE[translationState(screen, language.code)] || TRANSLATION_BADGE.none;
              return (
                <li key={language.code} data-language-status={language.code} className="flex list-none items-center gap-2 text-sm">
                  <span lang={language.code}>{language.native}</span>
                  <StatusBadge status={badge.status} label={badge.label} />
                </li>
              );
            })}
          </ul>
        )}
        {englishOnly && (
          <p className="text-sm text-muted-foreground">
            Recommended, not required to publish: add हिन्दी / বাংলা so principals can read the screen in their own language (S.5(3)).
          </p>
        )}
      </StepSection>
    </div>
  );
}
