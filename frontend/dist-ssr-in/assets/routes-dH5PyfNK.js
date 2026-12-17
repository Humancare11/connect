//#region src/seo/routes.js
var CO_ORIGIN = "https://humancareconnect.co";
var IN_ORIGIN = "https://humancareconnect.in";
var viteEnv = typeof import.meta !== "undefined" && {
	"BASE_URL": "/",
	"DEV": false,
	"MODE": "production",
	"PROD": true,
	"SSR": true,
	"VITE_API_URL": "",
	"VITE_GOOGLE_CLIENT_ID": "574194100669-5cc0mb00rhaa3grcgpdhs1udhn25rbfa.apps.googleusercontent.com",
	"VITE_RTC_STUN_URLS": "stun:stun.l.google.com:19302",
	"VITE_SITE_ORIGIN": "https://humancareconnect.in",
	"VITE_SOCKET_URL": "",
	"VITE_STRIPE_PUBLISHABLE_KEY": "pk_live_51TJvvkR8QB8PkUmsYMsRrC6yD1q2op0IihSHy4UaoADdsHWtJ5SpRtrqm5YVAmc5YyYeX865HQEteptvczYgR86K00kptAsaCZ"
} || {};
var nodeEnv = globalThis.process?.env || {};
var SITE_ORIGIN = String(viteEnv.VITE_SITE_ORIGIN || nodeEnv.VITE_SITE_ORIGIN || "https://humancareconnect.co").replace(/\/+$/, "");
if (SITE_ORIGIN !== "https://humancareconnect.co" && SITE_ORIGIN !== "https://humancareconnect.in") throw new Error(`VITE_SITE_ORIGIN must be ${CO_ORIGIN} or ${IN_ORIGIN}, got "${SITE_ORIGIN}"`);
var IS_IN_SITE = SITE_ORIGIN === IN_ORIGIN;
var OG_LOCALE = IS_IN_SITE ? "en_IN" : "en_US";
var ORGANIZATION_ORIGIN = CO_ORIGIN;
function hreflangLinks(path) {
	const p = path || "/";
	return [
		{
			hrefLang: "en",
			href: CO_ORIGIN + p
		},
		{
			hrefLang: "en-IN",
			href: IN_ORIGIN + p
		},
		{
			hrefLang: "x-default",
			href: CO_ORIGIN + p
		}
	];
}
var SITE_NAME = "Humancare Connect";
var DEFAULT_OG_IMAGE = "/og-default.jpg";
var NOINDEX_PREFIXES = [
	"/user",
	"/doctor-dashboard",
	"/admin-dashboard",
	"/superadmin-dashboard",
	"/employee-dashboard",
	"/payment-admin",
	"/partner-dashboard",
	"/appointment-booking",
	"/pay",
	"/video-call",
	"/direct-video-call"
];
var NOINDEX_EXACT = [
	"/login",
	"/book-appointment",
	"/doctor-login",
	"/adminauth",
	"/admin-auth",
	"/payment-admin-login",
	"/employee-login",
	"/partner-login",
	"/services-prices",
	"/category-consultant",
	"/service-consultant",
	"/profile",
	"/ask-a-question"
];
var SEO_ROUTES = {
	"/": {
		"title": "Telemedicine Services | Online Doctor Appointments",
		"description": "Telemedicine services with fast online doctor appointments, virtual healthcare services, prescription refills, mental health support, chronic care.",
		"lastmod": "2026-10-03",
		"schema": [
			"MedicalOrganization",
			"WebSite",
			"MedicalWebPage"
		]
	},
	"/about-us": {
		"title": "About Humancare Connect | Trusted Virtual Healthcare",
		"description": "Learn about Humancare Connect, a trusted virtual healthcare platform offering secure online doctor consultations, quality care, and telemedicine services.",
		"lastmod": "2026-10-03"
	},
	"/accessibility-statement": {
		"title": "Accessibility Statement | Humancare Connect",
		"description": "Humancare Connect is committed to making its website usable for everyone. Read about our accessibility efforts and how to contact us if you need assistance.",
		"lastmod": "2026-07-22",
		"global": true,
		"schema": ["WebPage"]
	},
	"/account-deletion-policy": {
		"title": "Account Deletion Policy | Humancare Connect",
		"description": "Learn how to request deletion of your Humancare Connect account and personal data, what we may retain for legal reasons, and how long deletion takes.",
		"lastmod": "2026-08-07",
		"global": true,
		"schema": ["WebPage"]
	},
	"/admin-auth": {
		"robots": "noindex,nofollow",
		"title": "Admin Login | Humancare Connect"
	},
	"/admin-dashboard": { "robots": "noindex,nofollow" },
	"/admin-dashboard/appointments": { "robots": "noindex,nofollow" },
	"/admin-dashboard/deletion-requests": { "robots": "noindex,nofollow" },
	"/admin-dashboard/direct-video-consultation": { "robots": "noindex,nofollow" },
	"/admin-dashboard/direct-video-consultation/calls": { "robots": "noindex,nofollow" },
	"/admin-dashboard/email": { "robots": "noindex,nofollow" },
	"/admin-dashboard/email-marketing": { "robots": "noindex,nofollow" },
	"/admin-dashboard/gop": { "robots": "noindex,nofollow" },
	"/admin-dashboard/manage-doctors": { "robots": "noindex,nofollow" },
	"/admin-dashboard/manage-users": { "robots": "noindex,nofollow" },
	"/admin-dashboard/manual-invoices": { "robots": "noindex,nofollow" },
	"/admin-dashboard/our-doctors": { "robots": "noindex,nofollow" },
	"/admin-dashboard/partner-cases": { "robots": "noindex,nofollow" },
	"/admin-dashboard/qna": { "robots": "noindex,nofollow" },
	"/admin-dashboard/tickets": { "robots": "noindex,nofollow" },
	"/adminauth": {
		"robots": "noindex,nofollow",
		"title": "Admin Login | Humancare Connect"
	},
	"/allergic-rhinitis": {
		"title": "Allergic Rhinitis Treatment Online",
		"description": "Sneezing, a runny nose or itchy eyes? Get online allergic rhinitis care with symptom evaluation and treatment guidance from a licensed provider at home.",
		"lastmod": "2026-08-24"
	},
	"/appointment-booking": { "robots": "noindex,nofollow" },
	"/appointment-booking/category-confirm": { "robots": "noindex,nofollow" },
	"/appointment-booking/form": { "robots": "noindex,nofollow" },
	"/are-online-doctors-real-doctors": {
		"title": "Are Online Doctors Real Doctors? | Telemedicine Facts",
		"description": "Are online doctors real doctors? Learn how telemedicine providers are licensed and verified, what they can treat, and how to pick a trustworthy virtual doctor.",
		"lastmod": "2026-08-11"
	},
	"/ask-a-question": { "robots": "noindex,nofollow" },
	"/asthma-flare-up": {
		"title": "Asthma Flare-Up Care Online | Breathing Symptom Support",
		"description": "Wheezing, chest tightness or sudden breathing problems? Get online support for asthma flare-ups, with evaluation and guidance from a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/athletes-foot": {
		"title": "Athlete's Foot Treatment Online | Fungal Skin Infection Care",
		"description": "Itchy, burning or peeling skin between your toes? Get athlete's foot treatment guidance and prescription care when appropriate from a licensed provider online.",
		"lastmod": "2026-08-24"
	},
	"/blogs": {
		"title": "Healthcare & Wellness | Telemedicine Insights",
		"description": "Explore trusted healthcare insights, telemedicine guidance, wellness tips, and expert information to help you make informed decisions about your health.",
		"lastmod": "2026-09-24"
	},
	"/book-appointment": { "robots": "noindex,nofollow" },
	"/bronchitis": {
		"title": "Bronchitis Care Online | Cough, Mucus & Chest Symptom Relief",
		"description": "Dealing with a persistent cough, mucus, wheezing or chest discomfort? Get online bronchitis care with symptom relief and guidance from a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/burning-urination": {
		"title": "Burning Urination Relief Online | Painful Urination Care",
		"description": "Pain, stinging or burning when you urinate? Get prompt online care for burning urination, with evaluation, treatment guidance and prescriptions if needed.",
		"lastmod": "2026-08-24"
	},
	"/burnout": {
		"title": "Burnout Support Online | Virtual Stress & Mental Health Care",
		"description": "Feeling exhausted, detached or overwhelmed? Get burnout support online from licensed providers, with guidance on stress, sleep and mental wellbeing.",
		"lastmod": "2026-08-24"
	},
	"/california-privacy-rights-notice": {
		"title": "California Privacy Rights Notice | Humancare Connect",
		"description": "Learn about your California privacy rights, including how to access, delete or opt out of the sale or sharing of your personal information at Humancare Connect.",
		"lastmod": "2026-07-22",
		"global": true,
		"schema": ["WebPage"]
	},
	"/career": {
		"title": "Doctor Careers | Join Humancare Connect's Global Network",
		"description": "Join Humancare Connect's global network of licensed healthcare professionals. Deliver secure, HIPAA-compliant virtual care, expand your professional reach.",
		"lastmod": "2026-10-03"
	},
	"/categories": {
		"title": "Online Doctor Consultation | Virtual Healthcare Services",
		"description": "Book secure online doctor consultations with experienced healthcare professionals. Get personalized virtual healthcare services for everyday health.",
		"lastmod": "2026-10-03"
	},
	"/category-consultant": { "robots": "noindex,nofollow" },
	"/cellulitis": {
		"title": "Cellulitis Symptoms & Skin Infection Care | Get Help Online",
		"description": "Red, swollen, warm or tender skin may signal cellulitis. Share your symptoms and photos with a licensed provider for evaluation and treatment guidance online.",
		"lastmod": "2026-08-24"
	},
	"/child-and-family-care": {
		"title": "Online Children & Family Care | Virtual Doctor Consultation",
		"description": "Access online children and family care with trusted healthcare professionals. Get virtual doctor consultations, pediatric guidance, family healthcare support.",
		"lastmod": "2026-10-01"
	},
	"/child-and-family-care/adolescent-medicine": {
		"title": "Adolescent Medicine Specialists",
		"description": "Get expert adolescent medicine care for teen physical, emotional, and behavioral health, including puberty concerns, anxiety, and sports injuries.",
		"lastmod": "2026-10-02"
	},
	"/child-and-family-care/adolescent-medicine/mood-anxiety-teens": {
		"title": "Teen Mood & Anxiety Support Online",
		"description": "Get compassionate online support for teen mood and anxiety concerns. Connect with licensed providers for stress, sadness, emotional wellness.",
		"lastmod": "2026-08-24"
	},
	"/child-and-family-care/adolescent-medicine/puberty-concerns": {
		"title": "Puberty Concerns Consultation Online",
		"description": "Talk to a licensed provider online about puberty concerns, growth, hormonal changes, delayed or early puberty, menstrual health, and adolescent development.",
		"lastmod": "2026-08-24"
	},
	"/child-and-family-care/adolescent-medicine/sports-injuries": {
		"title": "Sports Injury Treatment Online",
		"description": "Get online care for sports injuries. Consult a licensed provider about sprains, strains, joint pain and muscle injuries, with personalized recovery guidance.",
		"lastmod": "2026-08-24"
	},
	"/child-and-family-care/pediatrics": {
		"title": "Pediatric Specialists | Child Healthcare & Wellness Services",
		"description": "Get compassionate pediatric care for infants, children, and adolescents, including colds, fevers, feeding concerns, ear pain, skin conditions.",
		"lastmod": "2026-10-02"
	},
	"/child-and-family-care/pediatrics/ear-pain-children": {
		"title": "Ear Pain in Children Treatment Online",
		"description": "Get expert ear pain treatment for children online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/child-and-family-care/pediatrics/feeding-concerns": {
		"title": "Infant Feeding Support Online | Expert Feeding Guidance",
		"description": "Get expert support for infant feeding concerns online. Connect with a licensed provider for breastfeeding, bottle feeding, nutrition guidance.",
		"lastmod": "2026-08-24"
	},
	"/child-and-family-care/pediatrics/pediatric-cold-flu": {
		"title": "Pediatric Cold & Flu Treatment Online",
		"description": "Get expert pediatric cold and flu care online. Connect with a licensed provider for your child's fever, cough, congestion and sore throat symptoms.",
		"lastmod": "2026-08-24"
	},
	"/child-and-family-care/pediatrics/pediatric-fever": {
		"title": "Pediatric Fever Treatment Online | Children's Fever Care",
		"description": "Get expert pediatric fever care online. Connect with a licensed provider for fever evaluation, viral illnesses, flu symptoms, treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/child-and-family-care/pediatrics/skin-rash-in-children": {
		"title": "Skin Rash in Children Treatment Online",
		"description": "Get online care for your child's skin rash. Consult a licensed provider for redness, itching, eczema, heat rash, allergies, and personalized treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/childhood-allergies": {
		"title": "Childhood Allergies | Rashes, Sneezing & Congestion Relief",
		"description": "Pollen, dust, pet dander or food can trigger allergy symptoms in children. Get personalized allergy management guidance and treatment recommendations from home.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care": {
		"title": "Online Chronic Care Management & Expert Medical Opinions",
		"description": "Get expert online chronic care management and medical opinions from trusted healthcare professionals. Receive personalized treatment guidance, ongoing support.",
		"lastmod": "2026-10-01"
	},
	"/chronic-care-management": {
		"title": "Chronic Care Management Online | Ongoing Healthcare Support",
		"description": "Manage chronic health conditions through secure telemedicine services. Connect with licensed healthcare providers for ongoing care, monitoring.",
		"lastmod": "2026-09-28"
	},
	"/chronic-care/cardiology": {
		"title": "Cardiology Specialists | Heart Care & Cardiovascular Health",
		"description": "Receive expert cardiology care for heart disease, high blood pressure, high cholesterol, chest pain, palpitations, and preventive cardiovascular wellness.",
		"lastmod": "2026-10-02"
	},
	"/chronic-care/cardiology/chest-pain": {
		"title": "Non-Emergency Chest Pain | Ongoing Chest Discomfort",
		"description": "Experiencing mild chest pressure, tightness or ongoing discomfort? Discuss your symptoms and possible causes with a licensed provider for next-step guidance.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/cardiology/heart-disease-follow-up": {
		"title": "Heart Disease Follow-Up Online | Ongoing Cardiac Care",
		"description": "Manage your heart health with online follow-up care. Connect with a licensed provider for heart disease monitoring, treatment guidance, medication reviews.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/cardiology/high-blood-pressure": {
		"title": "High Blood Pressure Treatment Online | Hypertension Care",
		"description": "Take control of high blood pressure with expert online care. Connect with a licensed provider for hypertension management, medication reviews.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/cardiology/high-cholesterol": {
		"title": "High Cholesterol Treatment Online | Heart Health Management",
		"description": "Manage high cholesterol with expert online care. Connect with a licensed provider for cholesterol management, heart health guidance, lifestyle recommendations.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/cardiology/palpitations": {
		"title": "Palpitations Evaluation Online",
		"description": "Get expert care for heart palpitations online. Connect with a licensed provider for racing heartbeat, fluttering sensations, irregular heart rhythm evaluation.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/cardiology/pre-op-cardiac-clearance": {
		"title": "Pre-Op Cardiac Clearance Online",
		"description": "Get expert pre-op cardiac clearance online. Connect with a licensed provider for heart health evaluation, surgical risk assessment, cardiovascular review.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/endocrinology": {
		"title": "Endocrinology Specialists | Hormone & Metabolic Health Care",
		"description": "Get expert endocrinology care for hormone imbalances, thyroid disorders, diabetes, osteoporosis, and metabolic conditions with personalized treatment plans.",
		"lastmod": "2026-10-02"
	},
	"/chronic-care/endocrinology/hormone-imbalance": {
		"title": "Hormone Imbalance Treatment Online",
		"description": "Get expert care for hormone imbalance online. Connect with a licensed provider for hormone health evaluations, symptom assessment, personalized treatment.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/endocrinology/osteoporosis": {
		"title": "Osteoporosis Treatment Online",
		"description": "Connect with a licensed provider online for osteoporosis care. Get expert guidance on bone health, fracture prevention, osteoporosis treatment, risk assessment.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/endocrinology/thyroid-disorders": {
		"title": "Thyroid Disorder Treatment Online | Virtual Thyroid Care",
		"description": "Get online care for thyroid disorders. Consult a licensed provider for fatigue, weight changes, hormone imbalances, and personalized thyroid treatment.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/endocrinology/type-2-diabetes": {
		"title": "Type 2 Diabetes Treatment Online | Virtual Diabetes Care",
		"description": "Manage Type 2 diabetes online with a licensed provider. Get support for blood sugar control, medications, lifestyle changes, and personalized diabetes care.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/gastroenterology": {
		"title": "Gastroenterology Specialists | Digestive Health & GI Care",
		"description": "Get expert gastroenterology care for abdominal pain, acid reflux, bloating, constipation, IBS, fatty liver disease, and digestive health concerns.",
		"lastmod": "2026-10-02"
	},
	"/chronic-care/gastroenterology/abdominal-pain": {
		"title": "Abdominal Pain Treatment Online | Virtual Digestive Care",
		"description": "Get online care for abdominal pain, stomach pain, cramping and bloating. Connect with a licensed provider for evaluation and digestive treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/gastroenterology/acid-reflux-gerd": {
		"title": "Acid Reflux & GERD Treatment Online | Virtual Doctor Care",
		"description": "Get online care for acid reflux and GERD, including heartburn and chest discomfort. Connect with a licensed provider for treatment and symptom management.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/gastroenterology/bloating": {
		"title": "Bloating Relief Online | Digestive Health Care",
		"description": "Feeling full, gassy or uncomfortable after eating? Get personalized support for bloating, with digestive health guidance and treatment recommendations online.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/gastroenterology/constipation": {
		"title": "Constipation Treatment Online",
		"description": "Get expert constipation treatment online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/gastroenterology/fatty-liver": {
		"title": "Fatty Liver Follow-Up Online | Ongoing Liver Health Care",
		"description": "Manage fatty liver disease with expert online follow-up care. Connect with a licensed provider for liver health monitoring, lifestyle guidance.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/gastroenterology/irritable-bowel-syndrome": {
		"title": "IBS Treatment Online | Gastroenterologist for IBS Symptoms",
		"description": "Struggling with IBS symptoms? Consult an online provider about abdominal pain, bloating, diarrhea and constipation, with personalized IBS care.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/neurology": {
		"title": "Neurology Specialists | Brain, Nerve & Neurological Care",
		"description": "Get expert neurology care online for migraines, dizziness, memory concerns, tremors, seizures, numbness, tingling, and other neurological disorders.",
		"lastmod": "2026-10-02"
	},
	"/chronic-care/neurology/dizziness": {
		"title": "Dizziness Treatment Online",
		"description": "Get expert dizziness treatment online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/neurology/memory-concerns": {
		"title": "Memory Concerns Evaluation Online",
		"description": "Concerned about memory changes or forgetfulness? Connect with a licensed provider online for cognitive health evaluation, memory support, symptom assessment.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/neurology/migraine": {
		"title": "Migraine Treatment Online | Headache Specialist Consultation",
		"description": "Get expert migraine treatment online. Consult a licensed provider for severe headaches, nausea, light sensitivity, dizziness, migraine relief.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/neurology/numbness-and-tingling": {
		"title": "Numbness & Tingling Treatment Online",
		"description": "Get expert care for numbness and tingling online. Consult a licensed provider about pins and needles, nerve pain, loss of sensation and weakness, from home.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/neurology/seizures-epilepsy-follow-up": {
		"title": "Seizure & Epilepsy Follow-Up Online | Ongoing Neurology Care",
		"description": "Book an online epilepsy follow-up to review seizure symptoms, medications, treatment progress, and ongoing neurological care with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/neurology/tremor": {
		"title": "Tremor Treatment Online | Virtual Neurology Consultation",
		"description": "Get online care for tremors and involuntary shaking. Consult a licensed provider for symptom evaluation, neurological guidance, and personalized care.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/pulmonology": {
		"title": "Pulmonology Specialists | Lung & Respiratory Health Care",
		"description": "Get expert pulmonology care online for asthma, COPD, chronic cough, shortness of breath, sleep apnea, and post-COVID respiratory concerns from home.",
		"lastmod": "2026-10-02"
	},
	"/chronic-care/pulmonology/asthma": {
		"title": "Asthma Treatment Online | Breathing & Respiratory Care",
		"description": "Get convenient asthma care online for wheezing, shortness of breath, chest tightness and coughing. Connect with a licensed provider for treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/pulmonology/copd": {
		"title": "COPD Treatment Online | Telemedicine Services for COPD Care",
		"description": "Get expert COPD treatment online through secure telemedicine. Connect with a licensed provider for personalized breathing care and symptom management.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/pulmonology/persistent-cough": {
		"title": "Persistent Cough Treatment Online | Expert Respiratory Care",
		"description": "Get expert care for a persistent cough online. Connect with a licensed provider for cough, throat irritation, wheezing, mucus, respiratory symptoms.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/pulmonology/post-covid-concerns": {
		"title": "Post-COVID Care Online | Long COVID Recovery Support",
		"description": "Get expert online care for post-COVID concerns. Connect with a licensed provider for lingering fatigue, brain fog, shortness of breath, headaches.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/pulmonology/shortness-of-breath": {
		"title": "Shortness of Breath Treatment Online",
		"description": "Talk to a licensed provider online for shortness of breath, wheezing, chest tightness, breathing difficulties, and personalized treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/chronic-care/pulmonology/sleep-apnea-screening": {
		"title": "Sleep Apnea Treatment Online",
		"description": "Consult a licensed provider online for sleep apnea, loud snoring, interrupted breathing, daytime fatigue, and personalized sleep health guidance.",
		"lastmod": "2026-08-24"
	},
	"/chronic-kidney-disease": {
		"title": "Chronic Kidney Disease Management",
		"description": "Protect your kidney health with ongoing symptom monitoring, lifestyle guidance, and personalized support for chronic kidney disease and long-term care needs.",
		"lastmod": "2026-08-24"
	},
	"/conditions": {
		"title": "Consult a Doctor Online for Symptoms | Virtual Healthcare",
		"description": "Consult a doctor online about your symptoms with Humancare Connect. Get expert medical advice and treatment guidance through secure virtual healthcare visits.",
		"lastmod": "2026-08-08"
	},
	"/contact-dermatitis": {
		"title": "Contact Dermatitis Treatment Online | Telemedicine Services",
		"description": "Get expert contact dermatitis treatment online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/contact-us": {
		"title": "Telemedicine Services Support | Contact Humancare Connect",
		"description": "Telemedicine services support for online doctor appointments, virtual healthcare solutions, and general questions. Contact the Humancare Connect team 24/7.",
		"lastmod": "2026-07-23"
	},
	"/cookie-policy": {
		"title": "Cookie Policy | Humancare Connect",
		"description": "See which cookies and similar technologies Humancare Connect uses, why we use them, and how you can manage or disable them in your browser settings.",
		"lastmod": "2026-07-22",
		"global": true,
		"schema": ["WebPage"]
	},
	"/corporates": {
		"title": "Corporate Telemedicine Services",
		"description": "Corporate telemedicine services designed to improve employee wellness, workforce productivity, and healthcare access through secure virtual healthcare services.",
		"lastmod": "2026-10-03"
	},
	"/covid-19": {
		"title": "COVID-19 Treatment Online",
		"description": "Get trusted COVID-19 treatment online with secure telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/dehydration": {
		"title": "Dehydration Treatment Online",
		"description": "Get expert dehydration treatment online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/diarrhea": {
		"title": "Diarrhea Treatment Online",
		"description": "Get expert diarrhea treatment online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/doctor-dashboard": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/analytics": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/appointments": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/doctor-profile-for-patients": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/enrollments": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/messages": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/notes": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/patients": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/profile": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/qna": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/raise-ticket": { "robots": "noindex,nofollow" },
	"/doctor-dashboard/settings": { "robots": "noindex,nofollow" },
	"/doctor-login": {
		"robots": "noindex,nofollow",
		"title": "Doctor Login | Humancare Connect"
	},
	"/doctors-note": {
		"title": "Doctor's Note Online | Telemedicine Medical Documentation",
		"description": "Get a doctor's note online through trusted telemedicine. Connect with a licensed provider and receive medical documentation when clinically appropriate.",
		"lastmod": "2026-08-24"
	},
	"/emergency-contraception-guidance": {
		"title": "Emergency Contraception Online | Fast & Confidential Care",
		"description": "Need emergency contraception advice? Connect with a licensed provider online for confidential guidance, birth control support, treatment recommendations.",
		"lastmod": "2026-08-24"
	},
	"/emergency-teleconsultation-abroad": {
		"title": "Emergency Teleconsultation Abroad",
		"description": "Get urgent medical support while traveling abroad. Connect with a licensed provider online for emergency teleconsultation, travel health advice.",
		"lastmod": "2026-08-24"
	},
	"/employee-dashboard": { "robots": "noindex,nofollow" },
	"/employee-dashboard/assign-task": { "robots": "noindex,nofollow" },
	"/employee-dashboard/my-tasks": { "robots": "noindex,nofollow" },
	"/employee-dashboard/tasks": { "robots": "noindex,nofollow" },
	"/employee-login": {
		"robots": "noindex,nofollow",
		"title": "Employee Login | Humancare Connect"
	},
	"/eye-ear-bone": {
		"title": "Online Eye, Ear & Bone Care | Virtual Doctor Consultation",
		"description": "Get expert online eye, ear and bone care from trusted professionals, with virtual consultations for vision, hearing, joint and muscle concerns.",
		"lastmod": "2026-10-01"
	},
	"/eye-ear-bone/ear-nose-throat": {
		"title": "ENT Specialists | Ear, Nose & Throat Care Services",
		"description": "Get expert ENT care for ear infections, ear pain, sore throat, tonsillitis, nasal congestion, hoarseness, vertigo, and other ear, nose, and throat conditions.",
		"lastmod": "2026-10-02"
	},
	"/eye-ear-bone/ear-nose-throat/ear-infection": {
		"title": "Ear Infection Treatment Online | Telemedicine Ear Care",
		"description": "Get expert ear infection treatment online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ear-nose-throat/ear-pain": {
		"title": "Ear Pain Treatment Online | Telemedicine Ear Care",
		"description": "Get expert ear pain treatment online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ear-nose-throat/hoarseness": {
		"title": "Hoarseness Treatment Online | Expert Voice & Throat Care",
		"description": "Get expert care for hoarseness online. Connect with a licensed provider about voice changes, sore throat and vocal strain, with personalized treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ear-nose-throat/nasal-congestion": {
		"title": "Nasal Congestion Treatment Online",
		"description": "Get expert treatment for nasal congestion online. Consult a licensed provider for a blocked nose, sinus pressure, runny nose, allergies, breathing difficulties.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ear-nose-throat/sore-throat": {
		"title": "Sore Throat Treatment Online | Virtual Doctor Consultation",
		"description": "Get online treatment for a sore throat. Connect with a licensed provider for throat pain, difficulty swallowing, irritation, and personalized care.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ear-nose-throat/tonsillitis": {
		"title": "Tonsillitis Treatment Online",
		"description": "Get online care for tonsillitis. Consult a licensed provider for sore throat, swollen tonsils, fever, painful swallowing, and personalized treatment.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ear-nose-throat/vertigo": {
		"title": "Vertigo Treatment Online | Dizziness & Balance Care",
		"description": "Get fast care for vertigo, dizziness, spinning sensations, nausea and balance problems. Connect with an online provider for personalized treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ophthalmology": {
		"title": "Ophthalmology Specialists",
		"description": "Get expert ophthalmology care for dry eyes, eye irritation, eye redness, vision changes, styes, eye strain, and comprehensive vision health support.",
		"lastmod": "2026-10-02"
	},
	"/eye-ear-bone/ophthalmology/dry-eyes": {
		"title": "Dry Eyes Treatment Online | Telemedicine Eye Care",
		"description": "Get expert dry eyes treatment online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ophthalmology/eye-irritation": {
		"title": "Eye Irritation Treatment Online | Fast Virtual Eye Care",
		"description": "Get expert eye irritation treatment online for redness, itching, burning and dryness. Connect with a licensed provider through secure telemedicine from home.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ophthalmology/eye-redness": {
		"title": "Eye Redness Treatment Online | Virtual Eye Care Consultation",
		"description": "Get expert treatment for eye redness online. Connect with a licensed provider about irritation, burning, itching or bloodshot eyes through secure telemedicine.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ophthalmology/eye-strain": {
		"title": "Eye Strain Treatment Online | Digital Eye Fatigue Relief",
		"description": "Experiencing tired or strained eyes? Connect with a licensed provider online for eye strain treatment, digital eye fatigue relief and personalized eye care.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ophthalmology/stye": {
		"title": "Stye Treatment Online | Virtual Eye Care Consultation",
		"description": "Get online treatment for a stye. Consult a licensed provider for painful eyelid bumps, swelling, redness, eye irritation, and personalized care guidance.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/ophthalmology/vision-changes": {
		"title": "Vision Changes Care Online | Eye Health & Vision Evaluation",
		"description": "Get support for vision changes, blurry vision, double vision, floaters, and light sensitivity. Connect with an online provider for eye health guidance and care.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/orthopedics": {
		"title": "Orthopedic Specialists | Joint, Bone & Muscle Care",
		"description": "Get expert orthopedic care online for arthritis, osteoarthritis, back pain, knee pain, neck pain, muscle strains, and other musculoskeletal conditions.",
		"lastmod": "2026-10-02"
	},
	"/eye-ear-bone/orthopedics/arthritis": {
		"title": "Arthritis Pain Relief Online | Joint Pain & Stiffness Care",
		"description": "Joint pain, swelling or stiffness making daily life harder? Get personalized arthritis care and pain management guidance from a licensed provider online.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/orthopedics/back-pain": {
		"title": "Back Pain Relief Online | Care for Stiffness & Muscle Pain",
		"description": "Back stiffness, soreness or sharp pain affecting your daily movement? Get personalized back pain care and pain management guidance from a provider online.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/orthopedics/knee-pain": {
		"title": "Knee Pain Treatment Online | Orthopedic Knee Specialist",
		"description": "Get expert care for knee pain online. Consult a licensed provider about knee injuries, arthritis, swelling and stiffness, with personalized treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/orthopedics/muscle-strain": {
		"title": "Muscle Strain Treatment Online",
		"description": "Get expert care for muscle strains online. Consult a licensed provider about pulled muscles, pain, stiffness and swelling, with personalized recovery guidance.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/orthopedics/neck-pain": {
		"title": "Neck Pain Treatment Online",
		"description": "Get expert treatment for neck pain online. Consult a licensed provider for neck stiffness, muscle strain, soreness, headaches, posture-related pain.",
		"lastmod": "2026-08-24"
	},
	"/eye-ear-bone/orthopedics/osteoarthritis": {
		"title": "Osteoarthritis Treatment Online",
		"description": "Get expert osteoarthritis treatment online. Connect with a licensed provider for joint pain, stiffness, reduced mobility, arthritis management.",
		"lastmod": "2026-08-24"
	},
	"/fit-to-fly-certificate": {
		"title": "Fit to Fly Certificate Online",
		"description": "Need a Fit to Fly Certificate? Connect with a licensed provider online for a travel health assessment and clearance documentation when clinically appropriate.",
		"lastmod": "2026-10-03"
	},
	"/fitness-travel-evaluation": {
		"title": "Fitness-to-Travel Evaluation Online",
		"description": "Get a fitness-to-travel evaluation online with a licensed provider. Receive travel health guidance, medical clearance and documentation support.",
		"lastmod": "2026-08-24"
	},
	"/follow-up-consultation": {
		"title": "Follow-Up Consultation Online | Ongoing Virtual Medical Care",
		"description": "Continue your care with an online follow-up consultation. Review treatment progress, discuss lab results and adjust medications with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/food-poisoning": {
		"title": "Food Poisoning Treatment Online | Fast Stomach Care",
		"description": "Get fast food poisoning treatment online for nausea, vomiting, diarrhea, cramps and dehydration. Connect with a licensed provider through secure telemedicine.",
		"lastmod": "2026-08-24"
	},
	"/frequent-urination": {
		"title": "Frequent Urination Treatment Online",
		"description": "Get expert care for frequent urination online. Connect with a licensed provider for bladder health evaluation and treatment guidance via telemedicine.",
		"lastmod": "2026-08-24"
	},
	"/future-of-telemedicine": {
		"title": "Future of Telemedicine | Healthcare Technology Trends",
		"description": "Explore the future of telemedicine, from AI-assisted care and remote monitoring to wider access, and what these healthcare technology trends mean for patients.",
		"lastmod": "2026-08-11"
	},
	"/gastritis": {
		"title": "Gastritis Treatment Online | Stomach Pain & Acid Relief",
		"description": "Get expert gastritis treatment online for stomach pain, nausea, bloating and indigestion. Connect with a licensed provider through secure telemedicine services.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care": {
		"title": "Online General & Everyday Care | Virtual Doctor Consultation",
		"description": "Access online general and everyday care with trusted healthcare professionals. Get virtual doctor consultations for common illnesses, preventive care, symptoms.",
		"lastmod": "2026-10-01"
	},
	"/general-and-everyday-care/family-medicine": {
		"title": "Family Medicine Specialists",
		"description": "Get personalized family medicine care for routine check-ups, vaccinations, preventive care, and common illnesses for individuals and families.",
		"lastmod": "2026-10-02"
	},
	"/general-and-everyday-care/family-medicine/routine-check-ups": {
		"title": "Routine Check-Up Online | Preventive Health Consultation",
		"description": "Book an online routine check-up to review your health, manage ongoing conditions, receive preventive care guidance, and stay on track with your wellness goals.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/family-medicine/vaccination-advice": {
		"title": "Vaccination Advice Online | Immunization & Vaccine Guidance",
		"description": "Get trusted vaccination advice through telemedicine services. Connect with an online provider for vaccine recommendations, immunization planning.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/family-medicine/whole-family-illnesses": {
		"title": "Whole-Family Illnesses Care Online | Family Healthcare",
		"description": "Get convenient care for whole-family illnesses, including colds, flu, respiratory infections, and stomach viruses. Connect with an online provider from home.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/general-physician": {
		"title": "General Physician (GP) | Primary Care & Everyday Healthcare",
		"description": "Connect with experienced General Physicians for cold and flu, fever, cough, headaches, minor infections, fatigue, body aches, and everyday healthcare needs.",
		"lastmod": "2026-10-02"
	},
	"/general-and-everyday-care/general-physician/body-aches": {
		"title": "Body Aches Relief Online | Muscle Soreness & Pain Care",
		"description": "Feeling sore, stiff or achy all over? Get online care for body aches with symptom evaluation, pain management tips and personalized treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/general-physician/cold-and-flu": {
		"title": "Cold & Flu Symptoms | Fever, Cough & Congestion Care",
		"description": "Fever, chills, cough, congestion, or body aches slowing you down? Get symptom relief, treatment guidance, and prescription support when appropriate from home.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/general-physician/cough": {
		"title": "Cough Treatment Online | Telemedicine for Fast Relief",
		"description": "Get expert cough treatment online through trusted telemedicine. Connect with a licensed provider to find the cause of your cough and get personalized care.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/general-physician/fatigue": {
		"title": "Fatigue Treatment Online | Find the Cause of Low Energy",
		"description": "Feeling tired all the time? Connect with a licensed provider online to evaluate fatigue, identify possible causes and get personalized treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/general-physician/fever": {
		"title": "Fever Treatment Online | Fast Virtual Doctor Consultation",
		"description": "Get expert fever treatment online for high temperature, chills, body aches and flu-like symptoms. Connect with a licensed provider through secure telemedicine.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/general-physician/headache": {
		"title": "Headache Treatment Online | Fast Relief from Head Pain",
		"description": "Get expert headache treatment online for migraines, tension headaches and head pressure. Connect with a licensed provider through telemedicine for relief.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/general-physician/minor-infections": {
		"title": "Minor Infection Treatment Online",
		"description": "Get fast treatment for minor infections online. Consult a licensed provider for sore throat, cough, fever, skin infections, urinary symptoms.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/general-physician/nausea-and-vomiting": {
		"title": "Nausea & Vomiting Treatment Online",
		"description": "Get expert treatment for nausea and vomiting online. Consult a licensed provider for stomach illness, food poisoning, motion sickness, dehydration.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/general-physician/pink-eye": {
		"title": "Pink Eye Treatment Online | Conjunctivitis Virtual Care",
		"description": "Get fast online treatment for pink eye. Connect with a licensed provider for red, itchy, watery eyes, conjunctivitis symptoms, treatment recommendations.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/general-physician/sinus-infection": {
		"title": "Sinus Infection Treatment Online",
		"description": "Get online treatment for sinus infections. Connect with a licensed provider for sinus pressure, nasal congestion, facial pain, headaches, and personalized care.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/internal-medicine": {
		"title": "Internal Medicine Specialists | Adult Health & Complex Care",
		"description": "Get expert internal medicine care for medication reviews, preventive screenings, unexplained symptoms, chronic conditions, and complex adult health concerns.",
		"lastmod": "2026-10-02"
	},
	"/general-and-everyday-care/internal-medicine/medication-review": {
		"title": "Medication Review Online | Safe Prescription Management",
		"description": "Review your medications with a licensed provider online. Get expert guidance on side effects, drug interactions, dosage adjustments, prescription management.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/internal-medicine/multi-system-complaints": {
		"title": "Multi-System Complaints Online",
		"description": "Get expert evaluation for multiple unexplained symptoms online. Consult a licensed provider for fatigue, pain, digestive issues, dizziness, headaches.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/internal-medicine/preventive-screening": {
		"title": "Preventive Health Screening Online",
		"description": "Book an online preventive health screening consultation for personalized risk assessments, early detection guidance and recommendations for long-term wellness.",
		"lastmod": "2026-08-24"
	},
	"/general-and-everyday-care/internal-medicine/undiagnosed-symptoms": {
		"title": "Undiagnosed Symptoms Online | Virtual Doctor Consultation",
		"description": "Get online medical guidance for unexplained symptoms like fatigue, pain, dizziness, digestive issues, and other undiagnosed health concerns.",
		"lastmod": "2026-08-24"
	},
	"/general-consultation": {
		"title": "General Consultation Online | Virtual Doctor Consultation",
		"description": "Book a general consultation online with a licensed provider. Get medical advice, symptom evaluation and personalized care through secure telemedicine services.",
		"lastmod": "2026-09-28"
	},
	"/genital-itching": {
		"title": "Genital Itching Treatment Online",
		"description": "Get confidential treatment for genital itching online. Connect with a licensed provider for symptom evaluation, treatment advice and prescription support.",
		"lastmod": "2026-08-24"
	},
	"/genital-rash": {
		"title": "Genital Rash Treatment Online | Confidential Virtual Care",
		"description": "Get expert care for a genital rash online. Connect with a licensed provider about redness, itching, burning and skin irritation, with personalized treatment.",
		"lastmod": "2026-08-24"
	},
	"/glp-program-eligibility": {
		"title": "GLP-1 Weight Loss Program | Online Eligibility Assessment",
		"description": "Find out if you're eligible for a GLP-1 weight loss program. Connect with a licensed provider online for a personalized assessment, treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/growth-development": {
		"title": "Child Growth & Development Support | Pediatric Care Online",
		"description": "Get expert guidance for your child's growth and development. Connect with licensed providers online for milestone assessments, developmental support.",
		"lastmod": "2026-08-24"
	},
	"/heavy-periods": {
		"title": "Heavy Period Treatment Online | Women's Health Consultation",
		"description": "Get expert care for heavy periods online. Connect with a licensed provider for excessive menstrual bleeding, severe cramps, hormone health guidance.",
		"lastmod": "2026-08-24"
	},
	"/hemorrhoids": {
		"title": "Hemorrhoid Treatment Online | Private Relief for Piles",
		"description": "Get confidential hemorrhoid treatment online for pain, itching, swelling and bleeding. Connect with a licensed provider through secure telemedicine services.",
		"lastmod": "2026-08-24"
	},
	"/hipaa-notice-of-privacy-practices": {
		"title": "HIPAA Notice of Privacy Practices | Humancare Connect",
		"description": "Learn how Humancare Connect may use and disclose your protected health information under HIPAA, and your rights to access, amend and restrict it.",
		"lastmod": "2026-07-22",
		"global": true,
		"schema": ["WebPage"]
	},
	"/how-does-a-telemedicine-appointment-work": {
		"title": "How Does a Telemedicine Appointment Work? Step-by-Step Guide",
		"description": "Learn how a telemedicine appointment works, including what happens before, during and after your online doctor visit and how to prepare for it.",
		"lastmod": "2026-08-11"
	},
	"/indigestion": {
		"title": "Indigestion Treatment Online | Fast Digestive Health Care",
		"description": "Get expert indigestion treatment online for heartburn, bloating, stomach pain and nausea. Connect with a licensed provider through secure telemedicine services.",
		"lastmod": "2026-08-24"
	},
	"/insect-bite": {
		"title": "Insect Bite Treatment Online | Fast Relief for Bug Bites",
		"description": "Get expert treatment for insect bites online. Connect with a licensed provider about itching, swelling, redness and allergic reactions, with personalized care.",
		"lastmod": "2026-08-24"
	},
	"/is-telemedicine-safe": {
		"title": "Is Telemedicine Safe? | Virtual Healthcare Security",
		"description": "Is telemedicine safe? Learn how secure video visits protect your privacy, what safeguards to look for, and when an in-person visit is the better choice.",
		"lastmod": "2026-08-11"
	},
	"/itchy-skin": {
		"title": "Itchy Skin Treatment Online",
		"description": "Relieve itchy skin with expert online dermatology care. Consult a licensed provider about itching, rashes, eczema, allergies and redness for treatment.",
		"lastmod": "2026-08-24"
	},
	"/jet-lag": {
		"title": "Jet Lag Treatment Online | Travel Sleep & Recovery Support",
		"description": "Beat jet lag with expert online care. Consult a licensed provider about sleep disruption, fatigue and time zone adjustment, with travel recovery support.",
		"lastmod": "2026-08-24"
	},
	"/joint-pain": {
		"title": "Joint Pain Treatment Online",
		"description": "Get expert care for joint pain online. Consult a licensed provider about knee, shoulder, hip or hand pain, stiffness and swelling, with personalized treatment.",
		"lastmod": "2026-08-24"
	},
	"/lab-requisitions": {
		"title": "Lab Requisitions Online | Laboratory Testing Orders",
		"description": "Need a lab requisition? Connect with a licensed provider online and receive laboratory testing orders when clinically appropriate through secure telemedicine.",
		"lastmod": "2026-09-28"
	},
	"/lab-results-review": {
		"title": "Lab Result Review Online | Understand Your Blood Tests",
		"description": "Confused about your lab results? Consult a licensed provider online to review blood tests, cholesterol and hormone panels, with clear, personal explanations.",
		"lastmod": "2026-08-24"
	},
	"/login": {
		"robots": "noindex,nofollow",
		"title": "Login | Humancare Connect"
	},
	"/medical-services": {
		"title": "Online Healthcare Services",
		"description": "Access reliable online healthcare services including doctor consultations, online prescriptions, lab tests, home care, and medical certificates.",
		"lastmod": "2026-10-03"
	},
	"/mens-health": {
		"title": "Men's Health Specialists | Sexual & Hormone Health",
		"description": "Connect with experienced men's health specialists for erectile dysfunction, low testosterone, low libido, prostate health, hair loss, fertility concerns.",
		"lastmod": "2026-10-01"
	},
	"/mens-health/men-health": {
		"title": "Online Men's Health Care | Virtual Doctor Consultation",
		"description": "Access online men's health care with trusted healthcare professionals. Get virtual doctor consultations for sexual wellness, hormonal health, hair loss.",
		"lastmod": "2026-10-02"
	},
	"/mens-health/men-health/erectile-dysfunction": {
		"title": "Erectile Dysfunction Treatment Online | Discreet ED Care",
		"description": "Get confidential erectile dysfunction treatment online with licensed providers. Book a secure online consultation for ED evaluation, personalized treatment.",
		"lastmod": "2026-08-24"
	},
	"/mens-health/men-health/hair-loss": {
		"title": "Male Hair Loss Treatment Online | Male Pattern Baldness Care",
		"description": "Dealing with a receding hairline or thinning crown? Talk to a licensed provider online about male pattern baldness and treatment options suited to you.",
		"lastmod": "2026-08-24"
	},
	"/mens-health/men-health/low-libido": {
		"title": "Low Libido Treatment Online",
		"description": "Concerned about low libido? Connect with a licensed provider online for personalized evaluation, hormone health support, sexual wellness guidance.",
		"lastmod": "2026-08-24"
	},
	"/mens-health/men-health/low-testosterone-symptoms": {
		"title": "Low Testosterone Treatment Online",
		"description": "Experiencing low testosterone symptoms? Consult a licensed provider online for fatigue, low libido, reduced muscle strength, mood changes, hormone evaluation.",
		"lastmod": "2026-08-24"
	},
	"/mens-health/men-health/prostate-health": {
		"title": "Prostate Health Consultation Online",
		"description": "Talk to a licensed provider online about prostate health, urinary symptoms, frequent urination, weak urine flow, and personalized treatment options.",
		"lastmod": "2026-08-24"
	},
	"/mens-health/urology": {
		"title": "Urology Specialists | Urinary & Kidney Health Care",
		"description": "Connect with experienced urology specialists for bladder problems, kidney stones, blood in urine, urinary incontinence and UTIs, with complete urinary care.",
		"lastmod": "2026-10-02"
	},
	"/mens-health/urology/bladder-problems": {
		"title": "Bladder Problems Care Online",
		"description": "Frequent urination, urgency, leakage or bladder discomfort? Get personalized urinary health support, symptom evaluation and guidance from an online provider.",
		"lastmod": "2026-08-24"
	},
	"/mens-health/urology/blood-in-urine": {
		"title": "Blood in Urine Care Online | Urinary Symptom Evaluation",
		"description": "Noticed pink, red or dark urine? Get prompt online care for blood in urine, with symptom evaluation, treatment guidance and next-step recommendations.",
		"lastmod": "2026-08-24"
	},
	"/mens-health/urology/kidney-stones": {
		"title": "Kidney Stone Treatment Online | Expert Urology Consultation",
		"description": "Get expert care for kidney stones online. Consult a licensed provider about severe side pain, painful urination, blood in urine and nausea for treatment.",
		"lastmod": "2026-08-24"
	},
	"/mens-health/urology/urinary-incontinence": {
		"title": "Urinary Incontinence Treatment Online | Virtual Bladder Care",
		"description": "Get online care for urinary incontinence. Consult a licensed provider for bladder leakage, frequent urination, urgency, and personalized treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/mens-wellness-consultation": {
		"title": "Men's Wellness Consultation Online",
		"description": "Book an online men's wellness consultation for preventive care, hormone health, sexual wellness, weight management and stress, with personalized guidance.",
		"lastmod": "2026-08-24"
	},
	"/mental-health": {
		"title": "Online Mental Health Support | Virtual Therapy & Counseling",
		"description": "Access online mental health support with trusted professionals. Get virtual therapy, counseling, and guidance for anxiety, depression, stress.",
		"lastmod": "2026-10-01"
	},
	"/mental-health/behavioral-health": {
		"title": "Behavioral Health Specialists",
		"description": "Connect with experienced behavioral health specialists for adjustment difficulties, anger management, sleep-related anxiety, substance use support.",
		"lastmod": "2026-10-02"
	},
	"/mental-health/behavioral-health/adjustment-difficulties": {
		"title": "Adjustment Difficulties Support Online | Virtual Mental Care",
		"description": "Get online support for adjustment difficulties, stress, and life changes. Connect with a licensed provider for coping strategies, emotional support.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/behavioral-health/anger-management": {
		"title": "Anger Management Online | Virtual Emotional Wellness Support",
		"description": "Get online anger management support to understand emotional triggers, manage stress and build healthier coping strategies with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/behavioral-health/sleep-related-anxiety": {
		"title": "Sleep-Related Anxiety Treatment Online",
		"description": "Get online support for sleep-related anxiety. Connect with a licensed provider for racing thoughts, stress, insomnia, and personalized sleep care",
		"lastmod": "2026-08-24"
	},
	"/mental-health/behavioral-health/substance-use-support": {
		"title": "Substance Use Support Online",
		"description": "Get confidential online support for substance use challenges. Connect with a licensed provider for recovery guidance, mental health support and care.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychiatry": {
		"title": "Psychiatry Specialists | Mental Health & Medication Care",
		"description": "Connect with experienced psychiatry specialists for anxiety, depression, ADHD, PTSD, insomnia, bipolar disorder, panic attacks and OCD care.",
		"lastmod": "2026-10-02"
	},
	"/mental-health/psychiatry/adhd-evaluation": {
		"title": "ADHD Evaluation Online | Virtual ADHD Care & Support",
		"description": "Get an ADHD evaluation online with licensed providers. Schedule an online appointment for symptom evaluation, personalized guidance and ongoing ADHD care.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychiatry/anxiety": {
		"title": "Online Anxiety Treatment | Virtual Mental Health Support",
		"description": "Get online anxiety support for excessive worry, stress, racing thoughts and restlessness. Connect with a licensed provider for evaluation and personalized care.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychiatry/bipolar-disorder-follow-up": {
		"title": "Bipolar Disorder Follow-Up | Ongoing Mood & Medication Care",
		"description": "Stay on track with bipolar disorder follow-up care for mood changes, treatment progress and medication management. Get mental health support online.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychiatry/depression": {
		"title": "Depression Treatment Online",
		"description": "Get compassionate depression treatment online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychiatry/insomnia": {
		"title": "Insomnia Treatment Online | Expert Sleep Health Support",
		"description": "Get expert treatment for insomnia online. Connect with a licensed provider for sleep problems, insomnia evaluation and personalized, ongoing sleep support.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychiatry/ocd": {
		"title": "OCD Treatment Online | Obsessive-Compulsive Disorder Care",
		"description": "Struggling with intrusive thoughts or compulsive habits? Connect with a licensed provider online for OCD evaluation, support and treatment guidance.",
		"lastmod": "2026-08-10"
	},
	"/mental-health/psychiatry/panic-attacks": {
		"title": "Panic Attack Treatment Online",
		"description": "Get expert care for panic attacks online. Connect with a licensed provider for anxiety, sudden fear, rapid heartbeat, treatment guidance, therapy support.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychiatry/ptsd": {
		"title": "PTSD Treatment Online | Virtual Trauma Support",
		"description": "Get confidential PTSD treatment online. Connect with a licensed provider about trauma, flashbacks, anxiety and nightmares, with personalized mental health care.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychology-counseling": {
		"title": "Psychology Counseling Services",
		"description": "Connect with licensed psychology counselors for stress, grief and loss, trauma support, relationship challenges and self-esteem concerns online.",
		"lastmod": "2026-10-02"
	},
	"/mental-health/psychology-counseling/grief-and-loss": {
		"title": "Grief Counseling Online | Compassionate Support",
		"description": "Find compassionate support for grief and loss online. Connect with a licensed provider for emotional guidance, grief counseling and mental health care.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychology-counseling/low-self-esteem": {
		"title": "Low Self-Esteem Support Online",
		"description": "Struggling with low self-esteem? Connect with a licensed mental health provider online for confidence building, emotional support, coping strategies.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychology-counseling/relationship-stress": {
		"title": "Relationship Stress Counseling Online",
		"description": "Talk to a licensed mental health provider online for relationship stress, communication challenges, emotional support, and healthy coping strategies.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychology-counseling/stress": {
		"title": "Stress Management Online | Virtual Mental Health Support",
		"description": "Get online support for stress, anxiety, burnout, and emotional exhaustion. Connect with a licensed provider for personalized stress management strategies.",
		"lastmod": "2026-08-24"
	},
	"/mental-health/psychology-counseling/trauma-support": {
		"title": "Trauma Support Online | Virtual Mental Health Care",
		"description": "Get confidential online trauma support. Connect with a licensed provider for anxiety, emotional distress, sleep concerns, and personalized recovery guidance.",
		"lastmod": "2026-08-24"
	},
	"/metabolic-syndrome": {
		"title": "Metabolic Syndrome Treatment Online",
		"description": "Manage metabolic syndrome with expert online care. Connect with a licensed provider for high blood pressure, blood sugar, cholesterol, weight management.",
		"lastmod": "2026-08-24"
	},
	"/migraine-vs-headache-symptoms-causes-differences-and-treatment-options": {
		"title": "Migraine vs Headache: Symptoms, Causes & Treatment",
		"description": "Learn the difference between a migraine and a headache, including symptoms, causes, common triggers, treatment options, and when you should see a doctor.",
		"lastmod": "2026-09-03"
	},
	"/minor-burns": {
		"title": "Minor Burn Treatment Online",
		"description": "Get expert care for minor burns online. Consult a licensed provider about burn treatment, blister care, pain relief and wound management for recovery.",
		"lastmod": "2026-08-24"
	},
	"/motion-sickness": {
		"title": "Motion Sickness Treatment Online",
		"description": "Get expert treatment for motion sickness online. Consult a licensed provider about nausea, dizziness and travel sickness, with care before or during your trip.",
		"lastmod": "2026-08-24"
	},
	"/online-doctor-consultation": {
		"title": "Online Doctor Consultation Guide",
		"description": "Learn how an online doctor consultation works, what conditions can be treated virtually, and how to see a licensed provider from home with Humancare Connect.",
		"lastmod": "2026-09-02"
	},
	"/online-prescription-refills": {
		"title": "Online Prescription Refills | Renew Medications Online",
		"description": "Need a prescription refill? Connect with licensed healthcare providers through secure telemedicine services and renew eligible medications online.",
		"lastmod": "2026-10-01"
	},
	"/online-second-medical-opinion": {
		"title": "Online Second Medical Opinion | Qualified Specialists",
		"description": "Get a trusted online second medical opinion from qualified specialists. Review your diagnosis, treatment plan, surgery recommendations and cancer care options.",
		"lastmod": "2026-10-01"
	},
	"/online-second-medical-opinion/cancer-second-opinion": {
		"title": "Cancer Second Opinion | Expert Diagnosis & Treatment Review",
		"description": "Need more clarity about a cancer diagnosis or treatment plan? Get an expert second opinion to review your medical records, explore treatment options.",
		"lastmod": "2026-08-24"
	},
	"/online-second-medical-opinion/complex-diagnosis-review": {
		"title": "Complex Diagnosis Review | Clarity for Difficult Conditions",
		"description": "Unclear symptoms or multiple medical conditions can make care decisions difficult. Get a detailed review of your health history, test results.",
		"lastmod": "2026-08-24"
	},
	"/online-second-medical-opinion/surgery-second-opinion": {
		"title": "Surgery Second Opinion Online | Expert Surgical Review",
		"description": "Get an online second opinion before surgery. Review your diagnosis, recommended procedure, risks, benefits, and treatment alternatives with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/online-second-medical-opinion/treatment-plan-review": {
		"title": "Treatment Plan Review Online",
		"description": "Get your treatment plan reviewed online. Consult a licensed provider to evaluate medications, therapies, symptoms, and personalized care options.",
		"lastmod": "2026-08-24"
	},
	"/partner-dashboard": { "robots": "noindex,nofollow" },
	"/partner-dashboard/billing": { "robots": "noindex,nofollow" },
	"/partner-dashboard/cases": { "robots": "noindex,nofollow" },
	"/partner-dashboard/submit-case": { "robots": "noindex,nofollow" },
	"/partner-login": {
		"robots": "noindex,nofollow",
		"title": "Partner Login | Humancare Connect"
	},
	"/payment-admin": { "robots": "noindex,nofollow" },
	"/payment-admin-login": {
		"robots": "noindex,nofollow",
		"title": "Payment Admin Login | Humancare Connect"
	},
	"/payment-admin/manual-invoices": { "robots": "noindex,nofollow" },
	"/payment-admin/payment-history": { "robots": "noindex,nofollow" },
	"/payment-admin/payment-links": { "robots": "noindex,nofollow" },
	"/pink-eye-children": {
		"title": "Pink Eye in Children Treatment Online | Pediatric Eye Care",
		"description": "Get expert online care for pink eye in children. Connect with a licensed pediatric provider for red, itchy, watery eyes, conjunctivitis symptoms.",
		"lastmod": "2026-08-24"
	},
	"/pneumonia-follow-up": {
		"title": "Pneumonia Follow-Up Online | Recovery & Respiratory Care",
		"description": "Get expert pneumonia follow-up care online. Connect with a licensed provider for recovery monitoring, lingering cough, fatigue, breathing concerns.",
		"lastmod": "2026-08-24"
	},
	"/postpartum-concerns": {
		"title": "Postpartum Care Online | Recovery & Postnatal Health Support",
		"description": "Get expert postpartum care online. Connect with a licensed provider for recovery after childbirth, breastfeeding support, mood changes, healing concerns.",
		"lastmod": "2026-08-24"
	},
	"/pregnancy-related-questions": {
		"title": "Pregnancy Questions Online",
		"description": "Get trusted answers to pregnancy-related questions online. Connect with a licensed provider for pregnancy symptoms, nutrition, medication safety, prenatal care.",
		"lastmod": "2026-08-24"
	},
	"/premature-ejaculation": {
		"title": "Premature Ejaculation Treatment Online",
		"description": "Get discreet online treatment for premature ejaculation. Connect with a licensed provider for early ejaculation, sexual performance concerns.",
		"lastmod": "2026-08-24"
	},
	"/primary-care-provider": {
		"title": "Primary Care Doctor Online (PCP) | Same Day Virtual Care",
		"description": "Connect with a licensed Primary Care Doctor online for preventive care, sick visits, prescription refills, chronic condition management, lab orders.",
		"lastmod": "2026-08-19"
	},
	"/privacy-policy": {
		"title": "Privacy Policy | Humancare Connect",
		"description": "Read how Humancare Connect collects, uses, stores and protects your personal and health information when you use our telemedicine services and website.",
		"lastmod": "2026-09-26",
		"global": true,
		"schema": ["WebPage"]
	},
	"/profile": { "robots": "noindex,nofollow" },
	"/provider-terms-of-service": {
		"title": "Provider Terms of Service | Humancare Connect",
		"description": "Review the terms for licensed healthcare providers who deliver telemedicine consultations through Humancare Connect, including conduct and compliance duties.",
		"lastmod": "2026-10-01",
		"global": true,
		"schema": ["WebPage"]
	},
	"/refund-cancellation-policy": {
		"title": "Refund and Cancellation Policy | Humancare Connect",
		"description": "Review the Humancare Connect refund and cancellation policy for telemedicine appointments, including when you can cancel, reschedule or request a refund.",
		"lastmod": "2026-08-17",
		"global": true,
		"schema": ["WebPage"]
	},
	"/return-to-work-clearance": {
		"title": "Return-to-Work Clearance Online | Medical Fitness Evaluation",
		"description": "Get a return-to-work clearance online. Connect with a licensed provider for medical evaluation, recovery assessment and clearance paperwork when appropriate.",
		"lastmod": "2026-08-24"
	},
	"/rheumatoid-arthritis": {
		"title": "Rheumatoid Arthritis Treatment Online",
		"description": "Connect with a licensed provider online for rheumatoid arthritis treatment, joint pain relief, inflammation management, medication support, and ongoing care.",
		"lastmod": "2026-08-24"
	},
	"/ringworm": {
		"title": "Ringworm Treatment Online",
		"description": "Get fast online treatment for ringworm. Connect with a licensed provider about itchy, red, circular rashes, with antifungal treatment and skincare guidance.",
		"lastmod": "2026-08-24"
	},
	"/seasonal-allergies": {
		"title": "Seasonal Allergy Treatment Online",
		"description": "Get online treatment for seasonal allergies. Connect with a licensed provider about sneezing, congestion, itchy eyes and sinus pressure, with allergy relief.",
		"lastmod": "2026-08-24"
	},
	"/service-consultant": { "robots": "noindex,nofollow" },
	"/service-sexual-health": {
		"title": "Sexual Health Services Online | Confidential Virtual Care",
		"description": "Access confidential sexual health services online. Connect with licensed providers for sexual wellness support, preventive care and treatment guidance.",
		"lastmod": "2026-09-28"
	},
	"/services-prices": { "robots": "noindex,nofollow" },
	"/sexual-health": {
		"title": "Online Sexual Health Care | Confidential Doctor Consultation",
		"description": "Access confidential online sexual health care with trusted healthcare professionals. Get virtual consultations for STI concerns, sexual wellness, contraception.",
		"lastmod": "2026-10-01"
	},
	"/sexual-health/sexual-health-and-wellness": {
		"title": "Sexual Health Specialists",
		"description": "Connect with experienced sexual health specialists for STI consultations, HIV prevention, herpes, chlamydia, gonorrhea, partner exposure concerns.",
		"lastmod": "2026-10-02"
	},
	"/sexual-health/sexual-health-and-wellness/chlamydia": {
		"title": "Chlamydia Care | Confidential STI Guidance & Treatment",
		"description": "Chlamydia can cause burning urination, unusual discharge or pelvic discomfort, and some people have no symptoms. Get private guidance and care online.",
		"lastmod": "2026-08-24"
	},
	"/sexual-health/sexual-health-and-wellness/gonorrhea": {
		"title": "Gonorrhea Treatment Online | Confidential STI Care",
		"description": "Get confidential gonorrhea treatment online from licensed providers. Receive STI evaluation, sexual health guidance, treatment recommendations.",
		"lastmod": "2026-08-24"
	},
	"/sexual-health/sexual-health-and-wellness/herpes": {
		"title": "Herpes Treatment Online | Confidential HSV Care",
		"description": "Get confidential herpes treatment online for oral or genital HSV symptoms. Connect with a licensed provider for outbreak management, treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/sexual-health/sexual-health-and-wellness/hiv-prevention-guidance": {
		"title": "HIV Prevention & PrEP Online",
		"description": "Get confidential HIV prevention and PrEP guidance online. Connect with a licensed provider for HIV risk assessment, sexual health support, PrEP information.",
		"lastmod": "2026-08-24"
	},
	"/sexual-health/sexual-health-and-wellness/partner-exposure-concerns": {
		"title": "Partner Exposure Concerns | Online STI Exposure Consultation",
		"description": "Get confidential care for partner exposure concerns. Connect with a licensed provider online for STI exposure assessment, testing guidance, prevention options.",
		"lastmod": "2026-08-24"
	},
	"/sexual-health/sexual-health-and-wellness/safe-sex-counseling": {
		"title": "Safe Sex Counseling Online",
		"description": "Talk to a licensed provider online about safe sex, contraception, STI prevention, sexual wellness, and healthy relationships in a confidential consultation.",
		"lastmod": "2026-08-24"
	},
	"/sexual-health/sexual-health-and-wellness/sti-consultation": {
		"title": "STI Consultation Online | Confidential Sexual Health Care",
		"description": "Get confidential online STI consultation for symptoms, testing guidance, treatment options, prescriptions, and expert sexual health support.",
		"lastmod": "2026-08-24"
	},
	"/shingles": {
		"title": "Shingles Treatment Online",
		"description": "Get fast online treatment for shingles. Connect with a licensed provider for painful rashes, blisters, nerve pain, antiviral treatment, and symptom relief.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care": {
		"title": "Online Skin & Hair Care | Virtual Dermatology Consultation",
		"description": "Access online skin and hair care with trusted healthcare professionals. Get virtual dermatology consultations for acne, hair loss, scalp concerns.",
		"lastmod": "2026-10-01"
	},
	"/skin-and-hair-care/dermatology": {
		"title": "Dermatology Specialists | Skin, Hair & Nail Care Online",
		"description": "Connect with experienced dermatology specialists for acne, eczema, psoriasis, rosacea, hair loss, fungal skin infections, hives, nail problems.",
		"lastmod": "2026-10-02"
	},
	"/skin-and-hair-care/dermatology/acne": {
		"title": "Online Acne Treatment | Virtual Dermatology & Acne Care",
		"description": "Get online acne treatment for pimples, blackheads, whiteheads and skin irritation. Connect with a licensed provider for personalized acne and skincare guidance.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/cold-sores": {
		"title": "Cold Sores & HSV-1 | Care for Painful Lip Blisters",
		"description": "Tingling, burning or painful blisters around the lips may signal a cold sore. Get symptom evaluation, treatment guidance and prescription support if needed.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/eczema": {
		"title": "Eczema Treatment Online | Telemedicine Skin Care",
		"description": "Get expert eczema treatment online through secure telemedicine. Connect with a licensed provider for personalized skin care and flare-up guidance from home.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/fungal-skin-infection": {
		"title": "Fungal Skin Infection Treatment Online",
		"description": "Get expert treatment for fungal skin infections online. Connect with a licensed provider for itchy rashes, redness, peeling skin and prescriptions.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/hair-loss": {
		"title": "Hair Loss Treatment Online | Expert Hair & Scalp Care",
		"description": "Concerned about hair loss? Connect with a licensed provider online for hair thinning, excessive shedding, scalp evaluations, personalized treatment plans.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/hives": {
		"title": "Hives Treatment Online | Fast Allergy & Skin Rash Care",
		"description": "Get expert treatment for hives online. Connect with a licensed provider about itchy skin welts and allergic reactions, with evaluation and prescription support.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/mole-skin-checks": {
		"title": "Mole & Skin Check Online | Skin Lesion & Mole Evaluation",
		"description": "Get expert online mole and skin checks. Consult a licensed provider about new or changing moles, skin spots and discoloration, with skin health guidance.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/nail-problems": {
		"title": "Nail Problems Treatment Online | Virtual Dermatology Care",
		"description": "Concerned about discolored, brittle, thick or painful nails? Get nail problems evaluated online and receive treatment guidance from a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/psoriasis": {
		"title": "Psoriasis Treatment Online",
		"description": "Get online care for psoriasis from a licensed provider. Receive expert treatment for itchy, scaly skin, flare-ups and redness, with skincare guidance.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/rosacea": {
		"title": "Rosacea Treatment Online | Care for Facial Redness",
		"description": "Get expert online treatment for rosacea. Connect with a licensed provider for facial redness, flushing, skin irritation, and personalized skincare solutions.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/skin-rash": {
		"title": "Skin Rash Treatment Online",
		"description": "Get online treatment for skin rashes. Connect with a licensed provider for itchy skin, redness, bumps, allergic reactions, and personalized skincare guidance.",
		"lastmod": "2026-08-24"
	},
	"/skin-and-hair-care/dermatology/warts": {
		"title": "Warts Treatment Online | Skin Evaluation & Care",
		"description": "Get convenient wart treatment online with expert skin evaluation. Connect with a licensed provider for treatment options and prescriptions if needed.",
		"lastmod": "2026-08-24"
	},
	"/sore-throat-children": {
		"title": "Sore Throat in Children Treatment Online",
		"description": "Get online care for your child's sore throat. Consult a licensed provider for throat pain, fever, swallowing difficulty, cough, and personalized treatment.",
		"lastmod": "2026-08-24"
	},
	"/specialist-referral": {
		"title": "Specialist Referral Online",
		"description": "Get an online specialist referral for ongoing symptoms, chronic conditions, advanced evaluations, and expert care coordination from licensed providers.",
		"lastmod": "2026-08-24"
	},
	"/specialties": {
		"title": "Online Specialist Doctor Consultation | Expert Virtual Care",
		"description": "Connect with an online specialist doctor at Humancare Connect. Get expert medical advice, treatment support and second opinions through virtual consultations.",
		"lastmod": "2026-10-03"
	},
	"/stomach-pain-children": {
		"title": "Stomach Pain in Children Treatment Online",
		"description": "Get online care for your child's stomach pain. Consult a licensed provider for abdominal pain, cramps, nausea, constipation, diarrhea, and digestive concerns.",
		"lastmod": "2026-08-24"
	},
	"/strep-throat": {
		"title": "Strep Throat Treatment Online | Virtual Doctor Consultation",
		"description": "Get online treatment for strep throat. Consult a licensed provider for severe throat pain, fever, swollen glands, difficulty swallowing, and prescription care.",
		"lastmod": "2026-08-24"
	},
	"/superadmin-dashboard": { "robots": "noindex,nofollow" },
	"/support-center": {
		"title": "Telemedicine & Online Doctor Support | Humancare Connect",
		"description": "Find answers about online doctor appointments, telemedicine services, virtual healthcare, prescriptions, privacy, security, billing, and patient support.",
		"lastmod": "2026-08-08"
	},
	"/swollen-feet-ankles": {
		"title": "Swollen Feet & Ankles Treatment Online",
		"description": "Get online care for swollen feet or ankles. Consult a licensed provider for swelling, fluid retention, discomfort, and personalized treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/telehealth-for-hypertension": {
		"title": "Telehealth for Hypertension: Treat High Blood Pressure",
		"description": "Learn how telehealth can help manage high blood pressure, review readings, discuss medications, get refills, and receive ongoing hypertension care online.",
		"lastmod": "2026-09-24"
	},
	"/telehealth-informed-consent": {
		"title": "Telehealth Informed Consent | Humancare Connect",
		"description": "Read the telehealth informed consent explaining the benefits, risks and limits of receiving care by video or phone through Humancare Connect.",
		"lastmod": "2026-07-30",
		"global": true,
		"schema": ["WebPage"]
	},
	"/telemedicine-cost-usa": {
		"title": "Telemedicine Cost USA | Virtual Doctor Visit Prices",
		"description": "How much does telemedicine cost in the USA? Compare typical visit prices, insurance coverage and out-of-pocket options before you book an online consultation.",
		"lastmod": "2026-08-11"
	},
	"/telemedicine-services": {
		"title": "Telemedicine Services | Virtual Healthcare Solutions",
		"description": "Explore telemedicine services such as urgent care, chronic care, mental health, prescription refills and specialist advice, all delivered online and on demand.",
		"lastmod": "2026-07-19"
	},
	"/telemedicine-vs-in-person-doctor-visits": {
		"title": "Telemedicine vs In-Person Doctor Visits | Comparison Guide",
		"description": "Compare telemedicine and in-person doctor visits on cost, convenience, quality of care and which health concerns are best handled online or in the clinic.",
		"lastmod": "2026-08-11"
	},
	"/terms-of-service": {
		"title": "Terms of Service | Humancare Connect",
		"description": "Review the terms that govern your use of the Humancare Connect website and telemedicine services, including account responsibilities, payments and limitations.",
		"lastmod": "2026-07-22",
		"global": true,
		"schema": ["WebPage"]
	},
	"/top-telemedicine-platforms-providers": {
		"title": "Top Telemedicine Platforms & Providers",
		"description": "Discover the top telemedicine platforms and providers, what sets them apart, and the features to compare when choosing an online doctor service.",
		"lastmod": "2026-09-02"
	},
	"/travel-and-global-care": {
		"title": "Online Travel & Global Healthcare",
		"description": "Access online travel and global healthcare with trusted professionals. Get virtual doctor consultations, travel health advice and international medical support.",
		"lastmod": "2026-10-01"
	},
	"/travel-and-global-care/global-cross-border-care": {
		"title": "Global Cross-Border Care | International Telemedicine",
		"description": "Access global healthcare support through international telemedicine services, cross-border consultations, medication refill assistance, referral coordination.",
		"lastmod": "2026-10-02"
	},
	"/travel-and-global-care/global-cross-border-care/cross-border-consultation": {
		"title": "Cross-Border Consultation Online",
		"description": "Access expert cross-border consultation online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/travel-and-global-care/global-cross-border-care/international-medical-assistance": {
		"title": "International Medical Assistance",
		"description": "Get international medical assistance online while traveling abroad. Connect with a licensed provider for illness, prescriptions, travel health concerns.",
		"lastmod": "2026-08-24"
	},
	"/travel-and-global-care/global-cross-border-care/medication-refill-while-traveling": {
		"title": "Medication Refill While Traveling",
		"description": "Need a medication refill while traveling? Connect with a licensed provider online for prescription renewal, treatment continuity and travel medication support.",
		"lastmod": "2026-08-24"
	},
	"/travel-and-global-care/global-cross-border-care/referral-coordination-overseas": {
		"title": "International Medical Referral Coordination",
		"description": "Get expert assistance with international medical referrals, overseas specialist coordination, treatment planning, and cross-border healthcare support.",
		"lastmod": "2026-08-24"
	},
	"/travel-and-global-care/travel-medicine": {
		"title": "Travel Medicine Specialists",
		"description": "Connect with travel medicine specialists for pre-travel vaccinations, travel-related illness prevention, traveler's diarrhea, altitude sickness.",
		"lastmod": "2026-10-02"
	},
	"/travel-and-global-care/travel-medicine/altitude-sickness": {
		"title": "Altitude Sickness Treatment Online",
		"description": "Get online care for altitude sickness, including headaches, dizziness, nausea and shortness of breath. Connect with a licensed provider for treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/travel-and-global-care/travel-medicine/food-poisoning-while-traveling": {
		"title": "Travel Food Poisoning Treatment | Online Doctor Abroad",
		"description": "Get expert care for food poisoning while traveling. Connect with a licensed provider online for treatment, hydration guidance and recovery support.",
		"lastmod": "2026-08-24"
	},
	"/travel-and-global-care/travel-medicine/malaria-prevention": {
		"title": "Malaria Prevention Online",
		"description": "Traveling to a malaria-risk area? Consult a licensed provider online for malaria prevention, travel vaccinations, antimalarial medication guidance.",
		"lastmod": "2026-08-24"
	},
	"/travel-and-global-care/travel-medicine/post-travel-symptoms": {
		"title": "Post-Travel Symptoms Treatment Online",
		"description": "Get expert care for post-travel symptoms online. Connect with a licensed provider for fever, diarrhea, nausea, fatigue, rash, respiratory symptoms.",
		"lastmod": "2026-08-24"
	},
	"/travel-and-global-care/travel-medicine/pre-travel-vaccinations": {
		"title": "Pre-Travel Vaccination Online | Travel Vaccine Consultation",
		"description": "Get expert pre-travel vaccination guidance online. Connect with a licensed provider for travel vaccines, destination-specific immunization advice.",
		"lastmod": "2026-08-24"
	},
	"/travel-and-global-care/travel-medicine/travel-related-fever": {
		"title": "Travel-Related Fever Treatment Online",
		"description": "Get online care for travel-related fever. Consult a licensed provider for fever, chills, fatigue, body aches, and illness during or after travel.",
		"lastmod": "2026-08-24"
	},
	"/travel-and-global-care/travel-medicine/travelers-diarrhea": {
		"title": "Traveler's Diarrhea Treatment Online",
		"description": "Get online care for traveler's diarrhea. Consult a licensed provider for diarrhea, stomach cramps, nausea, dehydration, and digestive symptoms during travel.",
		"lastmod": "2026-08-24"
	},
	"/travel-medical-certification": {
		"title": "Travel Medical Certificate Online",
		"description": "Get online support for travel medical certificates, fitness-to-travel clearance, prescription documentation, and other travel health requirements.",
		"lastmod": "2026-08-24"
	},
	"/upper-respiratory-infection": {
		"title": "Upper Respiratory Infection Treatment Online | Virtual Care",
		"description": "Get online care for an upper respiratory infection. Consult a licensed provider for cough, congestion, sore throat, fever, and personalized treatment.",
		"lastmod": "2026-08-24"
	},
	"/urinary-symptoms-in-men": {
		"title": "Urinary Symptoms in Men | Online Men's Urinary Care",
		"description": "Get online care for male urinary symptoms, including frequent urination, weak urine flow, burning, urgency, and prostate-related concerns, from home.",
		"lastmod": "2026-08-24"
	},
	"/mens-health/urology/urinary-tract-infection": {
		"title": "UTI Treatment Online | Virtual Urinary Tract Infection Care",
		"description": "Get online UTI care for burning urination, frequent urges, pelvic discomfort, and other urinary symptoms. Consult a licensed provider for treatment.",
		"lastmod": "2026-08-24"
	},
	"/user/appointments": { "robots": "noindex,nofollow" },
	"/user/change-password": { "robots": "noindex,nofollow" },
	"/user/dashboard": { "robots": "noindex,nofollow" },
	"/user/favourite-doctors": { "robots": "noindex,nofollow" },
	"/user/lab-appointments": { "robots": "noindex,nofollow" },
	"/user/medical-questions": { "robots": "noindex,nofollow" },
	"/user/my-records": { "robots": "noindex,nofollow" },
	"/user/payment-history": { "robots": "noindex,nofollow" },
	"/user/profile-settings": { "robots": "noindex,nofollow" },
	"/user/raise-ticket": { "robots": "noindex,nofollow" },
	"/vomiting": {
		"title": "Vomiting Treatment Online | Nausea & Digestive Care",
		"description": "Get fast care for vomiting symptoms, nausea, dehydration, and stomach discomfort. Connect with an online provider for treatment guidance and recovery support.",
		"lastmod": "2026-08-24"
	},
	"/vomiting-diarrhea-children": {
		"title": "Vomiting and Diarrhea in Children | Pediatric Care Online",
		"description": "Get trusted pediatric care for vomiting and diarrhea in children. Connect with an online provider for symptom evaluation, hydration guidance.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition": {
		"title": "Online Weight & Nutrition Care",
		"description": "Access online weight and nutrition care with trusted healthcare professionals. Get virtual consultations for weight management, healthy eating.",
		"lastmod": "2026-10-01"
	},
	"/weight-and-nutrition/lifestyle-medicine": {
		"title": "Lifestyle Medicine Specialists",
		"description": "Connect with lifestyle medicine specialists for diet and exercise planning, healthy habit coaching, sleep improvement, preventive wellness care.",
		"lastmod": "2026-10-02"
	},
	"/weight-and-nutrition/lifestyle-medicine/diet-and-exercise-planning": {
		"title": "Diet & Exercise Planning Online | Telemedicine Wellness Care",
		"description": "Get personalized diet and exercise planning online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition/lifestyle-medicine/healthy-habit-coaching": {
		"title": "Healthy Habit Coaching Online",
		"description": "Build healthier routines with expert healthy habit coaching online. Connect with a licensed provider for wellness coaching, nutrition, exercise, sleep.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition/lifestyle-medicine/sleep-hygiene": {
		"title": "Sleep Hygiene Support Online",
		"description": "Improve your sleep with online sleep hygiene support. Get expert guidance for healthy sleep habits, insomnia, poor sleep quality, and lasting wellness.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition/nutrition-and-dietetics": {
		"title": "Nutrition & Dietetics Specialists",
		"description": "Connect with nutrition and dietetics specialists for diabetic diets, cholesterol management, sports nutrition, pregnancy nutrition, food intolerance planning.",
		"lastmod": "2026-10-02"
	},
	"/weight-and-nutrition/nutrition-and-dietetics/cholesterol-lowering-diet": {
		"title": "Cholesterol-Lowering Diet | Heart-Healthy Nutrition Guidance",
		"description": "Make smarter food choices to support healthy cholesterol and heart health. Get personalized nutrition planning and cholesterol management support online.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition/nutrition-and-dietetics/diabetic-diet": {
		"title": "Diabetic Diet Consultation Online",
		"description": "Get personalized diabetic diet guidance online with trusted telemedicine services. Book an online doctor appointment, connect with a licensed provider.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition/nutrition-and-dietetics/food-intolerance-planning": {
		"title": "Food Intolerance Planning Online",
		"description": "Identify food sensitivities with expert food intolerance planning online. Connect with a licensed provider for dietary guidance, nutrition advice.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition/nutrition-and-dietetics/pregnancy-nutrition": {
		"title": "Pregnancy Nutrition Online",
		"description": "Get expert pregnancy nutrition guidance online. Connect with a licensed provider for prenatal nutrition, healthy eating and personalized dietary planning.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition/nutrition-and-dietetics/sports-nutrition": {
		"title": "Sports Nutrition Consultation Online",
		"description": "Get personalized online sports nutrition guidance to improve performance, recovery, endurance, muscle health, and achieve your fitness goals.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition/weight-management": {
		"title": "Weight Management Specialists",
		"description": "Connect with weight management specialists for obesity care, weight loss planning, binge eating support, GLP-1 eligibility assessments, nutrition guidance.",
		"lastmod": "2026-10-02"
	},
	"/weight-and-nutrition/weight-management/binge-eating": {
		"title": "Binge Eating Support Online",
		"description": "Struggling with loss of control, emotional eating or guilt around food? Get personalized binge eating support and emotional wellness guidance online.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition/weight-management/obesity": {
		"title": "Obesity Treatment Online | Weight Management Support",
		"description": "Get expert obesity treatment online. Connect with a licensed provider for weight management, lifestyle guidance, GLP-1 eligibility assessment and care.",
		"lastmod": "2026-08-24"
	},
	"/weight-and-nutrition/weight-management/weight-loss-planning": {
		"title": "Weight-Loss Planning Online | Personalized Weight Management",
		"description": "Get personalized weight-loss planning with an online provider. Access nutrition guidance, lifestyle planning and weight management support and recommendations.",
		"lastmod": "2026-08-24"
	},
	"/weight-loss-programs": {
		"title": "Weight Loss Programs Online | Personalized Weight Management",
		"description": "Explore personalized weight loss programs through secure telemedicine services. Connect with licensed healthcare providers and achieve your health goals.",
		"lastmod": "2026-09-28"
	},
	"/what-is-telemedicine": {
		"title": "What Is Telemedicine? | Virtual Healthcare Explained",
		"description": "What is telemedicine? Learn how virtual doctor visits work, what they can treat, the benefits and limits, and how to start an online consultation.",
		"lastmod": "2026-07-19"
	},
	"/wheezing": {
		"title": "Wheezing Treatment Online | Breathing & Respiratory Care",
		"description": "Get fast care for wheezing, chest tightness, coughing and shortness of breath. Connect with an online provider for breathing care and treatment guidance.",
		"lastmod": "2026-08-24"
	},
	"/women-health": {
		"title": "Online Women's Health Care | Virtual Doctor Consultation",
		"description": "Access online women's health care with trusted healthcare professionals. Get virtual consultations for menstrual health, hormonal concerns, pregnancy guidance.",
		"lastmod": "2026-10-01"
	},
	"/women-health/lactation-consulting": {
		"title": "Lactation Consulting Specialists",
		"description": "Connect with lactation consultants for breastfeeding support, latch problems, low milk supply concerns, nipple pain management, weaning guidance.",
		"lastmod": "2026-10-02"
	},
	"/women-health/lactation-consulting/latch-problems": {
		"title": "Breastfeeding Latch Problems | Online Lactation Consultant",
		"description": "Get expert help for breastfeeding latch problems online. Connect with a lactation consultant for latch assessments, feeding support, nipple pain relief.",
		"lastmod": "2026-08-24"
	},
	"/women-health/lactation-consulting/low-milk-supply": {
		"title": "Low Milk Supply Support Online",
		"description": "Worried about low milk supply? Connect with an online lactation consultant for breastfeeding support, milk production guidance, feeding assessments.",
		"lastmod": "2026-08-24"
	},
	"/women-health/lactation-consulting/nipple-pain": {
		"title": "Nipple Pain Treatment Online",
		"description": "Get expert care for nipple pain during breastfeeding. Connect with a licensed provider online for lactation support, sore nipples, latch guidance.",
		"lastmod": "2026-08-24"
	},
	"/women-health/lactation-consulting/weaning-guidance": {
		"title": "Weaning Guidance Online | Baby Feeding & Nutrition Support",
		"description": "Get personalized weaning guidance for moving your baby from breastfeeding or bottle feeding. Connect with an online provider for feeding and nutrition support.",
		"lastmod": "2026-08-24"
	},
	"/women-health/menopause-care": {
		"title": "Menopause Care Specialists",
		"description": "Connect with menopause care specialists for menopause symptom management, hot flashes, hormone replacement therapy guidance, hormonal health support.",
		"lastmod": "2026-10-05"
	},
	"/women-health/menopause-care/hot-flashes": {
		"title": "Hot Flashes Treatment Online | Menopause & Hormone Support",
		"description": "Get expert care for hot flashes online. Connect with a licensed provider for menopause symptoms, hormone health evaluations, personalized treatment.",
		"lastmod": "2026-08-24"
	},
	"/women-health/menopause-care/hrt-guidance": {
		"title": "HRT Guidance Online | Hormone Replacement Therapy Support",
		"description": "Get expert HRT guidance online. Connect with a licensed provider to discuss hormone replacement therapy, menopause symptoms, treatment options.",
		"lastmod": "2026-08-24"
	},
	"/women-health/menopause-care/menopause-symptoms": {
		"title": "Menopause Symptoms Treatment Online",
		"description": "Find relief from menopause symptoms with expert online care. Consult a licensed provider for hot flashes, night sweats, mood changes, sleep issues.",
		"lastmod": "2026-08-24"
	},
	"/women-health/obstetrics-and-gynaecology": {
		"title": "OB-GYN Specialists | Women's Health & Pregnancy Care",
		"description": "Connect with OB-GYN specialists for PCOS, fertility concerns, birth control consultations, pregnancy care, menstrual health, vaginal infections, pelvic pain.",
		"lastmod": "2026-10-02"
	},
	"/women-health/obstetrics-and-gynaecology/bacterial-vaginosis": {
		"title": "Bacterial Vaginosis Care Online | Private BV Symptom Support",
		"description": "Unusual vaginal discharge, odor, itching or irritation? Get discreet bacterial vaginosis care with symptom evaluation, treatment guidance and prescriptions.",
		"lastmod": "2026-08-24"
	},
	"/women-health/obstetrics-and-gynaecology/birth-control-consultation": {
		"title": "Birth Control Consultation Online",
		"description": "Explore birth control options, manage side effects and get prescription support with a confidential online consultation and personalized contraceptive guidance.",
		"lastmod": "2026-08-24"
	},
	"/women-health/obstetrics-and-gynaecology/fertility-concerns": {
		"title": "Fertility Consultation Online",
		"description": "Get personalized fertility guidance online from licensed providers. Discuss fertility concerns, family planning and reproductive health via telemedicine.",
		"lastmod": "2026-08-24"
	},
	"/women-health/obstetrics-and-gynaecology/irregular-periods": {
		"title": "Irregular Periods Treatment",
		"description": "Missed, delayed or irregular periods? Consult a licensed provider online about cycle concerns and hormone imbalance, with personalized women's health care.",
		"lastmod": "2026-08-24"
	},
	"/women-health/obstetrics-and-gynaecology/menstrual-cramps": {
		"title": "Menstrual Cramps Treatment Online",
		"description": "Get expert care for menstrual cramps online. Consult a licensed provider about period pain, lower abdominal cramps, back pain and bloating for treatment.",
		"lastmod": "2026-08-24"
	},
	"/women-health/obstetrics-and-gynaecology/pcos": {
		"title": "PCOS Treatment Online | Hormonal Health & Women's Care",
		"description": "Connect with a licensed provider online for PCOS care. Get expert support for irregular periods, hormonal imbalance, fertility concerns, acne.",
		"lastmod": "2026-08-24"
	},
	"/women-health/obstetrics-and-gynaecology/pelvic-pain": {
		"title": "Pelvic Pain Treatment Online",
		"description": "Get expert care for pelvic pain online. Connect with a licensed provider for lower abdominal pain, pelvic discomfort, urinary or reproductive concerns.",
		"lastmod": "2026-08-24"
	},
	"/women-health/obstetrics-and-gynaecology/prenatal-consultation": {
		"title": "Online Prenatal Consultation",
		"description": "Meet with a licensed prenatal care provider online for pregnancy check-ins, symptom assessment, nutrition advice, medication safety, prenatal planning.",
		"lastmod": "2026-08-24"
	},
	"/women-health/obstetrics-and-gynaecology/vaginal-yeast-infection": {
		"title": "Vaginal Yeast Infection Treatment Online | Symptom Care",
		"description": "Get fast, discreet care for vaginal yeast infection symptoms. Connect with an online provider for symptom evaluation, treatment guidance and prescriptions.",
		"lastmod": "2026-08-24"
	},
	"/women-health/women-mental-health": {
		"title": "Women's Mental Health Specialists",
		"description": "Connect with women's mental health specialists for PMDD, perinatal anxiety, postpartum depression, hormonal mood changes, emotional wellness support.",
		"lastmod": "2026-10-02"
	},
	"/women-health/women-mental-health/perinatal-anxiety": {
		"title": "Perinatal Anxiety Treatment Online",
		"description": "Get compassionate support for perinatal anxiety online. Connect with a licensed provider for pregnancy and postpartum anxiety, emotional wellness.",
		"lastmod": "2026-08-24"
	},
	"/women-health/women-mental-health/pmdd": {
		"title": "PMDD Treatment Online | Premenstrual Dysphoric Disorder Care",
		"description": "Get expert online care for PMDD. Connect with a licensed provider for severe premenstrual symptoms, mood changes, anxiety, depression, hormone-related concerns.",
		"lastmod": "2026-08-24"
	},
	"/women-health/women-mental-health/postnatal-depression": {
		"title": "Postnatal Depression Treatment Online",
		"description": "Get compassionate support for postnatal depression online. Connect with a licensed provider for postpartum depression, anxiety, mood changes.",
		"lastmod": "2026-08-24"
	},
	"/doctors-note-sick-notes": {
		"title": "Doctor's Note & Sick Notes | Humancare Connect",
		"description": "Get doctor's notes and sick notes online through Humancare Connect. Consult a licensed provider and receive medical documentation when clinically appropriate.",
		"lastmod": "2026-11-15"
	}
};
function normalizePath(pathname = "/") {
	let p = String(pathname).split("?")[0].split("#")[0].toLowerCase();
	if (p.length > 1) p = p.replace(/\/+$/, "");
	return p || "/";
}
function isNoindexPath(path) {
	if (NOINDEX_EXACT.includes(path)) return true;
	if (NOINDEX_PREFIXES.some((x) => path === x || path.startsWith(x + "/"))) return true;
	return /noindex/i.test(SEO_ROUTES[path]?.robots || "");
}
function getRouteSeo(pathname) {
	const path = normalizePath(pathname);
	const entry = SEO_ROUTES[path];
	const noindex = isNoindexPath(path);
	return {
		path,
		entry,
		noindex,
		canonical: noindex ? null : SITE_ORIGIN + (entry?.canonical || path)
	};
}
function isIndexable(path) {
	return !isNoindexPath(path) && Boolean(SEO_ROUTES[path]);
}
//#endregion
export { SEO_ROUTES as a, getRouteSeo as c, isNoindexPath as d, normalizePath as f, ORGANIZATION_ORIGIN as i, hreflangLinks as l, IS_IN_SITE as n, SITE_NAME as o, OG_LOCALE as r, SITE_ORIGIN as s, DEFAULT_OG_IMAGE as t, isIndexable as u };
