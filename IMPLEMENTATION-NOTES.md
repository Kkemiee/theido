# THEIDO revision notes

Marketplace enquiries, in-platform messaging, WhatsApp notifications, bookings and commission, and My Wedding Journey.

The project is still a frontend-only prototype (HTML, CSS and vanilla JavaScript, no backend). All new data is kept in the browser's localStorage under the key `theido_db_v2`. Every payment, WhatsApp message and email is simulated and labelled as such on screen.

## How to try it

Open `index.html` through a local web server (for example `python3 -m http.server`) so localStorage works the same on every page.

1. Go to Wedding Vendors, pick a vendor and press **Enquire Now**.
2. Use the bell menu to switch the demo role to **Vendor**, then reply and send a quotation from Messages.
3. Switch back to **Couple**, accept the quotation, pay the deposit at checkout and approve the simulated payment.
4. Open Budget Tracker to see the booking added automatically, and Admin > Reports to see the commission.

Admin > Settings > Reset demo data restores the sample data.

## Files changed

| File | Change |
| --- | --- |
| `data.js` | Added packages, booked dates, budget ranges, sample commission rate, payment fee samples, booking statuses, WhatsApp templates, checklist template, journey stages, budget categories, sample RSVPs |
| `script.js` | Notification bell on every page, date and budget filters, vendor profile without direct contact details, Enquire Now form, role tracking on login and register, shared helpers. Old couple, vendor and admin page code moved to the new files |
| `style.css` | New styles appended at the end (bell, messaging, quotations, checkout, calendars, planner, charts, responsive rules) |
| `vendors.html` | Wedding date and budget filters |
| `vendor-profile.html` | Packages section, availability check, Enquire Now box. Phone, WhatsApp, call, Instagram and website buttons removed |
| `couple-dashboard.html` | Rebuilt as the customer dashboard with My Wedding Journey |
| `vendor-dashboard.html` | Rebuilt with enquiries, messages, quotations, bookings, calendar, packages, payouts, commission, WhatsApp settings, notifications. Profile, gallery and renewal kept |
| `admin-dashboard.html` | Added enquiries, conversations (audited), bookings, payments, payouts, commission rates, refunds, disputes, WhatsApp, templates, reports, notifications. Existing panels kept |
| All other pages | Load `store.js` so the bell works everywhere |

New files

| File | Purpose |
| --- | --- |
| `store.js` | Simulated backend. Enquiries, messages, quotations, bookings, payments, webhook confirmation, commission, payouts, refunds, notifications, WhatsApp log, reminders, audit log, seed data |
| `market.js` | Messaging inbox, quotation cards and form, checkout page, vendor dashboard, admin dashboard |
| `journey.js` | Customer dashboard and My Wedding Journey |
| `checkout.html` | Booking checkout |

Digital invitations, the invitation editor, the Money Gift add-on, inspiration pages, vendor registration and trial codes are unchanged.

## New features

Marketplace
- Search filters for wedding date (hides vendors booked that day) and budget (matches package prices).
- Vendor profiles show packages, starting price, a date availability check and a response-time badge based on real reply times (needs 3 or more enquiries).
- Enquiry form with validation. Creates an enquiry, a linked conversation, notifications for both sides and a WhatsApp alert for the vendor.
- Messaging with timestamps, Seen and Sent markers, unread counts, PDF and image attachments (5 MB limit, file name only in the demo), and a status stepper.
- Phone numbers, emails and WhatsApp links typed into messages are hidden until a booking is confirmed. Contact details appear only after booking.
- Quotations with every field from the brief. Customers can accept, request changes, ask a question or decline. Expired quotations cannot be accepted.
- Checkout with deposit or full payment, payment method, processing fee, cancellation policy and final amount. Commission is shown in a collapsed internal section.
- Payment stays Pending until a simulated provider webhook confirms it. A failed payment does not confirm the booking. The webhook is idempotent.
- Booking reference generated after confirmed payment. Balance payments, service completion, cancellation, refund review and commission reversal.
- All ten booking statuses from the brief.

Notifications and WhatsApp
- Bell with unread count, dropdown, full history and links to the right enquiry or booking.
- Vendor WhatsApp settings with country code, number, OTP verification, opt-in consent with timestamp, per-alert preferences and reminder schedule.
- Seven WhatsApp triggers plus response reminders, using template text with only the needed details and a secure link.
- Duplicate alerts within 15 minutes are suppressed. Failures can be simulated, retried and fall back to email. If WhatsApp is off, website and email are used.
- Reminders after 1, 6 and 24 hours fire once each. A demo clock lets you test them.

