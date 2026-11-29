'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
)

// TEKSTUR ASLI (Diambil dari Unsplash Satelit)
const TEXTURES = {
  grass: 'https://images.unsplash.com/photo-1596727147705-61a532a659bd?auto=format&fit=crop&w=150&q=80',
  water: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=150&q=80',
  mountain: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=150&q=80',
  city: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=150&q=80'
}

const generateMap = () => {
  const tiles = []
  let id = 1
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 5; x++) {
      let terrain = 'grass'
      if (x === 0 || x === 4 || y === 0 || y === 4) terrain = 'water'
      else if (x === 2 && y === 2) terrain = 'city'
      else if (x === 3 && y === 1) terrain = 'mountain'

      tiles.push({ id, x, y, terrain, building: null, progress: 0, emoji: terrain === 'city' ? '🏙️' : terrain === 'mountain' ? '⛰️' : '' })
      id++
    }
  }
  return tiles
}

export default function Home() {
  const [role, setRole] = useState(null)
  const [loadingData, setLoadingData] = useState(true)
  
  const [stats, setStats] = useState({ populasi: 0, uang: 0, kebahagiaan: 0, bulan: 1, log: [] })
  const [mapData, setMapData] = useState(generateMap())
  const [narasi, setNarasi] = useState('Peta Satelit dimuat. Klik wilayah untuk membangun.')
  
  const [perintah, setPerintah] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeTile, setActiveTile] = useState(null)

  const [chatInput, setChatInput] = useState('')
  const [chatHistory, setChatHistory] = useState([{ sender: 'ai', text: 'Halo Tuan! Saya Budi.' }])
  const [loadingChat, setLoadingChat] = useState(false)

  useEffect(() => {
    async function fetchData() {
      const { data } = await supabase.from('game_state').select('*').eq('id', 1).single()
      if (data) {
        setStats({ 
          populasi: data.populasi, uang: data.uang, kebahagiaan: data.kebahagiaan,
          bulan: data.bulan || 1, log: data.log || []
        })
        if (data.map_data && data.map_data.length > 0) {
          setMapData(data.map_data)
        } else {
          const newMap = generateMap()
          setMapData(newMap)
          await supabase.from('game_state').update({ map_data: newMap }).eq('id', 1)
        }
      }
      setLoadingData(false)
    }
    fetchData()
    const savedRole = localStorage.getItem('role')
    if (savedRole) setRole(savedRole)
  }, [])

  const handleLogin = (r) => { setRole(r); localStorage.setItem('role', r) }
  const handleLogout = () => { setRole(null); localStorage.removeItem('role') }

  const mulaiPembangunan = async () => {
    if (!perintah || !activeTile) return
    setLoading(true)
    
    const newMap = mapData.map(t => {
      if (t.id === activeTile.id) return { ...t, building: perintah, progress: 10, emoji: '🏗️' }
      return t
    })
    setMapData(newMap)
    setNarasi(`Konstruksi ${perintah} dimulai...`)

    try {
      const res = await fetch('/api/game-master', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perintahPemain: `Membangun ${perintah}`, konteksGame: stats })
      })
      const hasil = await res.json()
      
      if (!hasil.error) {
        setNarasi(hasil.narasi)
        const newStats = {
          populasi: stats.populasi + (hasil.dampak?.populasi || 0),
          uang: stats.uang + (hasil.dampak?.uang || 0) - 500,
          kebahagiaan: Math.min(100, Math.max(0, stats.kebahagiaan + (hasil.dampak?.kebahagiaan || 0))),
          bulan: stats.bulan,
          log: [...stats.log, `Bln ${stats.bulan}: Bangun ${perintah}`].slice(-10)
        }
        setStats(newStats)
        await supabase.from('game_state').update({ ...newStats, map_data: newMap }).eq('id', 1)
      }
    } catch (e) { setNarasi(`Error: ${e.message}`) }
    setPerintah('')
    setActiveTile(null)
    setLoading(false)
  }

  const akhiriBulan = async () => {
    setLoading(true)
    const nextBulan = stats.bulan + 1
    const pajak = Math.floor(stats.populasi * 2) 
    
    const newMap = mapData.map(t => {
      if (t.progress > 0 && t.progress < 100) {
        const newProg = t.progress + 25
        if (newProg >= 100) {
          let finalEmoji = '🏢'
          if (t.building.toLowerCase().includes('pabrik')) finalEmoji = '🏭'
          if (t.building.toLowerCase().includes('sawah') || t.building.toLowerCase().includes('tani')) finalEmoji = '🌾'
          if (t.building.toLowerCase().includes('pelabuhan')) finalEmoji = '⚓'
          if (t.building.toLowerCase().includes('rumah')) finalEmoji = '🏘️'
          
          return { ...t, progress: 100, emoji: finalEmoji }
        }
        return { ...t, progress: newProg }
      }
      return t
    })

    const newStats = { ...stats, bulan: nextBulan, uang: stats.uang + pajak }
    setStats(newStats)
    setMapData(newMap)
    setNarasi(`Bulan ke-${nextBulan}. Pajak +$${pajak}. Konstruksi berlanjut.`)
    await supabase.from('game_state').update({ ...newStats, map_data: newMap }).eq('id', 1)
    setLoading(false)
  }

  if (loadingData) return <div style={{ backgroundColor: '#111', color: '#fff', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>MEMUAT TEKSTUR DUNIA...</div>

  if (!role) {
    return (
      <main style={{ backgroundColor: '#111', color: 'white', height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 20 }}>
        <h1 style={{ textAlign: 'center', color: '#00e5ff', textShadow: '0 0 10px #00e5ff' }}>REPUBLIK NUSANTARA</h1>
        <button onClick={() => handleLogin('pemimpin')} style={{ padding: '15px', marginBottom: '15px', backgroundColor: '#00e5ff', color: '#000', border: 'none', borderRadius: '5px', fontWeight: 'bold' }}>👑 MASUK PRESIDEN</button>
        <button onClick={() => handleLogin('warga')} style={{ padding: '15px', backgroundColor: '#00e676', color: '#000', border: 'none', borderRadius: '5px', fontWeight: 'bold' }}>🧑‍🌾 MASUK WARGA</button>
      </main>
    )
  }

  return (
    <main style={{ maxWidth: 600, margin: 'auto', backgroundColor: '#111', color: 'white', minHeight: '100vh', fontFamily: 'sans-serif' }}>
      
      {/* HUD ATAS */}
      <div style={{ padding: '12px 15px', backgroundColor: '#1a1a1a', borderBottom: '2px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 50, boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '14px', color: '#00e5ff' }}>REPUBLIK NUSANTARA</h2>
          <div style={{ fontSize: '10px', color: '#aaa' }}>Bln {stats.bulan} | Pop: {stats.populasi} | 💰 ${stats.uang}</div>
        </div>
        <button onClick={handleLogout} style={{ padding: '5px 10px', fontSize: '11px', backgroundColor: '#333', color: '#fff', border: '1px solid #555', borderRadius: '3px' }}>Logout</button>
      </div>

      {/* PETA SATELIT 2.5D */}
      <div style={{ height: '350px', backgroundColor: '#0a192f', display: 'flex', justifyContent: 'center', alignItems: 'center', perspective: '1200px', overflow: 'hidden', position: 'relative' }}>
        
        {/* Grid Peta */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(5, 55px)', 
          gap: '2px',
          transform: 'rotateX(55deg) rotateZ(-45deg)',
          transformStyle: 'preserve-3d',
          marginTop: '-30px'
        }}>
          {mapData.map(tile => {
            const isSelected = activeTile?.id === tile.id
            return (
              <div 
                key={tile.id}
                onClick={() => {
                  if (role === 'pemimpin' && (tile.progress === 0 || tile.progress === 100)) {
                    setActiveTile(tile)
                  }
                }}
                style={{
                  width: '55px', height: '55px',
                  backgroundImage: `url(${TEXTURES[tile.terrain]})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  border: isSelected ? '3px solid #00e5ff' : '1px solid rgba(0,0,0,0.5)',
                  boxShadow: isSelected ? '0 0 20px #00e5ff' : 'inset 0 0 10px rgba(0,0,0,0.6)',
                  position: 'relative',
                  display: 'flex', justifyContent: 'center', alignItems: 'center',
                  transformStyle: 'preserve-3d', 
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                {/* Gedung / Bangunan Berdiri Tegak */}
                {tile.emoji && (
                  <div style={{ 
                    transform: 'rotateZ(45deg) rotateX(-55deg) translateZ(25px)', 
                    fontSize: '32px',
                    position: 'absolute',
                    zIndex: 10,
                    filter: 'drop-shadow(5px 5px 10px rgba(0,0,0,0.8))'
                  }}>
                    {tile.emoji}
                    
                    {/* Progress Bar 3D */}
                    {tile.progress > 0 && tile.progress < 100 && (
                      <div style={{ width: '40px', height: '6px', backgroundColor: '#222', marginTop: '5px', borderRadius: '3px', overflow: 'hidden', border: '1px solid #444', boxShadow: '0 2px 5px rgba(0,0,0,0.5)' }}>
                        <div style={{ width: `${tile.progress}%`, height: '100%', backgroundColor: '#00e5ff', transition: 'width 0.3s' }}></div>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Efek Cahaya (Glow) jika dipilih */}
                {isSelected && (
                  <div style={{ position: 'absolute', width: '100%', height: '100%', backgroundColor: 'rgba(0, 229, 255, 0.3)', zIndex: 1 }}></div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* LAYAR NARASI */}
      <div style={{ padding: '10px 15px', backgroundColor: '#000', borderTop: '1px solid #333', borderBottom: '1px solid #333' }}>
        <div style={{ color: '#00e5ff', fontSize: '11px', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '5px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#00e5ff', display: 'inline-block', boxShadow: '0 0 5px #00e5ff' }}></span>
          {narasi}
        </div>
      </div>

      {/* PANEL PRESIDEN */}
      {role === 'pemimpin' && (
        <div style={{ padding: '15px' }}>
          {activeTile ? (
            <div style={{ backgroundColor: '#1a1a1a', padding: '15px', borderRadius: '10px', border: '1px solid #333', boxShadow: '0 5px 15px rgba(0,0,0,0.5)' }}>
              <div style={{ marginBottom: '10px', fontSize: '12px', color: '#ccc' }}>
                📍 Membangun di Sektor {activeTile.x}, {activeTile.y}
              </div>
              <input 
                value={perintah} 
                onChange={(e) => setPerintah(e.target.value)} 
                placeholder="Misal: Pabrik Baja, Sawah, Perumahan..." 
                style={{ width: '100%', padding: '12px', borderRadius: '6px', backgroundColor: '#000', border: '1px solid #444', color: '#fff', marginBottom: '10px', outline: 'none' }} 
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={mulaiPembangunan} disabled={loading || !perintah} style={{ flex: 2, padding: '12px', backgroundColor: '#00e5ff', color: '#000', border: 'none', borderRadius: '6px', fontWeight: 'bold' }}>
                  🚧 MULAI PROYEK
                </button>
                <button onClick={() => setActiveTile(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#444', color: '#fff', border: 'none', borderRadius: '6px' }}>Batal</button>
              </div>
            </div>
          ) : (
            <button onClick={akhiriBulan} disabled={loading} style={{ width: '100%', padding: '15px', backgroundColor: '#1a1a1a', color: '#fff', border: '1px solid #00e5ff', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px', boxShadow: '0 0 10px rgba(0, 229, 255, 0.2)' }}>
              ⏭️ AKHIRI BULAN (Lanjutkan Konstruksi)
            </button>
          )}
        </div>
      )}

      {/* PANEL WARGA */}
      {role === 'warga' && (
        <div style={{ padding: '15px' }}>
           <div style={{ backgroundColor: '#1a1a1a', borderRadius: '8px', padding: '10px', height: '120px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px', border: '1px solid #333' }}>
            {chatHistory.map((chat, i) => (
              <div key={i} style={{ alignSelf: chat.sender === 'user' ? 'flex-end' : 'flex-start', backgroundColor: chat.sender === 'user' ? '#00e5ff' : '#333', color: chat.sender === 'user' ? '#000' : '#fff', padding: '8px 12px', borderRadius: '8px', fontSize: '12px' }}>
                {chat.text}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '5px' }}>
            <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Tanya Budi..." style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #444', backgroundColor: '#000', color: '#fff', outline: 'none' }} />
            <button onClick={kirimChat} disabled={loadingChat || !chatInput} style={{ padding: '10px 15px', backgroundColor: '#00e676', color: '#000', border: 'none', borderRadius: '6px', fontWeight: 'bold' }}>KIRIM</button>
          </div>
        </div>
      )}
    </main>
  )
}
