// =============================================
//   ROUTES/MOVIES.JS - All movie endpoints
// =============================================
// These are all the URLs your Android app can call
// to get movie data from TMDB.

const express = require('express');
const axios   = require('axios');
const router  = express.Router();

// Helper: build TMDB request headers
const tmdbHeaders = () => ({
  headers: { Authorization: `Bearer ${process.env.TMDB_API_KEY}` }
});

// Helper: get image URL at different sizes
// sizes: w200, w500, w780, original
const imgUrl = (path, size = 'w500') =>
  path ? `${process.env.TMDB_IMAGE_BASE}/${size}${path}` : null;

// Helper: format a movie object so it's clean and easy to use in Android
const formatMovie = (m) => ({
  id:           m.id,
  title:        m.title,
  overview:     m.overview,
  rating:       Math.round(m.vote_average * 10) / 10,
  voteCount:    m.vote_count,
  releaseDate:  m.release_date,
  releaseYear:  m.release_date ? m.release_date.split('-')[0] : null,
  language:     m.original_language,
  popularity:   m.popularity,
  adult:        m.adult,
  genres:       m.genre_ids || (m.genres ? m.genres.map(g => g.id) : []),
  genreNames:   m.genres ? m.genres.map(g => g.name) : [],
  poster:       imgUrl(m.poster_path),
  posterSmall:  imgUrl(m.poster_path, 'w200'),
  backdrop:     imgUrl(m.backdrop_path, 'w780'),
  backdropFull: imgUrl(m.backdrop_path, 'original'),
});

// ---- Wrapper so every route handles errors the same way ----
const tmdbGet = async (url, res) => {
  try {
    const response = await axios.get(
      `${process.env.TMDB_BASE_URL}${url}`,
      tmdbHeaders()
    );
    return response.data;
  } catch (err) {
    const status = err.response?.status || 500;
    const message = err.response?.data?.status_message || 'Failed to fetch from TMDB';
    res.status(status).json({ error: message });
    return null;
  }
};

// =============================================
// GET /api/movies/trending
// Returns: trending movies this week
// =============================================
router.get('/trending', async (req, res) => {
  const data = await tmdbGet('/trending/movie/week', res);
  if (!data) return;
  res.json({
    page:       data.page,
    totalPages: data.total_pages,
    movies:     data.results.map(formatMovie),
  });
});

// =============================================
// GET /api/movies/now-playing
// Returns: movies currently in cinemas
// =============================================
router.get('/now-playing', async (req, res) => {
  const page = req.query.page || 1;
  const data = await tmdbGet(`/movie/now_playing?page=${page}`, res);
  if (!data) return;
  res.json({
    page:       data.page,
    totalPages: data.total_pages,
    movies:     data.results.map(formatMovie),
  });
});

// =============================================
// GET /api/movies/top-rated
// Returns: highest rated movies of all time
// =============================================
router.get('/top-rated', async (req, res) => {
  const page = req.query.page || 1;
  const data = await tmdbGet(`/movie/top_rated?page=${page}`, res);
  if (!data) return;
  res.json({
    page:       data.page,
    totalPages: data.total_pages,
    movies:     data.results.map(formatMovie),
  });
});

// =============================================
// GET /api/movies/upcoming
// Returns: movies coming out soon
// =============================================
router.get('/upcoming', async (req, res) => {
  const page = req.query.page || 1;
  const data = await tmdbGet(`/movie/upcoming?page=${page}`, res);
  if (!data) return;
  res.json({
    page:       data.page,
    totalPages: data.total_pages,
    movies:     data.results.map(formatMovie),
  });
});

// =============================================
// GET /api/movies/genres
// Returns: list of all genre names + IDs
// =============================================
router.get('/genres', async (req, res) => {
  const data = await tmdbGet('/genre/movie/list', res);
  if (!data) return;
  res.json({ genres: data.genres });
});

// =============================================
// GET /api/movies/genre/:genreId?page=1
// Returns: movies filtered by genre
// Example genre IDs: 28=Action, 35=Comedy, 27=Horror
//                   18=Drama, 10749=Romance, 878=Sci-Fi
// =============================================
router.get('/genre/:genreId', async (req, res) => {
  const { genreId } = req.params;
  const page = req.query.page || 1;
  const data = await tmdbGet(
    `/discover/movie?with_genres=${genreId}&sort_by=popularity.desc&page=${page}`,
    res
  );
  if (!data) return;
  res.json({
    page:       data.page,
    totalPages: data.total_pages,
    movies:     data.results.map(formatMovie),
  });
});

// =============================================
// GET /api/movies/:id
// Returns: full movie details (cast, runtime, budget, etc.)
// =============================================
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  // Fetch movie details + credits (cast) at the same time
  const [details, credits] = await Promise.all([
    tmdbGet(`/movie/${id}?append_to_response=release_dates`, res),
    tmdbGet(`/movie/${id}/credits`, res),
  ]);

  if (!details || !credits) return;

  // Get top 10 cast members
  const cast = credits.cast.slice(0, 10).map((person) => ({
    id:          person.id,
    name:        person.name,
    character:   person.character,
    photo:       imgUrl(person.profile_path),
  }));

  // Get director
  const director = credits.crew.find((c) => c.job === 'Director');

  res.json({
    ...formatMovie(details),
    runtime:     details.runtime,
    budget:      details.budget,
    revenue:     details.revenue,
    tagline:     details.tagline,
    status:      details.status,
    homepage:    details.homepage,
    imdbId:      details.imdb_id,
    spokenLanguages: details.spoken_languages?.map(l => l.english_name),
    productionCompanies: details.production_companies?.map(c => c.name),
    director:    director ? { id: director.id, name: director.name } : null,
    cast,
  });
});

// =============================================
// GET /api/movies/:id/trailer
// Returns: YouTube trailer key + all videos
// Use: https://www.youtube.com/watch?v={youtubeKey}
// =============================================
router.get('/:id/trailer', async (req, res) => {
  const { id } = req.params;
  const data = await tmdbGet(`/movie/${id}/videos`, res);
  if (!data) return;

  const videos = data.results;

  // Find the best trailer (official YouTube trailer first)
  const trailer =
    videos.find(v => v.type === 'Trailer' && v.site === 'YouTube' && v.official) ||
    videos.find(v => v.type === 'Trailer' && v.site === 'YouTube') ||
    videos.find(v => v.site === 'YouTube') ||
    null;

  res.json({
    trailer: trailer
      ? {
          youtubeKey:  trailer.key,
          youtubeUrl:  `https://www.youtube.com/watch?v=${trailer.key}`,
          embedUrl:    `https://www.youtube.com/embed/${trailer.key}`,
          thumbnailUrl:`https://img.youtube.com/vi/${trailer.key}/hqdefault.jpg`,
          name:        trailer.name,
          publishedAt: trailer.published_at,
        }
      : null,
    allVideos: videos.map(v => ({
      youtubeKey: v.key,
      youtubeUrl: `https://www.youtube.com/watch?v=${v.key}`,
      name:       v.name,
      type:       v.type,
      official:   v.official,
    })),
  });
});

// =============================================
// GET /api/movies/:id/similar
// Returns: movies similar to the given movie
// =============================================
router.get('/:id/similar', async (req, res) => {
  const { id } = req.params;
  const data = await tmdbGet(`/movie/${id}/similar`, res);
  if (!data) return;
  res.json({
    movies: data.results.slice(0, 12).map(formatMovie),
  });
});

module.exports = router;
