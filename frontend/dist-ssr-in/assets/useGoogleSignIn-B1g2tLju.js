import { N as googleEnabled } from "../entry-server.js";
import { useGoogleLogin } from "@react-oauth/google";
//#region src/hooks/useGoogleSignIn.js
var startNothing = () => () => {};
var useGoogleSignIn = googleEnabled ? useGoogleLogin : startNothing;
//#endregion
export { useGoogleSignIn as t };
