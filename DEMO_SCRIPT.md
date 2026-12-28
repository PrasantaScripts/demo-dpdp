# Demo script — five stories in about 6 minutes

**Before you start**

- Open `dist/index.html` in a fresh tab. Reloading the page puts every record back to the start.
- Use a window at least 1280 px wide.
- After you sign in, a short tour may pop up. Press **Esc** to close it.

The order below follows the screens, so you never have to go back: story 1, then 3, then 4, then 2, then 5.

---

## Opening (20 s)

| Click | Say |
|---|---|
| **Sign in** (the form is already filled in) | "This is the desk a Data Protection Officer opens every morning; today it's for an online retailer with three apps." |
| Point at the line under "Good afternoon, Meera" | "That first line is today's work: three serious violations, one vendor without a contract, one activity without a notice, all found by scanning the company's own systems." |

## Story 1 — Data leaves without consent (1 min 30 s)

| Click | Say |
|---|---|
| In **Needs attention**, click the first **High** row, *"CRM enrolment happens before consent is recorded"* | "The moment someone signs up, their name, email and phone number go to an outside CRM, before they have been asked for consent." |
| Point at the lineage trace in the sheet | "The scan follows the data from the sign-up form, through the code, out to the vendor, and marks the exact step where consent should have been checked and isn't." |
| Click **Open root-cause analysis**, then the **Lineage** tab | "Root cause shows the same path, with the break flagged in red." |
| Click the **Activity** tab | "And here is the fix: what to change, which control it meets, and who owns it." |

## Story 3 — A vendor has no contract (1 min)

| Click | Say |
|---|---|
| Click **Monitor** in the sidebar, then **1 vendor without a contract** in the top line | "That same vendor has no processing contract at all." |
| Point at **Contract checklist · 0 of 7** and **Linked violations** | "None of the seven clauses the Act expects is in place, and the desk links it straight back to the violation we just saw." |
| Click **Mark contract active**, then confirm | "Nobody can mark it active until each clause is really there; the desk lists what is missing." |

## Story 4 — A notice is missing something (1 min 30 s)

| Click | Say |
|---|---|
| Click **Notice design** in the sidebar, then the **Order delivery notice** row (it shows **1 to fix**) | "Every published notice is checked against Section 5; this one never tells customers they can complain to the Data Protection Board." |
| Click **Preview notice**, then the **हिन्दी** and **বাংলা** tabs | "The notice is live in English, Hindi and Bengali." |
| Click **Edit body**, then **Restore original**, then confirm | "The AI-written version had that sentence; restoring it fixes the gap in all three languages, and the checks turn green." |
| Press **Esc**, then click **Approve & publish** | "One click approves and publishes version 2, and Monitor's notice count updates." |

## Story 2 — A request is running late (1 min 30 s)

| Click | Say |
|---|---|
| Click **DSAR desk** in the sidebar | "People can ask what data you hold about them, and you have 90 days to answer; two of these are due within a week…" |
| Click the **Overdue** view, then **Shruti Deshpande** | "…and this one is four days late." |
| Click the **Data located** tab | "The desk already knows where her data lives: which activities, which tables, and which vendors received it." |
| Click the **Response** tab | "Her reply is drafted from that map." |
| *(Optional)* Click **All**, then **Ramesh Yadav** | "This one came in by phone, in Hindi; there is the transcription, and his reply is drafted in Hindi too." |
| Back on Shruti: **Send & mark responded**, then confirm | "Sent, and the request moves to Responded." |

## Story 5 — Things are improving (1 min)

| Click | Say |
|---|---|
| Click **Settings** in the sidebar (it opens on **Analysis runs**) | "Each scan of the systems is kept." |
| Click the oldest **store · monthly scan** (`run-store-0101`); point at **compliance_report** | "Five months ago the store had 22 open violations and a 55% compliance score." |
| Press **Esc**, click the newest store run (`run-store-0612`, **Active**) | "Today it has 11, and the score is 75%; each month's scan shows fewer problems." |
| Click **Monitor** | "And that same 75% is the first number on the morning screen." |

## Close (10 s)

"Everything you saw is calculated from the company's own systems: one place to find the problems, trace them, and fix them."

---

**If you have time**

- **The second violation.** On **Monitor**, open *"Order data leaves for an external processor without encryption"*: consent is fine here, but the nightly order file goes to the courier unencrypted.
- **Other applications.** Use the application switcher at the top left to show **Bazaarika Rewards** or **Seller Hub**. Each has its own violations, breaches and rights gaps, vendors and requests.
- **Consent manager.** Open **Sign-up consent**. Every screen is a consent banner and its preference centre, and the live preview switches between English, বাংলা and हिन्दी. In **Branding**, set the preview's **State** to **Launcher** to show the round button that opens the preference centre on every page.
- **Cookie policy and terms.** Open **Notice design → Policies & legal**. Click **View published text** on the cookie policy and switch to हिन्दी. Customers open the same text from the consent screen, under "More information". In **Seller Hub**, the terms cannot be published until their blanks are filled in.
- **Uses without consent.** At the bottom of the same page: GST reporting and court orders need no consent under Section 7, so they are listed, never asked for.
- **Consent vault.** Search for *Kavita*, open her history, and click **Download receipt**. **Record a decision** saves a withdrawal made by phone.
- **Search.** Press **Ctrl K** (or **⌘K**) and type *Sandesa*: one search finds the vendor, the violations and the incidents.
