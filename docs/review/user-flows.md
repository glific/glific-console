# User flows

Every journey a person can take in the console, for the AI review to walk in a browser on mock data (any phone
number, password `password`, OTP `123456`). Playwright flows in `e2e/flows/` automate the most important ones
against the real backend; this list is the full set.

A PR that adds or changes a journey updates this file in the same PR. Write each step as what a person does,
and each check as what they should see.

## Signing in

**Log in**: open `/contacts` signed out → land on Log in → enter a phone number and a wrong password → Log in →
see "Invalid phone or password" → enter `password` → Log in → land back on Contacts.

**Show the password**: on Log in, type a password → click Show password → the password shows and nothing is
submitted → click Hide password → it's hidden again. Same on Create your account and Start a free trial.

**Reset the password**: Log in › Forgot password → enter a phone number → Send code → enter `123456` and a new
password → Reset → land on Log in with a confirmation.

**Create an account**: `/register` → fill name, phone and password → Continue → enter `123456` → land on Home.

**Start a free trial**: `/trial` → fill the form → Continue → land on Home with the trial strip.

**Log out**: account menu (bottom left) › Log out → land on Log in; opening `/` again asks to log in.

## The shell

**Rail**: every rail item opens its page; items for pages not rebuilt yet open the current app, except the
Library's, which open in its column (see Library). Collapse the rail and expand it again; the choice is remembered
after a reload.

**Account menu**: open it → My account, Settings, and (Glific admins) Organizations and Design system are there →
switch the language to हिंदी → the UI changes language → switch back.

**Right panel**: open Glific AI, Notifications and Resources from the strip on the right → each opens in the panel
→ close it with its close button and with Escape.

**Ask Glific AI**: open Glific AI → ask a question → see "Thinking" then the answer → like or dislike it → New
chat clears the conversation.

**Roles**: as staff, the rail shows only staff pages, and `/design-system` says Page not found.

## Library

**Browse the Library**: rail › Library → lands on the first page, highlighted in the Library column → pick another
page → a page not rebuilt yet says "<page> is coming soon" → Open in the current app → it opens there. A page behind
an organisation feature that's off (Polls, Certificates, WhatsApp forms) isn't in the column, and its address says
Page not found. The same address with a trailing slash opens the same page.

## Interactive messages

**Find a message**: Library › Interactive messages → the list loads with a count and each message's languages (one
not written in a language is marked) → search by name or tag → filter by type, and by tag (the address gets
`?tag=<label>`) → switch to the gallery and back → a search that finds nothing offers Clear search and filters.

**Create one**: New interactive message → a dialog opens over the list, with the cursor in Name → pick Reply
buttons, List or Location request → write the name and the message (B, I, S and emoji wrap or add at the cursor), add
buttons (up to 3) or a list's button, sections and options (up to 10) → Optional › Add a footer, an attachment or a tag,
and Remove takes one out again → the phone beside it follows, greyed until something is written → Save → the dialog
closes on the message's page; Back doesn't reopen it. An empty Save marks every missing field. A document attachment
lets the message go without text. A bad attachment link is said, on the default language's tab. Cancel, × or Escape
closes it; with changes, you're asked first.

**Translate one**: open a message › Edit (a dialog over the message), or Write it on a language it isn't written in →
languages show in their own script (हिंदी) as tabs → the default's text shows above each field; buttons and options can
only be reworded → Save. A location request or a message with an attachment asks a translation for its text only.

**Look at one**: open a message → its preview in a tall phone, in each language (one not written says so, with Write
it), a list's options, and the list shown open → the up and down arrows step through the messages, "2 of 3".

**Duplicate and delete**: row menu or the message's page › Duplicate → the copy opens to change. Row menu, or ⋯ on the
message's page › Delete → asked first → gone, back on the list; Escape in the dialog gives focus back to what opened it.

## Home

**Home**: `/` shows the greeting, the ask box and suggested actions → typing in the ask box and sending opens
Glific AI with the question.

## Contacts

**Find a contact**: `/contacts` → the list loads with a count → search by name → the list narrows → search for
something that doesn't exist → "No matching contacts" → clear the search → page through with Next and Previous.

## AI assistants (managers)

