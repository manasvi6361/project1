import { config, assertProductionConfig } from './config.js';
import { createApp } from './app.js';

assertProductionConfig();

const app = createApp();

app.listen(config.port, '0.0.0.0', () => {
  console.log(`Heritage Route API running on http://localhost:${config.port}/api`);
  console.log(`Swagger docs available at http://localhost:${config.port}/api/docs`);
});
