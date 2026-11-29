'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
)

export default function Home() {
  const [role, setRole] = useState(null)
  const [loadingData, setLoadingData] = useState(true)
  
  // State Game Utama
  const [stats, setStats] = useState({ populasi: 0, uang: 0, kebahagiaan: 0, bulan: 1, log: [] })
  const [narasi, setNarasi] = useState('Selamat datang di Negara Simulator.')
  
  // State Pemimpin
  const [perintah, setPerintah] = useState('')
  const [loading, setLoading] = useState(false)

  // State Warga
  const [chatInput, setChatInput] = useState('')
  const [chatHistory, setChatHistory] = useState([{ sender: 'ai', text: 'Halo Tuan! Saya Budi. Ada yang bisa saya bantu?' }])
  const [loadingChat, setLoadingChat] = useState(false)

  useEffect(() => {
    async function fetchData() {
      const { data } = await supabase.from('game_state').select('*').eq('id', 1).single()
      if (data) {
        setStats({ 
          populasi: data.populasi, 
          uang: data.uang, 
          kebahagiaan: data.kebahagiaan,
          bulan: data.bulan || 1,
          log: data.log || []
        })
      }
      setLoadingData(false)
    }
    fetchData()
    const savedRole = localStorage.getItem('role')
    if (savedRole) setRole(savedRole)
  }, [])

  const handleLogin = (r) => { setRole(r); localStorage.setItem('role', r) }
  const handleLogout = () => { setRole(null); localStorage.removeItem('role') }

  // FUNGSI PEMIMPIN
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
        const newLog = [...stats.log, `Bln ${stats.bulan}: ${hasil.log || 'Keputusan diambil'}`].slice(-10) // Simpan 10 terakhir
        const newStats = {
          populasi: stats.populasi + (hasil.dampak?.populasi || 0),
          uang: stats.uang + (hasil.dampak?.uang || 0),
          kebahagiaan: Math.min(100, Math.max(0, stats.kebahagiaan + (hasil.dampak?.kebahagiaan || 0))),
          bulan: stats.bulan,
          log: newLog
        }
        setStats(newStats)
        await supabase.from('game_state').update(newStats).eq('id', 1)
      } else {
        setNarasi(`Error AI: ${hasil.error}`)
      }
    } catch (e) { setNarasi(`Gagal: ${e.message}`) }
    setPerintah('')
    setLoading(false)
  }

  // FUNGSI BARU: Akhiri Bulan
  const akhiriBulan = async () => {
    setLoading(true)
    const nextBulan = stats.bulan + 1
    // Biar seru, pajak masuk tiap bulan
    const pajak = Math.floor(stats.populasi * 2) 
    const newStats = { ...stats, bulan: nextBulan, uang: stats.uang + pajak }
    
    setStats(newStats)
    setNarasi(`Bulan ke-${nextBulan} dimulai. Pendapatan pajak sebesar ${pajak} telah masuk ke kas negara.`)
    await supabase.from('game_state').update(newStats).eq('id', 1)
    setLoading(false)
  }

  // FUNGSI WARGA (Chat)
  const kirimChat = async () => {
    if (!chatInput) return
    setChatHistory(prev => [...prev, { sender: 'user', text: chatInput }])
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
        setChatHistory(prev => [...prev, { sender: 'ai', text: "Error: " + (hasil.error || "Gagal") }])
      }
    } catch (e) { setChatHistory(prev => [...prev, { sender: 'ai', text: "Koneksi terputus." }]) }
    setLoadingChat(false)
  }

  // FUNGSI BARU: Aksi Warga (Kerja/Demo)
  const aksiWarga = async (aksi) => {
    setLoading(true)
    let newStats = { ...stats }
    let pesan = ''

    if (aksi === 'kerja') {
      newStats.uang += 50; newStats.kebahagiaan += 2
      pesan = 'Anda bekerja keras hari ini. Mendapat 50 koin dan bahagia +2%.'
    } else if (aksi === 'demo') {
      newStats.kebahagiaan -= 10; newStats.populasi -= 5
      pesan = 'Anda ikut demo. Kebahagiaan turun 10%, 5 warga pindah negara.'
    }

    newStats.kebahagiaan = Math.min(100, Math.max(0, newStats.kebahagiaan))
    setStats(newStats)
    setNarasi(pesan)
    await supabase.from('game_state').update(newStats).eq('id', 1)
    setLoading(false)
  }

  if (loadingData) return <p style={{textAlign: 'center', marginTop: '50px'}}>Memuat...</p>

  if (!role) {
    return (
      <main style={{ padding: 20, maxWidth: 600, margin: 'auto', textAlign: 'center', marginTop: '100px' }}>
        <h1>🏛️ Negara Simulator</h1>
        <button onClick={() => handleLogin('pemimpin')} style={{ display: 'block', width: '100%', padding: '15px', marginBottom: '10px', backgroundColor: '#0070f3', color: 'white', borderRadius: '8px', fontWeight: 'bold' }}>👑 Masuk sebagai Pemimpin</button>
        <button onClick={() => handleLogin('warga')} style={{ display: 'block', width: '100%', padding: '15px', backgroundColor: '#4caf50', color: 'white', borderRadius: '8px', fontWeight: 'bold' }}>🧑‍🌾 Masuk sebagai Warga</button>
      </main>
    )
  }

  return (
    <main style={{ padding: 20, maxWidth: 600, margin: 'auto', backgroundColor: '#f9f9f9', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <h1 style={{ margin: 0, fontSize: '20px' }}>🏛️ Negara (Bln: {stats.bulan})</h1>
        <button onClick={handleLogout} style={{ padding: '5px 10px', fontSize: '12px', backgroundColor: '#ff4d4d', color: 'white', borderRadius: '5px' }}>Logout</button>
      </div>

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

      {role === 'pemimpin' && (
        <div>
          <div style={{ backgroundColor: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '10px' }}>
            <em style={{ color: '#555' }}>{narasi}</em>
          </div>
          
          <p style={{ fontWeight: 'bold', marginBottom: '5px' }}>Berikan Perintah:</p>
          <textarea value={perintah} onChange={(e) => setPerintah(e.target.value)} style={{ width: '100%', height: '60px', padding: '10px', boxSizing: 'border-box', borderRadius: '8px' }} />
          <button onClick={kirimPerintah} disabled={loading || !perintah} style={{ width: '100%', padding: '15px', marginTop: '10px', backgroundColor: '#0070f3', color: 'white', borderRadius: '8px', fontWeight: 'bold' }}>
            {loading ? 'Memproses...' : '🚀 Kirim Perintah'}
          </button>
          
          <button onClick={akhiriBulan} disabled={loading} style={{ width: '100%', padding: '15px', marginTop: '10px', backgroundColor: '#ff9800', color: 'white', borderRadius: '8px', fontWeight: 'bold' }}>
            ⏭️ Akhiri Bulan (Pajak Masuk)
          </button>

          <div style={{ marginTop: '20px', backgroundColor: '#fff', padding: '10px', borderRadius: '8px' }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '14px' }}>📜 Sejarah Negara:</h3>
            <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12px' }}>
              {stats.log.map((l, i) => <li key={i}>{l}</li>)}
            </ul>
          </div>
        </div>
      )}

      {role === 'warga' && (
        <div>
          <div style={{ backgroundColor: '#fff', padding: '10px', borderRadius: '8px', marginBottom: '10px', border: '1px solid #ddd' }}>
             <em style={{ fontSize: '14px' }}>{narasi}</em>
          </div>
          
          <p style={{ fontWeight: 'bold', marginBottom: '5px' }}>Aksi Warga:</p>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
            <button onClick={() => aksiWarga('kerja')} disabled={loading} style={{ flex: 1, padding: '10px', backgroundColor: '#4caf50', color: 'white', borderRadius: '8px', border: 'none' }}>🔨 Bekerja</button>
            <button onClick={() => aksiWarga('demo')} disabled={loading} style={{ flex: 1, padding: '10px', backgroundColor: '#f44336', color: 'white', borderRadius: '8px', border: 'none' }}>📢 Demo</button>
          </div>

          <p style={{ fontWeight: 'bold', marginBottom: '5px' }}>💬 Ngobrol dengan Budi (AI):</p>
          <div style={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px', padding: '10px', height: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {chatHistory.map((chat, i) => (
              <div key={i} style={{ alignSelf: chat.sender === 'user' ? 'flex-end' : 'flex-start', backgroundColor: chat.sender === 'user' ? '#0070f3' : '#e0e0e0', color: chat.sender === 'user' ? 'white' : 'black', padding: '8px 12px', borderRadius: '15px', maxWidth: '80%', fontSize: '14px' }}>
                {chat.text}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '5px', marginTop: '10px' }}>
            <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Tanya Budi..." style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }} />
            <button onClick={kirimChat} disabled={loadingChat || !chatInput} style={{ padding: '10px 20px', backgroundColor: '#4caf50', color: 'white', borderRadius: '8px', fontWeight: 'bold' }}>Kirim</button>
          </div>
        </div>
      )}
    </main>
  )
                                                  }
