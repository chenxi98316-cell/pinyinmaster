import { GoogleGenAI, Type } from "@google/genai";
import { WordItem } from "../types";

// Fallback data in case API fails or key is missing
const FALLBACK_WORDS: WordItem[] = [
  { hanzi: "我們", pinyin: "wǒ men", target: "women" },
  { hanzi: "你好", pinyin: "nǐ hǎo", target: "nihao" },
  { hanzi: "謝謝", pinyin: "xiè xie", target: "xiexie" },
  { hanzi: "再見", pinyin: "zài jiàn", target: "zaijian" },
  { hanzi: "朋友", pinyin: "péng you", target: "pengyou" },
  { hanzi: "高興", pinyin: "gāo xìng", target: "gaoxing" },
  { hanzi: "學習", pinyin: "xué xí", target: "xuexi" },
  { hanzi: "工作", pinyin: "gōng zuò", target: "gongzuo" },
  { hanzi: "生活", pinyin: "shēng huó", target: "shenghuo" },
  { hanzi: "快樂", pinyin: "kuài lè", target: "kuaile" }
];

export const generateWordsForLevel = async (level: number, count: number): Promise<WordItem[]> => {
  const apiKey = process.env.API_KEY;
  
  if (!apiKey) {
    console.warn("No API Key found, using fallback data.");
    return Promise.resolve(FALLBACK_WORDS.slice(0, count));
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    // Adjust difficulty in prompt based on level
    const difficultyMap = {
      1: "very easy, common 2-character words (HSK 1-2)",
      2: "medium difficulty, 2-3 character words or idioms (HSK 3-4)",
      3: "harder difficulty, 3-4 character idioms or phrases (HSK 5-6)"
    };

    const difficulty = difficultyMap[level as keyof typeof difficultyMap] || difficultyMap[1];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate a list of ${count} distinct Traditional Chinese (繁體中文) vocabulary words suitable for a Pinyin typing game. 
      Difficulty: ${difficulty}.
      Return the output as a JSON object with a list of items.
      Each item must have:
      - 'hanzi': the Traditional Chinese characters (繁體字).
      - 'pinyin': standard pinyin with tone marks for display.
      - 'target': the pinyin without tone marks and without spaces (lowercase only), which the user will type.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            words: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  hanzi: { type: Type.STRING },
                  pinyin: { type: Type.STRING, description: "With tones, e.g. wǒ men" },
                  target: { type: Type.STRING, description: "No tones, no spaces, lowercase, e.g. women" }
                },
                required: ["hanzi", "pinyin", "target"]
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response");
    
    const data = JSON.parse(text);
    if (!data.words || !Array.isArray(data.words)) {
      throw new Error("Invalid JSON structure");
    }

    return data.words;

  } catch (error) {
    console.error("Gemini API Error:", error);
    // Return shuffled fallback data to ensure playability
    return FALLBACK_WORDS.sort(() => 0.5 - Math.random()).slice(0, count);
  }
};