import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { connectDatabase } from './config/db.js';
import api from './routes/api.js';
import auth from './routes/auth.js';
import member from './routes/member.js';
import admin from './routes/admin.js';

const app = express();
const port = Number(process.env.PORT) || 5000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../client/dist');

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());
app.use(morgan('dev'));
app.use('/api', api);
app.use('/api/auth', auth);
app.use('/api/member', member);
app.use('/api/admin', admin);
app.use(express.static(clientDist));
app.get('*', (req, res, next) => req.path.startsWith('/api') ? next() : res.sendFile(path.join(clientDist, 'index.html'), error => error && next()));
app.use((error, _req, res, _next) => { console.error(error); res.status(500).json({ message: 'Something went wrong. Please try again.' }); });

connectDatabase().finally(() => app.listen(port, () => console.log(`Pentecost API listening on http://localhost:${port}`)));
