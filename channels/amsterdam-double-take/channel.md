# Amsterdam Double Take

**You pass it every day. Look again.**

An English animated fact series for Amsterdam residents. Each reel opens with one surprising fact about a familiar place, demonstrates how it works and ends with something viewers can spot there today.

**Profile copy**

> The Amsterdam you walk, cycle and ride through.  
> One familiar spot. One detail you missed.  
> Which street should we do next?

## Season one

| No. | The ordinary moment | What changes on a second look |
| --- | --- | --- |
| [01](../../reels/ams-double-take-01/reel.yaml) | Taking the shortcut to Ten Katemarkt | A tram moves sideways through De Hallen. |
| [02](../../reels/ams-double-take-02/reel.yaml) | Waiting at Weesperplein | A planned metro line explains the space below the platform. A Cold War shelter explains the toilets. |
| [03](../../reels/ams-double-take-03/reel.yaml) | Meeting a friend at Badhuis | The queue on Javaplein used to be for a wash. |
| [04](../../reels/ams-double-take-04/reel.yaml) | Locking up at Centraal | A boat can pass above your bike on one side. On the other side, you can walk on the roof. |
| [05](../../reels/ams-double-take-05/reel.yaml) | Walking uphill at NDSM | Turn the camera sideways to see the studios under a ship launch. |
| [06](../../reels/ams-double-take-06/reel.yaml) | Crossing the Prinsengracht | In 2018, the water authority helped ice form and then sent an icebreaker. |
| [07](../../reels/ams-double-take-07/reel.yaml) | Walking in Vondelpark | Dry willow wood gives tree roots a path under the pavement. |
| [08](../../reels/ams-double-take-08/reel.yaml) | Cycling through the Rijksmuseum | A museum entrance was once proposed in the middle of the bike route. |
| [09](../../reels/ams-double-take-09/reel.yaml) | Sitting on the Torensluis | A prison survives below the footprint of a demolished tower. |
| [10](../../reels/ams-double-take-10/reel.yaml) | Crossing onto Haveneiland | A neighbourhood rose from the lake one thin layer of sand at a time. |
| [11](../../reels/ams-double-take-11/reel.yaml) | Looking across the water at Schoonschip | Forty-six households share one electricity grid connection. |
| [12](../../reels/ams-double-take-12/reel.yaml) | Walking past the water lilies at Westergas | Two circular gardens follow the bases of old gas holders. |
| [13](../../reels/ams-double-take-13/reel.yaml) | Walking through the base of Kleiburg | Storage moved upstairs and freed space on the ground floor. |
| [14](../../reels/ams-double-take-14/reel.yaml) | Crossing the Korte Prinsengracht | A groove in a lock wall records an old dike height above the city reference. |

## Directing the series

