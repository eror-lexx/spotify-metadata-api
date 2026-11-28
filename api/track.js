
export default async function handler(req, res) {
  try {
    const url = req.query.url;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: "Masukkan URL Spotify"
      });
    }

    const parsedUrl = new URL(url);

    if (
      parsedUrl.hostname !== "open.spotify.com" &&
      parsedUrl.hostname !== "www.open.spotify.com"
    ) {
      return res.status(400).json({
        success: false,
        error: "URL Spotify tidak valid"
      });
    }

    const match = parsedUrl.pathname.match(/^\/track\/([a-zA-Z0-9]+)/);

    if (!match) {
      return res.status(400).json({
        success: false,
        error: "URL harus berupa link lagu Spotify"
      });
    }

    const trackId = match[1];
    const spotifyUrl = `https://open.spotify.com/track/${trackId}`;

    // Ambil metadata cover dan judul dari oEmbed
    const oembedResponse = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`
    );

    if (!oembedResponse.ok) {
      throw new Error("Gagal mengambil metadata Spotify");
    }

    const oembed = await oembedResponse.json();

    // Ambil informasi artis dari halaman embed Spotify
    const embedResponse = await fetch(
      `https://open.spotify.com/embed/track/${trackId}`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      }
    );

    let artist = null;

    if (embedResponse.ok) {
      const html = await embedResponse.text();

      // Cari nama artis dalam data JSON halaman embed
      const artistMatch = html.match(
        /"artists"\s*:\s*\[\s*\{[^}]*"name"\s*:\s*"([^"]+)"/
      );

      if (artistMatch) {
        artist = artistMatch[1];
      }

      // Cadangan: cari nama artis dari deskripsi halaman
      if (!artist) {
        const descriptionMatch = html.match(
          /"description"\s*:\s*"([^"]+)"/
        );

        if (descriptionMatch) {
          const description = descriptionMatch[1];
          const byMatch = description.match(
            /(?:by|from)\s+(.+?)(?:\s+on Spotify|[.])/i
          );

          if (byMatch) {
            artist = byMatch[1];
          }
        }
      }
    }

    return res.status(200).json({
      success: true,
      title: oembed.title,
      artist: artist,
      cover: oembed.thumbnail_url,
      spotify_url: spotifyUrl,
      track_id: trackId,
      provider: "Spotify"
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
