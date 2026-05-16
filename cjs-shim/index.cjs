// Stand-in for any third-party CJS package that depends on powertools.
// In a real Lambda this could be an internal utility library, a logging
// wrapper, or any CJS-only dependency that pulls in @aws-lambda-powertools/*.
const { Logger } = require('@aws-lambda-powertools/logger');

module.exports = { Logger };
