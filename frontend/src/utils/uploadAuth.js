// The request options for an upload call: `authRole` tells the api layer (and so the server, as X-Auth-Role) whose session
// makes the request. Without it the call is made as before, so admin pages are unchanged.
export const uploadRequestConfig = (options = {}) => (options.authRole ? { authRole: options.authRole } : undefined);