Commission and admin
- Commission rate per category, editable by admin (10% sample). A booking keeps the rate in force when its quotation was accepted.
- One calculation function used by checkout, commission records, vendor views and reports. Gross amount, commission, processing fee and vendor net are stored separately. A RM3,000 booking gives RM300 commission and RM2,700 to the vendor.
- Admin can open a private conversation only with an allowed role, a reason, a case reference and a justification. Every view or denial is logged.

My Wedding Journey
- Three-step setup wizard (couple, multiple events, budget) with optional fields that can be skipped.
- Overview with names, countdown, events, budget figures, progress ring, current stage, overdue and upcoming tasks, appointments, payments and activity.
- Checklist with 57 ready-made tasks in the nine categories from the brief, due dates calculated from the wedding date, filters, sorting, add, edit, duplicate, delete, status, assignee, notes and attachments. Categories can be added, renamed and removed.
- Budget tracker with allocations, estimated, actual, paid, outstanding and available amounts, over-budget warnings and charts.
- Confirmed THEIDO bookings sync into the budget once (keyed by booking reference). A matching estimate is marked as replaced so it is not counted twice. Enquiries and unaccepted quotations are never counted. Bookings made elsewhere can be added manually.
- Timeline of the eight stages. Progress comes from task completion, not the date.
- Calendar with appointments, deadlines, payment dates and wedding events. Add, edit and delete entries.
- Guest list with groups, invited status, RSVP and notes. RSVP sync from the invitation updates matching names instead of creating duplicates.
- Partner invitation, a switch to work as bride or groom, and an activity history showing who changed what.
- Website and email reminder preferences for tasks, payments, bookings and RSVP.

## Simulated only

- Accounts and login. The demo role is chosen in the bell menu or on the login page.
- Payments, payment gateway pages, webhooks, payouts and refunds.
- WhatsApp sending, number verification codes, delivery status and template approval.
- Emails (logged, not sent).
- File uploads (only file names are kept).
- Partner acceptance and the second partner's session.
- Listing views and invitation views (sample numbers).

## Backend still required

- Database with tables for users, couples, weddings and collaborators, vendors, packages, availability, enquiries, conversations, messages, attachments, quotations, bookings, payments, commission ledger, payouts, refunds, disputes, notifications, WhatsApp opt-ins and delivery log, audit log, tasks, expenses, guests and calendar entries.
- Authentication and role-based access so couples see only their wedding, partners see only shared workspaces, vendors see only their own enquiries and bookings, and admin access to conversations is permission checked and logged on the server.
- Server-side validation, contact masking and rate limiting for messages.
- Payment provider integration with signed webhooks and idempotency keys. Never store card data.
- WhatsApp Business Platform Cloud API with approved utility templates, an authentication template for number verification, delivery webhooks, a retry queue and email fallback.
- Scheduled jobs for vendor response reminders and couple reminders.
- Secure file storage with type and size checks and malware scanning.
- Email service (transactional).
- Secrets kept on the server only.

## Payment provider findings (checked November 2026)

THEIDO collects money from couples and owes most of it to vendors, so it needs a marketplace product with vendor onboarding, split settlement and payouts, not just a checkout gateway. Options that publicly describe marketplace features in Malaysia:

- **Fiuu** (formerly Razer Merchant Services) offers a Marketplace Payment product with sub-merchants and split transactions. It needs custom setup and pricing.
- **Billplz** lists Split Rules (split each payment at collection) and Payment Orders (programmatic payouts to bank accounts).
- **Stripe Connect** supports FPX for Malaysian platform accounts. FPX payout timing is listed as 5 business days and needs a Business Registration Number. Local e-wallet coverage is narrower than local gateways.
- **Xendit xenPlatform** offers sub-accounts and split rules. Split payments for Malaysia must be activated by Xendit on request, and card support for owned sub-accounts in Malaysia is limited.

Recommendation: shortlist Fiuu and Billplz first for local payment coverage, then confirm in writing that the account can hold funds until the service is delivered, pay vendors on a schedule, reverse commission on refunds, and handle deposits plus balance payments. Also confirm whether THEIDO needs any Bank Negara Malaysia approval for holding customer funds before choosing escrow-style flows.

