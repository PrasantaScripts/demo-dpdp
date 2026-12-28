import React from 'react';
import { CircleHelp } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/primitives/tooltip.jsx';

// Plain-language meanings of the DPDP and product terms the designer uses
// (docs/REDESIGN_NOTES.md §8.4), shown behind a small "?" next to the term.
export const TERMS = {
  widget: 'How the consent request appears in your app: a banner on the first visit, and a preference centre where people manage what they agreed to — opened by the launcher in the corner of every page.',
  purpose: 'One reason you use personal data, such as "KYC verification". Each purpose gets its own toggle, so people can agree to some and not others (S.6(1)).',
  dataItem: 'A piece of personal data the purpose uses, such as an Aadhaar number. The screen must name every item it asks for (S.5(1)(i)).',
  notice: 'The plain-language notice that explains a purpose (S.5(1)). Each purpose must have a published notice before the screen can go live.',
  grievance: 'The Grievance Officer (or DPO) people can complain to. The screen shows their contact (S.6(3)); it comes from Settings → Organization.',
  dpbi: 'The Data Protection Board of India, where people can complain if their grievance is not resolved.',
  languages: 'English plus any of the 22 languages of the Eighth Schedule. People should be able to read the screen in their own language (S.5(3)).',
  approval: 'A second person checks the screen before it goes live: an App Admin or Support Agent asks, a DPO or Organization Admin approves. A DPO or Organization Admin can approve and publish their own change.',
  displayId: 'The screen ID (SCR-…) your app passes to the consent SDK: showScreen({ displayId }).',
  checks: 'The DPDP checks every screen must pass before it can be sent for approval or published. The server runs the same checks.'
};

/**
 * A "?" button after a term; hovering or focusing it shows what the term means.
 * @param {{ term: keyof typeof TERMS, label: string }} props  label names the term for screen readers
 */
export function TermHint({ term, label }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label={`What is ${label}?`}
          className="inline-flex size-5 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground">
          <CircleHelp className="size-3.5" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-[300px]">{TERMS[term]}</TooltipContent>
    </Tooltip>
  );
}
