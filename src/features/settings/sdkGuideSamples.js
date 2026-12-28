// The text and code shown in Settings → SDK guide.
//
// Written for a customer's developer who has never seen this product. Nothing
// here comes from the logged-in tenant: every value is a placeholder, and a
// comment in the code says what it is and where to get it.
//
// Every behaviour described here was checked against the SDK and the server
// (2026-11-13; the two widget types and the launcher, 2026-12-22): sdk/js-sdk/src, sdk/php-sdk/src and
// server/src/controllers/sdkConsentController.js. Change the SDK, change this.
//
// Shapes:
//   steps      [{ title, text, code, lang }]   the set-up, in order
//   flow       [{ icon, title, text }]         what happens after the screen opens
//   scenarios  [{ title, text, code, lang }]   common situations, with code
//   reference  [{ name, returns, text }]       every public method
//   tips       [{ title, text, code?, lang? }] good to know
// `code` is exactly what the Copy button puts on the clipboard. Text may mark
// inline code with backticks: `hasConsent()`.

// Shown once, above the steps, so the placeholders in the code make sense.
export const BEFORE_YOU_START = [
  { what: 'Your consent manager address', example: 'https://cmp.example.com' },
  { what: 'An SDK key for your application', example: 'YOUR_SDK_KEY' },
  { what: 'The ID of the consent banner to show at sign-up', example: 'SCR-001' },
  { what: 'The purpose keys your privacy team set up', example: 'marketing_emails' }
];

// What each saved answer means. The same in both SDKs.
export const ANSWER_STATUSES = [
  {
    status: 'accepted',
    tone: 'ok',
    text: 'The user switched the purpose on and pressed "I agree to the selected purposes", or turned it on later in My consents. It is the only answer that lets you use the data.'
  },
  {
    status: 'declined',
    tone: 'muted',
    text: 'They left it off, or closed the screen with "Not now". Treat it exactly like no answer at all.'
  },
  {
    status: 'withdrawn',
    tone: 'bad',
    text: 'They said yes before and took it back in My consents. Stop using their data for that purpose from now on.'
  }
];

// When a screen the user has already answered opens again. The server
// decides this (show_screen); the SDKs only follow it.
export const ASKS_AGAIN = [
  'The screen has a purpose this user has never answered, for example one your team added later.',
  'Your team published a new version of the screen since the user answered it.',
  'The user closed it with "Not now" last time.'
];

// The first four stages are the same in both SDKs; the last one is how your
// own code finds out, which is not.
const FLOW_START = [
  {
    icon: 'identify',
    title: 'Your code says who the user is',
    text: 'The SDK fetches this user\'s saved answers and the screens your team published, in one call. A user who has never answered anything comes back with no record and no answers. Nothing is stored about them yet.'
  },
  {
    icon: 'decide',
    title: 'The consent manager decides whether to ask',
    text: 'A screen opens only when it has something to ask this user. For a new user that is always true. For a returning user it usually is not, and nothing appears.'
  },
  {
    icon: 'answer',
    title: 'The user answers',
    text: 'The banner offers "Accept all" and "Reject all", which weigh the same, and "Manage preferences", which opens every purpose with its own switch. Every toggle starts off. "I agree to the selected purposes" saves every purpose on the screen at once: the ones switched on as accepted, the rest as declined. "Not now" closes the screen and saves them all as declined, except purposes the user had already agreed to, which stay as they were.'
  },
  {
    icon: 'save',
    title: 'The answer is saved',
    text: 'The first answer creates the user\'s record, under the user ID you gave. A double click is saved once. If your team published a new version while the screen was open, the SDK opens the new version instead of saving an answer to old wording.'
  }
];

