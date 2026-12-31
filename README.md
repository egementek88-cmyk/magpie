# Magpie

Trivia for a group of friends, made for iPhone as a Home Screen web app. 22 categories, 12 kinds of question, a daily ten, spaced review, a leaderboard and live lobbies.

## Two looks

The game has two looks that share every question, rule and screen: **the tray** (`src/looks/tray`) and **the illustrated world** (`src/looks/world`). `npm run build` and `npm run preview` make the first; `VITE_LOOK=world npm run build` and `npm run preview:b` make the second. To keep only one, delete the other folder; to keep the world, also point the two `#look` lines in `package.json` at it.

## Run it

    npm install
    npm run dev        # single-device mode, no server needed
    npm test           # scoring of every question, and the database rules in a local Postgres
    npm run build      # the site, in dist/

Without Supabase keys the app runs on one device, with bots instead of online lobbies.

## Go online

1. Create a free project at supabase.com. Open **SQL Editor**, paste `supabase/schema.sql`, and run it.
2. In **Authentication > Sign In / Providers > Email**, turn off **Confirm email**. The free plan can send only a few emails an hour, so confirmations would block friends.
3. In this repository, open **Settings > Secrets and variables > Actions > Variables** and add `SUPABASE_URL` and `SUPABASE_ANON_KEY` (project settings, API). The anon key is meant to be public; the database rules protect the data.
4. Optional nightly backup: add the service role key as the *secret* `SUPABASE_SERVICE_KEY`. Never put it in a variable or in the code.
5. In **Settings > Pages**, choose **GitHub Actions** as the source. Then run the **Launch** workflow under **Actions** and pick a look. On a free GitHub account, Pages needs a public repository.
6. In Supabase, set **Authentication > URL Configuration > Site URL** to the address of your page, so password reset links work.
7. Open the page and create **your own account first**: the first player becomes the admin, and that device copies the question pool into the database. The invite code for friends is on your **You** tab.

On iPhone: open the link in Safari, tap Share, then **Add to Home Screen**.

## Questions

Written questions live in `content/*.txt`, one per line:

    mc 2 | Question? | right; wrong; wrong; wrong | short explanation ++ longer one | topic or https://source

`mc` choice, `odd` odd one out, `tf` true or false (`T` or `F`), `ord` in order (add `| First label; Last label`), `pair` a=b; c=d, `sort` two groups, `multi` +right; -wrong, `sl` answer; min; max; step; unit, `pin` lat,lng; name, `clue` answers then four clues, `tap` scene:part. The number is the difficulty, 1 to 3. End a line with `| x=2027-12-31` to let it expire.

The text after ` ++ ` appears when a player taps **Look into it**, and every question needs one. A web address as the source, or `| k=cia` (see `CHECKS` in `src/lib/pool.ts`), shows as "Checked with", so use them only for sources you really compared. A plain topic becomes a "Read more" link to a reference work.

Run `npm run content` after editing. Flags, capitals, borders, maps and constellations are generated from open data in `tools/build-content.mjs`. Friends can also add questions inside the app; the admin approves them.

Every category holds about 130 to 165 questions (current affairs about 60). Extra flags, capitals, borders and pictures wait in reserve: raise `TARGET` in the builder to release them. The build stops if capitals, borders, areas, currencies or elements disagree with the data in `content/reference`; accepted differences are listed in `accepted.txt`.

Changing the wording of a prompt or answer gives the question a new id, so players meet it as new. Fixing an explanation does not.

## How scoring works

- A first answer earns up to 10, 20 or 30 points by difficulty. Repeats earn nothing, except recovering a missed question when it is due.
- Rating is first-answer accuracy weighted by difficulty, pulled towards 300 until there is enough evidence.
- Missed questions return after 1 day, then 3, 10, 30 and 90.
- You earn nothing on questions you wrote.
- Phones work out whether an answer is right, so a determined friend could cheat. Points, first tries and lobby timing are decided by the database.

## Languages

Interface text goes through `t()` in `src/lib/i18n.ts`, with English as the key. Country names in German, Turkish and Hungarian are already in the `world-countries` package.

## Credits

Maps: Natural Earth. Flags: flag-icons (MIT). Cities: GeoNames through all-the-cities. Countries: world-countries (ODbL). Stars: d3-celestial (BSD). Checks: CIA World Factbook data (public domain), periodic-table-data (MIT). Fonts: Caprasimo and Atkinson Hyperlegible Next (OFL). Photos: Wikimedia Commons, credited on each question.
