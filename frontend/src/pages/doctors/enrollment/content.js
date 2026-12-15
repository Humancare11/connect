// Copy and option lists from docs/design/doctor-onboarding.html.

export const NAV_STEPS = ["Identity", "Medical Licence", "Professional", "Availability", "Payout", "Status"];

export const LEFT_STEPS = [
  { title: "Account & Contact Details", text: "Your basic information and contact details.", mandatory: true },
  { title: "Medical Licence Verification", text: "Submit your licence details for professional verification. This step is required for activation.", mandatory: true },
  { title: "Professional Profile", text: "Add specialties, qualifications and experience. Your profile helps us understand your practice.", mandatory: false },
  { title: "Availability & Service Fees", text: "Tell us your preferred schedule and the fees for your services.", mandatory: false },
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

// The right-panel FAQs of each wizard step (1 Identity .. 6 Status); the clinic step uses CLINIC_FAQS. Text is final: do not reword.
export const FAQS_BY_STEP = {
  1: [
    ["Why do I need to provide my identity and contact details?", "We collect your basic information to identify your provider profile, communicate with you about registration and verification, and coordinate relevant healthcare requests."],
    ["Should I enter my name as it appears on my medical registration?", "Yes. We recommend using your full legal name as shown on your official medical registration documents. This helps our team verify your professional credentials accurately."],
    ["Why do I need to select my country and city?", "Your location helps us understand where you are based and identify healthcare requests that may be relevant to your location and professional registration."],
    ["Will my personal contact details be visible to patients?", "No. Your personal contact details will not be shared with patients."],
    ["Can I change my contact details after registration?", "Yes. You can update your contact information through your profile. However, if you need to change the email address primarily used to identify your account, please contact us at support@humancareconnect.co."],
  ],
  2: [
    ["Is medical registration mandatory?", "Yes. Doctors must provide valid professional medical registration details relevant to the services and countries they intend to support. Verification is required before professional activation."],
    ["Can I add medical licences from multiple countries?", "Yes. If you hold valid medical registration in multiple countries, you can add each registration separately. This helps us understand the locations where you may be eligible to provide medical services."],
    ["How does Humancare Connect verify my medical licence?", "Our team manually reviews the submitted medical registration details and checks them against the relevant medical council or official medical registration platform, wherever an official verification facility is available."],
    ["Which documents should I upload?", "You may be asked to provide your medical registration certificate, licence details and relevant professional qualification documents. Please upload clear and legible copies of the requested documents."],
    ["Can I add another medical licence after completing registration?", "Yes. You can submit additional medical registration details when you obtain a new licence or wish to add another country to your provider profile. The additional registration will be reviewed separately."],
    ["Does adding a medical licence from another country help me receive requests from that country?", "Yes. If you hold valid medical licences in other countries, you can add those registrations to your profile. We can consider you for suitable requests from those countries, subject to the applicable professional and regulatory requirements."],
    ["Do I need professional indemnity or medical malpractice insurance?", "Yes. Doctors are required to maintain valid professional indemnity or medical malpractice insurance appropriate to their medical practice and the countries in which they provide services. Obtaining, arranging and maintaining this insurance is the doctor's own responsibility. Humancare Connect does not arrange or provide malpractice insurance on behalf of doctors. Doctors must ensure that their coverage meets all applicable local regulatory and professional requirements."],
  ],
  3: [
    ["Why should I complete my professional profile?", "Your professional profile helps us understand your medical background, areas of expertise and experience. This information helps our team identify healthcare requests that may be suitable for your qualifications and capabilities."],
    ["Why should I add the languages I speak?", "Language information helps us match patients with healthcare professionals who can communicate with them effectively. Please list the languages in which you can comfortably communicate during professional interactions."],
    ["Can I include my clinic or hospital details?", "Yes. You can provide relevant clinic, hospital or practice information if you are associated with a healthcare facility or provide services through your own practice."],
    ["Will patients be able to see my professional profile?", "Relevant professional information may be shared when required for patient coordination or service delivery. The information displayed or shared will depend on the platform's profile visibility and privacy settings."],
    ["Can I update my professional profile later?", "Yes. You can update your specialties, qualifications, experience, languages and other professional information whenever changes occur."],
  ],
  4: [
    ["Why should I set my availability?", "Providing your availability helps Humancare Connect identify suitable patient requests based on your preferred working days and hours. Keeping your schedule updated helps our team coordinate requests more efficiently."],
    ["Can I change my availability later?", "Yes. You can update your available days, working hours and time zone whenever your schedule changes."],
    ["Why do I need to select a time zone?", "As Humancare Connect coordinates healthcare assistance internationally, your time zone helps us understand your local availability and schedule requests accurately."],
    ["Who decides my consultation fee?", "You can propose your preferred consultation fee. Currently, our website displays predefined fees for different specialties, services and consultation types to provide patients with a simple booking experience. When a request is received, we will share the applicable fee and request details with you so you can confirm whether you are able to assist."],
    ["Can I select my preferred currency?", "Yes. Select the currency in which you prefer to quote your consultation fee from the available options."],
    ["How are patient requests matched with doctors?", "Humancare Connect reviews each request and identifies suitable healthcare professionals based on the patient's needs, your specialty, location, medical registration, language capabilities and availability."],
    ["Will I receive every patient request assigned to my specialty?", "No. Requests are considered based on their specific requirements and your professional suitability. Our team will connect with you when a relevant opportunity is identified."],
    ["Can I complete my availability and fee details later?", "Yes. You can save your progress and complete or update these details later. However, keeping them updated helps us identify suitable opportunities."],
  ],
  5: [
    ["Why do I need to provide payout details?", "Payout information helps us arrange payments for the services you provide through Humancare Connect, according to the agreed payment terms."],
    ["Which payment methods are supported?", "Payments are made through direct bank transfers that support international transactions. You will need to provide your bank's SWIFT and IBAN details, where applicable."],
    ["When will I receive payments?", "Payments can be made either weekly or monthly, according to your preference."],
    ["Can I update my bank or payout details?", "Yes. You can update your payout information whenever necessary. For security purposes, changes may require additional confirmation or verification."],
    ["Do I need to provide payout details during initial registration?", "You can complete your professional registration first and provide your payout details when they are required for payment processing."],
  ],
  6: [
    ["What happens after I submit my registration?", "After submission, the Humancare Connect team reviews your profile, medical registration details and supporting documents. If additional information is required, our team will contact you."],
    ["Does profile approval mean I can immediately receive patient requests?", "Approval confirms that your submitted profile and credentials have passed the relevant review. Receiving requests will depend on service requirements, your eligibility, location, availability and the activation of the relevant service arrangements."],
    ["What should I do if my registration is taking longer than expected?", "Please check your registration status and ensure that all requested documents have been submitted. If you need an update, contact our support team through Guidance & Support."],
    ["Can I update my documents after my profile is approved?", "Yes. If your licence, qualifications or other professional details change, you should update your profile and submit the relevant supporting documents for review."],
  ],
};

export const CLINIC_FAQS = [
  ["Do I need to register as a doctor to list my clinic?", "No. This clinic-only listing is a separate option. You can submit clinic information without completing individual doctor registration."],
  ["What happens after I submit the clinic details?", "Our team can review the information and contact you if your clinic may be suitable for patient referrals or coordination requests."],
  ["Is listing my clinic a guarantee of referrals?", "No. Clinic details may be considered for suitable referrals based on patient needs, location, services and other factors."],
  ["Can I ask for help?", "Yes. Use the persistent support button or contact the onboarding team if you need help with this form."],
];
