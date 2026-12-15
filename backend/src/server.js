import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureDefaultAdmin } from './seed/seedAdmin.js';

async function startServer() {
  try {
    await connectDB(env.mongodbUri);
    console.log('Connected to MongoDB');

    const createdAdmin = await ensureDefaultAdmin();
    if (createdAdmin) {
      console.log(`Seeded default ADMIN user: ${env.adminEmail}`);
    }

    app.listen(env.port, () => {
      console.log(`Server listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
