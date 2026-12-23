// The medical vocabulary of the live translation: drug names (generic + common Indian brands, with Hindi spellings), dose units and how
// often. Used for two things:
//   • the phrase list sent to Azure, so these words are recognised as written here (TRANSCRIPT_PHRASE_LIST);
//   • the drug / dose safety check (medicalTerms.js, TRANSCRIPT_DOSE_SAFETY).
// To add a drug: one line { name: "<generic>", also: [brands, other spellings, Hindi spellings] }. Keep brand names that are also everyday
// English words OUT (e.g. "Pan" for pantoprazole), because they would be found in ordinary sentences.
export const DRUGS = [
  { name: "paracetamol", also: ["acetaminophen", "crocin", "dolo", "calpol", "p-650", "पैरासिटामोल", "पेरासिटामोल", "पैरासीटामोल", "क्रोसिन", "डोलो", "पेरासिटामॉल", "पैरासिटामॉल", "पैरासेटामोल"] },
  { name: "ibuprofen", also: ["brufen", "combiflam", "आइबुप्रोफेन", "इबुप्रोफेन", "ब्रूफेन", "आईबुप्रोफेन", "इबुप्रोफ़ेन"] },
  { name: "diclofenac", also: ["voveran", "डाइक्लोफेनाक", "डिक्लोफेनाक", "डाईक्लोफेनाक", "वोवेरान"] },
  { name: "aspirin", also: ["ecosprin", "disprin", "एस्पिरिन", "इकोस्प्रिन", "ऐस्पिरिन", "एस्प्रिन", "डिस्प्रिन"] },
  { name: "metformin", also: ["glycomet", "मेटफॉर्मिन", "मेटफोर्मिन", "मेटफार्मिन", "मेटफ़ॉर्मिन", "ग्लाइकोमेट"] },
  { name: "glimepiride", also: ["amaryl", "ग्लिमेपिराइड", "ग्लिमिपिराइड", "ग्लिमेपिराईड", "एमेरिल"] },
  { name: "insulin", also: ["इंसुलिन", "इन्सुलिन", "इनसुलिन"] },
  { name: "amlodipine", also: ["amlong", "amlokind", "एम्लोडिपिन", "एम्लोडिपीन", "एम्लोडिपाइन", "एमलोडिपिन", "अम्लोडिपिन", "एम्लोडिपाईन"] },
  { name: "telmisartan", also: ["telma", "टेल्मिसर्टन", "टेल्मीसार्टन", "टेलमिसार्टन", "टेल्मा"] },
  { name: "losartan", also: ["losar", "लोसार्टन", "लोसार्टान", "लोसारटन"] },
  { name: "metoprolol", also: ["metolar", "मेटोप्रोलोल", "मेटोप्रोलॉल"] },
  { name: "atorvastatin", also: ["atorva", "lipitor", "एटोरवास्टेटिन", "एटॉर्वास्टेटिन", "एटोरवास्टैटिन", "अटोरवास्टेटिन", "एटोर्वा"] },
  { name: "rosuvastatin", also: ["rosuvas", "रोसुवास्टेटिन", "रोसुवास्टैटिन", "रोज़ुवास्टेटिन"] },
  { name: "clopidogrel", also: ["clopilet", "क्लोपिडोग्रेल", "क्लोपिडोग्रैल", "क्लोपीडोग्रेल"] },
  { name: "levothyroxine", also: ["thyronorm", "eltroxin", "thyroxine", "थायरोनॉर्म", "थायरोक्सिन", "लेवोथायरोक्सिन", "थाइरॉक्सिन", "थायरॉक्सिन", "लिवोथायरोक्सिन"] },
  { name: "amoxicillin", also: ["novamox", "amoxyclav", "augmentin", "एमोक्सिसिलिन", "अमोक्सिसिलिन", "अमोक्सीसिलिन", "एमोक्सीसिलिन", "ऑगमेंटिन"] },
  { name: "azithromycin", also: ["azithral", "azee", "एज़िथ्रोमाइसिन", "एजिथ्रोमाइसिन", "एज़िथ्रोमायसिन", "अज़िथ्रोमाइसिन", "एज़ीथ्रोमाइसिन"] },
  { name: "ciprofloxacin", also: ["ciplox", "सिप्रोफ्लोक्सासिन", "सिप्रोफ्लॉक्सासिन", "सिप्रोफ्लोक्सासीन", "सिप्लॉक्स"] },
  { name: "doxycycline", also: ["doxy", "डॉक्सीसाइक्लिन", "डॉक्सीसाइक्लीन", "डोक्सीसाइक्लिन"] },
  { name: "cefixime", also: ["taxim-o", "सेफिक्सिम", "सेफ़िक्सिम", "सेफिक्सीम"] },
  { name: "penicillin", also: ["पेनिसिलिन", "पेनीसिलिन", "पेन्सिलिन"] },
  { name: "pantoprazole", also: ["pantocid", "pan-d", "पैंटोप्राज़ोल", "पैंटोप्राजोल", "पेंटोप्राज़ोल", "पैन्टोप्राजोल", "पैन डी"] },
  { name: "omeprazole", also: ["omez", "ओमेप्राज़ोल", "ओमेप्राजोल", "ओमीप्राज़ोल"] },
  { name: "ranitidine", also: ["rantac", "रैनिटिडिन", "रेनिटिडिन", "रैनिटिडीन"] },
  { name: "domperidone", also: ["domstal", "डोमपेरिडोन", "डॉमपेरिडोन", "डोम्पेरिडोन"] },
  { name: "ondansetron", also: ["emeset", "ओन्डेनसेट्रॉन", "ओंडेनसेट्रॉन", "ऑनडैनसेट्रॉन"] },
  { name: "antacid", also: ["digene", "gelusil", "एंटासिड", "ऐन्टासिड", "डाइजीन", "जेलुसिल"] },
  { name: "cetirizine", also: ["cetzine", "okacet", "सेटिरिज़िन", "सेटिरिजिन", "सेटिरिजीन", "सिट्रिज़िन", "सेट्रिज़िन"] },
  { name: "levocetirizine", also: ["levocet", "लेवोसेटिरिज़िन", "लेवोसेटिरिजिन", "लिवोसेटिरिज़िन", "लेवोसेट"] },
  { name: "montelukast", also: ["montair", "मोंटेलुकास्ट", "मॉन्टेलुकास्ट", "मोन्टेलुकास्ट"] },
  { name: "salbutamol", also: ["asthalin", "albuterol", "सालबुटामोल", "सैल्बुटामोल", "साल्बुटामोल", "अस्थालिन"] },
  { name: "prednisolone", also: ["wysolone", "प्रेडनिसोलोन", "प्रेडनिसोलॉन", "विसोलोन"] },
  { name: "ors", also: ["oral rehydration", "ओआरएस", "ओ आर एस"] },
  { name: "vitamin d", also: ["vitamin d3", "cholecalciferol", "विटामिन डी", "विटामिन डी3", "विटामिन डी 3"] },
  { name: "vitamin b12", also: ["methylcobalamin", "विटामिन बी12", "विटामिन बी 12", "विटामिन बी-12"] },
  { name: "folic acid", also: ["फोलिक एसिड", "फ़ोलिक एसिड", "फॉलिक एसिड"] },
  { name: "iron", also: ["ferrous sulphate", "आयरन", "आइरन", "आयरन की गोली"] },
  { name: "calcium", also: ["shelcal", "कैल्शियम", "कैल्सियम", "केल्शियम"] },
];

