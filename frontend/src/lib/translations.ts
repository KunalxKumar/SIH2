export interface TranslationDict {
  nav_overview: string;
  nav_weathergpt: string;
  nav_risk_map: string;
  nav_alerts: string;
  header_tag: string;
  telemetry_active: string;
  role_public: string;
  role_farmer: string;
  role_sdrf: string;
  select_district: string;
  weather_syncing: string;
  feels_like: string;
  rain: string;
  dry: string;
  wind_speed: string;
  humidity: string;
  pressure: string;
  wind_dir: string;
  agri_title: string;
  sdrf_title: string;
  public_title: string;
  engine_prob: string;
  live_advisory: string;
  imd_live: string;
  quick_actions: string;
  ask_weathergpt: string;
  ask_sub: string;
  spatial_map: string;
  spatial_sub: string;
  surge_title: string;
  surge_sub: string;
  voice_onboard: string;
  voice_sub: string;
  chat_placeholder: string;
  chat_listening: string;
  chat_listening_hint: string;
  alerts_title: string;
  alerts_sub: string;
  live_bulletin: string;
  radio_mesh: string;
}

export const TRANSLATIONS: Record<string, TranslationDict> = {
  en: {
    nav_overview: 'Overview',
    nav_weathergpt: 'WeatherGPT',
    nav_risk_map: 'Risk Map',
    nav_alerts: 'Alerts',
    header_tag: 'HIMALAYAN OPS',
    telemetry_active: 'Telemetry: Active',
    role_public: 'Public',
    role_farmer: 'Farmer',
    role_sdrf: 'SDRF / Authority',
    select_district: 'Select District',
    weather_syncing: 'Synchronizing telemetry...',
    feels_like: 'Feels like',
    rain: 'Rain',
    dry: 'Dry Atmosphere',
    wind_speed: 'Wind Speed',
    humidity: 'Humidity',
    pressure: 'Pressure',
    wind_dir: 'Wind Dir',
    agri_title: 'Agricultural & Terrace Farming Advisory',
    sdrf_title: 'Disaster Management (SDRF) Incident SOP',
    public_title: 'Public Safety & Mountain Travel Guidance',
    engine_prob: 'Engine Probability',
    live_advisory: 'Contextual Advisory',
    imd_live: 'IMD Live Warning',
    quick_actions: 'ACTION SHORTCUTS',
    ask_weathergpt: 'Ask WeatherGPT',
    ask_sub: 'Live Agent Intelligence',
    spatial_map: '3D Spatial Map',
    spatial_sub: '13 District Polygons',
    surge_title: 'Monsoon Surge',
    surge_sub: 'Simulate Red Alert',
    voice_onboard: 'Voice Onboard',
    voice_sub: 'Select Language',
    chat_placeholder: 'Ask anything (e.g., "Is Badrinath route safe?", "देहरादून का मौसम")...',
    chat_listening: 'Listening to your voice...',
    chat_listening_hint: 'Speak now — microphone active',
    alerts_title: 'Emergency Bulletins & Live IMD Alerts',
    alerts_sub: 'Real-time feeds from IMD Dehradun & Uttarakhand SDMA.',
    live_bulletin: 'LIVE IMD BULLETIN',
    radio_mesh: 'All India Radio & Offline Ops',
  },
  hi: {
    nav_overview: 'अवलोकन',
    nav_weathergpt: 'मौसमGPT',
    nav_risk_map: 'आपदा मानचित्र',
    nav_alerts: 'चेतावनी',
    header_tag: 'हिमालयी संचालन',
    telemetry_active: 'मौसम डेटा: सक्रिय',
    role_public: 'नागरिक / यात्री',
    role_farmer: 'किसान',
    role_sdrf: 'एसडीआरएफ / प्रशासन',
    select_district: 'जिला चुनें',
    weather_syncing: 'मौसम डेटा लोड हो रहा है...',
    feels_like: 'महसूस हो रहा है',
    rain: 'वर्षा',
    dry: 'शुष्क मौसम',
    wind_speed: 'हवा की गति',
    humidity: 'आर्द्रता (नमी)',
    pressure: 'वायुदाब',
    wind_dir: 'हवा की दिशा',
    agri_title: 'कृषि एवं सीढ़ीदार खेती परामर्श',
    sdrf_title: 'आपदा प्रबंधन (SDRF) राहत प्रोटोकॉल',
    public_title: 'जनसुरक्षा एवं पर्वतीय यात्रा परामर्श',
    engine_prob: 'जोखिम संभावना',
    live_advisory: 'ताजा परामर्श',
    imd_live: 'मौसम विभाग (IMD) अलर्ट',
    quick_actions: 'त्वरित कार्य',
    ask_weathergpt: 'WeatherGPT से पूछें',
    ask_sub: 'लाइव एआई सहायता',
    spatial_map: '3D जोखिम नक्शा',
    spatial_sub: '13 जिलों के क्षेत्र',
    surge_title: 'आपदा सिमुलेशन',
    surge_sub: 'रेड अलर्ट प्रभाव देखें',
    voice_onboard: 'ध्वनि पहचान (माइक)',
    voice_sub: 'भाषा चुनें',
    chat_placeholder: 'कुछ भी पूछें (जैसे: "क्या बद्रीनाथ मार्ग सुरक्षित है?", "नैनीताल में मौसम")...',
    chat_listening: 'आपकी आवाज सुन रहे हैं...',
    chat_listening_hint: 'अब बोलें — माइक्रोफोन चालू है',
    alerts_title: 'आपातकालीन बुलेटिन और लाइव IMD अलर्ट',
    alerts_sub: 'भारत मौसम विज्ञान विभाग (IMD) एवं राज्य आपदा प्रबंधन प्राधिकरण का सीधा डेटा।',
    live_bulletin: 'लाइव मौसम बुलेटिन',
    radio_mesh: 'आकाशवाणी एवं ऑफलाइन रेडियो',
  },
  mr: {
    nav_overview: 'आढावा',
    nav_weathergpt: 'वेदरGPT',
    nav_risk_map: 'धोका नकाशा',
    nav_alerts: 'सूचना',
    header_tag: 'हिमालयीन नियंत्रण',
    telemetry_active: 'हवामान डेटा: सक्रिय',
    role_public: 'नागरिक',
    role_farmer: 'शेतकरी',
    role_sdrf: 'आपत्ती निवारण दल',
    select_district: 'जिल्हा निवडा',
    weather_syncing: 'डेटा लोड होत आहे...',
    feels_like: 'जाणवणारे तापमान',
    rain: 'पाऊस',
    dry: 'कोरडे वातावरण',
    wind_speed: 'वाऱ्याचा वेग',
    humidity: 'आर्द्रता',
    pressure: 'हवेचा दाब',
    wind_dir: 'वाऱ्याची दिशा',
    agri_title: 'कृषी आणि डोंगराळ शेती सल्ला',
    sdrf_title: 'आपत्ती व्यवस्थापन (SDRF) कृती योजना',
    public_title: 'सार्वजनिक सुरक्षा आणि प्रवास सल्ला',
    engine_prob: 'धोका शक्यता',
    live_advisory: 'सद्य सल्ला',
    imd_live: 'हवामान विभाग (IMD) इशारा',
    quick_actions: 'जलद कृती',
    ask_weathergpt: 'WeatherGPT ला विचारा',
    ask_sub: 'लाइव्ह सल्लागार',
    spatial_map: '3D नकाशा',
    spatial_sub: '13 जिल्हे',
    surge_title: 'रेड अलर्ट सिम्युलेशन',
    surge_sub: 'पूर चाचणी',
    voice_onboard: 'आवाज इनपुट (माइक)',
    voice_sub: 'भाषा निवडा',
    chat_placeholder: 'काहीही विचारा (उदा. "बद्रीनाथचा रस्ता सुरक्षित आहे का?")...',
    chat_listening: 'ऐकत आहे...',
    chat_listening_hint: 'आता बोला — माइक सुरू आहे',
    alerts_title: 'आपत्कालीन सूचना आणि IMD इशारे',
    alerts_sub: 'थेट हवामान अंदाज आणि इशारे.',
    live_bulletin: 'थेट बुलेटिन',
    radio_mesh: 'आकाशवाणी आणि वायरलेस संपर्क',
  },
  bn: {
    nav_overview: 'সারসংক্ষেপ',
    nav_weathergpt: 'ওয়েদারজিপিটি',
    nav_risk_map: 'ঝুঁকি মানচিত্র',
    nav_alerts: 'সতর্কতা',
    header_tag: 'হিমালয় অপারেশন',
    telemetry_active: 'আবহাওয়া লাইভ: সক্রিয়',
    role_public: 'নাগরিক',
    role_farmer: 'কৃষক',
    role_sdrf: 'দুর্যোগ ব্যবস্থাপনা',
    select_district: 'জেলা নির্বাচন করুন',
    weather_syncing: 'ডেটা লোড হচ্ছে...',
    feels_like: 'অনুভূত হচ্ছে',
    rain: 'বৃষ্টি',
    dry: 'শুষ্ক আবহাওয়া',
    wind_speed: 'বাতাসের গতি',
    humidity: 'আর্দ্রতা',
    pressure: 'বায়ুচাপ',
    wind_dir: 'বাতাসের দিক',
    agri_title: 'কৃষি ও পাহাড়ি চাষের পরামর্শ',
    sdrf_title: 'দুর্যোগ ব্যবস্থাপনা প্রোটোকল',
    public_title: 'জননিরাপত্তা ও ভ্রমণ নির্দেশিকা',
    engine_prob: 'ঝুঁকির সম্ভাবনা',
    live_advisory: 'বর্তমান পরামর্শ',
    imd_live: 'আইএমডি লাইভ সতর্কতা',
    quick_actions: 'দ্রুত অ্যাকশন',
    ask_weathergpt: 'WeatherGPT কে জিজ্ঞাসা করুন',
    ask_sub: 'লাইভ এআই নির্দেশিকা',
    spatial_map: 'ত্রিমাত্রিক মানচিত্র',
    spatial_sub: '১৩টি জেলা',
    surge_title: 'রেড অ্যালার্ট সিমুলেশন',
    surge_sub: 'বন্যার প্রভাব পরীক্ষা',
    voice_onboard: 'ভয়েস অনবোর্ড',
    voice_sub: 'ভাষা নির্বাচন করুন',
    chat_placeholder: 'যেকোনো কিছু জিজ্ঞাসা করুন...',
    chat_listening: 'শুনছি...',
    chat_listening_hint: 'এখন বলুন — মাইক চালু আছে',
    alerts_title: 'জরুরী বুলেটিন ও আবহাওয়া সতর্কতা',
    alerts_sub: 'আইএমডি ও উত্তরাখণ্ড এসডিএমএ লাইভ ফিড।',
    live_bulletin: 'লাইভ বুলেটিন',
    radio_mesh: 'অল ইন্ডিয়া রেডিও ও ব্যাকআপ সংযোগ',
  },
};

export function getTranslation(lang: string): TranslationDict {
  return TRANSLATIONS[lang] || TRANSLATIONS['hi'] || TRANSLATIONS['en'];
}
