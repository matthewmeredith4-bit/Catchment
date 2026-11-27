# Hosting Catchment for free on GitHub Pages

GitHub Pages turns files in this repository into a public website at no cost.
Once it is on, the game loads the three data bank files straight from the
repository, so it keeps working without any Claude plan.

Nothing has been switched on yet. These are the steps for Matt to follow when
the game page exists (after run 2).

## Before you start: one thing to check

This repository already has a workflow file called `site.yml`. If Pages is
already turned on for the FDA decisions site, **do not change the setting
below**. A repository can only have one Pages site. In that case skip to
"If Pages is already in use".

To check: open the repository on github.com, click **Settings** (top right of
the repository menu), then **Pages** in the left-hand list. If you see "Your
site is live at ...", Pages is already in use.

## Turning Pages on (if it is not in use)

1. Open <https://github.com/matthewmeredith4-bit/fda-decisions-build>.
2. Click **Settings**, then **Pages** in the left-hand list.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Under **Branch**, choose `lab/catchment` and the folder `/ (root)`, then
   click **Save**.
5. Wait one or two minutes and refresh the page. GitHub shows the address,
   which will look like
   `https://matthewmeredith4-bit.github.io/fda-decisions-build/`.
6. The game will be at that address followed by `catchment/` once run 2 has
   added `catchment/index.html`. Until then the address shows the README.

Notes:

- On a free GitHub account, Pages only works for **public** repositories. If
  this repository is private, either make it public (Settings, General,
  "Change repository visibility") or keep using the Claude artifact link.
  Making it public shows everything in the repository to anyone, so check
  there is nothing private in it first.
- Step 4 publishes the whole branch, not only the game. That is fine for a
  public repository, since everything is visible anyway.

## If Pages is already in use

Two options, both free:

- **Simplest:** ask a Claude run to copy the `catchment/` folder into whatever
  folder the existing site publishes (for example `site/catchment/`), so the
  game appears at the existing address followed by `catchment/`.
- **Cleanest:** create a new public repository just for the game (for example
  `catchment`), copy the `catchment/` folder into it, and follow "Turning
  Pages on" there. The address becomes
  `https://matthewmeredith4-bit.github.io/catchment/`.

## How the game reads the data bank

The game page fetches three files that sit beside it:

```
data/figures.csv
data/rules.csv
data/changelog.csv
```

Because the page and the files come from the same website, no key, login or
server is needed. To change a number:

1. Edit the cell on github.com (see `data/README.md`).
2. Click **Commit changes**.
3. The automatic check runs (the **Actions** tab shows a green tick or a red
   cross within a minute or two).
4. Pages republishes on its own within a few minutes. Reload the game; if the
   old number still shows, do a hard refresh (Ctrl+Shift+R, or Cmd+Shift+R on
   a Mac).

## Limits worth knowing

- Pages sites are public. Do not put anything private in the published folder.
- GitHub's soft limits are 1 GB for the site and 100 GB of traffic a month,
  far more than this game needs.
- Pages only serves files. A public leaderboard that stores other people's
  scores would need a separate service; the game plan already notes this.
