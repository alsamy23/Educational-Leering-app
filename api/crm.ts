import { createCrmHandler } from './_lib/crmActivity.js';

export const maxDuration = 60;

export default createCrmHandler({
  projectId: 'project-afbef9ac-2800-4c65-a90',
  firestoreDatabaseId: 'ai-studio-7bc66b5d-bb96-4f78-a899-3d33a71593bd',
  apiKey: process.env.FIREBASE_WEB_API_KEY || 'AIzaSyC-1Kp8lx-ZOelLMewSUVRADPF_TOI575Q',
});
