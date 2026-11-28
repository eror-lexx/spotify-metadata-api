
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;

let accessToken = null;
let tokenExpiry = 0;

async function getSpotifyToken() {
  if (accessToken && Date.now() < tokenExpiry) {
    return accessToken;
  }

  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error("Spotify credentials belum diatur");
  }

  const credentials = Buffer.from(
    `${CLIENT_ID}:${CLIENT_SECRET}`
  ).toString("base64");

  const response = await fetch(
    "https://accounts.spotify.com/api/token",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: "grant_type=client_credentials"
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error_description || "Gagal autentikasi Spotify");
  }

  accessToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;

  return accessToken;
}

function extractTrackId(input) {
  try {
    const url = new URL(input);

    if (
      url.hostname !== "open.spotify.com" &&
      url.hostname !== "www.open.spotify.com"
    ) {
      return null;
    }

    const match = url.pathname.match(/^\/track\/([a-zA-Z0-9]+)/);

    return match ? match[1] : null;
  } catch {
    return null;
  }
}

app.get("/", (req, res) => {
  res.json({
    success: true,
    name: "Spotify Metadata API",
    version: "1.0.0",
    endpoints: {
      track: "/api/track?url=SPOTIFY_LINK"
    }
  });
});

app.get("/api/track", async (req, res) => {
  try {
    const url = req.query.url;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: "Masukkan link Spotify"
      });
    }

    const trackId = extractTrackId(url);

    if (!trackId) {
      return res.status(400).json({
        success: false,
        error: "Link Spotify tidak valid atau bukan link lagu"
      });
    }

    const token = await getSpotifyToken();

    const response = await fetch(
      `https://api.spotify.com/v1/tracks/${trackId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const track = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        error: track.error?.message || "Gagal mengambil metadata"
      });
    }

    res.json({
      success: true,
      title: track.name,
      artists: track.artists.map(a => a.name),
      album: track.album.name,
      duration_ms: track.duration_ms,
      duration_seconds: Math.floor(track.duration_ms / 1000),
      cover: track.album.images[0]?.url || null,
      spotify_url: track.external_urls.spotify,
      track_id: track.id,
      preview_url: track.preview_url
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Spotify API berjalan di port ${PORT}`);
});
      
