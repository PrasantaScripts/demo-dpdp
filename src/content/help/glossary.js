// The DPDP glossary in the Help centre (docs/SCREEN_SPECS.md §14). Plain
// definitions, each with the clause that introduces the idea where there is
// one. English first; a Hindi list can sit beside it under `hi` later.

/**
 * @typedef {Object} GlossaryTerm
 * @property {string} id          stable anchor: /help/glossary#<id>
 * @property {string} term
 * @property {string} meaning     one or two plain sentences
 * @property {string|null} clause the DPDP clause, shown in mono
 * @property {string[]} [also]    other words people search for
 */

/** @type {Record<string, GlossaryTerm[]>} */
const TERMS_BY_LOCALE = {
  en: [
    {
      id: 'data-principal',
      term: 'Data principal',
      meaning: 'The person the personal data is about. For a child or a person with a disability, their parent or lawful guardian acts for them.',
      clause: 'S.2(j)',
      also: ['principal', 'data subject', 'user']
    },
    {
      id: 'data-fiduciary',
      term: 'Data fiduciary',
      meaning: 'The organization that decides why and how personal data is processed. Your organization is the data fiduciary for the applications in this desk.',
      clause: 'S.2(i)',
      also: ['fiduciary', 'controller']
    },
    {
      id: 'data-processor',
      term: 'Data processor',
      meaning: 'A company that processes personal data on the fiduciary\'s behalf, under a contract. Vendor desk tracks them.',
      clause: 'S.2(k)',
      also: ['processor', 'vendor', 'sub-processor']
    },
    {
      id: 'consent-manager',
      term: 'Consent manager',
      meaning: 'A person registered with the Data Protection Board who lets data principals give, manage, review and withdraw consent through one accessible platform.',
      clause: 'S.2(g)',
      also: ['cmp']
    },
    {
      id: 'notice',
      term: 'Notice',
      meaning: 'What you must tell a person before or when you ask for consent: the data you collect, the purpose, how to withdraw, how to complain and how to reach the Board.',
      clause: 'S.5',
      also: ['privacy notice']
    },
    {
      id: 'purpose',
      term: 'Purpose',
      meaning: 'The specific reason you process personal data. Consent is asked for each purpose on its own, and data may be used only for the purposes it was given for.',
      clause: 'S.6(1)',
      also: ['specified purpose']
    },
    {
      id: 'dpb',
      term: 'DPB',
      meaning: 'The Data Protection Board of India. It hears complaints from data principals, looks into breaches and can impose penalties. Notices must say how to complain to it.',
      clause: 'S.18',
      also: ['dpbi', 'data protection board', 'board']
    },
    {
      id: 'significant-data-fiduciary',
      term: 'Significant data fiduciary',
      meaning: 'A fiduciary the government names because of the volume or sensitivity of the data it handles. It must appoint a DPO in India, run DPIAs and have independent audits.',
      clause: 'S.10',
      also: ['sdf']
    },
    {
      id: 'consent',
      term: 'Consent',
      meaning: 'A free, specific, informed, unconditional and unambiguous agreement, given by a clear affirmative action, for one purpose. A pre-ticked box is not consent.',
      clause: 'S.6(1)',
      also: ['agree', 'opt in']
    },
    {
      id: 'withdrawal',
      term: 'Withdrawal',
      meaning: 'A data principal can withdraw consent at any time, and it must be as easy as giving it. After a withdrawal you stop processing for that purpose within a reasonable time.',
      clause: 'S.6(4)',
      also: ['withdraw', 'withdraw consent', 'revoke', 'opt out', 'preference centre']
    },
    {
      id: 'grievance-officer',
      term: 'Grievance officer',
      meaning: 'The person a data principal contacts with a complaint. Notices and consent screens name them; set them in Settings → Organization.',
      clause: 'S.8(10)',
      also: ['grievance', 'complaint', 'grievance redressal']
    },
    {
      id: 'dpo',
      term: 'DPO',
      meaning: 'Data Protection Officer: the person who answers for the fiduciary\'s data protection. A significant data fiduciary must appoint one based in India.',
      clause: 'S.10(2)',
      also: ['data protection officer']
    },
    {
      id: 'dpia',
      term: 'DPIA',
      meaning: 'Data protection impact assessment: a written review of the risks a kind of processing poses to data principals and how they are managed.',
      clause: 'S.10(2)(c)',
      also: ['impact assessment']
    },
    {
      id: 'ropa',
      term: 'RoPA',
      meaning: 'Record of processing activities: for each activity, the personal data it uses, where it is stored and sent, and on what basis. This desk builds it from your lineage graph.',
      clause: null,
      also: ['record of processing', 'processing activity', 'register']
    },
    {
      id: 'lineage',
      term: 'Lineage',
      meaning: 'The path personal data takes from where it is collected, through each system and vendor, to where it ends up. An analysis run maps it as a graph.',
      clause: null,
      also: ['lineage graph', 'data flow', 'data map']
    },
    {
      id: 'dsar',
      term: 'DSAR',
      meaning: 'Data-subject access request: any request a data principal makes about their data, such as access, correction, erasure, nomination or a grievance.',
      clause: 'S.11–14',
      also: ['request', 'access request', 'erasure', 'correction', 'principal rights']
    }
  ]
};

/** The glossary in `locale`, falling back to English, sorted by term. */
export function glossaryTerms(locale = 'en') {
  const terms = TERMS_BY_LOCALE[locale] || TERMS_BY_LOCALE.en;
  return [...terms].sort((left, right) => left.term.localeCompare(right.term));
}

export const GLOSSARY = glossaryTerms('en');
