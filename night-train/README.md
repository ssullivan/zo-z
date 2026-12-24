# Night train

One steam train crosses the country on a winter night: ten stations, 16:00 to 08:00, in about twelve minutes. It lives at
[zo-z.dev/night-train](https://zo-z.dev/night-train/). Open `index.html` in a browser. There is nothing to install or build.

- About forty people travel. They choose seats, talk, share food and fall asleep. When two strangers talk, each learns where the
  other is going. If one of them is asleep near their stop, a neighbour who knows will wake them. Nobody else can, except you.
- Click a sleeper to wake them, in the picture or on the plan. Hold the train for somebody who is late. The whistle (**W**) wakes light
  sleepers and clears deer off the line. Lower lamps make people sleepy.
- The engine has a fire, a boiler and a timetable. Snow that has fallen all evening lies in the cutting past Summit, and if there is
  enough of it the train sticks, and whoever is awake helps to dig.
- It runs through the other two worlds on the same night. It stops at [Lamplight](https://lamplight.zo-z.dev/) while the village is out in
  the street, then follows the bay under the beam of the [lighthouse](https://zo-z.dev/lighthouse/). If a boat is home by then, its
  skipper gets on at Harbour Road.
- `#night-2549` replays Christmas Eve 2026. Nights are counted in days from 1 January 2020. Without one you get tonight.

| File | What it does |
| --- | --- |
| `train.js` | The night: passengers, engine, stations. No browser needed. |
| `paint.js` | The country, the train and the light from its windows, pixel by pixel |
| `sound.js` | Wheels, steam, whistle and fiddle, synthesised |
| `../pixels.js` | Colours of the hours, noise and dithering, shared with the lighthouse |
| `../lighthouse/` | Supplies the village, the sea and the weather |
| `check.js` | `node check.js 30` plays 30 nights, and 12 more with somebody looking after everyone; `node check.js 1 2549` also prints a night's log |
