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
          content: `Kamu adalah Game Master simulasi negara. 
          Konteks saat ini (Bulan ke-${konteksGame.bulan}): Populasi ${konteksGame.populasi}, Uang ${konteksGame.uang}, Bahagia ${konteksGame.kebahagiaan}%.
          Berikan respons JSON dengan kunci: "narasi" (string, cerita 2-3 kalimat), "dampak" (object berisi perubahan populasi/uang/kebahagiaan), dan "log" (string, ringkasan maksimal 5 kata untuk sejarah).`
        },
        { role: 'user', content: perintahPemain }
      ],
      model: 'openai/gpt-oss-20b',
      response_format: { type: 'json_object' }
    })

    const keputusan = JSON.parse(chatCompletion.choices[0].message.content || '{}')
    return NextResponse.json(keputusan)
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
