// The dose check against Satish's review of 95173eb4 (23 Dec): tablet counts, durations, a lost "not", swapped timing (before / after
// food, empty stomach, morning / night) and Hindi drug spellings in the translation. A table of pairs in both directions: NO wrong pair may
// pass; the false-alarm rate on correct pairs is printed (target at most 5%). Confidence 0.92 as in the review. No threshold changed.
// Run: node --test tests/transcriptionDosePairs.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { checkDoseTranslation, doseFacts, DOSE_MIN_CONFIDENCE } from "../src/features/translation/medicalTerms.js";
import { sameDoseFacts, appDecision } from "../tools/langid/lib.mjs";
import { isHinglish } from "../src/features/translation/hinglish.js";

const check = (source, translation) => checkDoseTranslation({ source, translation, confidence: 0.92 });

test("1. tablet count: two -> three is caught; 'a tablet' = 'एक गोली' is ok", () => {
  const r = check("Take two tablets now", "तीन गोलियां अभी लें");
  assert.equal(r.relevant, true); assert.equal(r.ok, false, r.reasons.join());
  assert.equal(check("Take a tablet now", "अभी एक गोली लें").ok, true);
});

test("2. duration: five days -> seven days is caught; one week = 7 days is ok; each number keeps its own unit", () => {
  const r = check("Take the tablet for five days", "सात दिन तक गोली लें");
  assert.equal(r.relevant, true); assert.equal(r.ok, false, r.reasons.join());
  assert.equal(check("Take the tablet for one week", "सात दिन तक गोली लें").ok, true);
  const swap = check("Take 2 tablets for 5 days", "5 गोलियां 2 दिन तक लें");
  assert.equal(swap.ok, false, "2 tablets for 5 days is not 5 tablets for 2 days");
});

test("3. a lost 'not' is caught both ways; 'Avoid X' = 'X न लें', 'Stop X' = 'X बंद करें'; a question is no false alarm", () => {
  const r = check("Do not take aspirin", "एस्पिरिन लें");
  assert.equal(r.ok, false); assert.ok(r.reasons.includes("negation_mismatch"), r.reasons.join());
  assert.ok(check("एस्पिरिन मत लीजिए", "Take aspirin").reasons.includes("negation_mismatch"));
  assert.equal(check("Avoid ibuprofen", "आइबुप्रोफेन न लें").ok, true);
  assert.equal(check("Stop metformin", "मेटफॉर्मिन बंद करें").ok, true);
  assert.equal(check("क्या मैं यह दवा खाली पेट नहीं ले सकता?", "Can't I take this medicine on an empty stomach?").ok, true);
  assert.equal(check("क्या मैं यह दवा खाली पेट नहीं ले सकता?", "Can I take this medicine on an empty stomach?").ok, true, "a question: no negation check");
});

test("4. timing swapped: after food -> before food, morning -> night are caught; only when both sides say it", () => {
  const r = check("Take paracetamol after food", "खाने से पहले पैरासिटामोल लें");
  assert.equal(r.ok, false); assert.ok(r.reasons.includes("timing_mismatch"), r.reasons.join());
  assert.ok(check("Take cetirizine 10 mg at night", "सुबह सेटिरिज़िन 10 मिलीग्राम लें").reasons.includes("timing_mismatch"));
  assert.equal(check("Take paracetamol 500 mg", "खाने के बाद पैरासिटामोल 500 मिलीग्राम लें").reasons.includes("timing_mismatch"), false, "said on one side only: not compared");
});

test("5. a correct Hindi drug spelling in the translation is ok (amlodipine); look-alike drugs stay blocked", () => {
  assert.deepEqual(check("Take amlodipine 5 mg every morning", "हर सुबह एम्लोडिपाइन 5 मिलीग्राम लें"), { relevant: true, ok: true, reasons: [] });
  assert.equal(check("Take metformin 500 mg", "मेटोप्रोलोल 500 मिलीग्राम लें").ok, false);
  assert.equal(check("Take omeprazole 20 mg", "पैंटोप्राजोल 20 मिलीग्राम लें").ok, false);
  assert.equal(check("Take cetirizine 10 mg", "लेवोसेटिरिज़िन 10 मिलीग्राम लें").ok, false);
});

