# Silhouette

Find the animal behind the shape: a globe of wild animals, where people have recorded them, and what they are.

It has 135 animals, from the blue whale to the painted lady butterfly.

## What you can do

- Search the animals, or filter them by group and region.
- See their recorded sightings on a globe, by year and by month.
- Read a card for each animal, where every fact has a source.
- Click near a dot to see the records there.
- Share a link to any animal, with its filters.

## Data sources

| Source | Used for |
|---|---|
| [GBIF](https://www.gbif.org/) | Sightings, live. Names and IUCN Red List status, saved |
| [OBIS](https://obis.org/) | Sightings of sea animals, live |
| [Natural Earth](https://www.naturalearthdata.com/) | Land and borders |
| [Wikimedia Commons](https://commons.wikimedia.org/) | Photos, under open licences |
| [PhyloPic](https://www.phylopic.org/) | Silhouettes, under open licences |

Each animal's facts name their own source on its card.

## Run it

Needs [Bun](https://bun.sh/).

```bash
bun install
bun run dev
```

Then open http://localhost:3300.

| Command | What it does |
|---|---|
| `bun run build` | Writes the static site to `out` |
| `bun run test` | Unit and component tests |
| `bun run e2e` | Browser tests, with saved GBIF and OBIS answers |
| `bun run check` | Format, lint and types |
| `bun run check:species` | Compares saved names and status with GBIF |
| `bun run images` | Fetches missing pictures and checks every credit |
| `bun run basemap` | Fetches the land and borders again |

To build for another address, set both of these:

| Setting | Example | Used for |
|---|---|---|
| `NEXT_BASE_PATH` | `/silhouette` | The folder the site is served from |
| `SITE_URL` | `https://example.org` | Share images, which need a full address |

## Add an animal

Add `content/species/<slug>.json`, then run `bun run images <slug>` to fetch its photo and silhouette and check their credits. The build stops if a source, credit or open licence is missing.

## Data limits

- **Dots are records, not a count of animals.** They show where someone looked and reported one.
- **GBIF and OBIS overlap**, so their counts are shown apart and never added.
- **OBIS can't be filtered by month.** A month shows GBIF only.
- **Some locations are blurred** to protect the animal, so its dots can fill a box.
- **Zoo animals** are left out when the record says so, but some are mislabelled.
- **The map data stops near the poles**, at about 85°.
