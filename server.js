require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3000;
const API_KEY = process.env.NEBULA_API_KEY;

const cache = new Map();

async function getRates(metal, city) {
  const cacheKey = `${metal}-${city}`;
  const saved = cache.get(cacheKey);

  if (saved && Date.now() - saved.time < 10 * 60 * 1000) {
    return saved.data;
  }

  const response = await fetch(
    `https://workspace.nebulaapi.com/${metal}_price?city=${encodeURIComponent(city)}`,
    {
      headers: { "x-api-key": API_KEY }
    }
  );

  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }

  const data = await response.json();
  cache.set(cacheKey, { data, time: Date.now() });

  return data;
}

app.get("/rates/gold", async (req, res) => {
  try {
    const data = await getRates("gold", req.query.city || "Kanpur");
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/rates/silver", async (req, res) => {
  try {
    const data = await getRates("silver", req.query.city || "Kanpur");
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`GoldSilver Server running on port ${PORT}`);
});