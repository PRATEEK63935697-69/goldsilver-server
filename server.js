
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const API_KEY = process.env.NEBULA_API_KEY;

if (!API_KEY) {
  console.error("ERROR: NEBULA_API_KEY is missing in .env");
}

// Live rates cache: 10 minutes
const cache = new Map();

// History cache: 24 hours
const historyCache = new Map();

// Fetch live Gold or Silver rates
async function getRates(metal, city) {
  const cacheKey = `${metal}-${city}`;
  const saved = cache.get(cacheKey);

  if (saved && Date.now() - saved.time < 10 * 60 * 1000) {
    return saved.data;
  }

  const response = await fetch(
    `https://workspace.nebulaapi.com/${metal}_price?city=${encodeURIComponent(city)}`,
    {
      headers: {
        "x-api-key": API_KEY
      }
    }
  );

  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }

  const data = await response.json();

  cache.set(cacheKey, {
    data,
    time: Date.now()
  });

  return data;
}

// Fetch Gold or Silver history
async function getHistory(metal, city, from, to) {
  const cacheKey = `${metal}-${city}-${from || "default"}-${to || "default"}`;

  const saved = historyCache.get(cacheKey);

  if (saved && Date.now() - saved.time < 24 * 60 * 60 * 1000) {
    return saved.data;
  }

  let url =
    `https://workspace.nebulaapi.com/${metal}_price/history` +
    `?city=${encodeURIComponent(city)}`;

  if (from) {
    url += `&from=${encodeURIComponent(from)}`;
  }

  if (to) {
    url += `&to=${encodeURIComponent(to)}`;
  }

  const response = await fetch(url, {
    headers: {
      "x-api-key": API_KEY
    }
  });

  if (!response.ok) {
    throw new Error(`History API Error: ${response.status}`);
  }

  const data = await response.json();

  historyCache.set(cacheKey, {
    data,
    time: Date.now()
  });

  return data;
}

// Check date format
function validDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date);
}

// Home route
app.get("/", (req, res) => {
  res.send("Gold Silver Live Server is running!");
});

// Gold live rates
app.get("/rates/gold", async (req, res) => {
  try {
    const city = req.query.city || "Kanpur";

    const data = await getRates("gold", city);

    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Silver live rates
app.get("/rates/silver", async (req, res) => {
  try {
    const city = req.query.city || "Kanpur";

    const data = await getRates("silver", city);

    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Gold history
app.get("/rates/gold/history", async (req, res) => {
  try {
    const city = req.query.city || "Kanpur";
    const from = req.query.from;
    const to = req.query.to;

    if ((from && !validDate(from)) || (to && !validDate(to))) {
      return res.status(400).json({
        error: "Date must be in YYYY-MM-DD format"
      });
    }

    const data = await getHistory("gold", city, from, to);

    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Silver history
app.get("/rates/silver/history", async (req, res) => {
  try {
    const city = req.query.city || "Kanpur";
    const from = req.query.from;
    const to = req.query.to;

    if ((from && !validDate(from)) || (to && !validDate(to))) {
      return res.status(400).json({
        error: "Date must be in YYYY-MM-DD format"
      });
    }

    const data = await getHistory("silver", city, from, to);

    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`GoldSilver Server running on port ${PORT}`);
});
