import { authenticateToken } from './middleware/auth.js';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import documentRoutes from './routes/documents.js';
import chatRoutes from './routes/chat.js';

dotenv.config();

const app = express();
const PORT = 5000;

app.use(cors({
  origin: 'http://localhost:3000',
}));

app.use(express.json());

app.use('/api/auth', authRoutes);

app.use('/api/documents', documentRoutes);

app.use('/api/chat', chatRoutes);

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'ViralLens API is running!',
  });
});

app.get('/api/protected', authenticateToken, (req, res) => {
  res.json({
    message: 'You are authenticated!',
    userId: req.userId,
  });
});

// Centralized error handling
app.use((
  error: any,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction
) => {
  console.error('API Error:', error);

  if (error instanceof Error && error.message === 'Only PDF files are allowed') {
    return res.status(400).json({
      message: 'Only PDF files are allowed',
    });
  }

  if (error instanceof Error && error.name === 'MulterError') {
    if ((error as Error & { code?: string }).code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'File size exceeds the 10 MB limit',
      });
    }

    return res.status(400).json({
      message: 'File upload failed',
    });
  }

  return res.status(500).json({
    message: 'Internal server error',
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
