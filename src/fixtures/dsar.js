// STATIC FIXTURE — swap to the API layer (src/api/dsar.api.js) when dynamic data lands.
// Values transcribed from /references screenshots (DSAR desk).
//
// Page contract of GET /api/v1/ui/dsar (server/src/controllers/ui/projections.js
// projectDsar). Fields added on 2026-11-28 (docs/api-additions.md):
//   record_id            the request's Mongo id. `id` is its code (DSAR-2026-126);
//                        POST /dsars/:record_id/transition, /dsars/:record_id/respond
//                        and POST /dsars/bulk/transition {ids: [record_id…]} take this.
//   allowed_transitions  the statuses POST /dsars/:id/transition accepts from the
//                        request's STORED status (new → in_progress|rejected,
//                        in_progress → responded|rejected, overdue → responded,
//                        responded|rejected → none). 'overdue' is never offered
//                        (system only). A request past its due date but still
//                        'new' shows status 'overdue' and offers the moves of 'new'.
//                        Role rules are not applied: a SupportAgent who picks
//                        'rejected' gets 403 (or FORBIDDEN per item in bulk).
// A request created with POST /dsars appears here at once (bucket 'open').

export const DSAR = {
  workflow_hint: 'Every request runs the assisted workflow: verify → locate via lineage graph → draft → respond.',
  window: 'Data Principal requests · Rule 13 window: 90 days',
  counts: { open: 6, overdue: 1, responded: 4, all: 11 },
  requests: [
    {
      id: 'DSAR-2026-126', record_id: '674a1c000000000000000126', allowed_transitions: ['in_progress', 'rejected'], name: 'कमला बाई', type: 'Access', app: 'apnaMarket',
      channel: 'via Voice line (IVR, हिन्दी)', received: '2026-07-24',
      status: 'new', due: 'due in 90d', tags: ['audio', 'हिन्दी'], lang: 'hi', bucket: 'open',
      audio: { title: 'Original voice request', lang: 'हिन्दी', length: '0:25', note: 'Received on the voice line for principals who cannot submit written requests. Transcription below.' },
      step: 0,
      transcription_label: 'AUTO-TRANSCRIPTION (हिन्दी → TEXT)',
      transcription: 'नमस्ते। मेरा नाम कमला बाई है। मैं पढ़ी-लिखी नहीं हूँ, इसलिए फोन से यह अनुरोध कर रही हूँ। मैंने आपकी दुकान से कई बार सामान मँगवाया है। मुझे यह जानना है कि आपके पास मेरी कौन-कौन सी जानकारी है — मेरा नाम, मेरा फोन नंबर, मेरा पता — और यह जानकारी आप किस-किस को देते हैं। कृपया मुझे यह सब बताइए। धन्यवाद।',
      located: [
        { activity: 'CustomerAccountRegistration', stores: 'EmailLog; Order; User', pii: ['EmailAddress', 'Name', 'Password', 'PhoneNumber'], shared: 'shared with: CRM_Segment_Klaviyo (crm)' },
        { activity: 'LocationBasedOffers', stores: 'Order', pii: ['GeoLocation'], shared: null },
        { activity: 'MarketingCommunications', stores: 'EmailLog; Order; User', pii: ['EmailAddress', 'Name'], shared: null },
        { activity: 'OrderProcessingAndDelivery', stores: 'Address; EmailLog;\nOrder; User;\nViewEvent', pii: ['EmailAddress', 'GeoLocation', 'Name', 'PaymentCardInfo', 'PhoneNumber', 'PostalAddress'], shared: 'shared with: Facebook_Pixel (ad-tech); Google_Analytics (analytics); LogisticsPartner_Delhivery (logistics); PaymentGateway_Razorpay (payment)' },
        { activity: 'ProfileManagement', stores: 'Address; EmailLog;\nOrder; User', pii: ['EmailAddress', 'Name', 'PhoneNumber', 'PostalAddress'], shared: null },
        { activity: 'TransactionalOrderCommunication', stores: 'EmailLog; Order; User', pii: ['EmailAddress', 'Name'], shared: null },
        { activity: 'UserAuthentication', stores: 'EmailLog; User', pii: ['EmailAddress', 'Password'], shared: null }
      ],
      located_note: '7 processing activities hold data in scope (7 PII types). Resolved from 132 graph nodes.',
      draft_label: 'ASSISTED RESPONSE DRAFT · हिन्दी (HINDI)',
      draft_note: "Drafted in the principal's language; PII categories and activity names remain English (graph identifiers).",
      draft: `प्रिय कमला बाई,

डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 के अंतर्गत 2026-07-24 को प्राप्त आपके अनुरोध (DSAR-2026-126) के लिए धन्यवाद।

धारा 11 के अंतर्गत, आपके बारे में हमारे द्वारा संसाधित व्यक्तिगत डेटा का सारांश प्रस्तुत है:
  • श्रेणियाँ: EmailAddress, GeoLocation, Name, PaymentCardInfo, PhoneNumber, PostalAddress, Password
  • प्रसंस्करण गतिविधियाँ: CustomerAccountRegistration, LocationBasedOffers, MarketingCommunications, OrderProcessingAndDelivery, ProfileManagement, TransactionalOrderCommunication, UserAuthentication
  • प्राप्तकर्ता: संलग्न विवरण में प्रत्येक गतिविधि के सामने सूचीबद्ध

आपके रिकॉर्ड की मशीन-पठनीय प्रति (JSON) संलग्न है, साथ ही प्रत्येक मद हेतु प्रयोजन एवं प्रतिधारण अवधि भी दी गई है।
यदि आप इस उत्तर से असंतुष्ट हैं, तो आप हमारे शिकायत अधिकारी (grievance@reddington.example) से संपर्क कर सकते हैं और तत्पश्चात भारतीय डेटा संरक्षण बोर्ड (DPBI) में शिकायत दर्ज कर सकते हैं।

सादर,
डेटा संरक्षण सेवा दल`,
      response_audio: { title: 'Response audio', lang: 'हिन्दी', length: '0:50', note: 'Spoken version of this draft, delivered back over the same voice line on send. PII categories are spoken in Hindi for listenability; the written record above keeps the graph identifiers.' }
    },
    {
      id: 'DSAR-2026-125', record_id: '674a1c000000000000000125', allowed_transitions: ['in_progress', 'rejected'], name: 'सुनीता देवी', type: 'Access', app: 'apnaMarket',
      channel: 'via Web form (हिन्दी)', received: '2026-07-23',
      status: 'new', due: 'due in 89d', tags: ['हिन्दी'], lang: 'hi', bucket: 'open', step: 0,
      located: [
        { activity: 'CustomerAccountRegistration', stores: 'EmailLog; Order; User', pii: ['EmailAddress', 'Name', 'Password', 'PhoneNumber'], shared: 'shared with: CRM_Segment_Klaviyo (crm)' },
        { activity: 'ProfileManagement', stores: 'Address; EmailLog;\nOrder; User', pii: ['EmailAddress', 'Name', 'PhoneNumber', 'PostalAddress'], shared: null }
      ],
      located_note: '2 processing activities hold data in scope (5 PII types). Resolved from 132 graph nodes.',
      draft_label: 'ASSISTED RESPONSE DRAFT · हिन्दी (HINDI)',
      draft_note: "Drafted in the principal's language; PII categories and activity names remain English (graph identifiers).",
      draft: `प्रिय सुनीता देवी,

आपके अनुरोध (DSAR-2026-125) के लिए धन्यवाद। धारा 11 के अंतर्गत आपके व्यक्तिगत डेटा का सारांश तैयार किया जा रहा है।

सादर,
डेटा संरक्षण सेवा दल`
    },
    {
      id: 'DSAR-2026-124', record_id: '674a1c000000000000000124', allowed_transitions: ['in_progress', 'rejected'], name: 'Meera Iyer', type: 'Access', app: 'apnaMarket',
      channel: 'via Web form', received: '2026-07-22',
      status: 'new', due: 'due in 88d', tags: [], lang: 'en', bucket: 'open', step: 0,
      located: [
        { activity: 'OrderProcessingAndDelivery', stores: 'Address; EmailLog;\nOrder; User; ViewEvent', pii: ['EmailAddress', 'GeoLocation', 'Name', 'PaymentCardInfo', 'PhoneNumber', 'PostalAddress'], shared: 'shared with: Facebook_Pixel (ad-tech); Google_Analytics (analytics); LogisticsPartner_Delhivery (logistics); PaymentGateway_Razorpay (payment)' }
      ],
      located_note: '1 processing activity holds data in scope (6 PII types). Resolved from 132 graph nodes.',
      draft_label: 'ASSISTED RESPONSE DRAFT · ENGLISH',
      draft_note: 'Drafted in English; activity names are graph identifiers.',
      draft: `Dear Meera Iyer,

Thank you for your request (DSAR-2026-124) received on 2026-07-22 under the Digital Personal Data Protection Act, 2023.

Under Section 11, here is a summary of the personal data we process about you, the processing activities involved, and the recipients it is shared with. A machine-readable copy (JSON) is attached.

If you are unsatisfied with this response you may contact our Grievance Officer (grievance@reddington.example) and thereafter complain to the Data Protection Board of India (DPBI).

Sincerely,
Data Protection Service Team`
    },
    {
      id: 'DSAR-2026-123', record_id: '674a1c000000000000000123', allowed_transitions: ['responded', 'rejected'], name: 'Kabir Bose', type: 'Erasure', app: 'apnaMarket',
      channel: 'via Email', received: '2026-07-20',
      status: 'in progress', due: 'due in 86d', tags: [], lang: 'en', bucket: 'open', step: 2,
      located: [
        { activity: 'MarketingCommunications', stores: 'EmailLog; Order; User', pii: ['EmailAddress', 'Name'], shared: null },
        { activity: 'DeviceAnalytics', stores: 'AnalyticsEvent; ConsentEvent', pii: ['DeviceIdentifier', 'IPAddress'], shared: null }
      ],
      located_note: '2 processing activities hold data in scope (4 PII types). Resolved from 132 graph nodes.',
      draft_label: 'ASSISTED RESPONSE DRAFT · ENGLISH',
      draft_note: 'Erasure confirmation drafted; retention exceptions cited per activity.',
      draft: `Dear Kabir Bose,

We confirm receipt of your erasure request (DSAR-2026-123). Data held for OrderProcessingAndDelivery is retained for 7 years under tax law (S.12(3) exception); the remaining categories will be erased and each processor instructed accordingly.

Sincerely,
Data Protection Service Team`
    },
    {
      id: 'DSAR-2026-122', record_id: '674a1c000000000000000122', allowed_transitions: ['responded', 'rejected'], name: 'Rohan Menon', type: 'Correction', app: 'apnaMarket',
      channel: 'via In-app', received: '2026-07-17',
      status: 'in progress', due: 'due in 83d', tags: [], lang: 'en', bucket: 'open', step: 3,
      located: [
        { activity: 'ProfileManagement', stores: 'Address; EmailLog; Order; User', pii: ['EmailAddress', 'Name', 'PhoneNumber', 'PostalAddress'], shared: null }
      ],
      located_note: '1 processing activity holds data in scope (4 PII types). Resolved from 132 graph nodes.',
      draft_label: 'ASSISTED RESPONSE DRAFT · ENGLISH',
      draft_note: 'Correction of postal address across stores and downstream processors.',
      draft: `Dear Rohan Menon,

Your correction request (DSAR-2026-122) has been applied to your profile records. Downstream processors holding the previous address have been instructed to update it.

Sincerely,
Data Protection Service Team`
    },
    {
      id: 'DSAR-2026-118', record_id: '674a1c000000000000000118', allowed_transitions: ['responded', 'rejected'], name: 'रमेश कुमार', type: 'Correction', app: 'apnaMarket',
      channel: 'via In-app (हिन्दी)', received: '2026-07-15',
      status: 'in progress', due: 'due in 81d', tags: ['हिन्दी'], lang: 'hi', bucket: 'open', step: 3,
      located: [
        { activity: 'ProfileManagement', stores: 'Address; EmailLog; Order; User', pii: ['EmailAddress', 'Name', 'PhoneNumber', 'PostalAddress'], shared: null }
      ],
      located_note: '1 processing activity holds data in scope (4 PII types). Resolved from 132 graph nodes.',
      draft_label: 'ASSISTED RESPONSE DRAFT · हिन्दी (HINDI)',
      draft_note: "Drafted in the principal's language.",
      draft: `प्रिय रमेश कुमार,

आपके सुधार अनुरोध (DSAR-2026-118) के अनुसार आपका फोन नंबर अद्यतन कर दिया गया है।

सादर,
डेटा संरक्षण सेवा दल`
    },
    {
      id: 'DSAR-2026-121', record_id: '674a1c000000000000000121', allowed_transitions: ['responded'], name: 'Anita Shah', type: 'Access', app: 'apnaMarket',
      channel: 'via Web form', received: '2026-07-04',
      status: 'overdue', due: 'overdue 2d', tags: [], lang: 'en', bucket: 'overdue', step: 2,
      located: [],
      located_note: '',
      draft_label: 'ASSISTED RESPONSE DRAFT · ENGLISH',
      draft_note: '',
      draft: 'Draft pending — locate step incomplete.'
    },
    { id: 'DSAR-2026-117', record_id: '674a1c000000000000000117', allowed_transitions: [], name: 'Vikram Singh', type: 'Access', app: 'apnaMarket', channel: 'via Email', received: '2026-06-28', status: 'responded', due: 'responded 2026-07-09', tags: [], lang: 'en', bucket: 'responded', step: 4, located: [], located_note: '', draft: 'Responded on 2026-07-09.' },
    { id: 'DSAR-2026-114', record_id: '674a1c000000000000000114', allowed_transitions: [], name: 'Priya Nair', type: 'Erasure', app: 'apnaMarket', channel: 'via In-app', received: '2026-06-20', status: 'responded', due: 'responded 2026-07-01', tags: [], lang: 'en', bucket: 'responded', step: 4, located: [], located_note: '', draft: 'Responded on 2026-07-01.' },
    { id: 'DSAR-2026-111', record_id: '674a1c000000000000000111', allowed_transitions: [], name: 'Arjun Reddy', type: 'Access', app: 'apnaMarket', channel: 'via Web form', received: '2026-06-12', status: 'responded', due: 'responded 2026-06-25', tags: [], lang: 'en', bucket: 'responded', step: 4, located: [], located_note: '', draft: 'Responded on 2026-06-25.' },
    { id: 'DSAR-2026-108', record_id: '674a1c000000000000000108', allowed_transitions: [], name: 'Farah Khan', type: 'Correction', app: 'apnaMarket', channel: 'via Email', received: '2026-06-05', status: 'responded', due: 'responded 2026-06-18', tags: [], lang: 'en', bucket: 'responded', step: 4, located: [], located_note: '', draft: 'Responded on 2026-06-18.' }
  ],
  steps: ['Received', 'Verify identity', 'Locate data', 'Draft response', 'Responded']
};
