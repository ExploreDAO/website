"""Optional read-only discovery API for the static ExploreDAO demo."""

import json
import math
from pathlib import Path

from flask import Flask, abort, jsonify, redirect, request

app = Flask(__name__, static_folder="public", static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = 4096
VENUES = json.loads((Path(app.static_folder) / "venues.json").read_text(encoding="utf-8"))


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.get("/explore")
@app.get("/collection")
def explore():
    return redirect("/#stops" if request.path == "/explore" else "/#passport")


@app.get("/api/health")
def health_check():
    return jsonify(status="ok", mode="demo")


@app.get("/api/locations")
def locations():
    return jsonify(VENUES)


@app.get("/api/nfts")
def collectibles():
    # There is no wallet or chain connection in the preview.
    if "owner" in request.args:
        return jsonify([])
    return jsonify([metadata(venue) for venue in VENUES])


def metadata(venue):
    return {
        "name": venue["collectible"],
        "description": venue["description"],
        "image": f"/art/{venue['id']}.svg",
        "attributes": [{"trait_type": "Venue", "value": venue["name"]}],
    }


@app.get("/api/nfts/<venue_id>")
def collectible(venue_id):
    for venue in VENUES:
        if venue["id"] == venue_id:
            return jsonify(metadata(venue))
    abort(404)


def distance_m(latitude, longitude, venue):
    lat1, lat2 = map(math.radians, (latitude, venue["latitude"]))
    delta = math.radians(longitude - venue["longitude"])
    a = (math.sin((lat1 - lat2) / 2) ** 2
         + math.cos(lat1) * math.cos(lat2) * math.sin(delta / 2) ** 2)
    return round(12_742_000 * math.asin(math.sqrt(min(1, a))), 2)


@app.post("/api/locations/discover")
def discover_locations():
    data = request.get_json()
    if not isinstance(data, dict):
        abort(400)

    def number(field, low, high, default=None):
        value = data.get(field, default)
        if type(value) not in (float, int) or not low <= value <= high:
            abort(400, f"Invalid {field}")
        return value

    lat = number("latitude", -90, 90)
    lon = number("longitude", -180, 180)
    radius = number("radius", 1, 50_000, 1000)
    nearby = []
    for venue in VENUES:
        distance = distance_m(lat, lon, venue)
        if distance <= radius:
            nearby.append(dict(venue, distance=distance))
    return jsonify(sorted(nearby, key=lambda place: place["distance"]))


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000)
