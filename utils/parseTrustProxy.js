// Parse the TRUST_PROXY env var into a value accepted by
// app.set('trust proxy', ...). Returns undefined when unset (Express default).
//   "true" / "false"      -> boolean
//   "2"                   -> number of trusted hops
//   "10.0.0.0/8, ::1"     -> comma-separated list of IPs/subnets
const parseTrustProxy = (value) => {
  if (typeof value !== 'string' || value.trim() === '') {
    return undefined;
  }

  const trimmed = value.trim();
  const lower = trimmed.toLowerCase();

  if (lower === 'true') return true;
  if (lower === 'false') return false;
  if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);

  const list = trimmed
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return list.length > 0 ? list : undefined;
};

module.exports = parseTrustProxy;
