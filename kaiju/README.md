# Kaiju

Something enormous walks out of the sea and into Port Averil, 16:00 to 08:00, in about twelve minutes. It lives at
[zo-z.dev/kaiju](https://zo-z.dev/kaiju/). Open `index.html` in a browser. There is nothing to install or build.

- It is not attacking. Each night it has one of four reasons for coming ashore, and it acts only on what it can see, hear and
  step on. The log gives you clues. The morning tells you.
- You have the city switchboard. With the street lights on, it can see its own feet. The siren gets people to the shelters, and it
  hates the noise. The guns only make it angry. The horn carries out to sea. The big wheel plays a waltz.
- Leave the switchboard alone and the Mayor and the Colonel will do what they think best.
- When it is tired it lies down among the buildings and sleeps, and the city goes about on tiptoe until first light.
- Nobody is ever hurt. It will not put its foot down on a house with somebody in it, and `check.js` makes sure of that.
- It runs on the same night as the other worlds, with the same weather. The lighthouse on the horizon is
  [the lighthouse](https://zo-z.dev/lighthouse/), and if the keeper sounds the horn for fog, it hears.
- `#night-2549` replays Christmas Eve 2026. Nights are counted in days from 1 January 2020. Without one you get tonight.

| File | What it does |
| --- | --- |
| `kaiju.js` | The night: the visitor, the city and the switchboard. No browser needed. |
| `paint.js` | The city, the light in it, and the creature, built from rounded limbs every frame |
| `sound.js` | Footsteps, calls, sirens and the waltz, synthesised |
| `../pixels.js` | Colours of the hours, noise and dithering, shared with the other worlds |
| `../lighthouse/` | Supplies the weather, the fog and the light on the horizon |
| `check.js` | `node check.js 30` plays 30 nights five ways, from gently to very badly; `node check.js 1 2549` also prints a night's log |
