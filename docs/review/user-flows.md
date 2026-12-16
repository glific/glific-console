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

**Create one**: New interactive message → pick Reply buttons, List or Location request → write the title and the
message, add buttons (up to 3) or a list's button, sections and options (up to 10) → the phone preview follows → Save
→ lands on the message's page; Back doesn't reopen the form. An empty Save marks every missing field. A document
attachment lets the message go without text. A bad attachment link is said, on the default language's tab.

**Translate one**: open a message › Edit, or Write it on a language it isn't written in → the default's text shows
above each field; buttons and options can only be reworded → Save. A location request or a message with an
attachment asks a translation for its text only.

**Look at one**: open a message → its preview in each language, a list's options, and the list shown open.

**Duplicate and delete**: row menu › Duplicate → the copy opens to change. Row menu or the message's page › Delete →
asked first → gone, back on the list; Escape in the dialog gives focus back to what opened it.

## Home

**Home**: `/` shows the greeting, the ask box and suggested actions → typing in the ask box and sending opens
Glific AI with the question.

## Contacts

**Find a contact**: `/contacts` → the list loads with a count → search by name → the list narrows → search for
something that doesn't exist → "No matching contacts" → clear the search → page through with Next and Previous.

## Design system (Glific admins)

**Browse components**: `/design-system` → every section renders → open each dialog, menu and picker demo and close
it again with Escape.
