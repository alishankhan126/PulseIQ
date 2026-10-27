import { start } from './app';
import { env } from './config/env';

start().then((app) => {
  app.listen(env.PORT, () => {
    console.log(`\n  🔵 PulseIQ API Server`);
    console.log(`  ─────────────────`);
    console.log(`  Environment : ${env.IS_DEV ? 'development' : 'production'}`);
    console.log(`  Port        : ${env.PORT}`);
    console.log(`  Base URL    : http://localhost:${env.PORT}/api`);
    console.log(`  Health      : http://localhost:${env.PORT}/api/health\n`);
  });
}).catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
