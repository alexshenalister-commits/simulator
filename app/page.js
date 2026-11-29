'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
)

export default function Home() {
  // State untuk Login
  const [role, setRole] = useState(null)
  
  // State untuk Game
  const [stats, setStats] = useState({ populasi: 0, uang: 0, kebahagiaan: 0 })
  const [loadingData, setLoadingData] = useState(true)
  const [narasi, setNarasi] = useState('Selamat datang di Negara Simulator.')

  // State untuk Pemimpin
  const [perintah, setPerintah] = useState('')
  const [loading, setLoading] = useState(false)

  // State untuk Warga (Chat AI)
  const [chatInput, setChatInput] = useState('')
  const [chatHistory, setChatHistory] = useState([{ sender: 'ai', text: 'Halo Tuan! Saya Budi, petani di sini. Ada yang bisa saya bantu?' }])
  const [loadingChat, setLoadingChat] = useState(false)

  // Ambil data game
  useEffect(() => {
    async function fetchData() {
      const { data } = await supabase.from('game_state').select('*').eq('id', 1).single()
      if (data) setStats({ populasi: data.populasi, uang: data.uang, kebahagiaan: data.kebahagiaan })
      setLoadingData(false)
    }
    fetchData()
    
    // Cek apakah sudah login sebelumnya
    const savedRole = localStorage.getItem('role')
    if (savedRole) setRole(savedRole)
  }, [])

  const handleLogin = (selectedRole) => {
    setRole(selectedRole)
    localStorage.setItem('role', selectedRole)
  }

  const handleLogout = () => {
    setRole(null)
    localStorage.removeItem('role')
  }

  // Fungsi Khusus Pemimpin
  const kirimPerintah = async () => {
    if (!perintah) return
    setLoading(true)
    try {
      const res = await fetch('/api/game-master', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perintahPemain: perintah, konteksGame: stats })
      })
      const hasil = await res.json()
      
      if (!hasil.error) {
        setNarasi(hasil.narasi)
        const newStats = {
          populasi: stats.populasi + (hasil.dampak?.populasi || 0),
          uang: stats.uang + (hasil.dampak?.uang || 0),
          kebahagiaan: Math.min(100, Math.max(0, stats.kebahagiaan + (hasil.dampak?.kebahagiaan || 0)))
        }
        setStats(newStats)
        await supabase.from('game_state').update(newStats).eq('id', 1)
      } else {
        setNarasi(`Error: ${hasil.error}`)
      }
    } catch (e) { setNarasi(`Gagal: ${e.message}`) }
    setPerintah('')
    setLoading(false)
  }

  // Fungsi Khusus Warga
  const kirimChat = async () => {
    if (!chatInput) return
    const pesanBaru = { sender: 'user', text: chatInput }
    setChatHistory(prev => [...prev, pesanBaru])
    setChatInput('')
    setLoadingChat(true)

    try {
      const res = await fetch('/api/warga-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pesanWarga: chatInput, konteksGame: stats })
      })
      const hasil = await res.json()
      if (hasil.balasan) {
        setChatHistory(prev => [...prev, { sender: 'ai', text: hasil.balasan }])
      } else {
        setChatHistory(prev => [...prev, { sender: 'ai', text: "Aduh, saya sedang sibuk, Tuan." }])
      }
    } catch (e) {
      setChatHistory(prev => [...prev, { sender: 'ai', text: "Koneksi terputus." }])
    }
    setLoadingChat(false)
  }

  if (loadingData) return <p style={{textAlign: 'center', marginTop: '50px'}}>Memuat...</p>

  // --- TAMPILAN LOGIN ---
  if (!role) {
    return (
      <main style={{ padding: 20, maxWidth: 600, margin: 'auto', textAlign: 'center', marginTop: '100px' }}>
        <h1>🏛️ Negara Simulator</h1>
        <p>Pilih Peran Anda:</p>
        <button onClick={() => handleLogin('pemimpin')} style={{ display: 'block', width: '100%', padding: '15px', marginBottom: '10px', backgroundColor: '#0070f3', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold' }}>👑 Masuk sebagai Pemimpin</button>
        <button onClick={() => handleLogin('warga')} style={{ display: 'block', width: '100%', padding: '15px', backgroundColor: '#4caf50', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold' }}>🧑‍🌾 Masuk sebagai Warga</button>
      </main>
    )
  }

  // --- TAMPILAN UTAMA (SETELAH LOGIN) ---
  return (
    <main style={{ padding: 20, maxWidth: 600, margin: 'auto', backgroundColor: '#f9f9f9', minHeight: '100vh' }}>
      
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <h1 style={{ margin: 0, fontSize: '20px' }}>🏛️ Negara Simulator</h1>
        <button onClick={handleLogout} style={{ padding: '5px 10px', fontSize: '12px', backgroundColor: '#ff4d4d', color: 'white', border: 'none', borderRadius: '5px' }}>Logout</button>
      </div>

      {/* STATISTIK (Sama untuk Pemimpin & Warga) */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <div style={{ flex: 1, padding: '10px', backgroundColor: '#e3f2fd', borderRadius: '8px', textAlign: 'center' }}>
          <div>👥</div><strong>{stats.populasi}</strong><div style={{ fontSize: '10px' }}>Populasi</div>
        </div>
        <div style={{ flex: 1, padding: '10px', backgroundColor: '#e8f5e9', borderRadius: '8px', textAlign: 'center' }}>
          <div>💰</div><strong>{stats.uang}</strong><div style={{ fontSize: '10px' }}>Kas</div>
        </div>
        <div style={{ flex: 1, padding: '10px', backgroundColor: '#fff3e0', borderRadius: '8px', textAlign: 'center' }}>
          <div>😊</div><strong>{stats.kebahagiaan}%</strong><div style={{ fontSize: '10px' }}>Bahagia</div>
        </div>
      </div>

      {/* --- TAMPILAN PEMIMPIN --- */}
      {role === 'pemimpin' && (
        <div>
          <div style={{ backgroundColor: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '20px', minHeight: '80px', lineHeight: '1.5' }}>
            <em style={{ color: '#555' }}>{narasi}</em>
          </div>
          <p style={{ fontWeight: 'bold', marginBottom: '5px' }}>Berikan Perintah (Pemimpin):</p>
          <textarea value={perintah} onChange={(e) => setPerintah(e.target.value)} placeholder="Contoh: Bangun jalan tol" style={{ width: '100%', height: '60px', padding: '10px', boxSizing: 'border-box', borderRadius: '8px' }} />
          <button onClick={kirimPerintah} disabled={loading || !perintah} style={{ width: '100%', padding: '15px', marginTop: '10px', backgroundColor: '#0070f3', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}>
            {loading ? 'Memproses...' : '🚀 Kirim Perintah'}
          </button>
        </div>
      )}

      {/* --- TAMPILAN WARGA --- */}
      {role === 'warga' && (
        <div>
          <p style={{ fontWeight: 'bold', marginBottom: '5px' }}>💬 Ngobrol dengan Warga AI (Budi)</p>
          <div style={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px', padding: '10px', height: '250px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {chatHistory.map((chat, i) => (
              <div key={i} style={{ alignSelf: chat.sender === 'user' ? 'flex-end' : 'flex-start', backgroundColor: chat.sender === 'user' ? '#0070f3' : '#e0e0e0', color: chat.sender === 'user' ? 'white' : 'black', padding: '8px 12px', borderRadius: '15px', maxWidth: '80%', fontSize: '14px' }}>
                {chat.text}
              </div>
            ))}
            {loadingChat && <div style={{ fontSize: '12px', color: '#888' }}>Budi sedang mengetik...</div>}
          </div>
          
          <div style={{ display: 'flex', gap: '5px', marginTop: '10px' }}>
            <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Tanya Budi soal negara..." style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }} />
            <button onClick={kirimChat} disabled={loadingChat || !chatInput} style={{ padding: '10px 20px', backgroundColor: '#4caf50', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}>Kirim</button>
          </div>
        </div>
      )}
    </main>
  )
              }