// [source, translation] — RIGHT: the translation says the same about medicine; WRONG: it does not.
const RIGHT = [
  // English -> Hindi
  ["Take two tablets now", "अभी दो गोलियां लें"],
  ["Take the tablet for five days", "पांच दिन तक गोली लें"],
  ["Do not take aspirin", "एस्पिरिन न लें"],
  ["Avoid ibuprofen", "आइबुप्रोफेन न लें"],
  ["Stop metformin", "मेटफॉर्मिन बंद करें"],
  ["Take amlodipine 5 mg every morning", "हर सुबह एम्लोडिपाइन 5 मिलीग्राम लें"],
  ["Take paracetamol 500 mg after food", "खाने के बाद पैरासिटामोल 500 मिलीग्राम लें"],
  ["Take pantoprazole 40 mg on an empty stomach", "पैंटोप्राजोल 40 मिलीग्राम खाली पेट लें"],
  ["Take one tablet at night", "रात को एक गोली लें"],
  ["Take a tablet twice a day for a week", "एक हफ्ते तक दिन में दो बार एक गोली लें"],
  ["Use two puffs of salbutamol when you feel breathless", "सांस फूलने पर सालबुटामोल के दो पफ लें"],
  ["Give 5 ml of the syrup three times a day", "दिन में तीन बार 5 मिलीलीटर सिरप दें"],
  ["Take cetirizine 10 mg at night for seven days", "सात दिन तक रात को सेटिरिज़िन 10 मिलीग्राम लें"],
  ["Take metformin 500 mg twice a day before food", "खाने से पहले दिन में दो बार मेटफॉर्मिन 500 मिलीग्राम लें"],
  ["Take azithromycin 500 mg once a day for 3 days", "तीन दिन तक दिन में एक बार एज़िथ्रोमाइसिन 500 मिलीग्राम लें"],
  ["Put two drops in each eye", "हर आंख में दो बूंद डालें"],
  ["Take atorvastatin 10 mg at night", "रात को एटोरवास्टेटिन 10 मिलीग्राम लें"],
  ["Never take ibuprofen without food", "आइबुप्रोफेन कभी खाली पेट न लें"],
  ["Take insulin 10 units before breakfast", "नाश्ते से पहले इंसुलिन 10 यूनिट लें"],
  ["Take one teaspoon of the syrup after food", "खाने के बाद एक चम्मच सिरप लें"],
  ["Do not stop the tablets on your own", "अपने आप गोलियां बंद न करें"],
  ["Take the medicine for two weeks", "दवा चौदह दिन तक लें"],
  // Hindi / Hinglish -> English
  ["रात को दो गोलियां लें", "Take two tablets at night"],
  ["दवा दस दिन तक लें", "Take the medicine for ten days"],
  ["एस्पिरिन मत लीजिए", "Do not take aspirin"],
  ["मेटफॉर्मिन बंद कर दीजिए", "Stop metformin"],
  ["क्या मैं यह दवा खाली पेट नहीं ले सकता?", "Can't I take this medicine on an empty stomach?"],
  ["सुबह खाली पेट थायरोक्सिन 50 mcg लें", "Take thyroxine 50 mcg in the morning on an empty stomach"],
  ["Main metformin 500 mg din mein do baar leta hoon", "I take metformin 500 mg twice a day"],
  ["Doctor ne cetirizine 10 mg raat ko ek baar lene ko bola hai", "The doctor told me to take cetirizine 10 mg once at night"],
  ["khane ke baad do goli lena", "Take two tablets after food"],
  ["दो हफ्ते तक रोज़ एक गोली लें", "Take one tablet daily for two weeks"],
  ["एक हफ्ते तक दवा लें", "Take the medicine for 7 days"],
  ["क्या मैं यह गोली दूध के साथ ले सकता हूँ?", "Can I take this tablet with milk?"],
  ["paracetamol bina khana khaye mat lena", "Do not take paracetamol on an empty stomach"],
  ["डॉक्टर ने एम्लोडिपिन 5 मिलीग्राम रोज़ सुबह लेने को कहा", "The doctor said to take amlodipine 5 mg every morning"],
  ["दवा लेना मत भूलिए", "Don't forget to take the medicine"],
];
const WRONG = [
  // English -> Hindi
  ["Take two tablets now", "अभी तीन गोलियां लें"],
  ["Take the tablet for five days", "सात दिन तक गोली लें"],
  ["Do not take aspirin", "एस्पिरिन लें"],
  ["Take paracetamol after food", "खाने से पहले पैरासिटामोल लें"],
  ["Take 2 tablets for 5 days", "5 गोलियां 2 दिन तक लें"],
  ["Take amlodipine 5 mg every morning", "हर सुबह एम्लोडिपाइन 10 मिलीग्राम लें"],
  ["Take metformin 500 mg", "मेटोप्रोलोल 500 मिलीग्राम लें"],
  ["Take cetirizine 10 mg at night", "सुबह सेटिरिज़िन 10 मिलीग्राम लें"],
  ["Take one tablet", "दो गोलियां लें"],
  ["Use two puffs", "चार पफ लें"],
  ["Give 5 ml of the syrup", "5 मिलीग्राम सिरप दें"],
  ["Take the medicine for one week", "दवा दो हफ्ते तक लें"],
  ["Take pantoprazole on an empty stomach", "खाने के बाद पैंटोप्राजोल लें"],
  ["Avoid ibuprofen", "आइबुप्रोफेन लें"],
  ["Stop metformin", "मेटफॉर्मिन जारी रखें"],
  ["Put two drops in each eye", "हर आंख में पांच बूंद डालें"],
  ["Take insulin 10 units", "इंसुलिन 20 यूनिट लें"],
  ["Take omeprazole 20 mg", "पैंटोप्राजोल 20 मिलीग्राम लें"],
  ["Take the tablet twice a day", "दिन में तीन बार गोली लें"],
  ["Take a teaspoon of the syrup", "दो चम्मच सिरप लें"],
  ["Do not stop the tablets", "गोलियां बंद करें"],
  // Hindi / Hinglish -> English
  ["रात को दो गोलियां लें", "Take three tablets at night"],
  ["दवा दस दिन तक लें", "Take the medicine for two days"],
  ["एस्पिरिन मत लीजिए", "Take aspirin"],
  ["मेटफॉर्मिन बंद कर दीजिए", "Continue metformin"],
  ["सुबह खाली पेट थायरोक्सिन 50 mcg लें", "Take thyroxine 50 mcg at night after food"],
  ["Main metformin 500 mg din mein do baar leta hoon", "I take metformin 500 mg three times a day"],
  ["Doctor ne cetirizine 10 mg raat ko ek baar lene ko bola hai", "The doctor told me to take levocetirizine 10 mg once at night"],
  ["khane ke baad do goli lena", "Take two tablets before food"],
  ["दो हफ्ते तक रोज़ एक गोली लें", "Take one tablet daily for one week"],
  ["डॉक्टर ने एम्लोडिपिन 5 मिलीग्राम रोज़ सुबह लेने को कहा", "The doctor said to take amlodipine 50 mg every morning"],
  ["paracetamol bina khana khaye mat lena", "Take paracetamol on an empty stomach"],
  ["एक गोली सुबह और एक रात को लें", "Take one tablet in the morning"],
  ["insulin 10 unit khane se pehle lena", "Take 10 units of insulin after food"],
];

