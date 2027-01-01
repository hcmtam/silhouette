<h1 align="center">Silhouette</h1>

<p align="center">
  <img src="docs/readme/icon.svg" alt="Silhouette app icon" width="200">
</p>

<p align="center">Interactive wildlife encyclopedia.</p>

<p align="center">Meet 135 wild animals, and see where people have recorded them.</p>

<p align="center">
  <a href="https://hcmtam.github.io/silhouette/"><b>Open the live site</b></a>
</p>

<p align="center">
  <a href="https://github.com/hcmtam/silhouette/actions/workflows/ci.yml"><img src="https://github.com/hcmtam/silhouette/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<br>

<p align="center">
  <a href="docs/readme/silhouette-demo.mp4">
    <img src="docs/readme/silhouette-demo.webp" alt="Demo: searching for the Arctic tern, its sightings in January and in July, then the blue whale" width="900">
  </a>
</p>

<br>

<table>
  <tr>
    <th width="30%">Feature</th>
    <th width="70%"></th>
  </tr>
  <tr>
    <td width="30%">Search the animals, or filter them by group and region.</td>
    <td width="70%"><img src="docs/readme/list.webp" alt="The list of animals filtered to birds of the Arctic, each with its silhouette and Red List status" width="300"></td>
  </tr>
  <tr>
    <td width="30%">Each animal has a card: what it is, its size, diet, habitat and range. Every fact names its source.</td>
    <td width="70%"><img src="docs/readme/card.webp" alt="The giant panda's card, with its photo, Red List status, summary and facts" width="340"></td>
  </tr>
  <tr>
    <td width="30%">See sightings on a globe. Sea animals have two sources, in two colours.</td>
    <td width="70%"><img src="docs/readme/both.webp" alt="Orca sightings along the west coast of North America, GBIF in amber and OBIS in teal" width="100%"></td>
  </tr>
  <tr>
    <td width="30%">Filter sightings by year and by month.</td>
    <td width="70%"><img src="docs/readme/month.webp" alt="Arctic tern sightings in July, as amber squares across the north" width="100%"></td>
  </tr>
</table>

Click near a dot to see the records there. You can share a link to any animal, with its filters.

## Data sources

| Source | What it holds |
|---|---|
| **GBIF** | Sightings of every animal, live. Also the names and IUCN Red List status saved on each card. |
| **OBIS** | Sightings of the 45 animals that use the sea, live |
| **iNaturalist** | Two estimates of where each animal lives: an expert range map, and a computer model. Live |
| **Wikimedia Commons** | Photos, under open licences |
| **PhyloPic** | Silhouettes, under open licences |
| **Natural Earth** | Land and borders |

