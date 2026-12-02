import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pgDataDir = path.resolve(__dirname, '../.pgdata');

const pg = new EmbeddedPostgres({
  databaseDir: pgDataDir,
  user: 'postgres',
  password: 'postgres',
  port: Number(process.env.PGPORT || 5432),
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
});

async function ensureStarted() {
  const versionFile = path.join(pgDataDir, 'PG_VERSION');
  if (!fs.existsSync(versionFile)) {
    await pg.initialise();
  }
  await pg.start();
  for (const dbName of ['heritage_route', 'heritage_route_test']) {
    try {
      await pg.createDatabase(dbName);
    } catch {
      // Database already exists
    }
  }
}

async function stopCleanly() {
  const pgCtl = path.resolve(
    __dirname,
    '../node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe'
  );
  if (process.platform === 'win32' && fs.existsSync(pgCtl)) {
    try {
      execSync(`"${pgCtl}" stop -D "${pgDataDir}" -m fast`, { stdio: 'ignore' });
      return;
    } catch {
      // fall back to pg.stop()
    }
  }
  await Promise.race([
    pg.stop(),
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]);
}

async function main() {
  const sepIdx = process.argv.indexOf('--');
  const cmdArgs = sepIdx !== -1 ? process.argv.slice(sepIdx + 1) : [];

  await ensureStarted();
  console.log(`Local PostgreSQL ready on localhost:${process.env.PGPORT || 5432}`);

  if (cmdArgs.length > 0) {
    const commandStr = cmdArgs.join(' ');
    const child = spawn(commandStr, {
      stdio: 'inherit',
      shell: true,
      env: process.env,
    });
    const code = await new Promise((resolve) => {
      child.on('exit', (exitCode) => resolve(exitCode ?? 1));
    });
    await stopCleanly();
    process.exit(code);
  }

  const stop = async () => {
    await stopCleanly();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch(async (err) => {
  console.error('Local PostgreSQL error:', err);
  await stopCleanly();
  process.exit(1);
});
