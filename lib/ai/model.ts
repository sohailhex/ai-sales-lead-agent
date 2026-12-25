import { google } from '@ai-sdk/google';
import { mockModel } from './mock';

export const isMock = () => process.env.MOCK_AI === '1';

// To use another provider, change this file only.
export const getModel = () => (isMock() ? mockModel() : google(process.env.MODEL || 'gemini-3.8-flash'));

export const getEmbeddingModel = () =>
  !isMock() && process.env.GOOGLE_GENERATIVE_AI_API_KEY
    ? google.embedding(process.env.EMBEDDING_MODEL || 'gemini-embedding-2')
    : null;
