require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');

const isProd = process.env.NODE_ENV === 'production';

// Fail fast on missing / weak configuration instead of running insecurely.
const missing = ['MONGO_URI', 'JWT_SECRET'].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}`);
  process.exit(1);
}
if (isProd && (process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('change_me'))) {
  console.error('JWT_SECRET is too weak for production. Use a random string of 32+ characters.');
  process.exit(1);
}

const app = require('./app');
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  const server = app.listen(PORT, () => console.log(`Server running on port ${PORT} (${isProd ? 'production' : 'development'})`));

  // Close cleanly when the host restarts or redeploys the app.
  const shutdown = () => {
    console.log('Shutting down…');
    server.close(() => mongoose.connection.close(false).then(() => process.exit(0)));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
});