WhatsApp costs: Meta charges per delivered template message by category and country, and from 1 October 2026 utility templates are charged even inside the 24-hour customer service window. Budget for every vendor alert, and keep the alert preferences and duplicate suppression in production.

## Recommended next steps

1. Choose the payment provider and confirm marketplace payout terms.
2. Build the backend (for example Supabase or Firebase for speed, or Node with PostgreSQL) using the tables above.
3. Replace `store.js` calls with API calls one area at a time, starting with accounts and enquiries.
4. Register a WhatsApp Business account and submit the eight templates for approval.
5. Write the privacy policy and terms (PDPA, conversation monitoring, refunds, commission) before collecting real data.
6. Test with a small group of real vendors before opening payments.

---

# Animated e-cards (prototype, added 20 Nov)

One structure for every design, copied from the Islamic (5) sample: cover seal with Open button, doors part, title reveal, scrolling sections (parents and message, venue/date/time with Save the Date, programme, prayer and hashtag, countdown, gallery, RSVP and wishes, contact), a five-icon bottom bar (Contact, Music, Location, Gift, RSVP) with pop-up sheets, and the music credit at the bottom. Designs differ only in colours, fonts, artwork and motion.

## How to try it

Run `python3 -m http.server` in this folder, then open `invitations.html`. The new "Animated E-Cards" block is above the old designs. Preview a design, press **Use This Design**, edit, choose music (a credit pop-up appears), then **Publish** and open the link. Guests' RSVPs and wishes appear under **View RSVP Responses** in the editor.

## New files

| File | Purpose |
| --- | --- |
| `ecard-data.js` | The central list: collections, templates (one entry per design version), music tracks, sample text, storage helper. Add, hide, retire or replace a design here only |
| `ecard.html`, `ecard.css`, `ecard.js` | The guest-facing e-card and its engine. Shared by every design |
| `ecard-editor.html`, `ecard-editor.js`, `ecard-editor.css` | The couple's editor with live phone preview, music picker and credit pop-up, photos, Money Gift, save, publish, responses |
| `ecard-catalogue.js` | The e-card block on `invitations.html` (collection tabs, preview, use design) |
| `music/` | 12 tracks from freetouse.com, converted to 112 kbps MP3 (1.5 to 3.2 MB each) |

Changed: `invitations.html` only (a stylesheet link, one `div`, two script tags, and a heading for the old static designs). Registration, login, payments, marketplace and the old editor are untouched.

## Templates and versions

Each entry in `ECARD_TEMPLATES` is one version of one design. A published invitation stores `templateId` and `templateVersion`. New customers get the latest published version; existing invitations keep theirs. Status `retired` hides a design from new customers but still serves it. The editor does not yet offer "update to the new version".

## Music credit

Format is the same for every track (see `ecardCreditLines`): "Music track: TITLE by ARTIST", "Source: https://freetouse.com/music", "Music for Video (Free Download)". It shows in a pop-up when a track is selected, in the music sheet, and at the bottom of the invitation. The site's licence terms must still be checked before launch.

## Simulated only (needs the backend)

- Invitations, RSVPs and wishes are stored in this browser's localStorage (`theido_invites_v1`). A guest on another phone cannot see a published invitation yet.
- No per-invitation WhatsApp link preview (names, date, thumbnail): this needs a server to generate the page's preview tags.
- No RSVP confirmation by WhatsApp or email; the confirmation is on screen.
- Photos are resized and kept in the browser (up to 6). Production needs file storage.

## Not built yet

- Only one design (Emerald Arch, Islamic) exists. The other 29 are not started. Classic and Cultural show "coming soon". Their cards are English only.
- The couple dashboard's "My Invitations" table is still the old sample data and does not list e-cards.

---

# Brand banner and Lily Garden e-card (added 9 Dec)

## Brand banner (homepage)

The original THEIDO video is shown unchanged at the top of `index.html` (`assets/theido-banner.mp4`). It plays and loops on its own, muted, because browsers only allow muted autoplay. Background music (Married Life by Aylex, credited under the banner) starts on the visitor's first tap, click or key press, because browsers block sound until the visitor interacts. A speaker button turns the music off and on, and the music pauses when the banner is scrolled out of view or the tab is hidden. To change the track, edit the `src` of `<audio id="bn-music">` in `index.html`.

