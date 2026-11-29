'use client'
import { useState } from 'react'

export default function Home() {
  const [perintah, setPerintah] = useState('')
  const [loading, setLoading] = useState(false)
  const [narasi, setNarasi] = useState('Selamat datang, Tuan Presiden. Negara kita masih sangat sederhana. Mulailah membangun!')
  
  // Ini adalah "State Game" kita
  const [stats, setStats] = useState({
    populasi: 1000,
    uang: 5000,
    kebahagiaan: 50
  })

  const kirim = async () => {
    if (!perintah) return
    setLoading(true)
    
    try {
      const res = await fetch('/api/game-master', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          perintahPemain: perintah,
          konteksGame: stats // Kirim stats saat ini ke AI
        })
      })
      
      const hasil = await res.json()
      
      if (hasil.error) {
        setNarasi(`Error: ${hasil.error}`)
      } else {
        // 1. Tampilkan cerita dari AI
        setNarasi(hasil.narasi)
        
        // 2. Update angka statistik negara berdasarkan dampak dari AI
        setStats(prev => ({
          populasi: prev.populasi + (hasil.dampak?.populasi || 0),
          uang: prev.uang + (hasil.dampak?.uang || 0),
          kebahagiaan: Math.min(100, Math.max(0, prev.kebahagiaan + (hasil.dampak?.kebahagiaan || 0))) // Maksimal 100, minimal 0
        }))
      }
    } catch (e) {
      setNarasi(`Gagal terhubung ke AI: ${e.message}`)
    }
    
    setPerintah('') // Kosongkan input setelah dikirim
    setLoading(false)
  }

  return (
    <main style={{ padding: 20, maxWidth: 600, margin: 'auto', backgroundColor: '#f9f9f9', minHeight: '100vh' }}>
      <h1 style={{ textAlign: 'center', color: '#333' }}>🏛️ Negara Simulator</h1>
      
      {/* DASHBOARD STATISTIK */}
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

      {/* KOTAK CERITA / NARASI */}
      <div style={{ 
        backgroundColor: '#fff', 
        padding: '15px', 
        borderRadius: '8px', 
        border: '1px solid #ddd',
        marginBottom: '20px',
        minHeight: '100px',
        lineHeight: '1.5'
      }}>
        <em style={{ color: '#555' }}>{narasi}</em>
      </div>

      {/* INPUT PERINTAH */}
      <p style={{ fontWeight: 'bold' }}>Berikan Perintah:</p>
      <textarea
        value={perintah}
        onChange={(e) => setPerintah(e.target.value)}
        placeholder="Contoh: Bangun sekolah atau Naikkan pajak"
        style={{ width: '100%', height: '80px', padding: '10px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #ccc' }}
      />
      
      <button 
        onClick={kirim} 
        disabled={loading || !perintah} 
        style={{ 
          width: '100%', 
          padding: '15px', 
          marginTop: '10px',
          backgroundColor: loading ? '#ccc' : '#0070f3', 
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          fontSize: '16px',
          fontWeight: 'bold'
        }}
      >
        {loading ? '⏳ Memproses...' : '🚀 Kirim Perintah'}
      </button>
    </main>
  )
          }
