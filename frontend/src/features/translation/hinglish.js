// Hinglish: Hindi spoken but written in Latin letters (what an English recognizer writes when it hears Hindi), or a mixed Hindi-English
// sentence: "main achha hoon", "mujhe kal raat se bukhar hai". Such a sentence must not be treated as English (TRANSCRIPT_HINGLISH).
//
// The test is deliberately simple and easy to check: at least 2 words that are clearly romanized Hindi, making up at least 30% of the
// words. Words that are also common English ("the", "me", "to", "so", "hi", "ho", "par", "main", "do"...) are not counted, so ordinary
// English never qualifies. Text in Devanagari is not Hinglish (it is already Hindi).

// Clearly Hindi words in Latin letters, with their usual spellings. Lower case.
const MARKERS = new Set([
  // being, having, doing
  "hai", "hain", "hoon", "hun", "hu", "tha", "thi", "raha", "rahi", "rahe", "gaya", "gayi", "gaye", "hua", "hui", "hue", "karo", "karna", "karta", "karti", "karte", "kiya", "kijiye", "lijiye", "dijiye", "leta", "leti", "lete", "lena", "dena", "dete", "deti", "sakta", "sakti", "sakte", "chahiye", "lagta", "lagti", "laga", "lagi", "hota", "hoti", "hote", "jata", "jati", "jaate",
  // people and pointers
  "mujhe", "mujhko", "mera", "meri", "mere", "humein", "hamara", "hamari", "aap", "aapka", "aapki", "aapke", "aapko", "tum", "tumhe", "tumhara", "unka", "unki", "unko", "inka", "iska", "uska", "yeh", "ye", "woh", "vo", "wo", "kya", "kyun", "kyon", "kaise", "kaisa", "kaisi", "kab", "kahan", "kitna", "kitni", "kitne", "kaun",
  // small words
  "nahi", "nahin", "nai", "bahut", "bohot", "thoda", "thodi", "zyada", "jyada", "kam", "aur", "bhi", "sirf", "abhi", "phir", "fir", "kuch", "sab", "sabhi", "wala", "wali", "wale", "se", "ka", "ki", "ke", "ko", "mein", "mai", "pe", "tak", "liye", "saath", "bina", "agar", "toh", "lekin", "magar", "jab",
  // time
  "kal", "aaj", "raat", "subah", "shaam", "dopahar", "din", "hafte", "mahine", "saal", "pehle", "baad", "roz", "rozana", "baar",
  // health
  "dard", "bukhar", "bukhaar", "khansi", "zukam", "jukam", "sardi", "ulti", "dast", "chakkar", "kamzori", "thakan", "sujan", "khujli", "jalan", "saans", "sar", "gala", "kamar", "haath", "aankh", "dawai", "dawa", "davai", "goli", "goliyan", "khana", "khane", "paani", "pani", "neend", "theek", "thik", "achha", "accha", "acha", "haan", "ji", "dhanyavaad", "shukriya", "bimar", "bimari", "ilaaj", "sahab", "sahib",
]);

const isLatinWord = (w) => /^[a-z']+$/.test(w);

// The share of clearly-Hindi words in a sentence written in Latin letters: { words, markers, hinglish }
export function hinglishScore(text) {
  const raw = String(text || "");
  if (/\p{Script=Devanagari}/u.test(raw)) return { words: 0, markers: 0, hinglish: false };
  const words = raw.toLowerCase().replace(/[.,!?;:"()-]/g, " ").split(/\s+/).filter(Boolean).filter(isLatinWord);
  const markers = words.filter((w) => MARKERS.has(w)).length;
  return { words: words.length, markers, hinglish: markers >= 2 && markers / Math.max(1, words.length) >= 0.3 };
}

export const isHinglish = (text) => hinglishScore(text).hinglish;
