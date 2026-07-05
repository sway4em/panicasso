# Scribble Grid

A fast-drawing memory duel for two players, playable on phones over the web.

## How it works

1. One player **creates a room** and gets a 4-letter code; the other **joins** with it.
2. The host picks a **game mode** (a set of 16 deliberately similar objects) and how many **seconds per drawing** (2-5s is brutal fun).
3. **Drawing phase** — the drawer sees each object name one at a time and has the time limit to sketch it, all 16 in a row.
4. **Guessing phase** — the drawings are shuffled into a grid. The other player picks an object by name, and the drawer must tap the scribble that matches. Correct = 1 point.
5. Roles swap so both players draw once. Highest score wins.

Because the drawings are shuffled, you can't just memorize positions — and with only a couple seconds per sketch, telling your "orange" from your "apple" is the whole game.

## Game modes

Ten prefilled sets of 16 lookalike objects: Round Things, Sea Creatures, Round Fruits, Bugs & Insects, Kitchen Utensils, Little Birds, Sports Balls, Small Critters, Long & Wiggly, and Tall & Thin. See `src/lib/modes.ts`.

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
