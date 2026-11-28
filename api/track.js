
module.exports = async (req, res) => {
  try {
    const { url } = req.query;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: "Masukkan link Spotify"
      });
    }

    const parsed = new URL(url);

    if (parsed.hostname !== "open.spotify.com") {
      return res.status(400).json({
        success: false,
        error: "Link Spotify tidak valid"
      });
    }

    const match = parsed.pathname.match(
      /^\/track\/([a-zA-Z0-9]+)/
    );

    if (!match) {
      return res.status(400).json({
        success: false,
        error: "Link bukan lagu Spotify"
      });
    }

    const clientId = process.env.SPOTIFY_CLIENT_ID;
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

    const credentials = Buffer.from(
      `${clientId}:${clientSecret}`
    ).toString("base64");

    const auth = await fetch(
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

    const tokenData = await auth.json();

    if (!auth.ok) {
      throw new Error("Autentikasi Spotify gagal");
    }

    const response = await fetch(
      `https://api.spotify.com/v1/tracks/${match[1]}`,
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`
        }
      }
    );

    const track = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        error: track.error?.message || "Gagal mengambil lagu"
      });
    }

    return res.status(200).json({
      success: true,
      title: track.name,
      artists: track.artists.map(a => a.name),
      album: track.album.name,
      duration_ms: track.duration_ms,
      cover: track.album.images[0]?.url || null,
      spotify_url: track.external_urls.spotify,
      track_id: track.id
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
