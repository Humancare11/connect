// Is this a phone or tablet (where a hidden app really stops: the microphone and the sound are taken away), or a desktop browser (where a
// hidden TAB keeps its microphone, recognizer and sound)? When in doubt the answer is "mobile": that keeps today's behaviour (a hidden page
// pauses translation), the safe side for a medical call.
export function isMobileDevice(nav) {
  try {
    if (!nav) return true;
    if (nav.userAgentData && typeof nav.userAgentData.mobile === "boolean") {
      if (nav.userAgentData.mobile) return true;
    }
    const ua = String(nav.userAgent || "");
    if (!ua) return true;
    if (/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|Opera Mini|IEMobile|webOS|BlackBerry/i.test(ua)) return true;
    // iPadOS reports itself as a Mac: a "Mac" with a touch screen is an iPad
    if (/Macintosh/i.test(ua) && Number(nav.maxTouchPoints) > 1) return true;
    return false;
  } catch { return true; }
}