The original THEIDO logo (`assets/theido-logo.png`, taken from the Islamic PDF without changes) appears at the bottom of every e-card under "Direka oleh" / "Made with".

## Lily Garden (second Islamic design)

Based on the Islamic PDF mock-up, with these fixes. Text sits on soft panels so it never runs into the flowers. The yellow-green buttons and countdown became plum. Times New Roman became Cormorant Garamond and Pinyon Script. Programme times stay on one line ("12:30 tengah hari"). Spacing is the same on every screen. The address and small text are larger. The "&" is bigger. The cover uses the same pink family as the rest.

All flowers (lily of the valley and white anemones) are drawn in SVG for THEIDO, so there is no stock image licence to worry about. Lily sprays sway gently.

| File | Change |
| --- | --- |
| `ecard-data.js` | New template `isl-lily-garden` (version 1) plus its drawing functions |
| `ecard.js` | Optional design layers: `heroArt` (the arched name frame), `coverArt` (flowers on the opening doors) and optional theme colours. Sample gallery photos now follow the design's colours |
| `ecard.css` | Hard-coded gold colours became theme variables with the old values as defaults, so Emerald Arch looks exactly as before |
| `ecard-catalogue.js`, `ecard-editor.css` | Catalogue thumbnails use each design's own colours and show the arch frame |

Every design still uses the same structure. The new options are extra layers a design may use, not a new layout.

---

# Champagne & Ivory theme (added 9 Dec)

The whole site now uses the Champagne & Ivory palette: warm ivory background #F8F4EC, white navigation, deep taupe primary buttons #8C735B, champagne accents #C5A77D, dark brown headings #463B32, warm grey body text #77716A, soft cream cards #FFFCF7 and light beige borders #E8DCCB.

Other style changes: Jost for body text (Cormorant Garamond stays for headings), uppercase letter-spaced buttons and menu, fine champagne lines on section labels, arch-shaped feature images, a champagne frame around the hero arch, a stats row in the hero, a dark brown call-to-action and footer, and the same palette in all dashboards. Category and article artwork was recoloured to match.

Not changed: the THEIDO wordmark in the header, the banner video, the logo image, the static invitation templates and the e-card designs (Emerald Arch, Lily Garden).

The theme lives in one block at the end of `style.css` (search for "THEME: CHAMPAGNE & IVORY"). Change the colours in its `:root` to adjust the whole site.

# Burgundy & Champagne theme (added 9 Dec)

This version replaces the taupe with deep burgundy #6E1F33, a darker wine #2A0F18 for the footer, dashboard sidebar and call-to-action, champagne gold #C5A77D for details, and a soft blush tint in the hero and section backgrounds. Extra touches are a thin burgundy and gold line above the menu, gold gradient text in the hero, and burgundy gradient buttons. The settings are in the "THEME: BURGUNDY & CHAMPAGNE" block at the end of `style.css`. The logo, banner video and e-card designs are unchanged.

# Aurora theme and language update (added 9 Dec)

This replaces the Burgundy & Champagne look. Midnight sections (hero, vendor categories, page headers, call-to-action, footer, dashboard sidebar) have soft moving aurora light and a faint grid. Light pearl sections use white rounded cards. The signature accent is a champagne > rose > lilac gradient on buttons, highlights and lines. Headings use Sora, body text uses Manrope, and one italic word per heading uses Cormorant Garamond. The theme is the "THEME: AURORA" block at the end of `style.css`.

Not changed: the THEIDO wordmark, the banner video, the logo image and the invitation and e-card designs.

Language: the website is in English, including the sample invitations and dashboard sample data. Malay wedding terms such as akad nikah, sanding and pelamin are kept as normal Malaysian wedding words. Both invitation editors now have a "Card language" option (English or Bahasa Melayu, English by default). It changes the card's labels, the event type list and the sample wording. The e-card preview on the Invitations page also has English and Bahasa Melayu buttons for every design.

# Batik theme (added 9 Dec)

This replaces the Aurora look. It is built on batik colours and hand-drawn batik motifs (bunga raya, kawung, awan larat, pucuk rebung and parang), all drawn as SVG in `style.css` so they can change colour.

Colourways: Nila (indigo, default), Soga (brown), Pucuk (green) and Ungu (plum). Visitors switch with the "Batik" swatches at the bottom-left. The choice is saved in the browser and the whole site fades to the new colours.

