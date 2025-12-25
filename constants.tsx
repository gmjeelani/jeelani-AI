
import { VoiceModel, VoicePreset } from './types';

export const VOICE_PRESETS: VoicePreset[] = [
  {
    id: 'p1',
    name: 'سلمان (Suleman)',
    description: 'Professional Male News Anchor',
    gender: 'male',
    style: 'Formal & Authoritative',
    baseVoice: VoiceModel.FENRIR,
    promptPrefix: 'Speak in a professional, authoritative Urdu male news anchor voice with a pure accent: '
  },
  {
    id: 'p2',
    name: 'زارا (Zara)',
    description: 'Soft Female Storyteller',
    gender: 'female',
    style: 'Gentle & Warm',
    baseVoice: VoiceModel.KORE,
    promptPrefix: 'Speak in a soft, gentle, and warm Urdu female storytelling voice with a pure accent: '
  },
  {
    id: 'p3',
    name: 'ہانیہ (Hania)',
    description: 'Cute Little Girl',
    gender: 'female',
    style: 'Sweet & Playful',
    baseVoice: VoiceModel.KORE,
    promptPrefix: 'Speak in a very cute, sweet, and playful Urdu little girl voice. Accent should be pure and innocent, like a 5-year-old child: '
  },
  {
    id: 'p4',
    name: 'زیان (Zayaan)',
    description: 'Curious Little Boy',
    gender: 'male',
    style: 'Energetic & Innocent',
    baseVoice: VoiceModel.PUCK,
    promptPrefix: 'Speak in a cute, curious, and energetic Urdu little boy voice. Accent should be pure and cheerful, like a 6-year-old child: '
  },
  {
    id: 'p5',
    name: 'فاطمہ (Fatima)',
    description: 'Confident Female Professional',
    gender: 'female',
    style: 'Sharp & Intelligent',
    baseVoice: VoiceModel.ZEPHYR,
    promptPrefix: 'Speak in a confident, professional, and intelligent Urdu female voice with a pure accent: '
  },
  {
    id: 'p6',
    name: 'بلال (Bilal)',
    description: 'Deep Resonant Male',
    gender: 'male',
    style: 'Serious & Resonant',
    baseVoice: VoiceModel.CHARON,
    promptPrefix: 'Speak in a deep, resonant, and serious Urdu male voice with a pure accent: '
  },
  {
    id: 'p7',
    name: 'عریشہ (Areesha)',
    description: 'Youthful Teen Girl',
    gender: 'female',
    style: 'Bright & Natural',
    baseVoice: VoiceModel.ZEPHYR,
    promptPrefix: 'Speak in a youthful, bright, and natural Urdu teenage girl voice with a pure and clear accent: '
  },
  {
    id: 'p8',
    name: 'عائشہ (Ayesha)',
    description: 'Calm Meditation Guide',
    gender: 'female',
    style: 'Soothing & Slow',
    baseVoice: VoiceModel.ZEPHYR,
    promptPrefix: 'Speak in a very calm, soothing, and slow Urdu female meditation guide voice with a pure accent: '
  },
  {
    id: 'p9',
    name: 'دانیال (Danyal)',
    description: 'Emotional Actor',
    gender: 'male',
    style: 'Expressive & Poetic',
    baseVoice: VoiceModel.CHARON,
    promptPrefix: 'Speak in an expressive, emotional, and poetic Urdu male voice with a pure literary accent: '
  },
  {
    id: 'p10',
    name: 'حمزہ (Hamza)',
    description: 'Educational Narrator',
    gender: 'male',
    style: 'Clear & Instructional',
    baseVoice: VoiceModel.FENRIR,
    promptPrefix: 'Speak in a clear, instructional, and patient Urdu male voice suitable for teaching with a pure accent: '
  }
];

export const URDU_SAMPLES = [
  {
    label: "بچے (Kids)",
    text: "امی جان! دیکھیں میں نے کتنا پیارا کھلونا بنایا ہے۔ کیا ہم آج پارک میں کھیلنے جائیں گے؟ مجھے آئس کریم بھی کھانی ہے!"
  },
  {
    label: "خبریں (News)",
    text: "اسلام آباد: محکمہ موسمیات کے مطابق آئندہ چوبیس گھنٹوں کے دوران ملک کے بیشتر حصوں میں موسم خشک اور گرم رہنے کا امکان ہے۔"
  },
  {
    label: "ادب (Poetry)",
    text: "ستاروں سے آگے جہاں اور بھی ہیں، ابھی عشق کے امتحاں اور بھی ہیں۔"
  },
  {
    label: "مکالمہ (Chat)",
    text: "السلام علیکم! کیا حال ہے آپ کا؟ امید ہے کہ آپ خیریت سے ہوں گے اور آج کا دن آپ کے لیے بہت اچھا گزرے گا۔"
  },
  {
    label: "تعلیمی (Education)",
    text: "سائنس کی ترقی نے انسان کی زندگی کو بہت آسان بنا دیا ہے، لیکن اس کے ساتھ ساتھ ہمیں ماحول کا خیال رکھنا بھی ضروری ہے۔"
  }
];
