# Hosting Catchment for free (GitHub Pages)

Turn this on once and the game has a public web address that reads the live data bank. Then editing a cell in `bank/figures.csv` on GitHub changes the game, with no Claude plan needed.

1. Go to <https://github.com/matthewmeredith4-bit/catchment> and sign in.
2. Click **Settings** (top bar), then **Pages** (left menu).
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Set **Branch** to `main` and the folder to `/ (root)`, then click **Save**.
5. Wait a minute or two and refresh. GitHub shows the address, which will be `https://matthewmeredith4-bit.github.io/catchment/`.

Notes:
- GitHub Pages on a **private** repo needs a paid GitHub plan. On a free account, either make the repo public (Settings → General → Danger Zone → Change visibility) or keep sharing the Claude artifact version instead.
- The page reads `bank/figures.csv` and `bank/rules.csv` when it opens. If it can't, it uses the copy built into `index.html` and says so in **Sources and method**.
- After changing code in `src/`, run `node src/build.js` and commit the new `index.html`. Data-only edits in `bank/` need no rebuild.

## Changing a number without any AI
1. Edit the cell on github.com (see `bank/README.md`).
2. Add a row to `bank/changelog.csv` saying what changed and why.
3. Commit. The automatic check (Actions tab) validates the bank, and the live game picks up the change on its next load.
