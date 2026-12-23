# flyplanar.app

The landing page of [Planar](https://github.com/flyplanar/planar), the app that follows your flight from the passenger seat.

The page is a flight. You open the blind, then scrolling flies you from Paris to Nice, over the real relief seen from the left window. It ends in space, with every flight of a logbook on the globe. French at `/`, English at `/en/`.

![The first screen: an aircraft window at sunrise](public/og-en.jpg)

## Run it

You need Node 24.

```bash
npm install
```

```bash
npm run dev
```

`npm run build` checks the types, then writes the site to `dist`. The security policy and offline mode only exist in that build, so look at it with `npm run preview` before you publish.

## Publish it with Cloudflare Pages

Create the project from this repository, not with a direct upload: a direct upload project can never be linked to Git afterwards.

| Setting          | Value           |
| ---------------- | --------------- |
| Build command    | `npm run build` |
| Output directory | `dist`          |

There is nothing else to set. `.node-version` picks Node, `public/_headers` the security and cache headers, `public/_redirects` the short links (`/github`, `/privacy`, `/support`).

Then add `flyplanar.app` in **Custom domains**. Cloudflare can also add its own scripts to the pages of a domain. The site does not need them, so check that they are off:

- **Web Analytics**, on by default on free plans
- **Rocket Loader**
- **Bot Fight Mode**, whose script the security policy of the site refuses

## Change something

- **The app is out.** Paste the links of the stores in `src/config.ts`. The page then shows download buttons.
- **The words.** `src/i18n/fr.ts` and `src/i18n/en.ts`. TypeScript complains if a sentence is missing in one language.
- **The publisher and the host.** French law wants a site to name them: they are in the first line of `credits`, in both files. Change it if the site moves away from Cloudflare.
- **The flight.** `src/scene/shots.ts` holds every camera position, light and globe, by name. A section picks its shots with `data-shots`, and the scroll goes from one to the next.
- **The logbook flights.** `src/data/flights.ts`.

## How it works

The scene is WebGL 2, without a library.

- **Relief.** Three bands of terrain unrolled along the great circle between the two airports, from 5 to 372 km to the left of the aircraft, with heights stretched as on a relief map.
- **Sky.** Clouds are marched through in the shader. The light goes from sunrise to night on the way.
- **Pace.** The scene lowers its resolution when a device cannot keep up, and draws half as often when nobody has touched the page for a while.
- **Without WebGL or JavaScript**, or when the script does not arrive, stills of the same flight take its place.
- **On paper**, the page takes five sheets, with dark words and every screen beside its text.
- **With reduced motion**, clips do not play on their own and the camera no longer drifts.
- **Offline**, the page opens in airplane mode after a first visit, like the app. `integrations/service-worker.ts` lists what it keeps.

There is no cookie, no tracker and no request to another site.

## Make the pictures again

Each tool says at its top what it needs.

| Command                              | What it makes                                         |
| ------------------------------------ | ----------------------------------------------------- |
| `node tools/pictures.ts og-fr og-en` | Pictures shown with a shared link. Run it when a title changes. |
| `node tools/pictures.ts`             | The same, and the stills for browsers without WebGL   |
| `node tools/screens.ts <folder>`     | The screens and clips of the app                      |
| `node tools/terrain.ts`              | The relief, the ground and the lights of the towns    |
| `node tools/earth.ts`                | The globe by day and by night                         |
| `node tools/icons.ts`                | The icons of the site                                 |
| `python tools/fonts.py <folder>`     | The fonts, cut down to the letters of both languages  |

The screens come from the real app, with a simulated flight. Never publish the capture of somebody's real flight.

## Licence

The code is under the [MIT licence](LICENSE). Fonts, maps and satellite pictures keep their own, credited in the footer of the page.
