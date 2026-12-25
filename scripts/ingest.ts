// Reload data/docs into the database. Run after editing the documents.
// With the local database, stop "npm run dev" first.
import { ingestDocuments } from '../lib/search';

console.log(`Loaded ${await ingestDocuments()} document sections.`);
process.exit(0);
