// Copy and option lists from docs/design/doctor-onboarding.html.

export const NAV_STEPS = ["Identity", "Medical Licence", "Professional", "Availability", "Payout", "Status"];

export const LEFT_STEPS = [
  { title: "Account & Contact Details", text: "Your basic information and contact details.", mandatory: true },
  { title: "Medical Licence Verification", text: "Submit your licence details for professional verification. This step is required for activation.", mandatory: true },
  { title: "Professional Profile", text: "Add specialties, qualifications, languages and experience. Your profile helps us understand your practice.", mandatory: false },
  { title: "Availability & Consultation Fees", text: "Tell us your preferred schedule and consultation fee.", mandatory: false },
  { title: "Payout Details", text: "Add payment details when you are ready to set up payouts.", mandatory: false },
];

export const SUPPORT_STEPS = [
  "Identity & contact details", "Medical verification", "Professional profile",
  "Availability & fees", "Payout", "Status / activation",
];

export const GENDERS = ["Female", "Male", "Other", "Prefer not to say"];

export const REFERRAL_OPTIONS = [
  ["referral", "Referral"], ["online_search", "Online search"], ["social_media", "Social media"],
  ["colleague", "Colleague"], ["others", "Other"],
];
// Answers saved by the old wizard: offered only to a record that already holds one.
export const OLD_REFERRAL_LABELS = {
  indeed: "Indeed", facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn",
  ai: "AI (ChatGPT, Claude, etc.)", google: "Google",
};

export const SPECIALTIES = ["General Practice", "Internal Medicine", "Cardiology", "Dermatology", "Paediatrics", "ENT", "Other"];
export const DURATIONS = ["15", "20", "30", "45", "60"];
export const CURRENCIES = ["USD", "EUR", "GBP", "INR", "SGD"];
export const CLINIC_TYPES = ["General clinic", "Specialty clinic", "Hospital", "Diagnostic centre", "Other"];

export const LANGUAGES = [
  "English", "Spanish", "French", "German", "Arabic", "Hindi", "Portuguese", "Chinese (Mandarin)",
  "Chinese (Cantonese)", "Japanese", "Korean", "Italian", "Russian", "Dutch", "Turkish", "Urdu",
  "Bengali", "Tamil", "Telugu", "Swahili", "Other",
];

export const FAQS = [
  ["Why do I need to register with Humancare Connect?", "Registration allows you to create a provider account, submit credentials, manage your profile and preferences, and potentially participate in the provider network after approval and activation."],
  ["Is medical registration mandatory?", "Yes. Medical credential verification is required before activation and eligible access to patient requests. This helps ensure providers meet relevant professional and jurisdictional requirements."],
  ["Can I complete other details later?", "Yes. Profile, availability and payout details may be completed later, but may be required before booking access or payment, respectively."],
  ["How is my information kept secure?", "Sensitive information should be submitted only through designated secure platform flows. Please see HCC's published privacy notice for its security, access, storage and retention practices."],
  ["How long does verification take?", "Verification timing may vary. We will update you if additional information is required."],
  ["Is it free to create a doctor profile?", "Yes. Creating your doctor profile and registering with Humancare Connect is free. Any applicable fees or payment terms for specific services will be clearly explained separately before you participate."],
  ["How can I get assistance if I need help?", "You can contact our onboarding support team directly from this portal at any stage. Tell us which step you are on and we will guide you."],
  ["How do I receive patient requests?", "Once your profile is verified and activated, relevant requests may be shared according to service needs, your profile, jurisdiction and availability. Keep your specialties, languages and schedule up to date to help us identify suitable opportunities."],
  ["How does the 70/30 consultation fee split work?", "The agreed split is 70% for the doctor and 30% to Humancare Connect. During fee setup, you can either enter the total price displayed to the patient and see your 70% share, or enter your desired doctor payout and preview the patient-facing total."],
  ["Can I also list my clinic for referrals?", "Yes. Use the separate \"List my clinic\" option and add your clinic details so HCC can consider your clinic for suitable patient referrals. Listing is separate from individual doctor verification."],
  ["I already use another telemedicine platform. Why should I join?", "Humancare Connect offers an additional channel for healthcare service requests and coordination. You can explore our workflow, provider services, profile and support before getting started. Many doctors choose to maintain profiles across platforms to connect with different service opportunities."],
];

export const CLINIC_FAQS = [
  ["Do I need to register as a doctor to list my clinic?", "No. This clinic-only listing is a separate option. You can submit clinic information without completing individual doctor registration."],
  ["What happens after I submit the clinic details?", "Our team can review the information and contact you if your clinic may be suitable for patient referrals or coordination requests."],
  ["Is listing my clinic a guarantee of referrals?", "No. Clinic details may be considered for suitable referrals based on patient needs, location, services and other factors."],
  ["Can I ask for help?", "Yes. Use the persistent support button or contact the onboarding team if you need help with this form."],
];