**Find and manage assistants**: `/assistants` → each card shows the live version and its health → search by name
or ID → the list narrows → Show more loads the next page → Copy the assistant ID → "Copied" → Actions › Make a copy
› confirm → "Making a copy" and the copy appears when ready → Actions › Delete › confirm → "Assistant deleted".

**Edit and save a version**: open an assistant → Instructions › Edit → change the text and the model settings →
Done → "Unsaved changes" with Discard and Save version → Discard › confirm → back to the version you started from →
edit again → Save version (double-click sends one save) → "Saved as a new version", the new version is selected
once it's ready.

**Generate instructions**: Instructions › Edit › Generate with AI → answer the questions → close both dialogs →
reopen → the answers are still there → Generate → the instructions fill in, or a failure says so and Close starts
afresh.

**Versions and going live**: pick an older version from Version → with unsaved changes, "Switch version?" asks
first → Go live › confirm → "It's live in your flows". A version on a deprecated model is view only: its banner
offers Copy into a new draft, which loads it on the replacement model ready to save.

**New assistant**: New AI assistant → `/assistants/add` with the default model filled in → write instructions →
Save version → "Assistant created" and the address becomes `/assistants/<id>`.

## Settings (admins)

**Edit the organisation**: account menu › Settings → land on `/settings/organization` with the Organisation tab
selected and the saved values filled in → Save is disabled until something changes → change the organisation
name → double-click Save → one "Settings saved" and one request → reload → the new name is still there.

**Languages**: the default language's chip in Supported languages has no remove button, and its option can't be
unticked → add Marathi → make it the default → English now has a remove button and Marathi doesn't → remove a
chip with the keyboard (Tab to its remove button, Enter) → focus moves to the next chip or to Add.

**Check the form**: clear the organisation name → Save → see "Organisation name is required." → nothing is
saved. Tick "Email me when the balance runs low" → the two threshold fields appear → leave one empty and type `-1`
in the other → Save → see "… is required." and "Threshold value should not be negative!".

