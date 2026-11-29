import { NextResponse } from 'next/server'
import Groq from 'groq-sdk'

export async function POST(request) {
  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
    const { perintahPemain, konteksGame } = await request.json()

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Kamu adalah Game Master simulasi negara. Berikan respons JSON dengan kunci: "narasi" (string), "dampak" (object berisi perubahan populasi/uang/kebahagiaan). Konteks: ${JSON.stringify(konteksGame)}`
        },
        { role: 'user', content: perintahPemain }
      ],
      model: 'llama-3.1-8b-instant',
      response_format: { type: 'json_object' }
    })

    const keputusan = JSON.parse(chatCompletion.choices[0].message.content || '{}')
    return NextResponse.json(keputusan)
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
