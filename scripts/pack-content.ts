/** The content published in the online data pack (shared by the pack writer and the checks). */
import { codexRequests, events, giftCodes, heroes, shops, sophiaQuestions } from '../src/data/seed';

export const packContent = () => JSON.parse(JSON.stringify({ heroes, events, giftCodes, sophia: sophiaQuestions, shops, codexRequests })) as Record<string, unknown>;
