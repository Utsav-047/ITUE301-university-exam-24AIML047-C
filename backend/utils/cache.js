const NodeCache = require('node-cache');

// 60-second TTL for frequently read hub data
const cache = new NodeCache({ stdTTL: 60 });

module.exports = cache;
