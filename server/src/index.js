import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { connectDatabase } from './config/db.js';
import { clientOrigin } from './config/siteUrl.js';
import api from './routes/api.js';
import auth from './routes/auth.js';
import member from './routes/member.js';
import admin from './routes/admin.js';

const app = express();
const port = Number(process.env.PORT) || 5000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../client/dist');

app.disable('x-powered-by');
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      connectSrc: ["'self'", 'https://tiles.openfreemap.org'],
      frameSrc: ['https://www.openstreetmap.org', 'https://www.youtube-nocookie.com'],
      workerSrc: ["'self'"],
    },
  },
}));
app.use(cors({ origin: clientOrigin(), credentials: true }));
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

connectDatabase().finally(() => {
  const server = app.listen(port, () => {
    console.log(`Pentecost API listening on http://localhost:${port}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(
        `Port ${port} is already in use. Stop the other backend process and run the project only once.`,
      );
      process.exit(1);
    }

    console.error('The server could not start:', error);
    process.exit(1);
  });
});
