import mongoose from 'mongoose';
import { app } from './app.js';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in server/.env');

await mongoose.connect(MONGO_URI);
app.listen(PORT, () => console.log(`API running on port ${PORT}`));