Most facts come from [Animal Diversity Web](https://animaldiversity.org/), the rest from wildlife organisations, research papers and Wikipedia. Each card lists its own.

## Built with

| Area | Choice | Why |
|---|---|---|
| App | Next.js 16 (static export), React 19, TypeScript | Every animal is a plain page, so the site can live on GitHub Pages and its cards read without JavaScript. |
| Map | [MapLibre GL JS](https://maplibre.org/) 6 | An open-source globe with no access token. The land is a file in the repo, so there is no basemap service. |
| Sightings | [GBIF](https://techdocs.gbif.org/) and [OBIS](https://api.obis.org/) map tiles | The browser asks them directly. There is no database or server to run. |
| Content | One JSON file per animal, checked with [Zod](https://zod.dev/) | A missing source, credit or open licence stops the build. |
| Tests | Vitest, Testing Library, Playwright, axe | See [Tests](#tests). |

## How it's built

A Next.js static export, with the facts and pictures saved in the repo and the sightings fetched live.
Every push to `main` builds and tests the site, then publishes that same build to GitHub Pages ([workflow](.github/workflows/ci.yml)).

```mermaid
flowchart LR
  A[Animal files<br>facts and sources] --> B{Checks}
  P[Photos and<br>silhouettes] --> B
  B --> C[Next.js build]
  C --> D[Static pages]
  E[GBIF] -- live --> F[Globe in<br>the browser]
  G[OBIS] -- live --> F
  H[iNaturalist<br>habitat maps] -- live --> F
  D --> F
```

## Why it's interesting

**Every fact has a source.**
Each fact on a card points to the source it came from, and the build stops if one points nowhere.
A test also fails if a card lists a source it doesn't use.
`bun run check:species` compares the saved names and Red List status with GBIF, and the habitat maps' names with iNaturalist.

**Two sources, never added together.**
GBIF and OBIS hold many of the same records, so their counts are shown apart.
When you click near a dot, a record found in both is listed once and marked as being in both.

**One source can fail without the other.**
If OBIS or a habitat map is down, GBIF still shows, and the page says what is missing.
The card stays either way, because its facts are part of the page.

## Run locally

Needs [Bun](https://bun.sh/).

```bash
bun install
bun run dev
```

Open http://localhost:3300.
`bun run build` writes the static site to `out`.

`bun install` also turns on a pre-commit hook (`.githooks/pre-commit`).
It runs `bun run check`: format, lint and types.

To build for another address, set both of these:

| Setting | Example | Used for |
|---|---|---|
| `NEXT_BASE_PATH` | `/silhouette` | The folder the site is served from |
| `SITE_URL` | `https://example.org` | Share images, which need a full address |

### Add an animal

1. Add `content/species/<slug>.json`.
   Its `habitatMaps` are iNaturalist taxon ids. Look at both maps before saving them.
2. Run `bun run images <slug>` to fetch its photo and silhouette and check their credits.
3. Run `bun run check:species` to compare its name and status with GBIF.

## Data caveats

**Habitat maps are estimates**, drawn in violet under the sightings to compare the two.

- **The expert range** is where specialists say the animal lives. It can be out of date, or broad. 3 animals have none, so they show the model.
- **The model** is iNaturalist's Geomodel. It learns from sightings, so it is not an independent check on them, and it adds stray patches in the wrong places. 5 animals show only the range: 3 have no model, and the axolotl's and Komodo dragon's cover most of the world.
- **Years and months** do not change either map.

Dots are reported sightings, not a count of animals.
More dots in a place often means more people looking, not more animals.

- **OBIS can't be filtered by month.** A month shows GBIF only, as squares.
- **Some locations are blurred** to protect the animal, so its dots can fill a box.
- **Zoo animals** are left out when the record says so, but some are mislabelled.
- **The map data stops near the poles**, at about 85°.
- **Red List status** is saved with its date, so a card can be behind the latest list.

## Accessibility

- **Keyboard.** Arrow keys move the globe, plus and minus zoom, and Enter looks up the records in the middle. Closing the records returns to the globe.
- **Screen readers.** Every photo is described. The filters and source links are named.
- **Reduced motion.** `prefers-reduced-motion` stops the home page's globe from turning, and every CSS animation.
- **Colour.** Red List status is always written in words, not only shown in colour.
- **Checked by.** axe finds no serious problems on the home page or an animal's page, with the list open or closed. Playwright drives the globe by keyboard.

<p>
  <img src="docs/readme/phone.webp" alt="The tiger's page on a phone: the globe above, and the card below it" width="260">
</p>

## Tests

CI runs on every push and pull request ([workflow](.github/workflows/ci.yml)).

- **Unit tests (Vitest):** the filters, the GBIF and OBIS requests, and the components.
- **Content tests (Vitest):** every animal's text length, sources and pictures.
- **End to end (Playwright):** the built site in a real browser, with saved GBIF, OBIS and iNaturalist answers, so a slow service can't fail a test.

```bash
bun run test
bun run e2e
```

## Licence

- **Code:** MIT. See [LICENSE](LICENSE).
- **Photos and silhouettes:** public domain, CC0, CC BY or CC BY-SA, not the code's licence. Each animal's page credits its own.
- **Sightings:** GBIF and OBIS records keep the licence of their source datasets.
- **Habitat maps:** shown from iNaturalist, not copied into this repo. They keep their own terms.
- **Land and borders:** Natural Earth, public domain.
- **Photos in this README:** [tiger](https://commons.wikimedia.org/wiki/File:Bengal_tiger_%28Panthera_tigris_tigris%29_female_3_crop.jpg) and [Arctic tern](https://commons.wikimedia.org/wiki/File:Arctic_tern_%28Sterna_paradisaea%29_Flatey_3.jpg) by Charles J. Sharp, CC BY-SA 4.0. [Giant panda](https://commons.wikimedia.org/wiki/File:Grosser_Panda.JPG) by J. Patrick Fischer, CC BY-SA 3.0. [Orca](https://commons.wikimedia.org/wiki/File:Killerwhales_jumping.jpg) by Robert Pittman and [blue whale](https://commons.wikimedia.org/wiki/File:Bluewhale877.jpg) by NOAA, public domain.
