import Fastify from 'fastify';
import { config } from 'dotenv';
import { initializeDatabase } from '../store/db.js';
import { launchRoutes } from './routes/launches.js';
config();
async function main() {
    const fastify = Fastify({ logger: true });
    await initializeDatabase();
    await fastify.register(launchRoutes, { prefix: '/api' });
    const port = Number(process.env.PORT || 3333);
    const host = process.env.HOST || '0.0.0.0';
    await fastify.listen({ port, host });
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
