// Perintah database:  node src/database/cli.js <create|migrate|migrate:undo|rollback|status|seed|seed:undo|setup|reset|fresh>
import sequelize, { ensureDatabaseExists } from '../config/database.js';
import { migrateUp, migrateDown, migrationStatus } from './migrator.js';
import { runSeeder, undoSeeder } from '../seeders/initialSeed.js';

const cmd = process.argv[2] || 'status';

async function main() {
  if (cmd === 'create') {
    await ensureDatabaseExists();
    return;
  }

  await ensureDatabaseExists();
  await sequelize.authenticate();

  switch (cmd) {
    case 'migrate': {
      const done = await migrateUp();
      console.log(done.length ? `Migration dijalankan: ${done.join(', ')}` : 'Database sudah terbaru.');
      break;
    }
    case 'rollback':
    case 'migrate:undo': {
      const { executed } = await migrationStatus();
      if (!executed.length) return console.log('Tidak ada migration untuk dibatalkan.');
      const done = await migrateDown({ step: 1 });
      console.log(`Dibatalkan: ${done.join(', ')}`);
      break;
    }
    case 'status': {
      const s = await migrationStatus();
      console.log('Sudah dijalankan:', s.executed.join(', ') || '-');
      console.log('Belum dijalankan:', s.pending.join(', ') || '-');
      break;
    }
    case 'seed':
      await migrateUp();
      await runSeeder();
      break;
    case 'seed:undo':
      await undoSeeder();
      break;
    case 'setup':
      await migrateUp();
      await runSeeder();
      break;
    case 'reset':
    case 'fresh':
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Perintah reset/fresh diblokir pada mode production.');
      }
      await sequelize.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
      console.log('Skema dikosongkan.');
      await migrateUp();
      await runSeeder();
      break;
    default:
      console.error(`Perintah tidak dikenal: ${cmd}`);
      process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error('[Database] Gagal:', err.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