Movement and effects (all in `batik.js`, loaded on every page except the e-card viewer):
- a rotating batik medallion in the hero and in the vendor call-to-action, with petals that slowly change colour
- a gold batik spotlight that follows the mouse in the hero and page headers (it drifts on its own on phones)
- two scrolling word bands under the hero
- cards that tilt toward the mouse, batik prints that zoom on hover, buttons that pull toward the mouse
- sections and cards that slide in as you scroll, a scroll progress line at the top
- a cursor ring and a small burst of batik flowers on each click (computers only)
- a drag-to-scroll strip of invitation designs on the homepage

Everything turns off for visitors who choose "reduce motion" in their phone or computer settings.
Fonts: Fraunces for headings, Plus Jakarta Sans for text. The THEIDO wordmark, banner video, logo image and invitation designs are unchanged.

# Batik invitation designs (added 9 Dec)

Two new static invitation designs, Batik Kain (cream cloth, indigo pucuk rebung borders, red bunga raya) and Batik Nila (deep indigo, gold borders, red bunga raya). They are the first two templates in the list and are shown in the homepage hero. Their colours follow the batik colour the visitor picks (Nila, Soga, Pucuk or Ungu). On phones the colour switcher now shows one swatch and opens when tapped.

# Pastel Batik theme (added 9 Dec)

This softens the Batik theme into an exclusive pastel look. All the movement stays. Light pastel backgrounds with fine batik prints, thin champagne-gold lines and soft shadows replace the dark sections, thick black outlines and offset shadows. Headings use Cormorant Garamond and body text uses Jost.

The hero now has a batik arch with a drifting bunga raya print, two bunga raya sprays that sway gently, and pastel petals that drift down the hero. The vendor call-to-action has a large bunga raya spray. The marquee bands are straight and quieter.

Colourways: Blush (default), Sage, Lilac and Biru (powder blue). The batik invitation cards follow the chosen colour. The choice is saved under `theido_kw2`. The theme is the "THEME: PASTEL BATIK" block at the end of `style.css`.

# Hero picture and music update (added 9 Dec)

The hero picture stands out more. It has a soft white glow behind the arch, a deeper arch colour with a light shimmer that sweeps across it, a thicker gold frame, larger invitation cards with a fine gold edge, deeper-coloured bunga raya sprays and twinkling gold sparkles.

Banner music keeps playing while the visitor scrolls the homepage. It fades out when they open another page, and pauses when they switch to another tab or app. Once the banner scrolls out of view, a small "Music" button appears at the bottom-right so visitors can still turn the music off or on.

# Meeting fixes (10 Dec)

From the review of the phone view:
- Header and footer now show the THEIDO logo (cut from the original logo, `assets/theido-wordmark.png` and a light version for the footer).
- "Free Digital Invitations" label is centred in the hero.
- Homepage Digital Invitations is now two boxes, 2D Invitation Cards and 3D Animated E-Cards, each linking to its part of the Invitations page (`invitations.html#cards-2d` and `#cards-3d`). The Invitations page has the same two choices at the top.
- Vendor categories are app-style icon buttons (4 per row on phones, 6 on computers).
- Phones get an app-style tab bar at the bottom (Home, Invitations, Vendors, Ideas, Account).
- Featured vendors work as paid advertising: one "Vendor of the Day" spotlight plus a sideways strip of featured vendors. The order rotates every day. Cards show only picture, category, name, location, starting price and View Profile.
- Explore by Location is removed from the homepage. A "States" menu in the header lists all states and opens the vendor list for that state.
- Inspiration is a sideways scrolling strip.
- The vendor call-to-action is a bold dark panel with benefits, a sample vendor dashboard and two buttons (List Your Business, Vendor Log In). List Your Business opens the vendor registration page, now titled "Register as a Wedding Vendor".
- Log In has three role cards (Couple, Wedding Vendor, Admin). Register has Couple and Wedding Vendor. Choosing Wedding Vendor sends the person to vendor registration. `login.html?as=vendor` preselects a role.

New sample 3D e-cards: Ivory Rose (Classic) and Songket Diraja (Cultural, with a wau bulan and bunga manggar). Both support English and Bahasa Melayu. Designs can now carry their own sample names and wording (`sample` and `sampleText` in `ecard-data.js`).