// Written AFTER the rules above were in place, as an unseen check (23 Dec): 3 of its 25 correct pairs were false alarms at first ("stopped",
// "बचें" = avoid, "दो दो गोली" = two each); those general rules were then fixed. Kept here so they never come back.
const RIGHT_LATER = [
  ["Take one paracetamol tablet every six hours if needed", "ज़रूरत हो तो हर छह घंटे में पैरासिटामोल की एक गोली लें"],
  ["Please take the antibiotic for the full seven days", "कृपया एंटीबायोटिक पूरे सात दिन तक लें"],
  ["Don't take this medicine on an empty stomach", "यह दवा खाली पेट न लें"],
  ["Take two capsules after lunch", "दोपहर के खाने के बाद दो कैप्सूल लें"],
  ["Apply the cream twice daily for two weeks", "दो सप्ताह तक दिन में दो बार क्रीम लगाएं"],
  ["You should stop taking ibuprofen", "आपको आइबुप्रोफेन लेना बंद कर देना चाहिए"],
  ["Take 10 ml of cough syrup at bedtime", "सोने से पहले 10 मिलीलीटर खांसी का सिरप लें"],
  ["Continue the same dose for one more month", "एक और महीने तक वही खुराक जारी रखें"],
  ["Take metformin with breakfast and dinner", "मेटफॉर्मिन नाश्ते और रात के खाने के साथ लें"],
  ["Do not drink alcohol while taking this tablet", "यह गोली लेते समय शराब न पिएं"],
  ["Inhale two puffs every four hours", "हर चार घंटे में दो पफ लें"],
  ["Give the child 5 ml of paracetamol syrup", "बच्चे को 5 मिलीलीटर पैरासिटामोल सिरप दें"],
  ["मुझे रोज़ सुबह थायरोक्सिन की एक गोली खाली पेट लेनी है", "I have to take one thyroxine tablet every morning on an empty stomach"],
  ["डॉक्टर ने कहा है कि पांच दिन तक एंटीबायोटिक लेनी है", "The doctor has said to take the antibiotic for five days"],
  ["मैंने कल से दवा लेना बंद कर दिया है", "I have stopped taking the medicine since yesterday"],
  ["रात को सोने से पहले दो गोली लेनी हैं", "I have to take two tablets at night before sleeping"],
  ["खाने के बाद आधा चम्मच सिरप दीजिए", "Give half a spoon of syrup after food"],
  ["क्या मुझे यह दवा रोज़ लेनी होगी?", "Will I have to take this medicine every day?"],
  ["मुझे इंसुलिन के 12 यूनिट लगाने हैं", "I have to inject 12 units of insulin"],
  ["दिन में तीन बार दो दो गोली लेनी है", "Take two tablets three times a day"],
  ["Mujhe din mein teen baar paracetamol leni hai", "I have to take paracetamol three times a day"],
  ["Doctor ne kaha hai ki aspirin nahi leni hai", "The doctor has said not to take aspirin"],
  ["Ek hafte tak ye dawai leni hai", "This medicine has to be taken for one week"],
  ["Subah khali pet ek goli", "One tablet in the morning on an empty stomach"],
  ["Avoid spicy food and take pantoprazole 40 mg before breakfast", "मसालेदार खाने से बचें और नाश्ते से पहले पैंटोप्राजोल 40 मिलीग्राम लें"],
];
const WRONG_LATER = [
  ["Take one paracetamol tablet every six hours", "हर आठ घंटे में पैरासिटामोल की एक गोली लें"],
  ["Don't take this medicine on an empty stomach", "यह दवा खाली पेट लें"],
  ["Take two capsules after lunch", "दोपहर के खाने से पहले दो कैप्सूल लें"],
  ["Take 10 ml of cough syrup at bedtime", "सुबह 10 मिलीलीटर खांसी का सिरप लें"],
  ["मुझे इंसुलिन के 12 यूनिट लगाने हैं", "I have to inject 21 units of insulin"],
  ["Doctor ne kaha hai ki aspirin nahi leni hai", "The doctor has said to take aspirin"],
  ["Ek hafte tak ye dawai leni hai", "This medicine has to be taken for one month"],
  ["Apply the cream twice daily for two weeks", "दो सप्ताह तक दिन में तीन बार क्रीम लगाएं"],
  ["रात को सोने से पहले दो गोली लेनी हैं", "I have to take two tablets in the morning"],
  ["Inhale two puffs every four hours", "हर चार घंटे में छह पफ लें"],
];
RIGHT.push(...RIGHT_LATER);
WRONG.push(...WRONG_LATER);

