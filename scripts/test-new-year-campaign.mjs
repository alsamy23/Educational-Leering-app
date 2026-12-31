import assert from 'node:assert';
import {
  selectRecipients, unsubscribeToken, verifyUnsubscribeToken,
  isSendWindow, buildNewYearEmail,
} from '../api/_lib/newYearCampaign.js';

const authUsers = [
  { localId: 'scholar1', email: 'a@example.com', emailVerified: true, displayName: 'Asha Rao', providerUserInfo: [{ providerId: 'google.com' }] },
  { localId: 'scholar2', email: 'b@example.com', emailVerified: true, providerUserInfo: [{ providerId: 'password' }] },
  { localId: 'smartpeOnly', email: 'c@example.com', emailVerified: true, providerUserInfo: [{ providerId: 'google.com' }] },
  { localId: 'anon1', emailVerified: false, providerUserInfo: [{ providerId: 'anonymous' }] },
  { localId: 'unverified1', email: 'd@example.com', emailVerified: false, providerUserInfo: [{ providerId: 'password' }] },
  { localId: 'disabled1', email: 'e@example.com', emailVerified: true, disabled: true, providerUserInfo: [{ providerId: 'google.com' }] },
  { localId: 'dupe1', email: 'A@example.com', emailVerified: true, providerUserInfo: [{ providerId: 'google.com' }] },
  { localId: 'optout1', email: 'f@example.com', emailVerified: true, providerUserInfo: [{ providerId: 'google.com' }] },
];
const scholarUids = ['scholar1', 'scholar2', 'anon1', 'unverified1', 'disabled1', 'dupe1', 'optout1', 'ghostUid'];
const { recipients, excluded } = selectRecipients({
  scholarUids, authUsers, optOutEmails: new Set(['f@example.com']),
});
assert.deepEqual(recipients.map((r) => r.uid), ['scholar1', 'scholar2']);
assert.equal(recipients[0].name, 'Asha Rao');
assert.ok(!recipients.some((r) => r.uid === 'smartpeOnly'), 'SmartPE-only Auth user must not be emailed');
assert.deepEqual(excluded, { noAuthAccount: 1, anonymous: 1, disabled: 1, unverified: 1, invalid: 0, duplicate: 1, optedOut: 1 });

const token = unsubscribeToken('scholar1', 'a@example.com', 's3cret');
assert.ok(verifyUnsubscribeToken('scholar1', 'a@example.com', token, 's3cret'));
assert.ok(!verifyUnsubscribeToken('scholar1', 'a@example.com', token, 'wrong'));
assert.ok(!verifyUnsubscribeToken('scholar2', 'a@example.com', token, 's3cret'));

assert.equal(isSendWindow(new Date('2026-12-31T16:30:00Z')), false); // 22:00 IST 31 Dec
assert.equal(isSendWindow(new Date('2027-01-01T03:00:00Z')), true); // 08:30 IST 1 Jan
assert.equal(isSendWindow(new Date('2027-01-02T03:00:00Z')), true); // split batch day 2
assert.equal(isSendWindow(new Date('2027-01-03T03:00:00Z')), false);
assert.equal(isSendWindow(new Date('2027-01-01T15:00:00Z')), false); // 20:30 IST

const mail = buildNewYearEmail('Asha Rao', 'https://scholarearn.com/api/email-campaign?action=unsubscribe&x=1');
assert.match(mail.subject, /Happy New Year 2027, Asha/);
for (const needle of ['Daily Board 20', 'Case-Study Speed', 'Classroom Challenge', 'badges', 'no cash', 'not guaranteed', 'L Samy — Founder and CEO, ScholarEarn', 'support@scholarearn.com', 'Know it? Answer it faster in the exam.']) {
  assert.ok(mail.html.includes(needle) && mail.text.includes(needle.replace('no cash', 'No cash')), `missing ${needle}`);
}
console.log('new-year-campaign tests pass');
