# Hosting Catchment for free (GitHub Pages)

Turn this on once and the game has a public web address. Figures live in `bank/figures.csv`; after editing one, rebuild the page (see below).

1. Go to <https://github.com/matthewmeredith4-bit/catchment> and sign in.
2. Click **Settings** (top bar), then **Pages** (left menu).
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Set **Branch** to `main` and the folder to `/ (root)`, then click **Save**.
5. Wait a minute or two and refresh. GitHub shows the address, which will be `https://matthewmeredith4-bit.github.io/Catchment/`.

Notes:
- GitHub Pages on a **private** repo needs a paid GitHub plan. On a free account, either make the repo public (Settings → General → Danger Zone → Change visibility) or keep sharing the Claude artifact version instead.
- The game is `v1/index.html`; the root `index.html` redirects there. It carries a copy of the bank rows it uses, made when it is built.
- After changing code in `v1/` or a figure in `bank/`, run `node v1/build.js` and commit the new `v1/index.html`. (Unlike the archived v4.1 page, v1 does not yet read `bank/` live when it opens.)

## Changing a number without any AI
1. Edit the cell on github.com (see `bank/README.md`).
2. Add a row to `bank/changelog.csv` saying what changed and why.
3. Commit. The automatic check (Actions tab) validates the bank. Then rebuild the page (`node v1/build.js`) so the game picks up the change.
