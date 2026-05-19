// =============================================
//   ROUTES/USERS.JS - User accounts & features
// =============================================
// Handles: register, login, watchlist, watch history

const express = require('express');
const jwt     = require('jsonwebtoken');
const User    = require('../models/User');
const { protect } = require('../middleware/auth');
const router  = express.Router();

// ---- Helper: generate a login token ----
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });

// ---- Helper: clean user data to send back (no password!) ----
const formatUser = (user) => ({
  id:            user._id,
  name:          user.name,
  email:         user.email,
  watchlistCount: user.watchlist?.length || 0,
  createdAt:     user.createdAt,
});

// =============================================
// POST /api/users/register
// Body: { name, email, password }
// Returns: user info + login token
// =============================================
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check all fields are provided
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are all required.' });
    }

    // Check if email is already taken
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // Create the user (password gets hashed automatically by the model)
    const user = await User.create({ name, email, password });
    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Account created successfully!',
      token,
      user: formatUser(user),
    });

  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// =============================================
// POST /api/users/login
// Body: { email, password }
// Returns: user info + login token
// =============================================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    // Find user and include the password field (it's hidden by default)
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'No account found with this email.' });
    }

    // Check if password is correct
    const isCorrect = await user.comparePassword(password);
    if (!isCorrect) {
      return res.status(401).json({ error: 'Incorrect password.' });
    }

    const token = generateToken(user._id);

    res.json({
      message: 'Logged in successfully!',
      token,   // Save this token in your Android app (SharedPreferences)
      user: formatUser(user),
    });

  } catch (err) {
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// =============================================
// GET /api/users/me
// Returns: current user's profile
// Requires: Authorization header with token
// =============================================
router.get('/me', protect, async (req, res) => {
  res.json({ user: formatUser(req.user) });
});

// =============================================
// GET /api/users/watchlist
// Returns: all movies in the user's watchlist
// Requires: Authorization header with token
// =============================================
router.get('/watchlist', protect, async (req, res) => {
  res.json({
    count:     req.user.watchlist.length,
    watchlist: req.user.watchlist.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt)),
  });
});

// =============================================
// POST /api/users/watchlist
// Body: { movieId, title, poster, rating, releaseYear }
// Adds a movie to the user's watchlist
// =============================================
router.post('/watchlist', protect, async (req, res) => {
  try {
    const { movieId, title, poster, rating, releaseYear } = req.body;

    if (!movieId || !title) {
      return res.status(400).json({ error: 'movieId and title are required.' });
    }

    const user = req.user;

    // Check if already in watchlist
    const alreadyAdded = user.watchlist.some(m => m.movieId === movieId);
    if (alreadyAdded) {
      return res.status(409).json({ error: 'Movie is already in your watchlist.' });
    }

    user.watchlist.push({ movieId, title, poster, rating, releaseYear });
    await user.save();

    res.json({
      message:  `"${title}" added to your watchlist!`,
      watchlistCount: user.watchlist.length,
    });

  } catch (err) {
    res.status(500).json({ error: 'Could not update watchlist.' });
  }
});

// =============================================
// DELETE /api/users/watchlist/:movieId
// Removes a movie from the user's watchlist
// =============================================
router.delete('/watchlist/:movieId', protect, async (req, res) => {
  try {
    const movieId = parseInt(req.params.movieId);
    const user = req.user;

    const before = user.watchlist.length;
    user.watchlist = user.watchlist.filter(m => m.movieId !== movieId);

    if (user.watchlist.length === before) {
      return res.status(404).json({ error: 'Movie not found in your watchlist.' });
    }

    await user.save();
    res.json({
      message: 'Movie removed from watchlist.',
      watchlistCount: user.watchlist.length,
    });

  } catch (err) {
    res.status(500).json({ error: 'Could not remove from watchlist.' });
  }
});

// =============================================
// GET /api/users/history
// Returns: movies the user has watched
// =============================================
router.get('/history', protect, async (req, res) => {
  res.json({
    count:   req.user.watchHistory.length,
    history: req.user.watchHistory.sort((a, b) => new Date(b.watchedAt) - new Date(a.watchedAt)),
  });
});

// =============================================
// POST /api/users/history
// Body: { movieId, title, poster }
// Records that a user watched a movie
// =============================================
router.post('/history', protect, async (req, res) => {
  try {
    const { movieId, title, poster } = req.body;

    if (!movieId || !title) {
      return res.status(400).json({ error: 'movieId and title are required.' });
    }

    const user = req.user;

    // Remove old entry for same movie so it moves to top
    user.watchHistory = user.watchHistory.filter(m => m.movieId !== movieId);

    // Add to the front
    user.watchHistory.unshift({ movieId, title, poster, watchedAt: new Date() });

    // Keep only last 50 watched movies
    if (user.watchHistory.length > 50) {
      user.watchHistory = user.watchHistory.slice(0, 50);
    }

    await user.save();
    res.json({ message: 'Watch history updated.' });

  } catch (err) {
    res.status(500).json({ error: 'Could not update watch history.' });
  }
});

module.exports = router;
