# ExploreDAO · A day out

Would you cross town for a pottery class if the studio gave you a collectible for your first bowl? ExploreDAO began in January 2022 with a simple idea. Businesses could give people a reason to try something new by issuing a different NFT at every stop.

[Original essay](https://mirror.xyz/onmeta.eth/-YTdK7sAwWyc2JVzxr0RVRhPpdhpcDBsYJgPqboYCr8) · [iPhone app](https://github.com/ExploreDAO/ios) · [Arduino stations](https://github.com/ExploreDAO/ios/tree/main/hardware) · [ERC-721 contract](https://github.com/ExploreDAO/contract)

![Three stops in the ExploreDAO demo](preview.png)

## Try the route

Run the following from the repository root with Python 3, then open [localhost:8000](http://127.0.0.1:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Choose a stop, simulate a tap or scan and switch roles to confirm the visit as the host. Open **My passport** to see the collection or reset the demo.

| Business | Experience | Station | Collectible |
| --- | --- | --- | --- |
| Harbor Roast | Taste two coffees | NFC tag at the counter | First Pour |
| Clay Room | Throw a bowl | Push-button Bluetooth station | Off the Wheel |
| Night Garden | Join an evening walk | Light-triggered Bluetooth station | After Bloom |

The businesses and locations are fictional. The website simulates both sides of a visit. It stores only venue IDs in local storage, uses no third-party scripts and never requests location, a wallet or signing keys.

## From a visit to an NFT

1. A business chooses an experience, collectible and venue ID. The [catalog](public/venues.json) uses the same IDs as the iPhone app.
2. In the physical prototype an NFC tag or Bluetooth Low Energy station supplies text such as `explore:v1:clay-room`. The iPhone app reads this directly. The identifier is public and easy to copy.
3. Staff verify participation separately and ask whether the visitor wants a publicly visible token. In the [contract demo](https://github.com/ExploreDAO/contract), the registered issuer calls `issue(venueId, visitor, metadataURI)`. The contract limits issuance to one per wallet per venue.
4. Browser and phone previews are local. The contract runs independently. No live signing service connects them.

## Optional discovery API

The static demo needs no backend. To explore distance filtering and sample metadata, install Python 3.13 and run these commands.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m unittest discover -s tests
python app.py
```

The read-only service binds to loopback. Try `GET /api/locations` or `GET /api/nfts/clay-room`. The preview metadata uses local image paths. This query finds stops within 1,000 meters of a sample point.

```sh
curl -H 'Content-Type: application/json' -d '{"latitude":47.6098,"longitude":-122.3426,"radius":1000}' \
  http://127.0.0.1:5000/api/locations/discover
```

## Checks and migration

With Node 24 and Python 3 installed, run the catalog, check-in and browser tests.

```sh
npm ci --ignore-scripts
npm test
npx playwright install chromium --only-shell
npm run test:browser
```

CI also checks the Python API, audits npm dependencies and scans Git history for credentials. Keep wallet data, private configuration and keys outside the repository.

This revision consolidates the previous Flask templates and duplicate static pages into `public/`. It retires the mock wallet, profile and global stats routes, Firebase Admin access, database rules and deploy script. The optional Firebase configuration serves static files only. No hosted settings change when this code is checked out.
