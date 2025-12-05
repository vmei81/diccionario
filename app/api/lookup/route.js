import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req) {
  try {
    const body = await req.json();
    const { action, text, nativeLang, targetLang, words } = body;

    // --- ACCIÓN 1: BUSCAR PALABRA (Diccionario) ---
    if (action === 'lookup') {
      const [completion, imageResponse, audioResponse] = await Promise.all([
        // 1. Definición y Ejemplos (GPT-4o)
        openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "system",
              content: `You are a witty, fun language tutor. 
              Define the term in ${nativeLang}.
              Provide 2 example sentences in ${targetLang} with ${nativeLang} translations.
              Provide a "usage_note": A casual, slang-aware, friend-to-friend explanation of nuance/tone/synonyms. NO filler.
              Output JSON format: { "definition": "", "examples": [{"target": "", "native": ""}], "usage_note": "" }`
            },
            { role: "user", content: `Explain "${text}" (from ${targetLang}) to a ${nativeLang} speaker.` }
          ],
          response_format: { type: "json_object" }
        }),

        // 2. Imagen (DALL-E 3)
        openai.images.generate({
          model: "dall-e-3",
          prompt: `A bright, pop-art style minimalist illustration representing the concept of "${text}". Colorful, flat design. No text in the image.`,
          n: 1,
          size: "1024x1024",
        }),

        // 3. Audio (TTS-1)
        openai.audio.speech.create({
          model: "tts-1",
          voice: "shimmer",
          input: text,
        })
      ]);

      const textData = JSON.parse(completion.choices[0].message.content);
      const imageUrl = imageResponse.data[0].url;
      const buffer = Buffer.from(await audioResponse.arrayBuffer());
      const audioBase64 = buffer.toString("base64");

      return Response.json({ ...textData, imageUrl, audioBase64 });
    }

    // --- ACCIÓN 2: GENERAR HISTORIA (Notebook) ---
    if (action === 'story') {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `Create a short, funny, slightly absurd story (max 100 words) that uses ALL of the provided words. 
            The story should be in ${targetLang} but provide a ${nativeLang} translation in parentheses after the key words.`
          },
          { role: "user", content: `Words to use: ${words.join(', ')}` }
        ],
      });

      return Response.json({ story: completion.choices[0].message.content });
    }

    return Response.json({ error: "Invalid action" }, { status: 400 });

  } catch (error) {
    console.error("AI Error:", error);
    return Response.json({ error: "Something went wrong processing your request." }, { status: 500 });
  }
}