export const JAVASCRIPT_GUIDE = {
  blurb: 'For websites and web apps. Runs in the browser.',
  steps: [
    {
      title: 'Add the SDK to your page',
      text: 'Paste this into your HTML, just before `</body>`, on every page.',
      lang: 'html',
      code: `<!-- Load the SDK from your consent manager -->
<script src="https://cmp.example.com/sdk/v1/consent-sdk.min.js"></script>

<script>
  DpdpConsent.init({
    // Your SDK key: tells the consent manager which application this is.
    // Safe in a web page: it can only read your screens and save answers.
    apiKey: 'YOUR_SDK_KEY'
  });
</script>`
    },
    {
      title: 'Tell the SDK who logged in',
      text: 'Run this after your user logs in, and when a logged-in user opens a page.',
      lang: 'js',
      code: `// Inside an async function, after your user logs in:
await DpdpConsent.identify({
  userId: user.id,     // Your own ID for this user. Their answers are saved against it.
  email: user.email,   // Optional
  name: user.name      // Optional
});

// 'SCR-001' is the ID of the screen to show here (for example sign-up).
// Without it, the SDK opens whichever screen is still unanswered.
// It opens only if it has something to ask this user.
DpdpConsent.showScreen({ displayId: 'SCR-001' });`
    },
    {
      title: 'Check consent before you use their data',
      text: 'Returns true only if the user said yes. Call it after identify() from step 2 has finished: before that it is always false.',
      lang: 'js',
      code: `// 'marketing_emails' is a purpose key: the name of one reason you use
// personal data. Your privacy team sets these up. Use the keys they give you.
if (await DpdpConsent.hasConsent('marketing_emails')) {
  sendMarketingEmail(user);   // runs only if the user said yes
}`
    },
    {
      title: 'Let users change their mind',
      text: 'Nothing to add: once the user is identified, the SDK puts the launcher, a round button in the corner of every page, that opens your preference centre. It opens your Preference center screen, so your team has to publish one first. Your team turns the launcher on or off, and picks its corner, in Branding. If you would rather have a "My consents" link of your own, for example in your account menu, add this:',
      lang: 'html',
      code: `<!-- Opens "My consents", where the user can turn each purpose on or off. -->
<button type="button" onclick="DpdpConsent.showPreferenceCenter()">
  My consents
</button>`
    },
    {
      title: 'Clear it on logout',
      text: 'Run this when your user logs out.',
      lang: 'js',
      code: `// Forgets the user on this page and closes any open consent screen.
DpdpConsent.reset();`
    }
  ],
  flow: [
    ...FLOW_START,
    {
      icon: 'notify',
      title: 'Your code finds out',
      text: '`hasConsent()` returns the new answer straight away. The `dpdpconsent:saved` event fires, and the promise `showScreen()` returned resolves with the user\'s answers.'
    }
  ],
  scenarios: [
    {
      title: 'A new user signs up',
      text: 'Create the account in your own system first, so you have the user\'s ID. Then identify them and wait for the screen. A new user has answered nothing, so it always opens.',
      lang: 'js',
      code: `// Called once your sign-up form has created the account.
async function afterSignUp(account) {
  await DpdpConsent.identify({ userId: account.id, email: account.email, name: account.name });

  // Waits until the screen closes. You get the user's answers if they
  // pressed "I agree to the selected purposes", or null after "Not now".
  const answers = await DpdpConsent.showScreen({ displayId: 'SCR-001' });
  if (answers === null) {
    // Nothing agreed yet. The screen asks again on their next visit.
  }

  if (await DpdpConsent.hasConsent('marketing_emails')) {
    subscribeToNewsletter(account);   // only if they switched it on
  }
  showDashboard(account);   // carry on either way: consent is optional
}`
    },
    {
      title: 'Has this user answered before?',
      text: '`identify()` gives back what the consent manager holds for the user. `user` is null until their first answer, so it tells a new user from a returning one. If the consent manager can\'t be reached you get the same empty result, so don\'t delete anything on the strength of it.',
      lang: 'js',
      code: `const result = await DpdpConsent.identify({ userId: account.id });

if (result.user === null) {
  // No answer from this user in this application yet.
} else {
  // A returning user. One entry per purpose they have answered:
  // { purpose_key: 'marketing_emails', status: 'accepted', screen_version: 2 }
  console.log(result.current_consent);
}`
    },
    {
      title: 'Turn the launcher off, or move it',
      text: 'The launcher is a round button in the corner of every page that opens the preference centre. Your team sets it in Branding; your code can still turn it off (for example when your app has its own "My consents" link) or move it to the other corner. It steps aside while a consent screen is open and goes away on `reset()`.',
      lang: 'js',
      code: `DpdpConsent.init({
  apiKey: 'YOUR_SDK_KEY',
  // No round button: your own "My consents" link opens the preference centre.
  launcher: false
});

// Or keep it, in the other corner:
DpdpConsent.init({
  apiKey: 'YOUR_SDK_KEY',
  launcher: { position: 'bottom-left' }
});`
    },
    {
      title: 'Update your page when the user answers',
      text: 'Only needed if your page shows or hides something based on consent. This event fires every time the user saves an answer, on the consent screen or in "My consents".',
      lang: 'js',
      code: `window.addEventListener('dpdpconsent:saved', async () => {
  const allowed = await DpdpConsent.hasConsent('marketing_emails');
  // Update your page here, for example show or hide the email offer.
});`
    },
    {
      title: 'The user withdraws consent',
      text: 'The user opens My consents (step 4), switches a purpose off and presses Save. It is saved as withdrawn, and `hasConsent()` turns false at once, so code that checks before each use stops by itself. Only a purpose they accepted can be withdrawn. The consent manager does not call your server when this happens. A job that runs later, like a newsletter send, has to check again right before it uses the data.',
      lang: 'js',
      code: `// Only if your page has to react the moment it happens.
window.addEventListener('dpdpconsent:saved', (event) => {
  if (event.detail.action !== 'withdraw') return;

  // Every purpose this user has withdrawn so far.
  const withdrawn = event.detail.current_consent
    .filter((answer) => answer.status === 'withdrawn')
    .map((answer) => answer.purpose_key);

  if (withdrawn.includes('marketing_emails')) {
    hideNewsletterBox();
  }
});`
    },
    {
      title: 'Check consent from your server',
      text: 'Node, Python, Java or anything else can ask the consent manager directly, with the same SDK key. It is the same call the SDKs make. Use it in background jobs, just before you use the data.',
      lang: 'shell',
      code: `# USER_ID is the same ID your page gives identify().
curl "https://cmp.example.com/sdk/v1/screens?external_user_id=USER_ID&languages=en" \\
  -H "X-Api-Key: YOUR_SDK_KEY"

# The reply, trimmed. "user" is null for someone who has never answered.
# {
#   "user": { "external_user_id": "USER_ID", "email": "...", "name": "..." },
#   "current_consent": [
#     { "purpose_key": "marketing_emails", "status": "accepted", "screen_version": 2 }
#   ],
#   "screens": [ ... ]
# }
# Use the data only if its purpose has "status": "accepted".`
    }
  ],
  reference: [
    {
      name: 'DpdpConsent.init({ apiKey, defaultLanguage, launcher })',
      returns: 'nothing',
      text: 'Saves your settings and makes no network call. `apiKey` is required. `defaultLanguage` picks the language a screen opens in, for example `\'hi\'`; without it the screen opens in English. `launcher` is optional: `false` turns the round button off, `{ position: \'bottom-left\' }` moves it; left out, it follows what your team set in Branding. Throws `DpdpConfigError` if the settings are wrong.'
    },
    {
      name: 'DpdpConsent.identify({ userId, email, name })',
      returns: 'Promise<{ user, current_consent, screens }>',
      text: 'Loads this user\'s answers and your published screens. `userId` is required: your own ID, up to 100 characters. If you send `email` it has to be a real address, or the answer is refused when saved. Leave it out if you are not sure.'
    },
    {
      name: 'DpdpConsent.showScreen({ displayId, language })',
      returns: 'Promise<answers | null>',
      text: 'Opens the consent banner if it has something to ask this user, otherwise does nothing and resolves null. When it closes it resolves with the user\'s answers after they agreed, or null after "Not now".'
    },
    {
      name: 'DpdpConsent.showBanner({ language })',
      returns: 'Promise<answers | null>',
      text: 'The same as `showScreen()` without a `displayId`: the first published banner that still has something to ask this user.'
    },
    {
      name: 'DpdpConsent.showPreferenceCenter({ displayId, language })',
      returns: 'Promise<answers | null>',
      text: 'Opens My consents with each toggle set to the user\'s current answer. The launcher calls it too. Each banner has its own preference centre: this opens the one paired with the banner the page showed, else the one for the screen the user last answered on. Pass `displayId` (the preference centre\'s ID, or its banner\'s) to choose. Needs a published Preference center screen. Resolves with the answers if the user saved, or null if they closed it.'
    },
    {
      name: 'DpdpConsent.hasConsent(purposeKey)',
      returns: 'Promise<boolean>',
      text: 'True only when the answer for that purpose is `accepted`. Reads what the SDK already holds, so it is instant and makes no network call.'
    },
    {
      name: 'DpdpConsent.reset()',
      returns: 'nothing',
      text: 'Forgets the user and closes any open screen. Call it on logout.'
    },
    {
      name: "window event 'dpdpconsent:saved'",
      returns: 'event.detail',
      text: 'Fires after every save. `detail.action` is `submit` ("I agree" or a purpose turned on), `withdraw` or `decline` ("Not now"). `detail.current_consent` holds all of this user\'s answers. `detail.screen_display_id` says which screen it came from.'
    }
  ],
  tips: [
    {
      title: 'Pick a user ID that never changes',
      text: 'Answers are stored against the `userId` you pass, per application. Use your database ID, not an email address someone might change. The same ID on another device or browser finds the same answers. A new ID looks like a new person.'
    },
    {
      title: 'Languages',
      text: 'A screen opens in English unless you set `defaultLanguage` in `init()`. The user can switch to any language your team published, from the chips above the screen.'
    },
    {
      title: 'React, Vue or Angular',
      text: 'Keep the script tag in index.html and call window.DpdpConsent from your code.'
    },
    {
      title: 'Two users on one computer',
      text: 'Calling `identify()` for a different user closes the previous user\'s screen first. Still call `reset()` on logout, so nothing about the last user is left on the page.'
    },
    {
      title: 'If the consent manager is down',
      text: 'No screen is shown, hasConsent() returns false, and your site keeps working.'
    }
  ]
};

