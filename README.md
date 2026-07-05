# Panicasso

A fast-drawing memory duel for two players, playable on phones over the web.

## How it works

1. One player **creates a room** and gets a 4-letter code; the other **joins** with it.
2. The host sets the **seconds per drawing** (2-5s is brutal fun).
3. **Compose phase** — the player who is NOT drawing writes the 16 objects the drawer must draw (or loads one of the 10 template lists). This way you never draw a list you've already seen.
4. **Drawing phase** — the drawer sees each object name one at a time and has the time limit to sketch it, all 16 in a row.
5. **Guessing phase** — the drawings are shuffled into a grid that both players can see. The composer picks an object by name, and the drawer must tap the scribble that matches. Correct = 1 point.
6. Roles swap (now the other player composes and draws). Highest score wins.

Because the drawings are shuffled, you can't just memorize positions — and with only a couple seconds per sketch, telling your "orange" from your "apple" is the whole game.

## Template lists

Ten prefilled sets of 16 lookalike objects the composer can load as a starting point: Round Things, Sea Creatures, Round Fruits, Bugs & Insects, Kitchen Utensils, Little Birds, Sports Balls, Small Critters, Long & Wiggly, and Tall & Thin. See `src/lib/modes.ts`.

## Tech

- Next.js (App Router) + Tailwind, deployed on Vercel.
- Upstash Redis for cross-device game state; the client short-polls (~1s).
- Drawings are stored separately from the polled state to keep updates light.

## Local dev

```bash
npm install
cp .env.example .env.local   # fill in Upstash credentials
npm run dev
```

## Deploy

Push to a Vercel project and add the **Upstash Redis** integration from the Marketplace — it sets `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` automatically.

<!-- deployed via Vercel Git integration -->
