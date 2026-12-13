import unittest

from app import app, VENUES


class DiscoveryTests(unittest.TestCase):
    def setUp(self):
        self.api = app.test_client()

    def test_static_and_catalog(self):
        for path in ("/", "/app.js", "/styles.css", "/api/health", "/api/locations"):
            with self.api.get(path) as response:
                self.assertEqual(response.status_code, 200)
        self.assertEqual(self.api.get("/api/locations").json, VENUES)
        self.assertEqual(self.api.get("/api/nfts?owner=guest").json, [])
        self.assertEqual(self.api.get("/api/nfts/unknown").status_code, 404)
        for venue in VENUES:
            item = self.api.get("/api/nfts/" + venue["id"]).json
            self.assertEqual(item["name"], venue["collectible"])
            self.assertTrue(item["image"].startswith("https://exploredao.github.io/website/art/"))
            with self.api.get(item["image"].removeprefix("https://exploredao.github.io/website")) as art:
                self.assertEqual(art.mimetype, "image/svg+xml")

    def test_distance_order_and_radius(self):
        data = {"latitude": 47.6098, "longitude": -122.3426}
        url = "/api/locations/discover"
        stops = self.api.post(url, json=data).json
        self.assertEqual([v["id"] for v in stops], ["harbor-roast", "clay-room"])
        self.assertEqual(stops[0]["distance"], 0)
        self.assertTrue(500 < stops[1]["distance"] < 650)
        self.assertEqual(self.api.post(url, json=dict(data, radius=20)).json, stops[:1])
        self.assertNotIn("distance", VENUES[0])

    def test_rejects_invalid_coordinates_and_limits(self):
        url = "/api/locations/discover"
        for data in ([], {}, {"latitude": True}, {"latitude": -91}, {"longitude": 181},
                     {"radius": "50"}, {"radius": 0}, {"radius": 50001}, {"latitude": float("nan")}):
            payload = {"latitude": 0, "longitude": 0, **data} if data else data
            self.assertEqual(self.api.post(url, json=payload).status_code, 400)
        self.assertEqual(self.api.post(url, json={"x": "x" * 4096}).status_code, 413)
