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
  
  const [stats, setStats] = useState({ populasi: 0, uang: 0, kebahagiaan: 0, bulan: 1, log: [] })
  const [narasi, setNarasi] = useState('Sistem siap. Menunggu perintah...')
  
  // Pemimpin State
  const [perintah, setPerintah] = useState('')
  const [loading, setLoading] = useState(false)

  // Warga State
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
        const newLog = [...stats.log, `Bln ${stats.bulan}: ${hasil.log || 'Keputusan diambil'}`].slice(-10)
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

  const akhiriBulan = async () => {
    setLoading(true)
    const nextBulan = stats.bulan + 1
    const pajak = Math.floor(stats.populasi * 2) 
    const newStats = { ...stats, bulan: nextBulan, uang: stats.uang + pajak }
    
    setStats(newStats)
    setNarasi(`Bulan ke-${nextBulan} dimulai. Pendapatan pajak sebesar ${pajak} koin masuk ke kas negara.`)
    await supabase.from('game_state').update(newStats).eq('id', 1)
    setLoading(false)
  }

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

  if (loadingData) return <div style={{ backgroundColor: '#121212', color: 'white', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Memuat Negara...</div>

  // --- TAMPILAN LOGIN (DARK MODE) ---
  if (!role) {
    return (
      <main style={{ backgroundColor: '#121212', color: 'white', height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 20 }}>
        <h1 style={{ textAlign: 'center', marginBottom: '30px', fontSize: '28px' }}>🌍 Negara Simulator</h1>
        <p style={{ textAlign: 'center', color: '#aaa', marginBottom: '20px' }}>Pilih Akses Anda:</p>
        <button onClick={() => handleLogin('pemimpin')} style={{ padding: '15px', marginBottom: '15px', backgroundColor: '#2962ff', color: 'white', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: 'bold', boxShadow: '0 4px 14px rgba(41, 98, 255, 0.4)' }}>👑 Masuk sebagai Pemimpin</button>
        <button onClick={() => handleLogin('warga')} style={{ padding: '15px', backgroundColor: '#00c853', color: 'white', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: 'bold', boxShadow: '0 4px 14px rgba(0, 200, 83, 0.4)' }}>🧑‍🌾 Masuk sebagai Warga</button>
      </main>
    )
  }

  // --- TAMPILAN UTAMA (DASHBOARD GAME) ---
  return (
    <main style={{ padding: 20, maxWidth: 600, margin: 'auto', backgroundColor: '#121212', color: 'white', minHeight: '100vh', fontFamily: 'system-ui, sans-serif' }}>
      
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #333', paddingBottom: '10px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '18px', color: '#64b5f6' }}>🌍 Republik Nusantara</h1>
          <p style={{ margin: 0, fontSize: '12px', color: '#aaa' }}>Bulan ke-{stats.bulan} | Mode: {role === 'pemimpin' ? 'Presiden' : 'Warga'}</p>
        </div>
        <button onClick={handleLogout} style={{ padding: '8px 12px', fontSize: '12px', backgroundColor: '#d32f2f', color: 'white', border: 'none', borderRadius: '5px', fontWeight: 'bold' }}>Logout</button>
      </div>

      {/* STATISTIK CARDS */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <div style={{ flex: 1, padding: '15px 10px', backgroundColor: '#1e1e1e', borderRadius: '12px', textAlign: 'center', border: '1px solid #333' }}>
          <div style={{ fontSize: '20px' }}>👥</div>
          <strong style={{ fontSize: '18px', color: '#64b5f6' }}>{stats.populasi}</strong>
          <div style={{ fontSize: '10px', color: '#aaa', marginTop: '5px' }}>Populasi</div>
        </div>
        <div style={{ flex: 1, padding: '15px 10px', backgroundColor: '#1e1e1e', borderRadius: '12px', textAlign: 'center', border: '1px solid #333' }}>
          <div style={{ fontSize: '20px' }}>💰</div>
          <strong style={{ fontSize: '18px', color: '#81c784' }}>{stats.uang}</strong>
          <div style={{ fontSize: '10px', color: '#aaa', marginTop: '5px' }}>Kas Negara</div>
        </div>
      </div>

      {/* PROGRESS BAR KEBAHAGIAAN */}
      <div style={{ backgroundColor: '#1e1e1e', padding: '15px', borderRadius: '12px', marginBottom: '20px', border: '1px solid #333' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '12px' }}>
          <span>😊 Tingkat Kebahagiaan</span>
          <strong style={{ color: stats.kebahagiaan > 50 ? '#81c784' : '#e57373' }}>{stats.kebahagiaan}%</strong>
        </div>
        <div style={{ width: '100%', backgroundColor: '#333', borderRadius: '10px', height: '10px', overflow: 'hidden' }}>
          <div style={{ width: `${stats.kebahagiaan}%`, backgroundColor: stats.kebahagiaan > 50 ? '#00c853' : '#d32f2f', height: '100%', transition: 'width 0.5s ease-in-out' }}></div>
        </div>
      </div>

      {/* AREA NARASI */}
      <div style={{ backgroundColor: '#1e1e1e', padding: '15px', borderRadius: '12px', borderLeft: '4px solid #64b5f6', marginBottom: '20px', fontStyle: 'italic', fontSize: '14px', color: '#ddd', lineHeight: '1.5' }}>
        "{narasi}"
      </div>

      {/* ================= TAMPILAN PEMIMPIN ================= */}
      {role === 'pemimpin' && (
        <div>
          <textarea value={perintah} onChange={(e) => setPerintah(e.target.value)} placeholder="Ketik kebijakan negara di sini..." style={{ width: '100%', height: '80px', padding: '12px', boxSizing: 'border-box', borderRadius: '10px', backgroundColor: '#1e1e1e', border: '1px solid #444', color: 'white', fontSize: '14px', resize: 'none' }} />
          
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button onClick={kirimPerintah} disabled={loading || !perintah} style={{ flex: 2, padding: '15px', backgroundColor: '#2962ff', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold' }}>
              {loading ? '⏳...' : '🚀 Kirim Perintah'}
            </button>
            <button onClick={akhiriBulan} disabled={loading} style={{ flex: 1, padding: '15px', backgroundColor: '#f57c00', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold' }}>
              ⏭️ Bulan
            </button>
          </div>

          {/* SEJARAH */}
          <div style={{ marginTop: '30px', backgroundColor: '#1e1e1e', padding: '15px', borderRadius: '12px', border: '1px solid #333' }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#aaa' }}>📜 Sejarah Keputusan:</h3>
            <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: '#888', lineHeight: '1.8' }}>
              {stats.log.map((l, i) => <li key={i}>{l}</li>)}
            </ul>
          </div>
        </div>
      )}

      {/* ================= TAMPILAN WARGA ================= */}
      {role === 'warga' && (
        <div>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
            <button onClick={() => aksiWarga('kerja')} disabled={loading} style={{ flex: 1, padding: '12px', backgroundColor: '#00c853', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold' }}>🔨 Bekerja</button>
            <button onClick={() => aksiWarga('demo')} disabled={loading} style={{ flex: 1, padding: '12px', backgroundColor: '#d32f2f', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold' }}>📢 Demo</button>
          </div>

          <div style={{ backgroundColor: '#1e1e1e', border: '1px solid #333', borderRadius: '12px', padding: '15px', height: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {chatHistory.map((chat, i) => (
              <div key={i} style={{ alignSelf: chat.sender === 'user' ? 'flex-end' : 'flex-start', backgroundColor: chat.sender === 'user' ? '#2962ff' : '#333', color: 'white', padding: '10px 14px', borderRadius: '15px', maxWidth: '85%', fontSize: '13px', lineHeight: '1.4' }}>
                {chat.text}
              </div>
            ))}
            {loadingChat && <div style={{ fontSize: '12px', color: '#888', fontStyle: 'italic' }}>Budi sedang mengetik...</div>}
          </div>
          
          <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
            <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Tanya Budi..." style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #444', backgroundColor: '#1e1e1e', color: 'white' }} />
            <button onClick={kirimChat} disabled={loadingChat || !chatInput} style={{ padding: '12px 20px', backgroundColor: '#00c853', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold' }}>➤</button>
          </div>
        </div>
      )}
    </main>
  )
}
