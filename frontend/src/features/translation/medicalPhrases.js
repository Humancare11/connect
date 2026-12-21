// The medical vocabulary of the live translation: drug names (generic + common Indian brands, with Hindi spellings), dose units and how
// often. Used for two things:
//   • the phrase list sent to Azure, so these words are recognised as written here (TRANSCRIPT_PHRASE_LIST);
//   • the drug / dose safety check (medicalTerms.js, TRANSCRIPT_DOSE_SAFETY).
// To add a drug: one line { name: "<generic>", also: [brands, other spellings, Hindi spellings] }. Keep brand names that are also everyday
// English words OUT (e.g. "Pan" for pantoprazole), because they would be found in ordinary sentences.
export const DRUGS = [
  { name: "paracetamol", also: ["acetaminophen", "crocin", "dolo", "calpol", "p-650", "पैरासिटामोल", "पेरासिटामोल", "पैरासीटामोल", "क्रोसिन", "डोलो"] },
  { name: "ibuprofen", also: ["brufen", "combiflam", "आइबुप्रोफेन", "इबुप्रोफेन", "ब्रूफेन"] },
  { name: "diclofenac", also: ["voveran", "डाइक्लोफेनाक"] },
  { name: "aspirin", also: ["ecosprin", "disprin", "एस्पिरिन", "इकोस्प्रिन"] },
  { name: "metformin", also: ["glycomet", "मेटफॉर्मिन", "मेटफोर्मिन", "मेटफार्मिन"] },
  { name: "glimepiride", also: ["amaryl", "ग्लिमेपिराइड"] },
  { name: "insulin", also: ["इंसुलिन", "इन्सुलिन"] },
  { name: "amlodipine", also: ["amlong", "amlokind", "एम्लोडिपिन", "एम्लोडिपीन"] },
  { name: "telmisartan", also: ["telma", "टेल्मिसर्टन"] },
  { name: "losartan", also: ["losar", "लोसार्टन"] },
  { name: "metoprolol", also: ["metolar", "मेटोप्रोलोल"] },
  { name: "atorvastatin", also: ["atorva", "lipitor", "एटोरवास्टेटिन", "एटॉर्वास्टेटिन"] },
  { name: "rosuvastatin", also: ["rosuvas", "रोसुवास्टेटिन"] },
  { name: "clopidogrel", also: ["clopilet", "क्लोपिडोग्रेल"] },
  { name: "levothyroxine", also: ["thyronorm", "eltroxin", "thyroxine", "थायरोनॉर्म", "थायरोक्सिन", "लेवोथायरोक्सिन"] },
  { name: "amoxicillin", also: ["novamox", "amoxyclav", "augmentin", "एमोक्सिसिलिन", "अमोक्सिसिलिन"] },
  { name: "azithromycin", also: ["azithral", "azee", "एज़िथ्रोमाइसिन", "एजिथ्रोमाइसिन"] },
  { name: "ciprofloxacin", also: ["ciplox", "सिप्रोफ्लोक्सासिन"] },
  { name: "doxycycline", also: ["doxy", "डॉक्सीसाइक्लिन"] },
  { name: "cefixime", also: ["taxim-o", "सेफिक्सिम"] },
  { name: "penicillin", also: ["पेनिसिलिन"] },
  { name: "pantoprazole", also: ["pantocid", "pan-d", "पैंटोप्राज़ोल", "पैंटोप्राजोल"] },
  { name: "omeprazole", also: ["omez", "ओमेप्राज़ोल", "ओमेप्राजोल"] },
  { name: "ranitidine", also: ["rantac", "रैनिटिडिन"] },
  { name: "domperidone", also: ["domstal", "डोमपेरिडोन"] },
  { name: "ondansetron", also: ["emeset", "ओन्डेनसेट्रॉन"] },
  { name: "antacid", also: ["digene", "gelusil", "एंटासिड"] },
  { name: "cetirizine", also: ["cetzine", "okacet", "सेटिरिज़िन", "सेटिरिजिन"] },
  { name: "levocetirizine", also: ["levocet", "लेवोसेटिरिज़िन"] },
  { name: "montelukast", also: ["montair", "मोंटेलुकास्ट"] },
  { name: "salbutamol", also: ["asthalin", "albuterol", "सालबुटामोल"] },
  { name: "prednisolone", also: ["wysolone", "प्रेडनिसोलोन"] },
  { name: "ors", also: ["oral rehydration", "ओआरएस"] },
  { name: "vitamin d", also: ["vitamin d3", "cholecalciferol", "विटामिन डी"] },
  { name: "vitamin b12", also: ["methylcobalamin", "विटामिन बी12"] },
  { name: "folic acid", also: ["फोलिक एसिड"] },
  { name: "iron", also: ["ferrous sulphate", "आयरन"] },
  { name: "calcium", also: ["shelcal", "कैल्शियम"] },
];

export const DOSE_UNITS = ["mg", "milligram", "milligrams", "ml", "millilitre", "milliliter", "mcg", "microgram", "gram", "tablet", "tablets", "capsule", "syrup", "drops", "injection", "puff", "puffs", "units"];
export const FREQUENCIES = ["once a day", "twice a day", "three times a day", "four times a day", "every eight hours", "every twelve hours", "OD", "BD", "TDS", "QID", "SOS", "HS", "after food", "before food", "after meals", "before meals", "empty stomach", "at bedtime", "at night", "in the morning", "for seven days", "for five days"];
export const HINDI_PHRASES = ["दिन में एक बार", "दिन में दो बार", "दिन में तीन बार", "खाने के बाद", "खाने से पहले", "खाली पेट", "सोने से पहले", "सुबह", "रात को", "गोली", "दवा", "दवाई", "सिरप", "मिलीग्राम", "इंजेक्शन", "बुखार", "खांसी", "दर्द", "ब्लड प्रेशर", "शुगर"];

// The phrase list for the recognizer: every drug spelling, the units and the frequencies (each phrase once).
export function medicalPhraseList() {
  const all = [...DRUGS.flatMap((d) => [d.name, ...d.also]), ...DOSE_UNITS, ...FREQUENCIES, ...HINDI_PHRASES];
  return [...new Set(all.map((p) => String(p).trim()).filter(Boolean))];
}
