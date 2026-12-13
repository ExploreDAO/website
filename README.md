# ExploreDAO · Make a day of it.

[**Open the interactive passport ↗**](https://exploredao.github.io/website/) · [iPhone](https://github.com/ExploreDAO/ios) · [Arduino firmware](https://github.com/ExploreDAO/firmware) · [ERC-721](https://github.com/ExploreDAO/contract)

A coffee roaster wants neighbors to taste a new blend. A potter has three empty wheels in a beginner class. ExploreDAO gives each host a way to invite people in and offer a collectible NFT for their first visit.

[![Try three experiences in the ExploreDAO passport](preview.png)](https://exploredao.github.io/website/)

## Choose a stop

| Host | Experience | Station | Print |
| --- | --- | --- | --- |
| [Harbor Roast](https://exploredao.github.io/website/#harbor-roast) | Compare two coffees | NFC tag | First Pour |
| [Clay Room](https://exploredao.github.io/website/#clay-room) | Throw a bowl | Bluetooth button | Off the Wheel |
| [Night Garden](https://exploredao.github.io/website/#night-garden) | Join a dusk walk | Light sensor and Bluetooth | After Bloom |

Play both roles. Simulate a tap or scan, decide whether to collect and confirm participation as the host. Open **My passport** to see the prints, find the next stop or reset the demo.

All three venues are fictional. The silent website simulates the stations and records only collected IDs in local storage. It never requests a location, radio, wallet or payment. The iPhone app can read [physical stations](https://github.com/ExploreDAO/firmware). Station IDs are public and copyable. Staff verify participation separately.

The [catalog](public/venues.json), [art](public/art) and [metadata](public/metadata) describe the same experiences as the [local contract simulation](https://github.com/ExploreDAO/contract). On a public chain, even an unused approval can associate a wallet with a venue. The browser never submits transactions.

## Run locally

From the repository root, run the following command and open [localhost:8000](http://127.0.0.1:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

### Tests

Use Node 24 and Python 3.13. These checks cover metadata, invalid check-ins, consent, duplicates, damaged storage, desktop Chromium, mobile WebKit and automated accessibility rules.

```sh
npm ci --ignore-scripts
npm test
npx playwright install chromium webkit --only-shell
npm run test:browser
```

### Optional discovery API

The website also runs without the API. For local development, run the following commands to test and start the read-only Flask service.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m unittest discover -s tests
python app.py
```

Use `GET /api/locations` or `GET /api/nfts/clay-room`. Try a 1,000-meter search around a sample point.

```sh
curl -H 'Content-Type: application/json' -d '{"latitude":47.6098,"longitude":-122.3426,"radius":1000}' \
  http://127.0.0.1:5000/api/locations/discover
```

GitHub Actions publishes only the tested `public/` directory from `main` to GitHub Pages. Keep private data, credentials and keys out of all files.