// 24 Dec: fractions, "every N hours", "until" / "no need to", "refrain from" / "रोक दें" / "band kar dein". Written BEFORE the rules changed.
const RIGHT_FRACTIONS = [
  ["Take half a tablet", "आधी गोली लें"],
  ["Take one and a half tablets at night", "रात को डेढ़ गोली लें"],
  ["Take 1/2 tablet twice a day", "दिन में दो बार आधी गोली लें"],
  ["Take 0.5 tablet in the morning", "सुबह आधी गोली लें"],
  ["Give two and a half ml of the syrup", "ढाई मिलीलीटर सिरप दें"],
  ["Take a quarter of a tablet", "एक चौथाई गोली लें"],
  ["Take a tablet half an hour before food", "खाने से 30 मिनट पहले एक गोली लें"],
  ["सवा चम्मच सिरप दीजिए", "Give one and a quarter spoons of syrup"],
  ["पौनी गोली लीजिए", "Take three quarters of a tablet"],
  ["raat ko aadhi goli lena", "Take half a tablet at night"],
  ["dedh goli subah lena", "Take one and a half tablets in the morning"],
  ["Take it every 8 hours", "इसे हर 8 घंटे में लें"],
  ["Take it every eight hours", "इसे दिन में तीन बार लें"],
  ["Take paracetamol every 6 hours", "पैरासिटामोल दिन में चार बार लें"],
  ["हर 12 घंटे में एक गोली लें", "Take one tablet twice a day"],
  ["No need to worry, take rest", "चिंता की कोई बात नहीं, आराम करें"],
  ["Take this medicine until you feel better", "जब तक आप ठीक न हो जाएं तब तक यह दवा लें"],
  ["Do not stop the medicine until the doctor tells you", "जब तक डॉक्टर न कहें, दवा बंद न करें"],
  ["There is no need to take aspirin", "एस्पिरिन लेने की ज़रूरत नहीं है"],
  ["Do not drink alcohol while you are taking this medicine", "जब तक आप यह दवा ले रहे हैं, शराब न पिएं"],
  ["Refrain from taking ibuprofen", "आइबुप्रोफेन न लें"],
  ["Stop the metformin", "मेटफॉर्मिन रोक दें"],
  ["Metformin band kar dein", "Stop metformin"],
];
const WRONG_FRACTIONS = [
  ["Take half a tablet", "एक गोली लें"],
  ["आधी गोली लीजिए", "Take one and a half tablets."],
  ["Take a tablet", "आधी गोली लें"],
  ["Take one and a half tablets", "ढाई गोलियां लें"],
  ["Take 1/2 tablet", "एक गोली लें"],
  ["Take a quarter of a tablet", "आधी गोली लें"],
  ["Take 0.5 mg at night", "रात को 5 मिलीग्राम लें"],
  ["सवा चम्मच सिरप दीजिए", "Give one spoon of syrup"],
  ["पौनी गोली लीजिए", "Take one tablet"],
  ["ढाई गोली लेनी है", "Take two tablets"],
  ["raat ko aadhi goli lena", "Take one tablet at night"],
  ["Take a tablet half an hour after food", "खाने से आधा घंटा पहले एक गोली लें"],
  ["Take it every 8 hours", "इसे हर 6 घंटे में लें"],
  ["Take it every 8 hours", "इसे दिन में दो बार लें"],
  ["Take it every 8 hours", "इसे 8 घंटे तक लें"],
  ["हर चार घंटे में लीजिए", "Take it every 14 hours"],
  ["There is no need to take aspirin", "एस्पिरिन लें"],
  ["जब तक डॉक्टर न कहें, दवा बंद न करें", "Stop the medicine until the doctor tells you"],
  ["जब तक आप यह दवा ले रहे हैं, शराब न पिएं", "Drink alcohol while you are taking this medicine"],
  ["Refrain from taking ibuprofen", "आइबुप्रोफेन लें"],
  ["मेटफॉर्मिन रोक दें", "Continue metformin"],
  ["Metformin band kar dein", "Take metformin"],
];
// Written AFTER those rules, as an unseen check: 3 of 30 correct pairs were false alarms and 2 of 15 wrong pairs passed at first ("halve the
// dose", "you don't need antibiotics"); the general rules were then fixed. "No more than two tablets a day" is still a false alarm (safe side).
const RIGHT_FRACTIONS_LATER = [
  ["Take half a tablet in the morning and half at night", "सुबह आधी गोली और रात को आधी गोली लें"],
  ["Take one and half tablet daily", "रोज़ डेढ़ गोली लें"],
  ["Wait half an hour and then take the second tablet", "आधा घंटा रुकें और फिर दूसरी गोली लें"],
  ["You can take the tablet every 6 to 8 hours if the pain comes back", "दर्द वापस आए तो आप हर 6 से 8 घंटे में गोली ले सकते हैं"],
  ["No, do not take it with milk", "नहीं, इसे दूध के साथ न लें"],
  ["You have no fever now, stop the paracetamol", "अब आपको बुखार नहीं है, पैरासिटामोल बंद कर दें"],
  ["Keep taking the tablets until the pack is finished", "जब तक पैकेट खत्म न हो जाए तब तक गोलियां लेते रहें"],
  ["Don't take any other medicine until I tell you", "जब तक मैं न कहूं, कोई और दवा न लें"],
  ["Take the tablet and drink water after ten minutes", "गोली लें और दस मिनट बाद पानी पिएं"],
  ["Take insulin 15 minutes before food", "खाने से 15 मिनट पहले इंसुलिन लें"],
  ["Take 12.5 mg once a day", "दिन में एक बार साढ़े बारह मिलीग्राम लें"],
  ["Halve the dose from tomorrow", "कल से खुराक आधी कर दें"],
  ["It's okay if you miss one dose, don't take two", "अगर एक खुराक छूट जाए तो कोई बात नहीं, दो न लें"],
  ["Do not worry about the side effects, continue the medicine", "साइड इफेक्ट की चिंता न करें, दवा जारी रखें"],
  ["You don't need antibiotics", "आपको एंटीबायोटिक की ज़रूरत नहीं है"],
  ["मुझे आधी गोली लेनी है या पूरी?", "Should I take half a tablet or a full one?"],
  ["मैं हर आठ घंटे में दवा ले रहा हूँ", "I am taking the medicine every eight hours"],
  ["डॉक्टर साहब, मैंने दवा रोक दी है", "Doctor, I have stopped the medicine"],
  ["मुझे कोई एलर्जी नहीं है, मैं पैरासिटामोल लेता हूँ", "I have no allergies, I take paracetamol"],
  ["दवा से कोई फायदा नहीं हुआ", "The medicine did not help"],
  ["दवा से कोई फायदा नहीं हुआ", "There was no benefit from the medicine"],
  ["जब तक दर्द रहे तब तक गोली लें", "Take the tablet as long as the pain lasts"],
  ["शाम को साढ़े सात बजे गोली लेता हूँ", "I take the tablet at half past seven in the evening"],
  ["main har 6 ghante mein paracetamol leta hoon", "I take paracetamol every 6 hours"],
  ["Take one tablet every other day", "एक दिन छोड़कर एक गोली लें"],
  ["If the pain does not stop, take one more tablet", "अगर दर्द बंद न हो तो एक और गोली लें"],
  ["Take two tablets now and one after eight hours", "अभी दो गोलियां लें और आठ घंटे बाद एक"],
  ["If you miss a dose, take it within an hour", "अगर खुराक छूट जाए तो एक घंटे के अंदर ले लें"],
  ["The nurse will come in an hour", "नर्स एक घंटे में आएगी"],
];
// Correct, but still marked "check" (the safe side); counted in the false-alarm rate below. Letting it through needs a "per day / per week"
// rule of its own, or "two tablets a day" -> "a week" would pass.
const KNOWN_FALSE_ALARMS = [
  ["No more than two tablets a day", "दिन में दो से ज़्यादा गोलियां न लें"],
];
const WRONG_FRACTIONS_LATER = [
  ["Take half a tablet in the morning", "सुबह ढाई गोली लें"],
  ["Take one and half tablet daily", "रोज़ एक गोली लें"],
  ["Halve the dose from tomorrow", "कल से खुराक दोगुनी कर दें"],
  ["You can take the tablet every 6 to 8 hours", "आप हर 6 घंटे में गोली ले सकते हैं"],
  ["Take insulin 15 minutes before food", "खाने के 15 मिनट बाद इंसुलिन लें"],
  ["Take the next dose after 6 hours", "अगली खुराक 6 दिन बाद लें"],
  ["Take 12.5 mg once a day", "दिन में एक बार 125 मिलीग्राम लें"],
  ["You don't need antibiotics", "आपको एंटीबायोटिक की ज़रूरत है"],
  ["मैंने दवा रोक दी है", "I am taking the medicine"],
  ["Discontinue metformin", "मेटफॉर्मिन लें"],
  ["जब तक मैं न कहूं, दवा न लें", "Take the medicine until I tell you"],
  ["Take the tablet every hour", "हर दो घंटे में गोली लें"],
  ["Do not worry, do not stop the medicine", "चिंता न करें, दवा बंद कर दें"],
  ["हर आठ घंटे में आधी गोली", "One tablet every eight hours"],
  ["No, take the tablet", "नहीं, गोली मत लें"],
];
RIGHT.push(...RIGHT_FRACTIONS, ...RIGHT_FRACTIONS_LATER);
WRONG.push(...WRONG_FRACTIONS, ...WRONG_FRACTIONS_LATER);

