// =============================================
//   MODELS/USER.JS - User database schema
// =============================================
// This defines what a "User" looks like in MongoDB.
// Each user has: name, email, password, watchlist, history.

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type:     String,
      required: [true, 'Name is required'],
      trim:     true,
      minlength: [2, 'Name must be at least 2 characters'],
    },

    email: {
      type:     String,
      required: [true, 'Email is required'],
      unique:   true,
      lowercase: true,
      trim:     true,
      match:    [/\S+@\S+\.\S+/, 'Please enter a valid email'],
    },

    password: {
      type:      String,
      required:  [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select:    false, // Never send password in API responses
    },

    // Watchlist: movies the user wants to watch
    watchlist: [
      {
        movieId:     { type: Number, required: true },
        title:       { type: String, required: true },
        poster:      { type: String },
        rating:      { type: Number },
        releaseYear: { type: String },
        addedAt:     { type: Date, default: Date.now },
      }
    ],

    // Watch history: movies the user has viewed
    watchHistory: [
      {
        movieId:     { type: Number, required: true },
        title:       { type: String, required: true },
        poster:      { type: String },
        watchedAt:   { type: Date, default: Date.now },
      }
    ],
  },
  {
    timestamps: true, // Auto-adds createdAt and updatedAt
  }
);

// ---- Hash the password before saving ----
// This runs every time a user is saved with a new password
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ---- Method to check if a password is correct ----
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
