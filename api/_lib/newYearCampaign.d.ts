import type { IncomingMessage, ServerResponse } from 'node:http';

export type ApiRequest = IncomingMessage & { body?: any; method?: string };
export type ApiResponse = ServerResponse & { flushHeaders?: () => void };

export interface CampaignConfig {
  projectId: string;
  firestoreDatabaseId: string;
  apiKey: string;
}

export function createHandler(config: CampaignConfig): (req: ApiRequest, res: ApiResponse) => Promise<void>;
