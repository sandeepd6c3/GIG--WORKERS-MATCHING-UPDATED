import 'dotenv/config';
export const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpire: process.env.JWT_ACCESS_EXPIRE || '15m',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173'
};
export default config;