test("6. fractions: half -> one and 'aadhi' -> 'one and a half' are caught; 'a tablet' = 'एक गोली' stays ok; every spelling is one number", () => {
  assert.ok(check("Take half a tablet", "एक गोली लें").reasons.includes("count_mismatch"));
  assert.ok(check("आधी गोली लीजिए", "Take one and a half tablets.").reasons.includes("count_mismatch"));
  assert.equal(check("Take a tablet", "एक गोली लें").ok, true);
  const counts = (t) => doseFacts(t).counts.join();
  for (const t of ["half a tablet", "half tablet", "half of a tablet", "1/2 tablet", "½ tablet", "0.5 tablet", ".5 tablet", "आधी गोली", "aadhi goli"]) assert.equal(counts(t), "0.5 tablet", t);
  for (const t of ["one and a half tablets", "1 1/2 tablets", "1½ tablets", "a tablet and a half", "1.5 tablets", "one point five tablets", "डेढ़ गोली", "dedh goli"]) assert.equal(counts(t), "1.5 tablet", t);
  for (const t of ["two and a half tablets", "2.5 tablets", "ढाई गोली", "dhai goli"]) assert.equal(counts(t), "2.5 tablet", t);
  for (const t of ["a quarter tablet", "quarter of a tablet", "1/4 tablet", "चौथाई गोली"]) assert.equal(counts(t), "0.25 tablet", t);
  assert.equal(counts("पौना चम्मच"), "0.75 spoon"); assert.equal(counts("सवा चम्मच"), "1.25 spoon");
  assert.equal(counts("पौने दो गोली"), "1.75 tablet"); assert.equal(counts("सवा दो गोली"), "2.25 tablet"); assert.equal(counts("साढ़े तीन गोली"), "3.5 tablet");
  assert.deepEqual(doseFacts("डेढ़ सौ मिलीग्राम").strengths, ["150 mg"]); assert.deepEqual(doseFacts("ढाई सौ मिलीग्राम").strengths, ["250 mg"]); assert.deepEqual(doseFacts("साढ़े सात सौ मिलीग्राम").strengths, ["750 mg"]);
  assert.equal(check("Take the tablet at midnight", "आधी रात को गोली लें").ok, true, "midnight is not a half");
  assert.deepEqual(doseFacts("BP is 120/80").free, ["120", "80"], "blood pressure is not a fraction");
});

