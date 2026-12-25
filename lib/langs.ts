/** jugnu: the local word for firefly. more: "one more!". voice: only where Bulbul speaks. chat: only where Sarvam 105B is fluent. */
export type Language = { code: string; name: string; en: string; jugnu: string; more: string; voice?: string; cast?: { judge: string; other: string; you?: string }; chat?: boolean; rtl?: boolean };
export const LANGS: Language[] = [
  { code: "hi-IN", name: "हिन्दी", en: "Hindi", jugnu: "जुगनू", more: "एक और!", voice: "shubh_enhi_ads", cast: { judge: "mahesh_hi_documentary", other: "ashok_hi_character", you: "kavya_hi_conversational" }, chat: true },
  { code: "en-IN", name: "English", en: "English", jugnu: "Jugnu", more: "Ek aur!", voice: "shubh_enhi_ads", cast: { judge: "rustom_en_suspense", other: "deven_en_conversation", you: "ishita_en_social" }, chat: true },
  { code: "bn-IN", name: "বাংলা", en: "Bengali", jugnu: "জোনাকি", more: "আর একটা!", voice: "arnab_bn_conversation", cast: { judge: "bimal_bn_suspense", other: "roopa_bn_conversational" }, chat: true },
  { code: "ta-IN", name: "தமிழ்", en: "Tamil", jugnu: "மின்மினி", more: "இன்னும் ஒன்று!", voice: "aravind_ta_ads", cast: { judge: "senthil_ta_documentary", other: "ilango_ta_customer", you: "nila_ta_customer" }, chat: true },
  { code: "te-IN", name: "తెలుగు", en: "Telugu", jugnu: "మిణుగురు", more: "ఇంకొకటి!", voice: "tarun_te_narration", cast: { judge: "venkat_te_narration", other: "srinath_te_customer", you: "sravani_te_companion" }, chat: true },
  { code: "mr-IN", name: "मराठी", en: "Marathi", jugnu: "काजवा", more: "आणखी एक!", voice: "nilesh_mr_conversation", cast: { judge: "soham_mr_narration", other: "mukul_mr_stories", you: "ishita_mr_conversational" }, chat: true },
  { code: "gu-IN", name: "ગુજરાતી", en: "Gujarati", jugnu: "આગિયો", more: "એક વધુ!", voice: "bhavik_gu_conversation", cast: { judge: "pooja_gu_customer", other: "pooja_gu_conversational" }, chat: true },
  { code: "kn-IN", name: "ಕನ್ನಡ", en: "Kannada", jugnu: "ಮಿಂಚುಹುಳು", more: "ಇನ್ನೊಂದು!", voice: "chetan_kn_conversation", cast: { judge: "prajwal_kn_narration", other: "darshan_kn_customer", you: "sahana_kn_customer" }, chat: true },
  { code: "ml-IN", name: "മലയാളം", en: "Malayalam", jugnu: "മിന്നാമിനുങ്ങ്", more: "ഒന്നു കൂടി!", voice: "midhun_ml_companion", cast: { judge: "sreejith_ml_customer", other: "nimisha_ml_companion", you: "anagha_ml_companion" }, chat: true },
  { code: "pa-IN", name: "ਪੰਜਾਬੀ", en: "Punjabi", jugnu: "ਜੁਗਨੂੰ", more: "ਇੱਕ ਹੋਰ!", voice: "anand_pa_conversation", cast: { judge: "harpreet_pa_narration", other: "jaspal_pa_banking" }, chat: true },
  { code: "od-IN", name: "ଓଡ଼ିଆ", en: "Odia", jugnu: "ଜୁଳୁଜୁଳିଆ", more: "ଆଉ ଗୋଟିଏ!", voice: "niranjan_or_companion", cast: { judge: "prasanta_or_documentary", other: "debasish_or_narration", you: "rashmita_or_companion" }, chat: true },
  { code: "as-IN", name: "অসমীয়া", en: "Assamese", jugnu: "জোনাকী", more: "আৰু এটা!" },
  { code: "ur-IN", name: "اردو", en: "Urdu", jugnu: "جگنو", more: "ایک اور!", rtl: true },
  { code: "ne-IN", name: "नेपाली", en: "Nepali", jugnu: "जुनकिरी", more: "अझै एक!" },
  { code: "mai-IN", name: "मैथिली", en: "Maithili", jugnu: "भगजोगनी", more: "एकटा आओर!" },
  { code: "kok-IN", name: "कोंकणी", en: "Konkani", jugnu: "काजुलो", more: "आनीक एक!" },
  { code: "doi-IN", name: "डोगरी", en: "Dogri", jugnu: "जुगनूं", more: "इक होर!" },
  { code: "sa-IN", name: "संस्कृतम्", en: "Sanskrit", jugnu: "खद्योतः", more: "पुनरेकम्!" },
  { code: "sd-IN", name: "सिन्धी", en: "Sindhi", jugnu: "टांडाणो", more: "हिकु ॿियो!" },
  { code: "ks-IN", name: "کٲشُر", en: "Kashmiri", jugnu: "جُگنوٗ", more: "بیٛاکھ اکھ!", rtl: true },
  { code: "brx-IN", name: "बर'", en: "Bodo", jugnu: "जुगनु", more: "आरो मोनसे!" },
  { code: "sat-IN", name: "ᱥᱟᱱᱛᱟᱲᱤ", en: "Santali", jugnu: "ᱡᱩᱜᱽᱱᱩ", more: "ᱟᱨᱦᱚᱸ ᱢᱤᱫᱴᱟᱝ!" },
  { code: "mni-IN", name: "ꯃꯤꯇꯩꯂꯣꯟ", en: "Manipuri", jugnu: "ꯖꯨꯒꯅꯨ", more: "ꯑꯃꯨꯛ ꯑꯃꯥ!" },
];
const BY = new Map(LANGS.map(l => [l.code, l]));
export const lang = (code: string | null | undefined): Language => BY.get(code ?? "") ?? BY.get("en-IN")!;

