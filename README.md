# Pressure Chamber

A place to put the things you haven't said yet.

**Live site:** https://claude.ai/artifact/Qf7TKfRMu937LnEn69jMMS (you'll need to be signed in to claude.ai)

Each thing you need to get off your chest becomes a bubble. It glows, it drifts, it sits with the others that feel the same way. The more heated it is and the longer you've been holding it, the bigger it gets. When you finally say it, or decide it isn't worth carrying anymore, you mark it and it changes.

You can keep a chamber to yourself, or share one with one other person. They can read what's in there and answer. Sometimes the answer is "I hear you". Sometimes it's "it's not what you think", and if that clears things up, you pop the bubble.

## What you can do in it

Vent. Type it out, pick how it feels (Fire, Ache, Warmth, Wonder, Chatter), who it's about, and how hot it is. Then let it go into the chamber.

Sort the room. Group bubbles by feeling, by person, by heat, by whether you've told them yet. Drag one somewhere and it stays pinned there.

Talk it through. Open a bubble to read it, reply, edit what you wrote, change the tags if they don't sit right anymore. Replies show up as little moons orbiting the bubble. Under your own replies you'll see whether the other person has read them yet.

Keep track. The Activity list shows what's changed since you last looked, and you can tick things off one at a time.

Play. There's a small sorting game in there too, with levels and ranks, for when you'd rather not think about any of it for a bit.

If you forget what a ring or a moon means, the **?** at the top explains every mark.

## Running it

It's plain HTML, CSS and JavaScript. No build step, nothing to install.

```
python3 -m http.server 8766
```

Then open http://localhost:8766.

Run on its own like this, it opens an example chamber with made-up bubbles. That's fine for poking at the layout and the physics. Saving, sharing a chamber and replies between two people all depend on claude.ai: the page is published there as an artifact and uses its built-in storage and sign-in. That part only works on the live page.

## Files

- `index.html` is the page itself: the header, the drawer you read bubbles in, the sheets that slide up.
- `style.css` is how it all looks.
- `app.js` is everything that moves. The bubble physics, sound, the game, replies, read receipts, and talking to the database.

## Sharing a chamber

Make a chamber, copy its code, and send it to the person you want in there. They open the page and join with the code. To actually reply or mark things as read, they need Contributor or Editor access to the page, which you give them from the Share menu on claude.ai. With view-only access they can look but nothing they do is saved.

## Privacy

Chambers are private unless you share them, and what's in them lives in the page's database, not in this code. Nothing personal is in this repo.