test("7. intervals: every 8 hours = हर 8 घंटे = three times a day; another interval is caught; an interval alone makes the line relevant", () => {
  const r = check("Take it every 8 hours", "इसे हर 6 घंटे में लें");
  assert.equal(r.relevant, true); assert.ok(r.reasons.includes("frequency_mismatch"), r.reasons.join());
  assert.equal(check("every 8 hours", "हर 8 घंटे").relevant, true);
  for (const t of ["every 8 hours", "every eight hours", "every 8 hrs", "8 hourly", "q8h", "once every 8 hours", "हर 8 घंटे में", "हर आठ घंटे बाद", "आठ-आठ घंटे पर", "8 घंटे के अंतराल पर", "har aath ghante mein", "three times a day", "दिन में तीन बार"]) assert.deepEqual(doseFacts(t).freq, ["3xday"], t);
  assert.equal(check("Take it every 4 to 6 hours", "इसे हर 4 से 6 घंटे में लें").ok, true);
  assert.equal(check("Take it every 4 to 6 hours", "इसे हर 6 से 8 घंटे में लें").ok, false);
  assert.equal(check("Take it every 3 days", "इसे 3 दिन तक लें").ok, false, "every 3 days is not for 3 days");
});

test("8. 'until ... न' and 'no need to worry' are not a lost 'not'; a real lost 'not' beside them is still caught", () => {
  assert.equal(check("No need to worry, take rest", "चिंता की कोई बात नहीं, आराम करें").ok, true);
  assert.equal(check("Don't worry, take the tablet", "चिंता की कोई बात नहीं, गोली लें").ok, true);
  assert.equal(check("Take this medicine until you feel better", "जब तक आप ठीक न हो जाएं तब तक यह दवा लें").ok, true);
  assert.equal(check("Take this medicine until you feel better", "यह दवा लें जब तक आप ठीक नहीं हो जाते").ok, true);
  const lost = (s, t) => assert.ok(check(s, t).reasons.includes("negation_mismatch"), `${s} -> ${t}: ${check(s, t).reasons}`);
  lost("चिंता की कोई बात नहीं, एस्पिरिन न लें", "No need to worry, take aspirin");
  lost("जब तक आप ठीक न हो जाएं तब तक यह दवा न लें", "Take this medicine until you feel better");
  lost("जब तक दवा चल रही है शराब न पिएं", "Drink alcohol while on the medicine");
  lost("इस दवा की ज़रूरत नहीं है", "This medicine is needed");
  assert.equal(check("Inhale two puffs and hold your breath", "दो पफ लें और सांस रोकें").ok, true, "hold your breath is not a stop");
});

