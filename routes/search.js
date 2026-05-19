// =============================================
//   ROUTES/SEARCH.JS - Movie search endpoint
// =============================================

const express = require('express');
const axios   = require('axios');
const router  = express.Router();

const tmdbHeaders = () => ({
  headers: { Authorization: `Bearer ${process.env.TMDB_API_KEY}` }
});

const imgUrl = (path, size = 'w500') =>
  path ? `${process.env.TMDB_IMAGE_BASE}/${size}${path}` : null;

const formatMovie = (m) => ({
  id:          m.id,
  title:       m.title,
  overview:    m.overview,
  rating:      Math.round(m.vote_average * 10) / 10,
  releaseDate: m.release_date,
  releaseYear: m.release_date ? m.release_date.split('-')[0] : null,
  poster:      imgUrl(m.poster_path),
  backdrop:    imgUrl(m.backdrop_path, 'w780'),
  genres:      m.genre_ids || [],
});

// =============================================
// GET /api/search?q=inception&page=1
// Returns: movies matching the search query
// =============================================
router.get('/', async (req, res) => {
  const { q, page = 1 } = req.query;

  if (!q || q.trim().length === 0) {
    return res.status(400).json({ error: 'Search query (q) is required. Example: /api/search?q=inception' });
  }

  try {
    const response = await axios.get(
      `${process.env.TMDB_BASE_URL}/search/movie`,
      {
        params: {
          query: q.trim(),
          page,
          include_adult: false,
        },
        ...tmdbHeaders(),
      }
    );

    const data = response.data;

    res.json({
      query:      q,
      page:       data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      movies:     data.results.map(formatMovie),
    });
  } catch (err) {
    const status = err.response?.status || 500;
    res.status(status).json({ error: 'Search failed. Please try again.' });
  }
});

module.exports = router;
