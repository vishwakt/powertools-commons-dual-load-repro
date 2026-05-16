import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

console.log('AWS_SDK_UA_APP_ID before any import:', process.env.AWS_SDK_UA_APP_ID);

// ESM path: importing metrics pulls in commons via the "import" conditional export.
await import('@aws-lambda-powertools/metrics');
console.log('AWS_SDK_UA_APP_ID after ESM import:  ', process.env.AWS_SDK_UA_APP_ID);

// CJS path: a CJS dependency requires logger, pulling in commons via the "require"
// conditional export. Node resolves this to a different file path than the ESM build,
// so the module-level side effect in commons runs a second time.
require('./cjs-shim/index.cjs');
console.log('AWS_SDK_UA_APP_ID after CJS require: ', process.env.AWS_SDK_UA_APP_ID);
console.log('Length:', process.env.AWS_SDK_UA_APP_ID.length, '(AWS SDK limit is 50)');

// Instantiating any AWS SDK v3 client and sending a command resolves the
// user-agent middleware, which is where the SDK logs the warning.
console.log('\n--- Instantiating S3Client to surface the SDK warning ---');
const { S3Client, ListBucketsCommand } = await import('@aws-sdk/client-s3');
const client = new S3Client({
  region: 'us-east-1',
  credentials: { accessKeyId: 'AKIA_DUMMY', secretAccessKey: 'dummy' },
});
try {
  await client.send(new ListBucketsCommand({}));
} catch {
  // Request will fail with dummy credentials. We only need the middleware to resolve.
}
