import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { message, language = "English" } = await req.json();

    const prompt = `You are an expert ${language} grammar checker and conversation partner.
Analyze the user input: "${message}"

You must return a JSON object with EXACTLY these four keys:
1. "reply": A natural conversational response in ${language}.
2. "correctedSentence": The fully corrected version of the user's input in ${language}. If there are mistakes, fix them. If it is already correct, return the exact original message.
3. "hasGrammarError": boolean (true if you fixed errors, false if it was already correct).
4. "explanation": A brief explanation of the correction or an acknowledgement in ${language}.

CRITICAL: Output ONLY valid JSON. No markdown blocks, no backticks, no extra text outside the JSON.`;

    const ollamaResponse = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama3.2",
        prompt: prompt,
        stream: false,
      }),
    });

    if (!ollamaResponse.ok) {
      throw new Error("Failed to connect to local AI service (Ollama).");
    }

    const data = await ollamaResponse.json();
    let rawText = data.response ? data.response.trim() : "";

    let parsedResult;
    try {
      // Clean out any markdown blocks or extra text wrapper
      const cleaned = rawText
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();
      
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      
      if (firstBrace !== -1 && lastBrace !== -1) {
        parsedResult = JSON.parse(cleaned.substring(firstBrace, lastBrace + 1));
      } else {
        throw new Error("No JSON found");
      }
    } catch {
      // Fallback if the model outputs conversational text instead of JSON
      parsedResult = {
        reply: rawText || "That's interesting! Tell me more.",
        correctedSentence: message,
        hasGrammarError: false,
        explanation: "Your sentence looks good!",
      };
    }

    return NextResponse.json({
      reply: typeof parsedResult.reply === "string" ? parsedResult.reply : "Tell me more!",
      correctedSentence: typeof parsedResult.correctedSentence === "string" ? parsedResult.correctedSentence : message,
      hasGrammarError: Boolean(parsedResult.hasGrammarError),
      explanation: typeof parsedResult.explanation === "string" ? parsedResult.explanation : "No errors detected.",
    });

  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The AI service could not process your message." },
      { status: 500 }
    );
  }
}