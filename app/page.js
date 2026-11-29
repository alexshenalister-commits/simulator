'use client'
import { useState } from 'react'

export default function Home() {
  const [perintah, setPerintah] = useState('')
  const [hasil, setHasil] = useState(null)
  const [loading, setLoading] = useState(false)

  const kirim = async () => {
    setLoading(true)
    setHasil(null)
    try {
      const res = await fetch('/api/game-master', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          perintahPemain: perintah,
          konteksGame: { populasi: 1000, uang: 5000, kebahagiaan: 50 }
        })
      })
      setHasil(await res.json())
    } catch (e) {
      setHasil({ error: e.message })
    }
    setLoading(false)
  }

  return (
    <main style={{ padding: 20, maxWidth: 600, margin: 'auto' }}>
      <h1>🏛️ Negara Simulator</h1>
      <p>Perintah sebagai Pemimpin:</p>
      <textarea
        value={perintah}
        onChange={(e) => setPerintah(e.target.value)}
        placeholder="Contoh: Bangun rumah sakit"
        style={{ width: '100%', height: 80, padding: 8, boxSizing: 'border-box' }}
      />
      <br /><br />
      <button onClick={kirim} disabled={loading || !perintah} style={{ padding: '10px 20px' }}>
        {loading ? 'Memproses...' : 'Kirim Perintah'}
      </button>
      {hasil && (
        <pre style={{ marginTop: 20, background: '#f0f0f0', padding: 12, whiteSpace: 'pre-wrap' }}>
          {JSON.stringify(hasil, null, 2)}
        </pre>
      )}
    </main>
  )
}
