import OpenAI from "openai";

export default async function handler(req, res) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });

  const { imageBase64 } = req.body;

  if (!imageBase64) {
    return res.status(400).json({ error: "Image is required" });
  }

  // Konfigurasi Client sesuai referensi kamu
  const openai = new OpenAI({
    apiKey: process.env.SUMOPOD_API_KEY, // Set ini di Vercel Environment Variables
    baseURL: "https://ai.sumopod.com/v1",
  });

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a data extraction assistant. Your output must be a valid JSON array of objects only. Do not include markdown formatting like ```json.",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Extract the data from this image into a tabular JSON format. Identify headers automatically. If numbers contain currency symbols, remove them and keep as numbers. Return ONLY a raw JSON array.",
            },
            {
              type: "image_url",
              image_url: {
                url: imageBase64, // Format: "data:image/jpeg;base64,..."
              },
            },
          ],
        },
      ],
      max_tokens: 2000,
      temperature: 0.1, // Rendah agar data akurat/konsisten
    });

    // Membersihkan output jika AI tidak sengaja memberi markdown
    let rawContent = response.choices[0].message.content;
    rawContent = rawContent
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const jsonData = JSON.parse(rawContent);

    return res.status(200).json(jsonData);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to process image with AI" });
  }
}