**Leave with unsaved changes**: edit a field → click Contacts in the rail → "Leave without saving?" opens →
Keep editing keeps the edit; Leave opens Contacts. (Rail items for pages not rebuilt yet open the current app, so
the browser's own "Leave site?" prompt shows for those instead.)

**Read-only fields**: the phone number (unless Glific has allowed a change) and the WhatsApp tier look read-only
and can't be typed into; the copy button still copies the number.

**Integrations**: Settings › Google Cloud Storage → the title with "Connected" on the right, Active ticked, the
service account key (JSON) first and the bucket name below → change the bucket name → Save → "Settings saved".
BigQuery and Google Sheet show only the service account key. Google Sheet (no credential yet) → tick Active → Save →
"Service account key (JSON) is required." → paste a key → Save. Gupshup has no Active box and shows only App name,
API key (masked) and App ID → Save → "Confirm your credentials" lists the values → Continue saves; once all three
are set the fields are read-only and the button says "Credentials locked". Maytapi asks "Are you sure you want to
change these credentials?" first.

**Other tabs**: Flows, Billing and Web channel open in the current app.

**Roles**: as staff, Settings isn't in the account menu and `/settings/organization` doesn't open.

## Staff (admins and managers)

**See the staff**: Settings › Staff → `/settings/staff` lists everyone with their phone, role badges and collections
→ search by name → "No staff match your search" for a name nobody has → sort by name both ways.

**Edit a member**: a row's ⋯ › Change role → name, role, collections, and for a member whose only role is Staff, "Can chat
with contacts from assigned collections only" → change the role to Manager → the checkbox goes → Save → one request
with only the roles that changed → "Staff member saved". An admin who takes Admin away from themselves is logged out.

**Remove a member**: ⋯ › Remove → "Remove {name}?" → Remove → the row goes and "{name} removed" shows.

**Remove several**: tick rows (or Select all) → the bar says "N selected" → Remove → "Remove N staff members?" →
Remove → "N staff members removed" and the selection clears. Locked rows have a disabled checkbox and no ⋯ menu.

**Who can do what**: the organisation's own number and Glific admins have no Edit or Remove; an admin can't give the
Glific admin role. A manager sees only the Staff tab, can't edit admins, and can't change roles (the field is
disabled with "Only admins can change roles."). Staff can't open `/settings/staff`.

## Web channel (admins, when the organisation has it)

**Set it up**: Settings › Web channel → "Chat on your website" is off → turn it on → the test link, display picture,
display name (with a 30-character count), brand colour with its preview, About the organisation and the signing
secret appear → upload a picture (a file over the limit says so before uploading) → fill the required fields → Save →
"Web channel saved", and a signing secret appears if you left it blank.

**Check the form**: clear the display name → Save → "Display name is required." → type a colour close to white → the
preview warns and Save says "Pick a colour that is not this close to white." → type `abc` in the colour and leave the
field → it becomes `#AABBCC`. Nothing below the switch is checked while it's off.

**Turn it off / replace the secret**: switch off → Save → "Turn off the web channel?" → Turn off → "The web channel is
off." shows, and the settings are kept. With it on, change the signing secret → Save → "Replace the signing secret?".

**Roles**: managers and staff can't open `/settings/web-channel`; the tab shows only when the web channel is enabled.

## Gupshup (admins)

**Connect**: Settings › Gupshup (under integrations) → "Not connected" → App name, API key and App ID, each required
(a value the backend holds as `NA` shows empty) → Save → "Confirm your credentials" lists all three → Submit →
"Gupshup connected", or Gupshup's own reason (for example "App Name and/or App ID invalid") when it refuses them.
Cancel in the dialog keeps what you typed.

**Connected**: with all three set the page shows a "Connected" badge and "Active"; App name and API key are read-only,
App ID is hidden and Save stays disabled, with a hint that only Glific support changes them, as in the current app.

**Roles**: managers and staff can't open `/settings/gupshup`. Maytapi opens here too; the other integrations still
open in the current app.

## Flows (admins)

**Default flow**: Settings › Flows → tick "Default flow" → pick a flow, days, and either "All day" or a start and stop
time → once days are picked, "Select flow" for the other days and times appears → Save → "Flows saved". A stop time of
12 AM says "End time cannot be 12 AM."; no days says "Please select days.".

**Other flows**: tick "New contact flow", "Optin flow" or "Regular expression flow" to enable its fields; each needs a
flow, and the regular expression flow also needs an expression. Unticking one and saving clears it. Only published
flows are offered. Cancel puts back what was saved.

**Roles**: managers and staff can't open `/settings/flows`.

## Maytapi (admins)

**Set it up**: Settings › Maytapi → "Active", Product ID and Token → Save with Active ticked and a field empty →
"Product ID is required." → fill both → Save → "Are you sure you want to change these credentials?" → Save →
"Maytapi saved", or Maytapi's own reason when the sync can't start. Inactive, only Token is required.

**Roles**: managers and staff can't open `/settings/maytapi`.

## BigQuery (admins)

**Connect**: Settings › BigQuery → "Connected" when active → "Service account key (JSON)" is empty even when a key is
saved, with "A key is saved…" under it → paste a key that isn't JSON → Save → "…this isn't valid JSON." → paste the
JSON key file → Save → "BigQuery saved", or BigQuery's own reason when the key can't write to it.

**Keep the key**: untick Active → Save → the saved key and the fixed BigQuery URL are sent unchanged.

**Roles**: managers and staff can't open `/settings/bigquery`.

**Google Sheet and Google Slides** (`/settings/google_sheets`, `/settings/google_slides`) work the same way with their
own service account key: empty when one is saved, checked as JSON, kept when left blank. **Google Cloud Storage**
(`/settings/google_cloud_storage`) adds "Bucket name", shown and editable.

## Exotel (admins)

**Set it up**: Settings › Exotel → Active, "Exotel number", "Flow to start" and "Call direction" (starts as
`incoming`) → with Active ticked every field is required → Save → "Exotel saved". These are the fields the backend
stores; the prototype's Account SID, API key and API token have nowhere to go yet.

**Roles**: managers and staff can't open `/settings/exotel`.

## My account

**Account details**: account menu › My account → `/myaccount` shows the name, phone number and email, read-only.

**Interface language**: pick हिंदी under "Glific's language" → Save → the UI changes language → switch back.

**Change the password**: Send a code to my WhatsApp → the Code and New password fields appear → a short password
→ Save → the password rules show → a wrong code → "Please enter a valid OTP" on the Code field → the right code
and a strong password → Save → "Password updated successfully!" and the form closes. Cancel closes it too.

## Design system (Glific admins)

**Browse components**: `/design-system` → every section renders → open each dialog, menu and picker demo and close
it again with Escape.
