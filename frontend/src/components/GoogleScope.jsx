import { GoogleOAuthProvider } from "@react-oauth/google";
import { GOOGLE_CLIENT_ID, googleEnabled } from "../utils/googleAuth";

// Wraps the pages that offer Google sign-in, and only those: the provider loads Google's script (about 100 KB) as soon as it mounts,
// so around the whole app it was downloaded on every page. Without a client id the page renders as it is (the login pages hide the
// Google button then, see utils/googleAuth.js).
export default function GoogleScope({ children }) {
  return googleEnabled ? <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{children}</GoogleOAuthProvider> : children;
}
