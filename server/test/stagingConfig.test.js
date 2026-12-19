import test from 'node:test';
import assert from 'node:assert/strict';
import {validateStagingUri} from '../scripts/checkStaging.js';

const testUri='mongodb+srv://example:test-only@cluster.example.mongodb.net/gigmatch_staging?retryWrites=true&w=majority';
test('staging smoke test accepts an explicitly scoped Atlas URI',()=>{
  assert.equal(validateStagingUri(testUri),testUri);
});
test('staging smoke test refuses missing, default and production database URIs',()=>{
  for(const uri of [
    undefined,'',testUri.replace('gigmatch_staging','gigmatch'),
    testUri.replace('gigmatch_staging',''),
    testUri.replace('gigmatch_staging','admin'),
    testUri.replace('cluster.example.mongodb.net','untrusted.example.net'),
    testUri.replace('mongodb+srv:','mongodb:'),
    testUri.replace('example:test-only@','')
  ])assert.throws(()=>validateStagingUri(uri));
});
