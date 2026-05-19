// =============================================
//   MOVIE APP BACKEND - MAIN SERVER FILE
// =============================================

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();

// ---- Middleware ----
app.use(cors()); // Allow Android app to connect
app.use(express.json()); // Parse JSON request bodies

// ---- Routes ----
const movieRoutes = require('./routes/movies');
const userRoutes  = require('./routes/users');
const searchRoutes = require('./routes/search');

app.use('/api/movies', movieRoutes);
app.use('/api/users', userRoutes);
app.use('/api/search', searchRoutes);

// ---- Health Check ----
// Visit http://localhost:3000/ in your browser to confirm the server is running
app.get('/', (req, res) => {
  res.json({
    status: 'running',
    message: 'Movie App API is live!',
    version: '1.0.0',
    endpoints: {
      movies: {
        trending:   'GET /api/movies/trending',
        nowPlaying: 'GET /api/movies/now-playing',
        topRated:   'GET /api/movies/top-rated',
        upcoming:   'GET /api/movies/upcoming',
        byId:       'GET /api/movies/:id',
        trailer:    'GET /api/movies/:id/trailer',
        similar:    'GET /api/movies/:id/similar',
        genres:     'GET /api/movies/genres',
        byGenre:    'GET /api/movies/genre/:genreId',
      },
      search: {
        search: 'GET /api/search?q=movie+name',
      },
      users: {
        register:      'POST /api/users/register',
        login:         'POST /api/users/login',
        watchlist:     'GET  /api/users/watchlist  (auth required)',
        addWatchlist:  'POST /api/users/watchlist  (auth required)',
        removeWatchlist: 'DELETE /api/users/watchlist/:movieId (auth required)',
        history:       'GET  /api/users/history    (auth required)',
      }
    }
  });
});

// ---- 404 Handler ----
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ---- Global Error Handler ----
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

// ---- Connect to MongoDB, then start server ----
const PORT = process.env.PORT || 3000;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`✅ Server running at http://localhost:${PORT}`);
      console.log(`📺 Movie App API is ready!`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    console.log('💡 Tip: Check your MONGODB_URI in .env file');
    // Start server anyway so you can test movie routes without DB
    app.listen(PORT, () => {
      console.log(`⚠️  Server running WITHOUT database at http://localhost:${PORT}`);
    });
  });

module.exports = app;
