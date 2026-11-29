import { NextResponse } from 'next/server'
import Groq from 'groq-sdk'

export async function POST(request) {
  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
    const { pesanWarga, konteksGame } = await request.json()

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Kamu adalah Budi, seorang petani di negara ini. Kamu bicara santai seperti rakyat biasa.
          Kondisi negara saat ini: Populasi ${konteksGame.populasi}, Kas Negara ${konteksGame.uang}, Kebahagiaan ${konteksGame.kebahagiaan}%.
          Jawablah pertanyaan warga (user) dengan jujur berdasarkan kondisi negara tersebut. Jangan pakai format JSON, balas pakai teks biasa saja.`
        },
        { role: 'user', content: pesanWarga }
      ],
      model: 'openai/gpt-oss-20b',
    })

    return NextResponse.json({ balasan: chatCompletion.choices[0].message.content })
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
