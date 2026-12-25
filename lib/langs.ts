/** Languages Gullu can answer in, with a native Bulbul v4 Flash voice for each. */
export const VOICES = {
  "hi-IN": "shubh_enhi_ads",
  "en-IN": "shubh_enhi_ads",
  "bn-IN": "arnab_bn_conversation",
  "gu-IN": "bhavik_gu_conversation",
  "kn-IN": "chetan_kn_conversation",
  "mr-IN": "nilesh_mr_conversation",
  "pa-IN": "anand_pa_conversation",
  "ta-IN": "aravind_ta_ads",
  "te-IN": "tarun_te_narration"
} as const;
export type VoiceLang = keyof typeof VOICES;

export const NAMES: Record<VoiceLang, string> = {
  "hi-IN": "Hindi, in Devanagari, with common English words allowed",
  "en-IN": "simple Indian English",
  "bn-IN": "Bengali",
  "gu-IN": "Gujarati",
  "kn-IN": "Kannada",
  "mr-IN": "Marathi",
  "pa-IN": "Punjabi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu"
};

/** Shown when someone mentions pain or illness. Fixed text, never generated live. */
export const REST_LINES: Record<VoiceLang, string> = {
  "hi-IN": "आज आराम करो, तुम्हारी streak safe है। सीने में दर्द या साँस लेने में दिक्कत हो तो तुरंत डॉक्टर को दिखाओ।",
  "en-IN": "Rest today, your streak is safe. If you have chest pain or trouble breathing, get medical help right away.",
  "bn-IN": "আজ বিশ্রাম নিন, আপনার স্ট্রিক নিরাপদ আছে। যদি আপনার বুকে ব্যথা বা শ্বাস নিতে কষ্ট হয়, তবে অবিলম্বে চিকিৎসকের সাহায্য নিন।",
  "gu-IN": "આજે આરામ કરો, તમારી સ્ટ્રીક સુરક્ષિત છે. જો તમને છાતીમાં દુખાવો અથવા શ્વાસ લેવામાં તકલીફ થાય, તો તરત જ તબીબી મદદ મેળવો.",
  "kn-IN": "ಇಂದು ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ, ನಿಮ್ಮ ಸ್ಟ್ರೀಕ್ ಸುರಕ್ಷಿತವಾಗಿದೆ. ನಿಮಗೆ ಎದೆ ನೋವು ಅಥವಾ ಉಸಿರಾಡಲು ತೊಂದರೆ ಇದ್ದರೆ, ತಕ್ಷಣ ವೈದ್ಯಕೀಯ ಸಹಾಯ ಪಡೆಯಿರಿ.",
  "mr-IN": "आज विश्रांती घ्या, तुमची स्ट्रीक सुरक्षित आहे. जर तुम्हाला छातीत दुखत असेल किंवा श्वास घ्यायला त्रास होत असेल, तर लगेच वैद्यकीय मदत घ्या.",
  "pa-IN": "ਅੱਜ ਆਰਾਮ ਕਰੋ, ਤੁਹਾਡੀ ਸਟ੍ਰੀਕ ਸੁਰੱਖਿਅਤ ਹੈ। ਜੇ ਤੁਹਾਨੂੰ ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਜਾਂ ਸਾਹ ਲੈਣ ਵਿੱਚ ਤਕਲੀਫ਼ ਹੈ, ਤਾਂ ਤੁਰੰਤ ਡਾਕਟਰੀ ਮਦਦ ਲਵੋ।",
  "ta-IN": "இன்று ஓய்வெடுங்கள், உங்கள் ஸ்டிரீக் பாதுகாப்பாக உள்ளது. உங்களுக்கு நெஞ்சு வலி அல்லது மூச்சு விடுவதில் சிரமம் இருந்தால், உடனடியாக மருத்துவ உதவி பெறுங்கள்.",
  "te-IN": "ఈరోజు విశ్రాంతి తీసుకోండి, మీ స్ట్రీక్ సురక్షితంగా ఉంది. మీకు ఛాతీ నొప్పి లేదా శ్వాస తీసుకోవడంలో ఇబ్బంది ఉంటే, వెంటనే వైద్య సహాయం పొందండి."
};

/** Answer in the language that was spoken, or the app's language when there is no voice for it. */
export const replyLang = (spoken: string | null | undefined, ui: "hi" | "en"): VoiceLang =>
  spoken && spoken in VOICES ? (spoken as VoiceLang) : `${ui}-IN`;
