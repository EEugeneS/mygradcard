export function parseAdminEmailAllowlist(raw) {
  return (raw || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowlistedAdminEmail(email, rawAllowlist) {
  if (!email) return false;
  return parseAdminEmailAllowlist(rawAllowlist).includes(email.toLowerCase());
}

export function getAdminIdentityFromDecodedToken(decoded, rawAllowlist) {
  const email = typeof decoded?.email === "string" ? decoded.email : "";
  const hasAdminClaim = decoded?.admin === true;

  if (!email) {
    return null;
  }

  if (!hasAdminClaim && !isAllowlistedAdminEmail(email, rawAllowlist)) {
    return null;
  }

  return {
    uid: decoded.uid,
    email,
  };
}
