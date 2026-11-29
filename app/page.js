'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
)

export default function Home() {
  const [perintah, setPerintah] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingData, setLoadingData] = useState(true)
  const [narasi, setNarasi] = useState('Selamat datang, Tuan Presiden. Negara kita masih sangat sederhana. Mulailah membangun!')
  
  const [stats, setStats] = useState({ populasi: 0, uang: 0, kebahagiaan: 0 })

  useEffect(() => {
    async function fetchData() {
      try {
        const { data, error } = await supabase.from('game_state').select('*').eq('id', 1).single()
        
        if (data) {
          setStats({ populasi: data.populasi, uang: data.uang, kebahagiaan: data.kebahagiaan })
        } else {
          // KALAU DATABASE KOSONG, OTOMATIS BUAT BARU!
          const defaultStats = { id: 1, populasi: 1000, uang: 5000, kebahagiaan: 50 }
          await supabase.from('game_state').insert([defaultStats])
          setStats(defaultStats)
        }
      } catch (err) {
        setNarasi(`Gagal konek Database: ${err.message}`)
      }
      setLoadingData(false)
    }
    fetchData()
  }, [])

  const kirim = async () => {
    if (!perintah) return
    setLoading(true)
    
    try {
      const res = await fetch('/api/game-master', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perintahPemain: perintah, konteksGame: stats })
      })
      
      const hasil = await res.json()
      
      if (hasil.error) {
        setNarasi(`Error AI: ${hasil.error}`)
      } else {
        setNarasi(hasil.narasi)
        
        const newStats = {
          populasi: stats.populasi + (hasil.dampak?.populasi || 0),
          uang: stats.uang + (hasil.dampak?.uang || 0),
          kebahagiaan: Math.min(100, Math.max(0, stats.kebahagiaan + (hasil.dampak?.kebahagiaan || 0)))
        }
        
        setStats(newStats)
        
        // Simpan ke database
        const { error } = await supabase.from('game_state').update(newStats).eq('id', 1)
        if (error) setNarasi(`Gagal simpan ke DB: ${error.message}`)
      }
    } catch (e) {
      setNarasi(`Gagal terhubung: ${e.message}`)
    }
    
    setPerintah('')
    setLoading(false)
  }

  if (loadingData) return <p style={{textAlign: 'center', marginTop: '50px'}}>Memuat Negara...</p>

  return (
    <main style={{ padding: 20, maxWidth: 600, margin: 'auto', backgroundColor: '#f9f9f9', minHeight: '100vh' }}>
      <h1 style={{ textAlign: 'center', color: '#333' }}>🏛️ Negara Simulator</h1>
      
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <div style={{ flex: 1, padding: '15px', backgroundColor: '#e3f2fd', borderRadius: '8px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px' }}>👥</div>
          <strong>{stats.populasi}</strong>
          <div style={{ fontSize: '12px', color: '#666' }}>Populasi</div>
        </div>
        <div style={{ flex: 1, padding: '15px', backgroundColor: '#e8f5e9', borderRadius: '8px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px' }}>💰</div>
          <strong>{stats.uang}</strong>
          <div style={{ fontSize: '12px', color: '#666' }}>Kas Negara</div>
        </div>
        <div style={{ flex: 1, padding: '15px', backgroundColor: '#fff3e0', borderRadius: '8px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px' }}>😊</div>
          <strong>{stats.kebahagiaan}%</strong>
          <div style={{ fontSize: '12px', color: '#666' }}>Kebahagiaan</div>
        </div>
      </div>

      <div style={{ backgroundColor: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '20px', minHeight: '100px', lineHeight: '1.5' }}>
        <em style={{ color: '#555' }}>{narasi}</em>
      </div>

      <p style={{ fontWeight: 'bold' }}>Berikan Perintah:</p>
      <textarea
        value={perintah}
        onChange={(e) => setPerintah(e.target.value)}
        placeholder="Contoh: Bangun sekolah"
        style={{ width: '100%', height: '80px', padding: '10px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #ccc' }}
      />
      
      <button onClick={kirim} disabled={loading || !perintah} style={{ width: '100%', padding: '15px', marginTop: '10px', backgroundColor: loading ? '#ccc' : '#0070f3', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold' }}>
        {loading ? '⏳ Memproses...' : '🚀 Kirim Perintah'}
      </button>
    </main>
  )
}
