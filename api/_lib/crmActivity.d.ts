export declare function createCrmHandler(config: {
  projectId: string;
  firestoreDatabaseId: string;
  apiKey: string;
}): (req: any, res: any) => Promise<void>;
