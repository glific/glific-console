# Where each page lives in the design

The design is the prototype at https://glific.vercel.app (source: karan26796/glific-redesign).

## Getting in

A fresh browser lands on sign-up, and the prototype's Log in currently crashes (React error #310). It keeps the
signed-in organisation in `localStorage`, so set that first: open `https://glific.vercel.app/home`, run this in the
page, then reload.

```js
localStorage.setItem(
  "glific.workspaces",
  JSON.stringify({
    user: { name: "Reviewer" },
    list: [
      {
        id: "w-protsahan",
        name: "Protsahan",
        sector: "community",
        orgType: "Non-profit",
        audience: "500 to 5,000",
        plan: "paid",
        firstFlow: true,
      },
    ],
    current: "w-protsahan",
  }),
);
```

This is the prototype's own sample organisation (Protsahan), the one the rest of it is filled with. In your own
browser, the bottom bar's **Journeys › Home › Returning** gets you the same.

## States

The dark bar at the bottom switches the open page between its states: for a list, With data, Empty, No match,
Loading, Couldn't load, Offline; for a form, New, Gaps on save, At the limits, Leave unsaved, Save fails and so on.
Compare each state the PR handles, not only the default one. The arrow beside **Journeys** folds the bar away.

## Pages

Open the address, then follow the steps. An address not listed here falls back to `/home`. When you rebuild a page,
add it here; when the prototype moves a screen, update its row.

| Console page                           | Prototype address | Then                                                                                          |
| -------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------- |
| Home (`/`)                             | `/home`           | The page that opens                                                                           |
| Contacts (`/contacts`)                 | `/contacts`       | The page that opens                                                                           |
| AI assistants (`/assistants`)          | `/ai-assistants`  | The page that opens                                                                           |
| An AI assistant (`/assistants/:id`)    | `/ai-assistants`  | Click a card                                                                                  |
| Library (`/library`)                   | `/home`           | Rail › Library: the column of Library pages                                                   |
| Interactive messages list              | `/home`           | Rail › Library › Interactive messages. Bar: **List** states                                   |
| A message (`/interactive-message/:id`) | `/home`           | As above, then click a row. Bar: **Message › Its page**                                       |
| New and edit message                   | `/home`           | As above, then New interactive message. Bar: **Form** states                                  |
| Interactive message templates          | `/home`           | As above, then Templates. Bar: **Templates** states                                           |
| Other Library pages                    | `/home`           | Rail › Library › the page in the column                                                       |
| Flows (`/flows`)                       | `/flows`          | The page that opens                                                                           |
| Log in, sign up, reset password        | none              | Not designed in the prototype; compare with the design system page (`/design-system`) instead |

Settings  
| My account (`/myaccount`) | `/home` | Account menu (bottom left) › My account |
| Staff (`/settings/staff`) | `/` | Account menu (bottom left) › Settings › Staff |
| Web channel (`/settings/web-channel`) | `/` | Account menu (bottom left) › Settings › Web channel |
| Gupshup (`/settings/gupshup`) | `/` | Account menu (bottom left) › Settings › Gupshup |
| Flows (`/settings/flows`) | `/` | Account menu (bottom left) › Settings › Flows |
| Maytapi (`/settings/maytapi`) | `/` | Account menu (bottom left) › Settings › Maytapi |
| BigQuery (`/settings/bigquery`) | `/` | Account menu (bottom left) › Settings › BigQuery |
| Google Sheet (`/settings/google_sheets`) | `/` | Account menu (bottom left) › Settings › Google Sheet |
| Google Slides (`/settings/google_slides`) | `/` | Account menu (bottom left) › Settings › Google Slides |
| Google Cloud Storage (`/settings/google_cloud_storage`) | `/` | Account menu (bottom left) › Settings › Google Cloud Storage |
| Exotel (`/settings/exotel`) | `/` | Account menu (bottom left) › Settings › Exotel |
| AI assistants (`/assistants`) | `/ai` | AI assistants |
| An AI assistant (`/assistants/:id`) | `/ai` | AI assistants › click a card |
| Library pages | `/library/:section` | The section named in the URL |
| Flows (`/flows`) | `/flows` | The page that opens |
| Log in, sign up, reset password | none | Not designed in the prototype; compare with the design system page (`/design-system`) instead |