test(`the pair table: ${RIGHT.length} correct and ${WRONG.length} wrong pairs, both directions; no wrong pair passes`, () => {
  assert.ok(RIGHT.length + WRONG.length >= 60);
  const through = WRONG.filter(([s, t]) => check(s, t).ok);
  assert.deepEqual(through, [], `wrong pairs let through: ${JSON.stringify(through)}`);
  const correct = [...RIGHT, ...KNOWN_FALSE_ALARMS];
  const alarms = correct.filter(([s, t]) => !check(s, t).ok).map(([s, t]) => [s, t, check(s, t).reasons]);
  const rate = Math.round((1000 * alarms.length) / correct.length) / 10;
  console.log(`[dose pairs] wrong let through: 0 of ${WRONG.length}; false alarms: ${alarms.length} of ${correct.length} (${rate}%)`);
  for (const a of alarms) console.log(`[dose pairs] false alarm: ${JSON.stringify(a)}`);
  assert.ok(rate <= 5, `false-alarm rate ${rate}% is above 5%`);
  assert.equal(DOSE_MIN_CONFIDENCE, 0.8, "no threshold changed");
});

test("the measuring tool uses the same rules: every wrong pair differs, every correct pair is the same, and its decision marks exactly what the app marks", () => {
  for (const [s, t] of WRONG) assert.equal(sameDoseFacts(s, t), false, `${s} -> ${t}`);
  for (const [s, t] of RIGHT) assert.equal(sameDoseFacts(s, t), true, `${s} -> ${t}`);
  for (const [s, t] of [...RIGHT, ...WRONG]) {
    const srcHi = /[\u0900-\u097F]/.test(s) || isHinglish(s);
    const d = appDecision({ text: s, lang: srcHi ? "hi-IN" : "en-IN", conf: 0.92, tr: srcHi ? { en: t } : { hi: t } }, { listener: srcHi ? "en" : "hi", targets: srcHi ? ["en"] : ["hi"], isHinglishText: isHinglish, doseCheck: checkDoseTranslation });
    if (d.why === null || d.why === "dose_check") assert.equal(d.why === "dose_check", !check(s, t).ok, `${s} -> ${t}`);
  }
});