- Lead with a verifiable local fact in the first few seconds. Say the place name naturally. Keep the Dutch spelling on screen.
- Give the viewer time to guess. Demonstrate the answer with movement. Stay in one place long enough to show cause and effect. The closing frame should change how the opening reads.
- Skip fictional errands, characters and dialogue. Use the site, its machinery, its dates and its surviving details to structure the explanation.
- Use an overhead or cutaway Three.js set, warm paper signs, dark petrol shadows and mint metalwork. Reserve amber for the moving part. A double bicycle bell marks the change of view. Leave the first frame free of intros.
- Keep the storytelling conversational. Aim for 45–55 seconds. Use a single local observation as the caption question. Check period reconstructions against the sources in the episode file.
- The [depot transfer](https://www.dehallen-amsterdam.nl/historie) is shown with a miniature inspired by [Amsterdam's early electric trams](https://www.museumtramlijn.org/collectie/amsterdam/) and [the former depot](https://vitrine.metabotnik.com/de-hallen-amsterdam-van-tramremise-aan-de-rand-van-de-stad-tot-bruisend-centrum.html). The car, rolling deck, safety stripes, signs and bay spacing are illustrative. The animation does not document a particular trip by car 144.

## Files

Each linked reel.yaml contains the English narration, shot directions, editorial notes, Instagram copy and sources. Episode 01 has a full English voice track. Episodes 02–14 are scripts. Use the [Codex Driven Videos pipeline](../../Codex%20Driven%20Videos/README.md) to check the current status, plan an episode and rebuild the reading copies.

## Episode 01 · The Sideways Tram

The factual cut identifies the transfer table, demonstrates the two perpendicular wheelsets, then shows the rails and numbered plaques that survive in the present-day passage. The depot layout, frontage and rolling stock are illustrative. The historical details come from [De Hallen](https://www.dehallen-amsterdam.nl/historie) and [Amsterdam op de kaart](https://amsterdamopdekaart.nl/1850-1940/Tollensstraat/Remise_Tollensstraat).

Run these commands sequentially from the project root using the local Kore recording. The caption timings are tied to the recording. The full edit has separate outputs from both studies.

```sh
node reels/ams-double-take-01/three/align.mjs
node reel.mjs check ams-double-take-01 --stage vo
nice -n 16 node reels/ams-double-take-01/three/render.mjs --full
nice -n 16 node reels/ams-double-take-01/three/render.mjs --full film
node reels/ams-double-take-01/three/mix.mjs --full --mux
node channels/amsterdam-double-take/preview.mjs
```

The master and English SRT are in `out/amsterdam-double-take/` under `01-The-Sideways-Tram`.

From the project root, run `node channels/amsterdam-double-take/preview.mjs` to rebuild the offline reading copy at `out/amsterdam-double-take/index.html`. Run `node reel.mjs check ams-double-take-01 --stage beats` to check a script.

### Cinematic 3D edition

The second full cut uses an original animated conductor, a rebuilt tram and a cutaway in which the forward and lateral wheelsets separate for inspection. The model exaggerates wheel size and spacing for clarity. It shares the 1,527 frames of timing and the original audio stream with the first cut.

```sh
nice -n 16 node reels/ams-double-take-01/three/render.mjs --cinema
nice -n 16 node reels/ams-double-take-01/three/render.mjs --cinema film
node reels/ams-double-take-01/three/finish-cinema.mjs
npm run videos -- qa 01 --cinema
npm run videos -- library
```

The cinematic release is `out/amsterdam-double-take/cinema/01-The-Sideways-Tram-3D.mp4`. Its finalizer checks that the original audio matches and protects the existing release.

## De Hallen motion study

The [motion study](../../reels/ams-double-take-01/three/scene.js) runs one camera at a time. The tram rolls onto the deck, stops before the lateral transfer and only leaves when the tracks meet. The wheel angles follow the distance of each assembly. Run these steps in order from the project root.

```sh
nice -n 16 node reels/ams-double-take-01/three/render.mjs
nice -n 16 node reels/ams-double-take-01/three/render.mjs film
node reels/ams-double-take-01/three/mix.mjs --mux
node channels/amsterdam-double-take/preview.mjs
```

The film lands at `out/amsterdam-double-take/The-Sideways-Tram.mp4`. The timing, music and captions are specific to this edit. For a narrated episode, time the shots to the approved English recording first.

### Illustrated edition

The second cut keeps the same camera, timing and score. [Print shading](../../reels/ams-double-take-01/three/print.js) adds a warm, textured palette and ink outlines to the moving geometry. [The poster artwork](../../reels/ams-double-take-01/three/poster.js) draws the destination badge, title and canal border. The cyclist crosses the bridge over the full running time.

```sh
nice -n 16 node reels/ams-double-take-01/three/render.mjs --print film
node reels/ams-double-take-01/three/mix.mjs --print --mux
node channels/amsterdam-double-take/preview.mjs
```

The illustrated cut is saved separately as `out/amsterdam-double-take/The-Sideways-Tram-Print.mp4`. Omit `film` from the first command for stills only.
