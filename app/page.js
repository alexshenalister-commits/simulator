'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
)

// DATA PETA 2D (9 WILAYAH)
const MAP_TILES = [
  { id: 1, name: 'Ibu Kota', emoji: '🏙️', color: '#37474f' },
  { id: 2, name: 'Pelabuhan', emoji: '⚓', color: '#0277bd' },
  { id: 3, name: 'Hutan', emoji: '🌲', color: '#2e7d32' },
  { id: 4, name: 'Sawah', emoji: '🌾', color: '#f9a825' },
  { id: 5, name: 'Pegunungan', emoji: '⛰️', color: '#5d4037' },
  { id: 6, name: 'Tambang', emoji: '⛏️', color: '#616161' },
  { id: 7, name: 'Pabrik', emoji: '🏭', color: '#6a1b9a' },
  { id: 8, name: 'Peternakan', emoji: '🐄', color: '#558b2f' },
  { id: 9, name: 'Danau', emoji: '🌊', color: '#00838f' },
]

export default function Home() {
  const [role, setRole] = useState(null)
  const [loadingData, setLoadingData] = useState(true)
  
  const [stats, setStats] = useState({ populasi: 0, uang: 0, kebahagiaan: 0, bulan: 1, log: [] })
  const [narasi, setNarasi] = useState('SISTEM PETA AKTIF. Silakan pilih wilayah operasi.')
  
  // State Pemimpin
  const [perintah, setPerintah] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeTile, setActiveTile] = useState(MAP_TILES[0]) // Default: Ibu Kota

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
    setNarasi(`MEMPROSES KEBIJAKAN DI WILAYAH ${activeTile.name.toUpperCase()}...`)
    try {
      const promptLengkap = `Lakukan aksi di wilayah ${activeTile.name}: ${perintah}`
      
      const res = await fetch('/api/game-master', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perintahPemain: promptLengkap, konteksGame: stats })
      })
      const hasil = await res.json()
      
      if (!hasil.error) {
        setNarasi(hasil.narasi)
        const newLog = [...stats.log, `Bln ${stats.bulan}: [${activeTile.name}] ${hasil.log || 'Dikelola'}`].slice(-10)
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

  if (loadingData) return <div style={{ backgroundColor: '#121212', color: '#00ffcc', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'monospace' }}>MEMUAT PETA...</div>

  if (!role) {
    return (
      <main style={{ backgroundColor: '#121212', color: 'white', height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 20, fontFamily: 'monospace' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ color: '#00ffcc', textShadow: '0 0 10px #00ffcc', fontSize: '28px', margin: '0 0 10px 0' }}>REPUBLIK NUSANTARA</h1>
          <p style={{ color: '#888', fontSize: '12px' }}>PETA WILAYAH 2D</p>
        </div>
        <button onClick={() => handleLogin('pemimpin')} style={{ padding: '15px', marginBottom: '15px', backgroundColor: '#ffcc00', color: '#000', border: 'none', borderRadius: '5px', fontSize: '16px', fontWeight: 'bold' }}>👑 MASUK SEBAGAI PRESIDEN</button>
        <button onClick={() => handleLogin('warga')} style={{ padding: '15px', backgroundColor: '#00ffcc', color: '#000', border: 'none', borderRadius: '5px', fontSize: '16px', fontWeight: 'bold' }}>🧑‍🌾 MASUK SEBAGAI WARGA</button>
      </main>
    )
  }

  return (
    <main style={{ padding: '0', maxWidth: 600, margin: 'auto', backgroundColor: '#121212', color: 'white', minHeight: '100vh', fontFamily: 'monospace' }}>
      
      {/* HEADER STATS */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#1e1e1e', borderBottom: '1px solid #333', padding: '10px 15px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
          <h1 style={{ margin: 0, fontSize: '14px', color: '#00ffcc' }}>REPUBLIK NUSANTARA</h1>
          <button onClick={handleLogout} style={{ padding: '4px 8px', fontSize: '10px', backgroundColor: '#ff3333', color: 'white', border: 'none', borderRadius: '3px' }}>LOGOUT</button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#aaa' }}>
          <span>THN {Math.ceil(stats.bulan/12)} - BLN {stats.bulan}</span>
          <span>👥 {stats.populasi.toLocaleString('id-ID')}</span>
          <span style={{color: '#ffcc00'}}>💰 {stats.uang.toLocaleString('id-ID')}</span>
          <span style={{color: stats.kebahagiaan > 50 ? '#00ffcc' : '#ff3333'}}>📈 {stats.kebahagiaan}%</span>
        </div>
      </div>

      {/* PETA 2D (TAMPIL UNTUK SEMUA) */}
      <div style={{ padding: '10px' }}>
        <div style={{ backgroundColor: '#000', border: '1px solid #444', borderRadius: '5px', padding: '10px' }}>
          <div style={{ fontSize: '10px', color: '#888', marginBottom: '10px', textAlign: 'center' }}>🗺️ PETA WILAYAH NEGARA</div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
            {MAP_TILES.map(tile => {
              const isSelected = role === 'pemimpin' && activeTile.id === tile.id
              return (
                <div 
                  key={tile.id}
                  onClick={() => role === 'pemimpin' && setActiveTile(tile)}
                  style={{
                    backgroundColor: tile.color,
                    height: '65px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderRadius: '4px',
                    border: isSelected ? '3px solid #ffcc00' : '1px solid #222',
                    cursor: role === 'pemimpin' ? 'pointer' : 'default',
                    opacity: role === 'pemimpin' && !isSelected ? 0.6 : 1,
                    transition: 'all 0.2s',
                    boxShadow: isSelected ? '0 0 10px #ffcc00' : 'none'
                  }}
                >
                  <div style={{ fontSize: '20px' }}>{tile.emoji}</div>
                  <div style={{ fontSize: '9px', color: '#fff', fontWeight: 'bold', marginTop: '2px' }}>{tile.name}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* LAYAR TERMINAL NARASI */}
      <div style={{ padding: '0 10px 10px 10px' }}>
        <div style={{ backgroundColor: '#000', border: '1px solid #00ffcc', padding: '10px', borderRadius: '4px', color: '#00ffcc', fontSize: '11px', lineHeight: '1.5' }}>
          {narasi}
        </div>
      </div>

      {/* ================= PANEL PRESIDEN ================= */}
      {role === 'pemimpin' && (
        <div style={{ padding: '0 10px 15px 10px' }}>
          <div style={{ fontSize: '11px', color: '#aaa', marginBottom: '5px' }}>
            Target Operasi: <strong style={{color: '#ffcc00'}}>{activeTile.emoji} {activeTile.name}</strong>
          </div>
          <textarea value={perintah} onChange={(e) => setPerintah(e.target.value)} placeholder={`Ketik instruksi untuk ${activeTile.name}...`} style={{ width: '100%', height: '60px', padding: '10px', boxSizing: 'border-box', borderRadius: '4px', backgroundColor: '#1e1e1e', border: '1px solid #444', color: '#fff', fontSize: '12px', resize: 'none' }} />
          
          <div style={{ display: 'flex', gap: '5px', marginTop: '8px' }}>
            <button onClick={kirimPerintah} disabled={loading || !perintah} style={{ flex: 2, padding: '12px', backgroundColor: '#ffcc00', color: '#000', border: 'none', borderRadius: '4px', fontWeight: 'bold', fontSize: '12px' }}>
              {loading ? 'MEMPROSES...' : 'EKSEKUSI'}
            </button>
            <button onClick={akhiriBulan} disabled={loading} style={{ flex: 1, padding: '12px', backgroundColor: '#333', color: '#fff', border: '1px solid #555', borderRadius: '4px', fontWeight: 'bold', fontSize: '11px' }}>
              BLN DEPAN ⏭️
            </button>
          </div>

          <div style={{ marginTop: '15px', borderTop: '1px solid #333', paddingTop: '10px' }}>
            <div style={{ fontSize: '10px', color: '#666', marginBottom: '5px' }}>ARSIP:</div>
            <ul style={{ margin: 0, paddingLeft: '15px', fontSize: '10px', color: '#888' }}>
              {stats.log.slice().reverse().map((l, i) => <li key={i}>{l}</li>)}
            </ul>
          </div>
        </div>
      )}

      {/* ================= PANEL WARGA ================= */}
      {role === 'warga' && (
        <div style={{ padding: '0 10px 15px 10px' }}>
          <div style={{ display: 'flex', gap: '5px', marginBottom: '10px' }}>
            <button onClick={() => aksiWarga('kerja')} disabled={loading} style={{ flex: 1, padding: '12px', backgroundColor: '#00ffcc', color: '#000', border: 'none', borderRadius: '4px', fontWeight: 'bold', fontSize: '12px' }}>🔨 BEKERJA (+50)</button>
            <button onClick={() => aksiWarga('demo')} disabled={loading} style={{ flex: 1, padding: '12px', backgroundColor: '#ff3333', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', fontSize: '12px' }}>📢 PROTEST</button>
          </div>

          <div style={{ backgroundColor: '#1e1e1e', border: '1px solid #444', borderRadius: '4px', padding: '10px', height: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {chatHistory.map((chat, i) => (
              <div key={i} style={{ alignSelf: chat.sender === 'user' ? 'flex-end' : 'flex-start', backgroundColor: chat.sender === 'user' ? '#333' : '#003333', color: chat.sender === 'user' ? '#fff' : '#00ffcc', padding: '8px 10px', borderRadius: '3px', maxWidth: '85%', fontSize: '11px' }}>
                {chat.text}
              </div>
            ))}
          </div>
          
          <div style={{ display: 'flex', gap: '5px', marginTop: '8px' }}>
            <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Tanya Budi..." style={{ flex: 1, padding: '10px', borderRadius: '4px', border: '1px solid #444', backgroundColor: '#1e1e1e', color: '#fff', fontSize: '11px' }} />
            <button onClick={kirimChat} disabled={loadingChat || !chatInput} style={{ padding: '10px 15px', backgroundColor: '#00ffcc', color: '#000', border: 'none', borderRadius: '4px', fontWeight: 'bold' }}>KIRIM</button>
          </div>
        </div>
      )}
    </main>
  )
            }