export const DOSE_UNITS = ["mg", "milligram", "milligrams", "ml", "millilitre", "milliliter", "mcg", "microgram", "gram", "tablet", "tablets", "capsule", "syrup", "drops", "injection", "puff", "puffs", "units"];
export const FREQUENCIES = ["once a day", "twice a day", "three times a day", "four times a day", "every eight hours", "every twelve hours", "OD", "BD", "TDS", "QID", "SOS", "HS", "after food", "before food", "after meals", "before meals", "empty stomach", "at bedtime", "at night", "in the morning", "for seven days", "for five days"];
export const HINDI_PHRASES = ["दिन में एक बार", "दिन में दो बार", "दिन में तीन बार", "खाने के बाद", "खाने से पहले", "खाली पेट", "सोने से पहले", "सुबह", "रात को", "गोली", "दवा", "दवाई", "सिरप", "मिलीग्राम", "इंजेक्शन", "बुखार", "खांसी", "दर्द", "ब्लड प्रेशर", "शुगर"];

// The phrase list for the recognizer: every drug spelling, the units and the frequencies (each phrase once).
export function medicalPhraseList() {
  const all = [...DRUGS.flatMap((d) => [d.name, ...d.also]), ...DOSE_UNITS, ...FREQUENCIES, ...HINDI_PHRASES];
  return [...new Set(all.map((p) => String(p).trim()).filter(Boolean))];
}
