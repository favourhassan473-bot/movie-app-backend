// =============================================
//   MIDDLEWARE/AUTH.JS - Protect private routes
// =============================================
// This runs before any route that needs a logged-in user.
// The Android app sends a token in the request header,
// and this checks if the token is valid.

const jwt  = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    // 1. Check if a token was sent in the Authorization header
    //    Android app should send: Authorization: Bearer <token>
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Not logged in. Please log in to access this feature.',
      });
    }

    // 2. Extract the token
    const token = authHeader.split(' ')[1];

    // 3. Verify the token is valid and not expired
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Session expired. Please log in again.' });
      }
      return res.status(401).json({ error: 'Invalid token. Please log in again.' });
    }

    // 4. Find the user from the token
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'User no longer exists.' });
    }

    // 5. Attach user to the request so routes can use it
    req.user = user;
    next();

  } catch (err) {
    res.status(500).json({ error: 'Authentication error.' });
  }
};

module.exports = { protect };
