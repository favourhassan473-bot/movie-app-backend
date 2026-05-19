# 🎬 Movie App Backend

A complete Node.js/Express backend for your Android movie app.
Powers trending movies, search, trailers, user accounts, watchlists, and watch history.

---

## 📁 Project Structure

```
movie-app-backend/
├── server.js              ← Main entry point, starts the server
├── .env.example           ← Copy this to .env and fill in your keys
├── package.json
├── routes/
│   ├── movies.js          ← All movie endpoints (trending, details, trailer...)
│   ├── search.js          ← Search movies by name
│   └── users.js           ← Register, login, watchlist, history
├── models/
│   └── User.js            ← User database schema (MongoDB)
└── middleware/
    └── auth.js            ← Protects routes that need a login
```

---

## 🚀 Quick Start (Step by Step)

### Step 1 — Install Node.js
Download from: https://nodejs.org (choose the LTS version)

### Step 2 — Get your TMDB API key (free)
1. Go to https://www.themoviedb.org → Create account
2. Go to Settings → API → Request API key (Developer)
3. Copy your **API Read Access Token** (the long one)

### Step 3 — Get a free MongoDB database
1. Go to https://www.mongodb.com/atlas → Create free account
2. Create a free cluster (M0 tier)
3. Create a database user and copy your connection string

### Step 4 — Set up this project
```bash
# Install all dependencies
npm install

# Copy the example environment file
cp .env.example .env

# Open .env and fill in your keys:
# TMDB_API_KEY = your TMDB token
# MONGODB_URI  = your MongoDB connection string
# JWT_SECRET   = any long random string
```

### Step 5 — Run the server
```bash
npm run dev        # Development (auto-restarts on changes)
npm start          # Production
```

Open http://localhost:3000 — you should see the API menu!

---

## 📡 API Endpoints

### Movies (no login needed)

| Method | URL | What it does |
|--------|-----|-------------|
| GET | `/api/movies/trending` | Trending movies this week |
| GET | `/api/movies/now-playing` | In cinemas right now |
| GET | `/api/movies/top-rated` | Highest rated of all time |
| GET | `/api/movies/upcoming` | Coming soon |
| GET | `/api/movies/genres` | List of all genres |
| GET | `/api/movies/genre/28` | Movies by genre (28 = Action) |
| GET | `/api/movies/550` | Full details for movie ID 550 |
| GET | `/api/movies/550/trailer` | YouTube trailer for movie |
| GET | `/api/movies/550/similar` | Similar movies |
| GET | `/api/search?q=inception` | Search by movie name |

### Users (login required — send Bearer token)

| Method | URL | What it does |
|--------|-----|-------------|
| POST | `/api/users/register` | Create account |
| POST | `/api/users/login` | Log in, get token |
| GET | `/api/users/me` | Get current user info |
| GET | `/api/users/watchlist` | Get my watchlist |
| POST | `/api/users/watchlist` | Add movie to watchlist |
| DELETE | `/api/users/watchlist/550` | Remove from watchlist |
| GET | `/api/users/history` | Get watch history |
| POST | `/api/users/history` | Record a watched movie |

### Genre IDs (most popular)
| ID | Genre |
|----|-------|
| 28 | Action |
| 35 | Comedy |
| 18 | Drama |
| 27 | Horror |
| 10749 | Romance |
| 878 | Science Fiction |
| 53 | Thriller |
| 16 | Animation |
| 12 | Adventure |

---

## 📱 Android App Integration (Kotlin)

### 1. Add Retrofit to your Android project (build.gradle)
```kotlin
implementation("com.squareup.retrofit2:retrofit:2.9.0")
implementation("com.squareup.retrofit2:converter-gson:2.9.0")
```

### 2. Create the API interface
```kotlin
interface MovieApi {
    @GET("api/movies/trending")
    suspend fun getTrending(): Response<MoviesResponse>

    @GET("api/movies/{id}/trailer")
    suspend fun getTrailer(@Path("id") movieId: Int): Response<TrailerResponse>

    @GET("api/search")
    suspend fun searchMovies(@Query("q") query: String): Response<MoviesResponse>

    @POST("api/users/login")
    suspend fun login(@Body body: LoginBody): Response<AuthResponse>

    @GET("api/users/watchlist")
    suspend fun getWatchlist(@Header("Authorization") token: String): Response<WatchlistResponse>
}
```

### 3. Build the Retrofit instance
```kotlin
val retrofit = Retrofit.Builder()
    .baseUrl("https://YOUR-SERVER-URL.railway.app/") // ← your deployed URL
    .addConverterFactory(GsonConverterFactory.create())
    .build()

val api = retrofit.create(MovieApi::class.java)
```

### 4. Save the login token (SharedPreferences)
```kotlin
// After login:
val prefs = context.getSharedPreferences("movieapp", Context.MODE_PRIVATE)
prefs.edit().putString("token", response.token).apply()

// When calling protected routes:
val token = "Bearer ${prefs.getString("token", "")}"
val watchlist = api.getWatchlist(token)
```

---

## 🌐 Deploy for Free (Railway — Easiest)

1. Push your code to GitHub
2. Go to https://railway.app → New Project → Deploy from GitHub
3. Select your repo → Railway auto-detects Node.js
4. Go to Variables tab → Add all your .env values
5. Railway gives you a live URL like: `https://movie-app-abc123.railway.app`
6. Update your Android app's base URL to this address

---

## 🎬 About Movie Downloads

**Downloading copyrighted films is illegal** in most countries and will get your
app removed from the Google Play Store.

**Legal alternatives:**
- Show trailers via YouTube (our `/trailer` endpoint gives you the YouTube link)
- Show where to legally stream each movie using the JustWatch API
- Let users add movies to a watchlist and open them in Netflix/Prime via deep links
- For personal media: let users upload their own legally-owned movies (like Plex)

---

## 🔒 Security Checklist Before Launching
- [ ] Never commit your `.env` file to GitHub (add it to `.gitignore`)
- [ ] Use a strong, random JWT_SECRET (30+ characters)
- [ ] Enable MongoDB IP whitelist in Atlas (only allow your server IP)
- [ ] Add rate limiting to prevent abuse: `npm install express-rate-limit`
