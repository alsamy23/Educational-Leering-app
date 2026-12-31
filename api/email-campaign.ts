import { createHandler } from './_lib/newYearCampaign.js';
import firebaseConfig from '../firebase-applet-config.json';

export const maxDuration = 60;

export default createHandler({
  projectId: firebaseConfig.projectId,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
  apiKey: firebaseConfig.apiKey,
});
