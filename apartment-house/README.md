# Apartment house

An old house in Eastmere with its front wall off: twelve households, 16:00 to 08:00, in about twelve minutes. It lives at
[zo-z.dev/apartment-house](https://zo-z.dev/apartment-house/). Open `index.html` in a browser. There is nothing to install or build.

- At dusk nobody here has ever met a neighbour. Sound goes through floors and walls and up the stairs; smells drift up from the
  kitchens. Nobody acts on anything that has not reached them that way, and shy people take longer to knock.
- You are the house. Click a flat to leave its door open, so that more gets in and out. Keep the stair light on, and people who pass
  each other will stop. Pull the fuse, and whoever is awake comes out with a candle. Open doors also wake people up.
- Rings are sounds: a ring only shows in rooms where it can be heard. Haze is smell. With the sound on you hear the house from
  whichever flat you point at, through the same walls.
- It runs on the same night as the other worlds. Somebody here is waiting for a passenger on the
  [night train](https://zo-z.dev/night-train/), which comes in behind the house at about eight minutes past seven. If that passenger
  missed the train, the telephone rings in the hall, and somebody has to hear it.
- `#night-2549` replays Christmas Eve 2026. Nights are counted in days from 1 January 2020. Without one you get tonight.

| File | What it does |
| --- | --- |
| `house.js` | The night: people, walls, smells, wiring. No browser needed. |
| `paint.js` | The rooms and the light in them, pixel by pixel |
| `sound.js` | Everything you can hear through a wall, synthesised |
| `../pixels.js` | Colours of the hours, noise and dithering, shared with the other worlds |
| `../lighthouse/`, `../night-train/` | Supply the weather, the boats and the train |
| `check.js` | `node check.js 30` plays 30 nights, then 12 more with each kind of help; `node check.js 1 2549` also prints a night's log |
