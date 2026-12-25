// Limits for AI question generation. Kept apart from the server actions file, which may
// only export async functions, and importable from the browser as well.

/** The most questions one AI request asks for. Larger sets are built as several batches. */
export const BATCH_SIZE = 10;

/** The most questions an instructor can ask for in one go. */
export const MAX_GENERATE = 100;
