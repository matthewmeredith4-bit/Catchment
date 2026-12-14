# Brief, 14 December 2026: tycoon look, detail on zoom, "if nothing changes", and the Daily

Matt's words, as given in the session (spoken, lightly tidied only where a word was clearly mis-heard).

## First message

> So I'm trying to improve the catchment game, and the graphics really need improved to be much more of a, almost like a tycoon game visually. It just needs to make more sense and be simple, just for you to catch it. Like, it needs to be, there's a fine line between the complexity, but then also being simple enough that it makes sense, and that probably can be done visually to be a bit clearer. It needs to be so that when you zoom in, that's when you start to get detail. And it is basically like a small map of Northern Ireland that you can zoom in to see things like the Giant's Causeway. The current graphics look really, really stupid. Like just get the normal kind of thing where you'd zoom in on Google Maps and you would see a bit better. Obviously, the graphics wise, it's going to be that kind of sort of low poly, but not to the extent that you've got it at the minute, because it's extremely, extremely low poly. But if you zoom in, you should be able to see kind of make out where things are. The game also now needs a way so it shows you what happens if you do nothing. That's how the game should start, actually. It runs a quick simulation where it starts off now, and in 10 years time we see how bad, 10-20 years time we see how bad things get, and that should be modeled off of data. I should be like, oh, okay, we need to do something. What else do you think should be added to achieve a better game? As I'm sure you know yourself, the way games are, look at the way other games are built, other indie games that are really popular, and then compare this to that and see where we're lacking and the playability of it. I look at a lot of people online prompting games, and I don't know if it's fake. However, they seem to get a lot more success than I'm getting at the minute. So be creative, look what other ways there are to improve this, and get back to me.

The reply proposed, in order: the "if nothing changes" opening; detail that arrives as you zoom; play during the years; tycoon feedback (hospitals as buildings, ambulances on the roads); one headline score; one line and one action on the first screen; five-minute scenarios; a result card to share. All are listed in `docs/FEATURES.md`, section 7.

## Second message

> So I really like those ideas, and I think we should implement everything you've basically just suggested. While you're at it, I would like to fix the daily plan, and then also get back to me and let me know if there's anything else based on what you've added that should also change, or at least what you're planning on adding.

"The daily plan" was read as the Daily mode (marked Beta; `docs/FEATURES.md` recorded that a recent puzzle gave no move to make, and `docs/NEXT.md` listed its goal line on phones and its redesign).

## Decisions taken in the build (for Matt to confirm or change)

- The opening covers **ten years**, not twenty: the bank's population projections run to 2036. Twenty needs new NISRA rows.
- The opening is the same no-action run every grade is measured against, shown fast. Nothing is exaggerated; its end card says the model has no staff leaving, so the real picture is likely worse.
- After the opening the player chooses **fix today's system** or **build from scratch**. Design opened from the menu on a later visit still starts with an empty board, as before.
- A change part-way through a run: staff, care, GPs and ambulances change on the day; more beds open after `build_weeks_minor`, a hospital on a new site after `build_weeks_major`; building money already spent is not refunded.
- Scenario lengths are new bank rows (`v1_scn_*_years`, grade D, design). Stars use the bank's existing grade A and grade B ratios.
