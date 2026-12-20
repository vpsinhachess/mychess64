# MyChess64 Tournament Pairing (v5.0) - login + Supabase + permanent public archive

## What it does
* **Organisers and arbiters sign in** (email + password, Supabase Auth). Each tournament belongs to its creator; nobody else can read or change the private working copy.
* **Every pairing is published automatically** the moment it is created, with the previous round's results and standing. Public link: `https://www.mychess64.com/pairing/?t=CT-XXXXXX` (shown in the organiser screen, with Copy and WhatsApp buttons).
* **Public archive**: the home page lists and searches every published tournament (name, venue, ID). **No login is needed to view**, from any device, at any time.
* **Stored for ever**: published tournaments cannot be deleted (enforced in the database). Corrections are allowed and re-publish; every published version is also kept in `published_history`.
* Swiss, Round Robin, League, Knockout and Team events, tie-breaks, late entries, withdrawals, PDF/CSV export and JSON backups work as before.

## One-time setup (free, about 10 minutes)
1. Create a project at https://supabase.com (any name, region near India e.g. Mumbai/Singapore).
2. **SQL Editor > New query**: paste all of `supabase/schema.sql` and press **Run** (safe to run again).
3. **Project Settings > API**: copy the **Project URL** and the **anon public** key into `config/config.js` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`). The anon key is meant to be public; the database rules protect the data. Never put the `service_role` key in this app.
4. **Authentication > URL Configuration**: set *Site URL* to `https://www.mychess64.com/pairing/` and add the same address under *Redirect URLs* (needed for confirmation and password-reset emails).
5. **Authentication > Providers > Email**: keep *Confirm email* ON (recommended). For many users, set up your own SMTP (Authentication > SMTP) because the built-in mail sender is rate-limited.
6. Upload the whole `pairing` folder (keep the folder structure, including `vendor/`) to GitHub as `/pairing/`.

## Using it
1. Open `/pairing/`, **Create account** (choose Organiser or Arbiter), confirm the email, **Sign in**.
2. **Create tournament**: pairing for round 1 is published at once; share the public link.
3. Enter results, press **Generate next round**: the new pairing and the finished round's results/standing go public automatically.
4. Use **Publish Pairing / Publish Results** only to re-publish after a correction.

## Data safety
* Every change is saved online about half a second later and also on the device. If the internet drops, the page says so and retries.
* Each save carries a revision number. If the same tournament is changed from two places, the later save is refused and the latest version is loaded (nothing is silently overwritten).
* **Export > Full backup** gives a signed `.json` file; **Import** restores it.

## Security notes
* Row Level Security: owners read/write only their own private tournaments; anyone can read only `published`; nobody can write `published` except through the `publish_tournament` function, which checks ownership.
* The app runs only on the addresses in `ALLOWED_HOSTS` (config.js).
* Passwords are handled by Supabase (never stored or seen by this app).

## Known limits
* Pairing follows FIDE Dutch principles but is not a certified implementation; for rated events verify with an approved program (e.g. JaVaFo). In very long Swiss events (rounds close to players-1) a round can have no legal pairing; the app then says so and you can reduce rounds or pair manually.
* PDF export prints Latin letters only (use CSV for Hindi names).
