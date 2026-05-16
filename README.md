# powertools-commons-dual-load-repro

Minimal reproduction for [aws-powertools/powertools-lambda-typescript#5082](https://github.com/aws-powertools/powertools-lambda-typescript/issues/5082): `AWS_SDK_UA_APP_ID` is appended to twice when both the ESM and CJS builds of `@aws-lambda-powertools/commons` are loaded in the same process.

## Scenario

A Lambda function written as ESM (`type: module`) imports `@aws-lambda-powertools/metrics` directly. The same process also pulls in a CJS package that internally `require`s `@aws-lambda-powertools/logger`. Both packages depend on `@aws-lambda-powertools/commons`, and Node resolves them through different conditional exports:

- `metrics` (ESM) loads `commons/lib/esm/index.js`
- `logger` (loaded via `require`) loads `commons/lib/cjs/index.js`

Node treats the two files as separate modules with independent caches. The top-level side effect in `commons/index.js` that appends to `process.env.AWS_SDK_UA_APP_ID` runs once per file, so the env var ends up doubled.

This pattern is common when a project mixes an ESM-only library (for example middy v5) with a CJS-only third-party dependency that also uses powertools.

## Run

```sh
npm install
npm run repro
```

## Observed output

```
AWS_SDK_UA_APP_ID before any import: undefined
AWS_SDK_UA_APP_ID after ESM import:   PT/NO-OP/2.33.0/PTEnv/AWS_Lambda_nodejs22.x
AWS_SDK_UA_APP_ID after CJS require:  PT/NO-OP/2.33.0/PTEnv/AWS_Lambda_nodejs22.x/PT/NO-OP/2.33.0/PTEnv/AWS_Lambda_nodejs22.x
Length: 87 (AWS SDK limit is 50)

--- Instantiating S3Client to surface the SDK warning ---
The provided userAgentAppId exceeds the maximum length of 50 characters.
```

## Expected output

`AWS_SDK_UA_APP_ID` should be appended to at most once per process, regardless of how many builds of `commons` are loaded, and the AWS SDK warning should not fire.

## Where the side effect lives

`packages/commons/src/index.ts` in the powertools repo runs this at module load time:

```ts
const env = process.env.AWS_EXECUTION_ENV || 'NA';
if (process.env.AWS_SDK_UA_APP_ID) {
  process.env.AWS_SDK_UA_APP_ID = `${process.env.AWS_SDK_UA_APP_ID}/PT/NO-OP/${PT_VERSION}/PTEnv/${env}`;
} else {
  process.env.AWS_SDK_UA_APP_ID = `PT/NO-OP/${PT_VERSION}/PTEnv/${env}`;
}
```

Because the ESM and CJS builds are compiled to different files (`lib/esm/index.js` and `lib/cjs/index.js`), Node loads and evaluates each one separately when both conditional exports are reached.

## Environment

- Node.js 22.x
- `@aws-lambda-powertools/*` 2.33.0
- `@aws-sdk/client-s3` 3.1048.0
