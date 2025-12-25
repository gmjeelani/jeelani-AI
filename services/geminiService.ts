
import { GoogleGenAI, Modality } from "@google/genai";
import { VoiceModel } from "../types";
import { decode, decodeAudioData } from "../utils/audioUtils";

export const generateUrduSpeech = async (
  text: string,
  voiceName: VoiceModel,
  promptPrefix: string
): Promise<AudioBuffer> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `${promptPrefix}${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    let base64Audio: string | undefined;

    // Iterate through candidates and parts to find the audio data
    if (response.candidates && response.candidates.length > 0) {
      const parts = response.candidates[0].content?.parts || [];
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          base64Audio = part.inlineData.data;
          break;
        }
      }
    }

    if (!base64Audio) {
      // Check if there was text output instead (could be an error or refusal)
      const textOutput = response.text;
      if (textOutput) {
        throw new Error(`The model returned text instead of audio: "${textOutput.substring(0, 100)}..."`);
      }
      
      // Check for safety ratings if blocked
      const safetyRatings = response.candidates?.[0]?.safetyRatings;
      if (safetyRatings?.some(r => r.probability !== 'NEGLIGIBLE')) {
        throw new Error("The request was flagged by safety filters. Please try different text.");
      }

      throw new Error("No audio data was received from the AI. This might be due to a temporary API issue.");
    }

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
      sampleRate: 24000
    });

    const decodedBytes = decode(base64Audio);
    const buffer = await decodeAudioData(decodedBytes, audioContext, 24000, 1);
    
    return buffer;
  } catch (error: any) {
    console.error("Gemini TTS Error:", error);
    throw error;
  }
};
