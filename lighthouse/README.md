# Lighthouse

One winter night at a lighthouse, 16:00 to 08:00, in about twelve minutes. It lives at [zo-z.dev/lighthouse](https://zo-z.dev/lighthouse/).
Open `index.html` in a browser. There is nothing to install or build.

- Six boats come home through a gap in a reef. Each skipper steers by where they *think* they are. The stream carries them off that
  line without their knowing, and only a sight of the light, the horn, the quay lamps or daylight puts them right. The chart shows
  what they believe, with a circle for how unsure they are. When the circle gets too big for a skipper's nerve, they stop and wait.
- The light turns by clockwork that runs down in 85 minutes, and its wick needs trimming. The keeper sees to both, sounds the horn
  in fog and rows out if a boat strikes. Some nights the keeper falls asleep. You can help, or give the keeper the night off and do it all.
- The tide is worked out for Eastport, Maine, from NOAA's constants, for that date. It covers and uncovers the rocks, sets the stream,
  and decides when a stranded boat will float. It assumes Eastern Standard Time all year.
- The beam is light scattered towards your eye along every line of sight, so it thickens in fog and flares as it swings over you.
- The village across the bay is [Lamplight](https://lamplight.zo-z.dev/), living through the same night: same lamps, same weather, same
  sky. Click it to go there.
- On Christmas Eve every boat carries a tree at the masthead. At New Year the harbour sounds its horns.
- `#night-2549` replays Christmas Eve 2026. Nights are counted in days from 1 January 2020. Without one you get tonight.

Hold **W** to wind, **T** to trim, **H** for the horn. Knock on the cottage to wake the keeper.

| File | What it does |
| --- | --- |
| `sea.js` | The night: boats, keeper, light, fog, tide. No browser needed. |
| `paint.js` | Water, beam, fog and everything else, pixel by pixel |
| `sound.js` | Sea, horn and bell buoy, synthesised |
| `village.js` | An exact copy of Lamplight's simulation |
| `tide.js`, `eastport.js` | The tide model from Brass tide, and Eastport's constants |
| `check.js` | `node check.js 60` plays 60 nights, and more with the light dark or failing; `node check.js 1 2549` also prints a night's log |