const COUNT: Record<string, string> = {
  "hi-IN": "एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस",
  "en-IN": "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty",
  "bn-IN": "এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চৌদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ কুড়ি",
  "ta-IN": "ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பத்து பதினொன்று பன்னிரண்டு பதிமூன்று பதினான்கு பதினைந்து பதினாறு பதினேழு பதினெட்டு பத்தொன்பது இருபது",
  "te-IN": "ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది పదకొండు పన్నెండు పదమూడు పద్నాలుగు పదిహేను పదహారు పదిహేడు పద్దెనిమిది పంతొమ్మిది ఇరవై",
  "mr-IN": "एक दोन तीन चार पाच सहा सात आठ नऊ दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस वीस",
  "gu-IN": "એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ દસ અગિયાર બાર તેર ચૌદ પંદર સોળ સત્તર અઢાર ઓગણીસ વીસ",
  "kn-IN": "ಒಂದು ಎರಡು ಮೂರು ನಾಲ್ಕು ಐದು ಆರು ಏಳು ಎಂಟು ಒಂಬತ್ತು ಹತ್ತು ಹನ್ನೊಂದು ಹನ್ನೆರಡು ಹದಿಮೂರು ಹದಿನಾಲ್ಕು ಹದಿನೈದು ಹದಿನಾರು ಹದಿನೇಳು ಹದಿನೆಂಟು ಹತ್ತೊಂಬತ್ತು ಇಪ್ಪತ್ತು",
  "ml-IN": "ഒന്ന് രണ്ട് മൂന്ന് നാല് അഞ്ച് ആറ് ഏഴ് എട്ട് ഒമ്പത് പത്ത് പതിനൊന്ന് പന്ത്രണ്ട് പതിമൂന്ന് പതിനാല് പതിനഞ്ച് പതിനാറ് പതിനേഴ് പതിനെട്ട് പത്തൊമ്പത് ഇരുപത്",
  "pa-IN": "ਇੱਕ ਦੋ ਤਿੰਨ ਚਾਰ ਪੰਜ ਛੇ ਸੱਤ ਅੱਠ ਨੌਂ ਦਸ ਗਿਆਰਾਂ ਬਾਰਾਂ ਤੇਰਾਂ ਚੌਦਾਂ ਪੰਦਰਾਂ ਸੋਲਾਂ ਸਤਾਰਾਂ ਅਠਾਰਾਂ ਉੱਨੀ ਵੀਹ",
  "od-IN": "ଏକ ଦୁଇ ତିନି ଚାରି ପାଞ୍ଚ ଛଅ ସାତ ଆଠ ନଅ ଦଶ ଏଗାର ବାର ତେର ଚଉଦ ପନ୍ଦର ଷୋହଳ ସତର ଅଠର ଉଣେଇଶ କୋଡ଼ିଏ",
};
/** Thirty, forty, fifty and sixty, for a plank. */
const TENS: Record<string, string> = {
  "hi-IN": "तीस चालीस पचास साठ", "en-IN": "thirty forty fifty sixty", "bn-IN": "ত্রিশ চল্লিশ পঞ্চাশ ষাট", "ta-IN": "முப்பது நாற்பது ஐம்பது அறுபது", "te-IN": "ముప్పై నలభై యాభై అరవై", "mr-IN": "तीस चाळीस पन्नास साठ",
  "gu-IN": "ત્રીસ ચાલીસ પચાસ સાઠ", "kn-IN": "ಮೂವತ್ತು ನಲವತ್ತು ಐವತ್ತು ಅರವತ್ತು", "ml-IN": "മുപ്പത് നാൽപ്പത് അമ്പത് അറുപത്", "pa-IN": "ਤੀਹ ਚਾਲੀ ਪੰਜਾਹ ਸੱਠ", "od-IN": "ତିରିଶ ଚାଳିଶ ପଚାଶ ଷାଠିଏ",
};
export const numberWord = (code: string, n: number): string => (n > 20 ? (n % 10 ? "" : (TENS[code] ?? "").split(" ")[n / 10 - 3]) : (COUNT[code] ?? "").split(" ")[n - 1]) ?? "";