export const PHP_GUIDE = {
  blurb: 'For PHP websites. Checks consent on your server; a small widget shows the screen in the browser.',
  steps: [
    {
      title: 'Download the SDK',
      text: 'It is one file. Download it once and keep it with your code. Needs PHP 7.1 or newer.',
      lang: 'shell',
      code: 'curl -o dpdp-consent.php https://cmp.example.com/sdk/v1/dpdp-consent.php'
    },
    {
      title: 'Set it up once',
      text: 'Put this in a file every page loads, such as your config or bootstrap file.',
      lang: 'php',
      code: `<?php
require __DIR__ . '/dpdp-consent.php';

use Dpdp\\DpdpConsent;

$consent = new DpdpConsent([
    // Your SDK key: tells the consent manager which application this is.
    // Not a secret: the consent screen (step 3) puts it in the web page.
    'apiKey'  => 'YOUR_SDK_KEY',

    // The address of your consent manager.
    'baseUrl' => 'https://cmp.example.com',
]);`
    },
    {
      title: 'Show the consent screen',
      text: 'Put this just before `</body>` on pages a logged-in user sees.',
      lang: 'php',
      code: `<?php
// $user->id is your own ID for this user. Their answers are saved against it.
// [] is the user's optional email and name, e.g. ['email' => $user->email].
// 'SCR-001' is the ID of the screen to show here (for example sign-up).
// Without it, the SDK opens whichever screen is still unanswered.
// It opens only if it has something to ask this user.
echo $consent->widgetTags((string) $user->id, [], ['screenId' => 'SCR-001']);
?>`
    },
    {
      title: 'Check consent before you use their data',
      text: 'Returns true only if the user said yes. Works anywhere in PHP, including cron jobs.',
      lang: 'php',
      code: `<?php
// 'marketing_emails' is a purpose key: the name of one reason you use
// personal data. Your privacy team sets these up. Use the keys they give you.
if ($consent->hasConsent((string) $user->id, 'marketing_emails')) {
    sendMarketingEmail($user);   // runs only if the user said yes
}`
    },
    {
      title: 'Use the new answer straight away',
      text: 'PHP keeps each user\'s answers for 60 seconds, so without this it would not see a new answer for up to a minute. Put the PHP part at the top of the page, and the script next to the consent screen.',
      lang: 'php',
      code: `<?php
// The page was reloaded because the user just saved an answer (see the
// script below): fetch this user's newest answers before checking them.
if (isset($_GET['consent_saved'])) {
    $consent->refresh((string) $user->id);
}
?>

<script>
  // Fires in the browser every time the user saves an answer.
  window.addEventListener('dpdpconsent:saved', (event) => {
    // "Not now" saves every purpose as declined, which never turns consent
    // on, so there is nothing new for PHP to see and no need to reload.
    if (event.detail.action === 'decline') return;

    // Reload the page so your PHP code sees the new answer.
    const url = new URL(window.location.href);
    url.searchParams.set('consent_saved', '1');
    window.location.href = url.toString();
  });
</script>`
    },
    {
      title: 'Let users change their mind',
      text: 'The script tags from `widgetTags()` bring the launcher with them: a round button in the corner of every page that shows them, which opens your preference centre. It opens your Preference center screen, so your team has to publish one first. Your team turns it on or off in Branding. To add a "My consents" link of your own as well, on a page that has the script tags:',
      lang: 'html',
      code: `<!-- Opens "My consents", where the user can turn each purpose on or off. -->
<button type="button" onclick="DpdpConsent.showPreferenceCenter()">
  My consents
</button>`
    }
  ],
  flow: [
    ...FLOW_START,
    {
      icon: 'notify',
      title: 'Your code finds out',
      text: 'In the browser the `dpdpconsent:saved` event fires. Your PHP code sees the answer as soon as it calls `refresh()` (step 5), and within 60 seconds without it.'
    }
  ],
  scenarios: [
    {
      title: 'A new user signs up',
      text: 'After your sign-up code has created the account, show the screen on the next page. A new user has answered nothing, so it always opens.',
      lang: 'php',
      code: `<?php
// On the first page after sign-up, just before </body>.
// Send the email only if it is a real address: a bad one makes the
// consent manager refuse to save the answer.
echo $consent->widgetTags(
    (string) $user->id,
    ['email' => $user->email, 'name' => $user->name],
    ['screenId' => 'SCR-001']
);
?>`
    },
    {
      title: 'Has this user answered before?',
      text: '`consent()` lists the user\'s answers, and it is empty until their first one. `screenToShow()` tells you whether a screen is waiting for them right now. When the consent manager can\'t be reached both come back empty and `lastError()` says why, so check it before you trust an empty list.',
      lang: 'php',
      code: `<?php
$userId  = (string) $user->id;
$answers = $consent->consent($userId);

if ($answers === [] && $consent->lastError() === null) {
    // No answer from this user in this application yet.
}

// One entry per purpose they have answered:
// ['purpose_key' => 'marketing_emails', 'status' => 'accepted', 'screen_version' => 2]

// Is a screen waiting for this user? null when there is nothing to ask.
$pending = $consent->screenToShow($userId);
if ($pending !== null) {
    echo $consent->widgetTags($userId, [], ['screenId' => $pending->displayId()]);
}`
    },
    {
      title: 'The user withdraws consent',
      text: 'Usually through My consents (step 6). You can also withdraw from your server, for example when someone clicks "unsubscribe" in an email. The screen you pass has to list the purpose, so use your Preference center screen. Only a purpose the user accepted can be withdrawn. The consent manager does not call your server when someone withdraws in the browser, so check `hasConsent()` right before each use.',
      lang: 'php',
      code: `<?php
$userId = (string) $user->id;

// Your published Preference center screen (it lists every purpose).
$screen = $consent->screens($userId, ['widgetType' => 'prefcenter'])[0] ?? null;

if ($screen !== null) {
    $result = $consent->withdraw($userId, $screen, ['marketing_emails']);

    if (!$result['ok']) {
        // 409 STATE_TRANSITION_INVALID: the user had not accepted it,
        // so there was nothing to withdraw.
        error_log('Withdraw failed: ' . $consent->lastError());
    }
}`
    }
  ],
  reference: [
    {
      name: "new DpdpConsent(['apiKey' => …, 'baseUrl' => …])",
      returns: 'DpdpConsent',
      text: '`apiKey` and `baseUrl` are required. Optional: `defaultLanguage` (`en`), `timeoutSeconds` (5), `cacheSeconds` (60) and `cacheDir` (a folder in the system temp directory). Throws `InvalidArgumentException` for bad settings. Nothing else in the SDK throws.'
    },
    {
      name: 'widgetTags($userId, $user = [], $options = [])',
      returns: 'string (HTML)',
      text: 'The two script tags that show the screen in the browser. `$options[\'screenId\']` picks the screen. `$options[\'autoShow\'] = false` loads and identifies only, so your own JavaScript decides when to call `DpdpConsent.showScreen()`.'
    },
    {
      name: 'hasConsent($userId, $purposeKey)',
      returns: 'bool',
      text: 'True only when the answer for that purpose is `accepted`. False when the consent manager can\'t be reached.'
    },
    {
      name: 'consent($userId)',
      returns: 'array',
      text: 'Every purpose the user has answered, with its status and the screen version. Empty until their first answer.'
    },
    {
      name: 'screenToShow($userId)',
      returns: 'Screen|null',
      text: 'The screen the consent manager wants shown to this user now, or null when there is nothing to ask.'
    },
    {
      name: 'screens($userId, $want = [])',
      returns: 'Screen[]',
      text: 'Your published screens. `$want[\'widgetType\']` narrows it to one kind, for example `prefcenter`.'
    },
    {
      name: 'refresh($userId)',
      returns: 'void',
      text: 'Drops the cached answers, so the next check asks the consent manager again.'
    },
    {
      name: 'submit / withdraw / decline($userId, $screen, …)',
      returns: "['ok', 'status', 'code', 'consent']",
      text: 'Save an answer from your server instead of the widget. `submit` takes `[\'marketing_emails\' => true, ...]`, `withdraw` and `decline` take a list of purpose keys. Each purpose has to be on the screen you pass.'
    },
    {
      name: 'lastError()',
      returns: 'string|null',
      text: 'Why the last call fell back to an empty answer, or null if it did not.'
    }
  ],
  tips: [
    {
      title: 'Pick a user ID that never changes',
      text: 'Answers are stored against the ID you pass, per application. Use your database ID, not an email address someone might change. The same ID in the browser and on your server finds the same answers.'
    },
    {
      title: 'Outside a web page, refresh first',
      text: 'In a cron job or queue worker, for example just before sending a campaign, fetch the newest answers before checking them.',
      lang: 'php',
      code: `// Fetch this user's newest answers on the next check.
$consent->refresh((string) $user->id);`
    },
    {
      title: 'If the consent manager is down',
      text: 'hasConsent() returns false, your pages keep working, and lastError() tells you why.',
      lang: 'php',
      code: `if ($consent->lastError() !== null) {
    error_log('Consent manager: ' . $consent->lastError());
}`
    }
  ]
};
