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
  const [narasi, setNarasi] = useState('SISTEM KOMANDO AKTIF. Menunggu instruksi Presiden...')
  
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

  const kirimPerintah = async () => {
    if (!perintah) return
    setLoading(true)
    setNarasi('MEMPROSES KEBIJAKAN...')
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
        setNarasi(`ERROR SISTEM: ${hasil.error}`)
      }
    } catch (e) { setNarasi(`KONEKSI GAGAL: ${e.message}`) }
    setPerintah('')
    setLoading(false)
  }

  const akhiriBulan = async () => {
    setLoading(true)
    const nextBulan = stats.bulan + 1
    const pajak = Math.floor(stats.populasi * 2) 
    const newStats = { ...stats, bulan: nextBulan, uang: stats.uang + pajak }
    
    setStats(newStats)
    setNarasi(`LAPORAN KEUANGAN: Pajak bulan ke-${nextBulan} sebesar ${pajak} telah masuk ke kas negara.`)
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
    } catch (e) { setChatHistory(prev => [...prev, { sender: 'ai', text: "Sinyal terputus." }]) }
    setLoadingChat(false)
  }

  const aksiWarga = async (aksi) => {
    setLoading(true)
    let newStats = { ...stats }
    let pesan = ''

    if (aksi === 'kerja') {
      newStats.uang += 50; newStats.kebahagiaan += 2
      pesan = 'ANDA BEKERJA: Mendapat 50 koin dan bahagia +2%.'
    } else if (aksi === 'demo') {
      newStats.kebahagiaan -= 10; newStats.populasi -= 5
      pesan = 'ANDA DEMO: Kebahagiaan turun 10%, 5 warga pindah negara.'
    }

    newStats.kebahagiaan = Math.min(100, Math.max(0, newStats.kebahagiaan))
    setStats(newStats)
    setNarasi(pesan)
    await supabase.from('game_state').update(newStats).eq('id', 1)
    setLoading(false)
  }

  if (loadingData) return <div style={{ backgroundColor: '#050505', color: '#00ffcc', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'monospace' }}>INISIALISASI NEGARA...</div>

  // --- TAMPILAN LOGIN (COMMAND CENTER) ---
  if (!role) {
    return (
      <main style={{ backgroundColor: '#050505', color: 'white', height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 20, fontFamily: 'monospace' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ color: '#00ffcc', textShadow: '0 0 10px #00ffcc', fontSize: '28px', margin: '0 0 10px 0' }}>REPUBLIK NUSANTARA</h1>
          <p style={{ color: '#888', fontSize: '12px' }}>SISTEM KENDALI TERPUSAT v1.0</p>
        </div>
        <button onClick={() => handleLogin('pemimpin')} style={{ padding: '15px', marginBottom: '15px', backgroundColor: 'transparent', color: '#ffcc00', border: '2px solid #ffcc00', borderRadius: '5px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 0 10px rgba(255, 204, 0, 0.2)' }}>👑 AKSES PRESIDEN</button>
        <button onClick={() => handleLogin('warga')} style={{ padding: '15px', backgroundColor: 'transparent', color: '#00ffcc', border: '2px solid #00ffcc', borderRadius: '5px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 0 10px rgba(0, 255, 204, 0.2)' }}>🧑‍🌾 AKSES WARGA SIPIL</button>
      </main>
    )
  }

  // --- TAMPILAN GAME (DASHBOARD) ---
  return (
    <main style={{ padding: '0', maxWidth: 600, margin: 'auto', backgroundColor: '#0a0a0a', color: 'white', minHeight: '100vh', fontFamily: 'monospace' }}>
      
      {/* HUD ATAS (Sticky) */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: 'rgba(10,10,10,0.95)', borderBottom: '2px solid #333', padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '16px', color: '#00ffcc', letterSpacing: '1px' }}>REPUBLIK NUSANTARA</h1>
          <p style={{ margin: 0, fontSize: '11px', color: '#888' }}>TAHUN {Math.ceil(stats.bulan/12)} - BULAN {stats.bulan}</p>
        </div>
        <button onClick={handleLogout} style={{ padding: '6px 10px', fontSize: '11px', backgroundColor: '#ff3333', color: 'white', border: 'none', borderRadius: '3px', fontWeight: 'bold' }}>DISCONNECT</button>
      </div>

      {/* PANEL STATISTIK (Seperti Game HUD) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1px', backgroundColor: '#333', borderBottom: '1px solid #333' }}>
        <div style={{ backgroundColor: '#121212', padding: '15px 5px', textAlign: 'center' }}>
          <div style={{ fontSize: '10px', color: '#888', marginBottom: '5px' }}>POPULASI</div>
          <strong style={{ fontSize: '20px', color: '#fff' }}>{stats.populasi.toLocaleString()}</strong>
        </div>
        <div style={{ backgroundColor: '#121212', padding: '15px 5px', textAlign: 'center' }}>
          <div style={{ fontSize: '10px', color: '#888', marginBottom: '5px' }}>KAS NEGARA</div>
          <strong style={{ fontSize: '20px', color: '#ffcc00' }}>${stats.uang.toLocaleString()}</strong>
        </div>
        <div style={{ backgroundColor: '#121212', padding: '15px 5px', textAlign: 'center' }}>
          <div style={{ fontSize: '10px', color: '#888', marginBottom: '5px' }}>STABILITAS</div>
          <strong style={{ fontSize: '20px', color: stats.kebahagiaan > 50 ? '#00ffcc' : '#ff3333' }}>{stats.kebahagiaan}%</strong>
        </div>
      </div>

      {/* LAYAR TERMINAL NARASI */}
      <div style={{ padding: '15px' }}>
        <div style={{ backgroundColor: '#000', border: '1px solid #00ffcc', padding: '15px', borderRadius: '5px', color: '#00ffcc', fontSize: '13px', lineHeight: '1.6', boxShadow: 'inset 0 0 10px rgba(0, 255, 204, 0.1)' }}>
          <div style={{ color: '#888', marginBottom: '5px', fontSize: '10px' }}>&gt; KOMANDO EKSEKUTIF:</div>
          {narasi}
        </div>
      </div>

      {/* ================= PANEL PRESIDEN ================= */}
      {role === 'pemimpin' && (
        <div style={{ padding: '0 15px 15px 15px' }}>
          
          {/* PETA SEKTOR (Tombol Cepat) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '15px' }}>
            <button onClick={() => setPerintah("Bangun infrastruktur jalan tol di Ibu Kota")} style={{ padding: '10px', backgroundColor: '#1a1a1a', border: '1px solid #444', color: '#fff', textAlign: 'left', fontSize: '12px', borderRadius: '5px' }}>🏙️ Sektor Ibu Kota</button>
            <button onClick={() => setPerintah("Tingkatkan hasil pertanian dan beri subsidi petani")} style={{ padding: '10px', backgroundColor: '#1a1a1a', border: '1px solid #444', color: '#fff', textAlign: 'left', fontSize: '12px', borderRadius: '5px' }}>🌾 Sektor Agraris</button>
            <button onClick={() => setPerintah("Bangun pabrik manufaktur besar-besaran")} style={{ padding: '10px', backgroundColor: '#1a1a1a', border: '1px solid #444', color: '#fff', textAlign: 'left', fontSize: '12px', borderRadius: '5px' }}>🏭 Sektor Industri</button>
            <button onClick={() => setPerintah("Perkuat armada laut dan pelabuhan dagang")} style={{ padding: '10px', backgroundColor: '#1a1a1a', border: '1px solid #444', color: '#fff', textAlign: 'left', fontSize: '12px', borderRadius: '5px' }}>⚓ Sektor Maritim</button>
          </div>

          <textarea value={perintah} onChange={(e) => setPerintah(e.target.value)} placeholder="Ketik instruksi presiden di sini..." style={{ width: '100%', height: '70px', padding: '12px', boxSizing: 'border-box', borderRadius: '5px', backgroundColor: '#121212', border: '1px solid #ffcc00', color: '#fff', fontSize: '13px', resize: 'none' }} />
          
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button onClick={kirimPerintah} disabled={loading || !perintah} style={{ flex: 2, padding: '15px', backgroundColor: '#ffcc00', color: '#000', border: 'none', borderRadius: '5px', fontWeight: 'bold', fontSize: '14px' }}>
              {loading ? 'MEMPROSES...' : 'EKSEKUSI KEBIJAKAN'}
            </button>
            <button onClick={akhiriBulan} disabled={loading} style={{ flex: 1, padding: '15px', backgroundColor: '#333', color: '#fff', border: '1px solid #555', borderRadius: '5px', fontWeight: 'bold', fontSize: '12px' }}>
              AKHIRI BLN ⏭️
            </button>
          </div>

          {/* SEJARAH SINGKAT */}
          <div style={{ marginTop: '20px' }}>
            <h3 style={{ fontSize: '11px', color: '#666', borderBottom: '1px solid #333', paddingBottom: '5px' }}>LOG ARSIP NEGARA:</h3>
            <ul style={{ margin: 0, paddingLeft: '15px', fontSize: '11px', color: '#888', lineHeight: '1.6' }}>
              {stats.log.slice().reverse().map((l, i) => <li key={i}>{l}</li>)}
            </ul>
          </div>
        </div>
      )}

      {/* ================= PANEL WARGA ================= */}
      {role === 'warga' && (
        <div style={{ padding: '0 15px 15px 15px' }}>
          
          <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
            <button onClick={() => aksiWarga('kerja')} disabled={loading} style={{ flex: 1, padding: '15px', backgroundColor: '#00ffcc', color: '#000', border: 'none', borderRadius: '5px', fontWeight: 'bold', fontSize: '13px' }}>BEKERJA (+50)</button>
            <button onClick={() => aksiWarga('demo')} disabled={loading} style={{ flex: 1, padding: '15px', backgroundColor: '#ff3333', color: '#fff', border: 'none', borderRadius: '5px', fontWeight: 'bold', fontSize: '13px' }}>PROTES (-STABILITAS)</button>
          </div>

          <div style={{ backgroundColor: '#121212', border: '1px solid #333', borderRadius: '5px', padding: '15px', height: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontSize: '10px', color: '#666', textAlign: 'center', marginBottom: '5px' }}>-- FREKUENSI WARGA (BUDI) --</div>
            {chatHistory.map((chat, i) => (
              <div key={i} style={{ alignSelf: chat.sender === 'user' ? 'flex-end' : 'flex-start', backgroundColor: chat.sender === 'user' ? '#1a1a1a' : '#003333', color: chat.sender === 'user' ? '#fff' : '#00ffcc', padding: '10px 12px', borderRadius: '3px', maxWidth: '85%', fontSize: '12px', border: chat.sender === 'user' ? '1px solid #444' : '1px solid #00ffcc' }}>
                <strong style={{ fontSize: '9px', display: 'block', marginBottom: '3px', color: '#888' }}>{chat.sender === 'user' ? 'ANDA' : 'BUDI'}</strong>
                {chat.text}
              </div>
            ))}
            {loadingChat && <div style={{ fontSize: '11px', color: '#666', fontStyle: 'italic' }}>Menunggu balasan...</div>}
          </div>
          
          <div style={{ display: 'flex', gap: '5px', marginTop: '10px' }}>
            <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Tanya Budi..." style={{ flex: 1, padding: '12px', borderRadius: '3px', border: '1px solid #333', backgroundColor: '#000', color: '#00ffcc', fontSize: '12px' }} />
            <button onClick={kirimChat} disabled={loadingChat || !chatInput} style={{ padding: '12px 15px', backgroundColor: '#003333', color: '#00ffcc', border: '1px solid #00ffcc', borderRadius: '3px', fontWeight: 'bold' }}>KIRIM</button>
          </div>
        </div>
      )}
    </main>
  )
        }
