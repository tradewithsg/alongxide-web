import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

/** One typed data client for the whole app, created once at module scope. */
export const client = generateClient<Schema>();

export type Errand = Schema['Errand']['type'];
export type StatusEvent = Schema['StatusEvent']['type'];
export type ErrandStatus = Schema['ErrandStatus']['type'];
export type Actor = Schema['Actor']['type'];
export type FeeQuote = Schema['FeeQuote']['type'];
