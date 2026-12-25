// Document search. With an API key it compares meanings (embeddings + pgvector).
// Without one it falls back to Postgres keyword search.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { embed, embedMany } from 'ai';
import { query } from './db';
import { getEmbeddingModel } from './ai/model';

const providerOptions = { google: { outputDimensionality: 768 } };

export async function ingestDocuments(): Promise<number> {
  const dir = path.join(process.cwd(), 'data', 'docs');
  const chunks: { source: string; content: string }[] = [];
  for (const file of (await readdir(dir)).filter((f) => f.endsWith('.md'))) {
    const text = await readFile(path.join(dir, file), 'utf8');
    // One chunk per "## " section.
    for (const section of text.split(/\n(?=## )/)) {
      if (section.includes('\n')) chunks.push({ source: file, content: section.trim() });
    }
  }

  const model = getEmbeddingModel();
  const embeddings = model
    ? (await embedMany({ model, values: chunks.map((c) => c.content), providerOptions })).embeddings
    : [];

  await query('delete from documents');
  for (const [i, chunk] of chunks.entries()) {
    // Leave the embedding column out when there is no embedding.
    if (embeddings[i]) {
      await query('insert into documents (source, content, embedding) values ($1, $2, $3::text::vector)', [
        chunk.source,
        chunk.content,
        JSON.stringify(embeddings[i]),
      ]);
    } else {
      await query('insert into documents (source, content) values ($1, $2)', [chunk.source, chunk.content]);
    }
  }
  return chunks.length;
}

export async function searchDocuments(question: string) {
  const [{ count }] = await query<{ count: number }>('select count(*)::int as count from documents');
  if (count === 0) await ingestDocuments();

  const model = getEmbeddingModel();
  if (model) {
    const { embedding } = await embed({ model, value: question, providerOptions });
    const rows = await query<{ source: string; content: string }>(
      `select source, content from documents where embedding is not null
       order by embedding <=> $1::text::vector limit 3`,
      [JSON.stringify(embedding)],
    );
    if (rows.length) return rows;
  }

  const words = question.toLowerCase().match(/[a-z0-9]{3,}/g);
  if (!words) return [];
  return query<{ source: string; content: string }>(
    `select source, content from documents
     where to_tsvector('english', content) @@ to_tsquery('english', $1)
     order by ts_rank(to_tsvector('english', content), to_tsquery('english', $1)) desc limit 3`,
    [words.join(' | ')],
  );
}
