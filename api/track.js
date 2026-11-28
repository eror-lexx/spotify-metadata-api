
module.exports = async (req, res) => {
  try {
    const { url } = req.query;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: "Masukkan link Spotify"
      });
    }

    let parsed;

    try {
      parsed = new URL(url);
    } catch {
      return res.status(400).json({
        success: false,
        error: "URL tidak valid"
      });
    }

    if (
      !["open.spotify.com", "www.open.spotify.com"]
        .includes(parsed.hostname)
    ) {
      return res.status(400).json({
        success: false,
        error: "Link bukan dari Spotify"
      });
    }

    const match = parsed.pathname.match(
      /^\/track\/([a-zA-Z0-9]+)/
    );

    if (!match) {
      return res.status(400).json({
        success: false,
        error: "Link harus berupa link lagu Spotify"
      });
    }

    const spotifyUrl =
      `https://open.spotify.com/track/${match[1]}`;

    const endpoint =
      "https://open.spotify.com/oembed?url=" +
      encodeURIComponent(spotifyUrl);

    const response = await fetch(endpoint);

    if (!response.ok) {
      return res.status(502).json({
        success: false,
        error: "Spotify oEmbed gagal merespons",
        status: response.status
      });
    }

    const data = await response.json();

    return res.status(200).json({
      success: true,
      title: data.title,
      artist: data.provider_name,
      cover: data.thumbnail_url,
      spotify_url: spotifyUrl,
      track_id: match[1],
      provider: "Spotify oEmbed"
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
