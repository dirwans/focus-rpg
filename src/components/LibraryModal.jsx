import React, { useState, useEffect } from 'react'
import arctronGears from '../data/gears/arctron.json'
import bionexGears from '../data/gears/bionex.json'
import celestraGears from '../data/gears/celestra.json'
import accessoriesData from '../data/gears/accessories.json'
import { useBackHandler } from '../hooks/useBackHandler'

export default function LibraryModal({ onClose }) {
  useBackHandler(onClose)
  const [tab, setTab] = useState('growth')
  const [equipFaction, setEquipFaction] = useState('arctron')
  const [liveData, setLiveData] = useState(null)

  useEffect(() => {
    fetch('/api/audit/all_data')
      .then(res => res.json())
      .then(d => setLiveData(d))
      .catch(() => {})
  }, [])

  return (
    <div style={styles.overlay}>
      <div className="glass-panel cyber-panel" style={styles.modal}>
        <div style={styles.header}>
          <h2 style={styles.title}>📖 Database & Guides</h2>
          <button onClick={onClose} style={styles.closeIconBtn}>✕</button>
        </div>

        <div style={styles.tabs}>
          <button style={tab === 'growth' ? styles.tabActive : styles.tab} onClick={() => setTab('growth')}>Growth</button>
          <button style={tab === 'trade' ? styles.tabActive : styles.tab} onClick={() => setTab('trade')}>Trade</button>
          <button style={tab === 'war' ? styles.tabActive : styles.tab} onClick={() => setTab('war')}>War</button>
          <button style={tab === 'zones' ? styles.tabActive : styles.tab} onClick={() => setTab('zones')}>Zones</button>
          <button style={tab === 'drops' ? styles.tabActive : styles.tab} onClick={() => setTab('drops')}>Drops</button>
          <button style={tab === 'npc' ? styles.tabActive : styles.tab} onClick={() => setTab('npc')}>NPCs</button>
          <button style={tab === 'system' ? styles.tabActive : styles.tab} onClick={() => setTab('system')}>System</button>
          <button style={tab === 'equip' ? styles.tabActive : styles.tab} onClick={() => setTab('equip')}>Equipment</button>
          <button style={tab === 'logic' ? styles.tabActive : styles.tab} onClick={() => setTab('logic')}>Logic</button>
          <button style={tab === 'recipes' ? styles.tabActive : styles.tab} onClick={() => setTab('recipes')}>Crafting</button>
        </div>

        <div style={styles.content} className="no-scrollbar">
          {tab === 'growth' && (
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>📊 Character Growth Database</h3>
              
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🟢 Level 1 (Base Job)</div>
                <ul style={styles.list}>
                  <li>Uses <strong>Base Status</strong> based on Faction & Job.</li>
                  <li>No extra bonus.</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🔵 Level 32 (Tier 2 Job)</div>
                <div style={styles.subTitle}>Bonus Status</div>
                <ul style={styles.list}>
                  <li>❤️ HP +10%</li>
                  <li>⚔️ ATK +10%</li>
                  <li>🛡️ DEF +10%</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🟣 Level 42 (Tier 3 Job)</div>
                <div style={styles.subTitle}>Bonus Status</div>
                <ul style={styles.list}>
                  <li>❤️ HP +15%</li>
                  <li>⚔️ ATK +15%</li>
                  <li>🛡️ DEF +15%</li>
                  <li>💥 Critical +5%</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🟠 Level 55 (Tier 4 Job)</div>
                <div style={styles.subTitle}>Bonus Status</div>
                <ul style={styles.list}>
                  <li>❤️ HP +20%</li>
                  <li>⚔️ ATK +20%</li>
                  <li>🛡️ DEF +20%</li>
                  <li>💥 Critical +10%</li>
                  <li>🌀 Dodge +5%</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🏋️ Player Training (PT) System</div>
                
                <div style={styles.subTitle}>PT List &amp; Functions</div>
                <ul style={styles.list}>
                  <li><strong>Close Range PT:</strong> Improves skill with melee weapons.</li>
                  <li><strong>Long Range PT:</strong> Improves skill with ranged weapons.</li>
                  <li><strong>Force PT:</strong> Improves skill with Force/magic.</li>
                  <li><strong>Shield PT:</strong> Improves blocking with a shield.</li>
                  <li><strong>Defense PT:</strong> Improves defense and HP.</li>
                  <li><strong>Race Special PT:</strong> Special PT for each faction: Launcher (Accretia), MAU (Bellato), Ascension Spirit (Celestra).</li>
                  <li><strong>Production PT:</strong> Improves crafting skill (Specialist only).</li>
                </ul>

                <div style={{...styles.subTitle, marginTop: 12}}>Level Caps &amp; Monster Kills Required per PT</div>
                <ul style={styles.list}>
                  <li><strong>Lv. 1-10:</strong> Max PT = 10 | Needs 100 kills / PT point</li>
                  <li><strong>Lv. 11-20:</strong> Max PT = 20 | Needs 200 kills / PT point</li>
                  <li><strong>Lv. 21-30:</strong> Max PT = 30 | Needs 350 kills / PT point</li>
                  <li><strong>Lv. 31-40:</strong> Max PT = 45 | Needs 500 kills / PT point</li>
                  <li><strong>Lv. 41-50:</strong> Max PT = 60 | Needs 700 kills / PT point</li>
                  <li><strong>Lv. 51-55:</strong> Max PT = 75 | Needs 1,000 kills / PT point</li>
                  <li><strong>Lv. 56-60:</strong> Max PT = 90 | Needs 1,500 kills / PT point</li>
                  <li><strong>Lv. 61+:</strong> Max PT = 99 | Needs 2,000 kills / PT point</li>
                </ul>

                <div style={{...styles.subTitle, marginTop: 12}}>Grand Master (GM) PT Bonuses (PT Level 99)</div>
                <ul style={styles.list}>
                  <li><strong>Melee PT GM:</strong> ⚔️ ATK +50, 💥 Critical +1%</li>
                  <li><strong>Ranged PT GM:</strong> ⚔️ ATK +50, 💥 Critical +1%</li>
                  <li><strong>Force PT GM:</strong> ⚔️ Force ATK +50, 💥 Critical +1%</li>
                  <li><strong>Shield PT GM:</strong> 🛡️ DEF +50, ❤️ HP +500</li>
                </ul>

                <div style={{...styles.subTitle, marginTop: 12}}>🚀 Bonus Ascension Arms</div>
                <ul style={styles.list}>
                  <li>Activates automatically once every main PT (those with a class cap of 99) reaches level 99 (GM).</li>
                  <li><strong>Bonus Stats:</strong> ⚔️ ATK +50, 🛡️ DEF +50, ❤️ HP +500, 💥 Critical +1%</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'trade' && (
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>NPC: Trade Commissioner</h3>
              
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>📜 Listing Rules</div>
                <ul style={styles.list}>
                  <li>⏳ <strong>Listing Duration:</strong> 24 Hours</li>
                  <li>📦 <strong>Maximum Listings:</strong> 10 Item</li>
                  <li>❌ The seller can cancel a listing at any time.</li>
                  <li>📬 Unsold items are sent automatically to the <strong>Mail</strong> when the listing period ends.</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>💸 Transaction Fee</div>
                <ul style={styles.list}>
                  <li><strong>Transaction Tax:</strong> 5% CRD</li>
                </ul>
                <div style={{...styles.note, marginTop: 8}}>| Tax is only taken when the item sells.</div>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>✅ Tradable Items</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px' }}>
                  <div>⚔️ Weapon</div>
                  <div>🛡️ Armor</div>
                  <div>🪖 Helmet</div>
                  <div>👖 Pants</div>
                  <div>🧤 Gloves</div>
                  <div>🥾 Boots</div>
                  <div>🛡️ Shield</div>
                  <div>💍 Ring</div>
                  <div>📿 Amulet</div>
                  <div>🦸‍♂️ Cape</div>
                  <div>🪨 Material Crafting</div>
                  <div>🧩 Cape Components</div>
                  <div>🎒 Potion</div>
                </div>
                <div style={{ marginTop: '8px' }}>
                  <div>🔮 <strong>Enhancement Material:</strong></div>
                  <div style={styles.note}>(Arcanite, Divine Crest, Lucky Relic)</div>
                </div>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>💰 Currencies</div>
                <ul style={styles.list}>
                  <li><strong>CRD:</strong> The main in-game currency, earned from grinding, quests, dungeons and selling equipment to NPCs. Used for stat upgrades, crafting, enchanting and trading in the Auction House.</li>
                  <li><strong>NXC (Nexus Crystal):</strong> Premium currency obtained through <strong>Top-Up</strong> in the Premium Shop. Used to buy exclusive items (such as Premium Boosters, ATK/DEF Potions, Rename Cards and inventory/warehouse slot expansions). ⚠️ NXC is account-bound (it cannot be transferred or traded).</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>❌ Non-Tradable Items</div>
                <ul style={styles.list}>
                  <li>💰 CRD</li>
                  <li>💎 NXC</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'war' && (
            <div style={styles.section}>
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>📌 Summary</div>
                <ul style={styles.list}>
                  <li>🕛 12:00 - 14:00</li>
                  <li>🌇 18:00 - 20:00</li>
                  <li>🌙 21:00 - 23:00</li>
                  <li>⏳ Lasts 2 Hours</li>
                  <li>🌍 No minimum level</li>
                  <li>🏆 The victory buff lasts until the next war.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'drops' && (
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>📦 Drop Rate Database</h3>

              {/* Normal Monster */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>👾 Normal Monster Drop</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#00ff88', fontWeight: 700, marginBottom: 6 }}>GUARANTEED</div>
                <ul style={styles.list}>
                  <li>⭐ EXP</li>
                  <li>💰 CRD <span style={{ color: '#88aadd' }}>(depends on the Map)</span></li>
                </ul>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#ffcc00', fontWeight: 700, margin: '8px 0 6px' }}>RANDOM DROP</div>
                <ul style={styles.list}>
                  <li>❤️ HP Potion — <strong>25%</strong></li>
                  <li>💙 FP Potion — <strong>10%</strong></li>
                  <li>⚪ Common Equipment <span style={{ color: '#88aadd', fontSize: 11 }}>(1 Random Part)</span> — <strong>10%</strong></li>
                </ul>
                <div style={{ marginTop: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: '#ff6666' }}>
                  ❌ Does not drop Uncommon &bull; Rare &bull; Epic &bull; Divine Crest &bull; Arcanite &bull; Cape Component
                </div>
              </div>

              {/* CRD per Map */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>💰 CRD Drop — Normal Monster</div>
                {[
                  { map: '🌱 Map 1', lvl: 'Lv.1–12', crd: '500 ~ 1,000 CRD' },
                  { map: '🌿 Map 2', lvl: 'Lv.13–25', crd: '1,500 ~ 3,000 CRD' },
                  { map: '⚙️ Map 3', lvl: 'Lv.26–38', crd: '4,000 ~ 8,000 CRD' },
                  { map: '🔥 Map 4', lvl: 'Lv.39–52', crd: '10,000 ~ 18,000 CRD' },
                  { map: '☢️ Map 5', lvl: 'Lv.53–66', crd: '20,000 ~ 35,000 CRD' },
                ].map((m, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: i < 4 ? '1px solid rgba(255,255,255,0.07)' : 'none', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    <span>{m.map} <span style={{ color: '#88aadd' }}>({m.lvl})</span></span>
                    <span style={{ color: '#00ff88', fontWeight: 700 }}>{m.crd}</span>
                  </div>
                ))}
              </div>

              {/* World Boss */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>👑 World Boss Drop</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#00ff88', fontWeight: 700, marginBottom: 6 }}>GUARANTEED</div>
                <ul style={styles.list}>
                  <li>💰 CRD <span style={{ color: '#88aadd' }}>(depends on the Boss)</span></li>
                  <li>🎁 1 Random Equipment <span style={{ color: '#88aadd', fontSize: 11 }}>(⚪ Common <strong>or</strong> 🟢 Uncommon)</span></li>
                </ul>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#ffcc00', fontWeight: 700, margin: '8px 0 6px' }}>RANDOM DROP</div>
                <ul style={styles.list}>
                  <li>🔵 Rare Equipment — <strong>15%</strong></li>
                  <li>🛡️ Divine Crest — <strong>100%</strong> <span style={{ color: '#88aadd' }}>(1–5 pcs)</span></li>
                  <li>🦸 Cape Component — <strong>20%</strong></li>
                  <li>🪨 Arcanite — <strong style={{ color: '#ff4444' }}>0.05%</strong> <span style={{ color: '#ff8888', fontSize: 11 }}>(Super Ultra Rare)</span></li>
                </ul>
              </div>

              {/* World Boss CRD */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>👑 World Boss CRD</div>
                {[
                  { boss: '🌱 Lumora Behemoth', crd: '100,000 ~ 200,000 CRD' },
                  { boss: '🌿 Sylvan Fanglord', crd: '300,000 ~ 500,000 CRD' },
                  { boss: '⚙️ Iron Juggernaut', crd: '700,000 ~ 1,000,000 CRD' },
                  { boss: '🔥 Pyraxis Overlord', crd: '1,500,000 ~ 2,500,000 CRD' },
                  { boss: '☢️ Trinity Overlord', crd: '4,000,000 ~ 6,000,000 CRD' },
                ].map((b, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: i < 4 ? '1px solid rgba(255,255,255,0.07)' : 'none', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    <span>{b.boss}</span>
                    <span style={{ color: '#00ff88', fontWeight: 700 }}>{b.crd}</span>
                  </div>
                ))}
              </div>

              {/* World Boss Stats */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>⚔️ World Boss (Sector Boss) Roster &amp; Stats</div>
                {[
                  { name: '🌱 Lumora Behemoth (Lv. 12)', stats: 'HP: 500,000 | ATK: 150 | DEF: 100 | CRIT: 8%' },
                  { name: '🌿 Sylvan Fanglord (Lv. 25)', stats: 'HP: 2,500,000 | ATK: 280 | DEF: 180 | CRIT: 10%' },
                  { name: '⚙️ Iron Juggernaut (Lv. 38)', stats: 'HP: 10,000,000 | ATK: 500 | DEF: 320 | CRIT: 12%' },
                  { name: '🔥 Pyraxis Overlord (Lv. 52)', stats: 'HP: 50,000,000 | ATK: 850 | DEF: 550 | CRIT: 15%' },
                  { name: '☢️ Trinity Overlord (Lv. 66)', stats: 'HP: 250,000,000 | ATK: 1,500 | DEF: 900 | CRIT: 20%' },
                ].map((b, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', padding: '6px 0', borderBottom: i < 4 ? '1px solid rgba(255,255,255,0.07)' : 'none', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    <span style={{ color: '#00e5ff', fontWeight: 'bold' }}>{b.name}</span>
                    <span style={{ color: '#88aadd', fontSize: 11, marginTop: 2 }}>{b.stats}</span>
                  </div>
                ))}
              </div>

              {/* Dungeon Boss Stats */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🏗️ Dungeon Boss Stats</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 0.8fr 0.8fr 0.8fr', gap: '4px', borderBottom: '1px solid rgba(0,229,255,0.3)', paddingBottom: '6px', marginBottom: '6px', fontFamily: 'var(--font-mono)', fontSize: 11, color: '#00e5ff', fontWeight: 700 }}>
                  <span>Dungeon</span><span>HP</span><span>ATK</span><span>DEF</span><span>CRIT</span>
                </div>
                {[
                  { name: '🏗️ Echo Burrow', level: 'Lv.30', hp: '2 Million', atk: '400', def: '250', crit: '8%' },
                  { name: '🔥 Infernal Forge', level: 'Lv.50', hp: '10 Million', atk: '800', def: '500', crit: '12%' },
                  { name: '☢️ Trinity Core', level: 'Lv.65', hp: '50 Million', atk: '1,500', def: '900', crit: '18%' },
                ].map((b, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 0.8fr 0.8fr 0.8fr', gap: '4px', padding: '5px 0', borderBottom: i < 2 ? '1px solid rgba(255,255,255,0.07)' : 'none', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                    <span style={{ color: '#e0f4ff', fontWeight: 700 }}>{b.name}<br/><span style={{ color: '#88aadd', fontSize: 10 }}>{b.level}</span></span>
                    <span style={{ color: '#ff4444' }}>{b.hp}</span>
                    <span style={{ color: '#ff985a' }}>{b.atk}</span>
                    <span style={{ color: '#00e5ff' }}>{b.def}</span>
                    <span style={{ color: '#ffd700' }}>{b.crit}</span>
                  </div>
                ))}
              </div>

              {/* Dungeon Boss */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🏛️ Dungeon Boss Drop</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#00ff88', fontWeight: 700, marginBottom: 6 }}>GUARANTEED</div>
                <ul style={styles.list}>
                  <li>💰 CRD <span style={{ color: '#88aadd' }}>(depends on the Dungeon)</span></li>
                  <li>🎁 1 Random Equipment <span style={{ color: '#88aadd', fontSize: 11 }}>(⚪ Common <strong>or</strong> 🟢 Uncommon)</span></li>
                </ul>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#ffcc00', fontWeight: 700, margin: '8px 0 6px' }}>RANDOM DROP</div>
                <ul style={styles.list}>
                  <li>🔵 Rare Equipment — <strong>25%</strong></li>
                  <li>🟣 Epic Equipment — <strong>5%</strong></li>
                  <li>🛡️ Divine Crest — <strong>100%</strong> <span style={{ color: '#88aadd' }}>(5–15 pcs)</span></li>
                  <li>🦸 Cape Component — <strong>20%</strong></li>
                  <li>🪨 Arcanite — <strong style={{ color: '#ff4444' }}>0.10%</strong> <span style={{ color: '#ff8888', fontSize: 11 }}>(Super Ultra Rare)</span></li>
                </ul>
              </div>

              {/* Dungeon Boss CRD */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🏛️ Dungeon Boss CRD</div>
                {[
                  { boss: 'Echo Burrow', crd: '500,000 ~ 800,000 CRD' },
                  { boss: 'Infernal Forge', crd: '2,000,000 ~ 3,500,000 CRD' },
                  { boss: 'Trinity Core Chamber', crd: '7,000,000 ~ 10,000,000 CRD' },
                ].map((b, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: i < 2 ? '1px solid rgba(255,255,255,0.07)' : 'none', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    <span style={{ color: '#e0f4ff' }}>🏛️ {b.boss}</span>
                    <span style={{ color: '#00ff88', fontWeight: 700 }}>{b.crd}</span>
                  </div>
                 ))}
              </div>

              {/* ─── Equipment Sell Price (NPC) ─── */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>💰 Equipment Sell Price (NPC)</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#88aadd', marginBottom: 10 }}>
                  NPC sell price ≈ 20–25% of the NPC buy price. Capes cannot be sold to NPCs.
                </div>
                {[
                  { rarity: '⚪ Common', color: '#cccccc', weapon: '50,000', armor: '40,000', ring: '100,000', amulet: '100,000' },
                  { rarity: '🟢 Uncommon', color: '#00cc66', weapon: '150,000', armor: '120,000', ring: '300,000', amulet: '300,000' },
                  { rarity: '🔵 Rare', color: '#4488ff', weapon: '500,000', armor: '400,000', ring: '1,000,000', amulet: '1,000,000' },
                  { rarity: '🟣 Epic', color: '#bb66ff', weapon: '2,000,000', armor: '1,500,000', ring: '4,000,000', amulet: '4,000,000' },
                ].map((r, i) => (
                  <div key={i} style={{ marginBottom: 10, paddingBottom: 10, borderBottom: i < 3 ? '1px solid rgba(255,255,255,0.07)' : 'none' }}>
                    <div style={{ fontFamily: 'var(--font-title)', fontSize: 12, fontWeight: 800, color: r.color, marginBottom: 5 }}>{r.rarity}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px 12px', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                      <span style={{ color: '#aac8ff' }}>⚔️ Weapon</span><span style={{ color: '#00ff88' }}>{r.weapon} CRD</span>
                      <span style={{ color: '#aac8ff' }}>🛡️ Armor/Shield</span><span style={{ color: '#00ff88' }}>{r.armor} CRD</span>
                      <span style={{ color: '#aac8ff' }}>💍 Ring</span><span style={{ color: '#00ff88' }}>{r.ring} CRD</span>
                      <span style={{ color: '#aac8ff' }}>📿 Amulet</span><span style={{ color: '#00ff88' }}>{r.amulet} CRD</span>
                    </div>
                  </div>
                ))}
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#ff6666', marginTop: 4 }}>
                  🦸 Cape — <strong>Cannot be sold to NPCs</strong> (use the Auction House or keep it)
                </div>
              </div>

              {/* ─── Respawn Database ─── */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>⏱️ Respawn Database</div>
                {[
                  { label: '👾 Normal Monster', val: '5 seconds', color: '#e0f4ff' },
                  { label: '👑 World Boss', val: '6 Hours', color: '#ffcc00' },
                  { label: '🏛️ Dungeon Boss', val: 'None (Dungeon Reset)', color: '#ff8888' },
                ].map((r, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: i < 2 ? '1px solid rgba(255,255,255,0.07)' : 'none', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    <span style={{ color: r.color }}>{r.label}</span>
                    <span style={{ color: '#00ff88', fontWeight: 700 }}>{r.val}</span>
                  </div>
                ))}
              </div>

              {/* ─── Dungeon Entry ─── */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🎫 Dungeon Entry (Max/Day)</div>
                {[
                  { dungeon: '🏛️ Echo Burrow', max: '3 times/day' },
                  { dungeon: '🏛️ Infernal Forge', max: '2 times/day' },
                  { dungeon: '🏛️ Trinity Core Chamber', max: '1 time/day' },
                ].map((d, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: i < 2 ? '1px solid rgba(255,255,255,0.07)' : 'none', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    <span style={{ color: '#e0f4ff' }}>{d.dungeon}</span>
                    <span style={{ color: '#ffcc00', fontWeight: 700 }}>{d.max}</span>
                  </div>
                ))}
                <div style={{ marginTop: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: '#88aadd' }}>
                  🔄 Resets every day at <strong style={{ color: '#00e5ff' }}>00:00 Server Time</strong>
                </div>
              </div>

              {/* ─── Inventory & Warehouse ─── */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🎒 Inventory & Warehouse</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 6 }}>
                  <div style={{ background: 'rgba(0,229,255,0.06)', borderRadius: 8, padding: 10 }}>
                    <div style={{ fontFamily: 'var(--font-title)', fontSize: 12, color: '#00e5ff', fontWeight: 800, marginBottom: 6 }}>🎒 INVENTORY</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, lineHeight: 1.8, color: '#e0f4ff' }}>
                      <div>Starting Slots: <strong>100</strong></div>
                      <div>Maximum: <strong>300</strong></div>
                      <div style={{ marginTop: 4, color: '#ffcc00' }}>+20 Slot → <strong>1,000,000 CRD</strong></div>
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255,165,0,0.06)', borderRadius: 8, padding: 10 }}>
                    <div style={{ fontFamily: 'var(--font-title)', fontSize: 12, color: '#ffaa00', fontWeight: 800, marginBottom: 6 }}>📦 WAREHOUSE</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, lineHeight: 1.8, color: '#e0f4ff' }}>
                      <div>Starting Slots: <strong>200</strong></div>
                      <div>Maximum: <strong>600</strong></div>
                      <div style={{ marginTop: 4, color: '#ffcc00' }}>+50 Slot → <strong>2,500,000 CRD</strong></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'npc' && (
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>🏛️ NPC Database</h3>
              <p style={{ color: '#88aadd', fontFamily: 'var(--font-mono)', fontSize: 12, marginBottom: 12 }}>
                All NPCs are in <strong style={{ color: '#00e5ff' }}>NPC Base</strong> — the main service hub of Headquarters.
              </p>

              {/* 1. Weapon Master */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>⚔️ Weapon Master — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Weapon NPC</span></div>
                <ul style={styles.list}>
                  <li>Sells all Common grade Weapons.</li>
                </ul>
              </div>

              {/* 2. Armor Master */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🛡️ Armor Master — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Armor NPC</span></div>
                <ul style={styles.list}>
                  <li>Sells all Common grade Armor (Helmet, Armor, Gloves, Pants, Boots and Shield).</li>
                </ul>
              </div>

              {/* 3. Potion Merchant */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🧪 Potion Merchant — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Consumable NPC</span></div>
                <ul style={styles.list}>
                  <li>Sells HP Potions and FP Potions.</li>
                </ul>
              </div>

              {/* 4. Mining Supplier */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>⛏️ Mining Supplier — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Mining Supplier NPC</span></div>
                <ul style={styles.list}>
                  <li>Sells all Mining tools, Mining Batteries and the supplies needed for Trinity Core Mine.</li>
                </ul>
              </div>

              {/* 5. Eminence Quartermaster */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🎖️ Eminence Quartermaster — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Government Equipment NPC</span></div>
                <ul style={styles.list}>
                  <li>Sells Government Equipment (Eminence, Vice Eminence, Attack Council, Defense Council and Support Council Sets).</li>
                </ul>
              </div>

              {/* 6. Enchantment Master */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>✨ Enchantment Master — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Enhancement NPC</span></div>
                <ul style={styles.list}>
                  <li>Handles Enhancement/Enchanting for all Equipment.</li>
                </ul>
              </div>

              {/* 7. Craft Master */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🔨 Craft Master — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Crafting NPC</span></div>
                <ul style={styles.list}>
                  <li>Crafts Shards, Arcanites, Legendary Equipment and everything else in the crafting system.</li>
                </ul>
              </div>

              {/* 8. Warehouse Keeper */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>📦 Warehouse Keeper — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Warehouse NPC</span></div>
                <ul style={styles.list}>
                  <li>Stores all player items.</li>
                </ul>
              </div>

              {/* 9. Quest Manager */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>📜 Quest Manager — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Quest &amp; Job Promotion NPC</span></div>
                <ul style={styles.list}>
                  <li>Gives, receives and completes Quests.</li>
                  <li>Handles Job Class Promotion &amp; Reclass.</li>
                </ul>
              </div>

              {/* 10. Auction Manager */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>💰 Auction Manager — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Auction NPC</span></div>
                <ul style={styles.list}>
                  <li>Manages the Auction House: buying, selling and cancelling listings.</li>
                </ul>
              </div>

              {/* 11. Guild Manager */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🏰 Guild Manager — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Guild NPC</span></div>
                <ul style={styles.list}>
                  <li>Creates Guilds and manages all Guild features.</li>
                </ul>
              </div>

              {/* 12. Premium Shop Manager */}
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>💎 Premium Shop Manager — <span style={{ color: '#88aadd', fontSize: 13, fontWeight: 400 }}>Premium NPC</span></div>
                <ul style={styles.list}>
                  <li>Sells all Premium Shop items for NXC.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'system' && (
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>👤 Character Database</h3>
              
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🎮 Character Slot</div>
                <ul style={styles.list}>
                  <li><strong>1 ID = 1 Character</strong></li>
                  <li>There are no extra character slots.</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>✍️ Character Name</div>
                <ul style={styles.list}>
                  <li><strong>Name Length:</strong> 3-16 characters</li>
                  <li><strong>Allowed characters:</strong>
                    <ul style={{ paddingLeft: 16, marginTop: 4 }}>
                      <li>Letters (A-Z, a-z)</li>
                      <li>Numbers (0-9)</li>
                      <li>Special symbols: Dash (-), At-sign (@), Hash (#)</li>
                    </ul>
                  </li>
                  <li>Spaces and other symbols are not allowed.</li>
                </ul>
              </div>

              <h3 style={{ ...styles.sectionTitle, marginTop: '8px' }}>⚙️ System & Settings</h3>
              
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>⭐ Mail Database</div>
                <div style={styles.subTitle}>Examples:</div>
                <ul style={styles.list}>
                  <li>• Auction Return.</li>
                  <li>• Auction Sold.</li>
                  <li>• GM Reward.</li>
                  <li>• Event Reward.</li>
                  <li>• Compensation.</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🧪 Potion Database</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '4px' }}>
                    <span>⚪ Small HP Potion</span>
                    <span style={{ color: '#00ff88', textAlign: 'right' }}>+1,000 HP<br/><span style={{ fontSize: '11px', color: '#aaa' }}>2,500 CRD | CD: 3s</span></span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '4px' }}>
                    <span>🔵 Medium HP Potion</span>
                    <span style={{ color: '#00ff88', textAlign: 'right' }}>+2,500 HP<br/><span style={{ fontSize: '11px', color: '#aaa' }}>8,000 CRD | CD: 3s</span></span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '4px' }}>
                    <span>🔴 Large HP Potion</span>
                    <span style={{ color: '#00ff88', textAlign: 'right' }}>+5,000 HP<br/><span style={{ fontSize: '11px', color: '#aaa' }}>20,000 CRD | CD: 3s</span></span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '4px' }}>
                    <span>🔷 FP Potion</span>
                    <span style={{ color: '#00e5ff', textAlign: 'right' }}>+2,500 FP<br/><span style={{ fontSize: '11px', color: '#aaa' }}>10,000 CRD | CD: 3s</span></span>
                  </div>
                </div>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>✨ Enhancement System</div>
                <ul style={styles.list}>
                  <li><strong>Maximum Enhancement:</strong> +8</li>
                  <li><strong>Required Materials:</strong></li>
                  <ul style={{ paddingLeft: '16px', marginTop: '4px', marginBottom: '8px', color: '#ddd' }}>
                    <li>🪨 Arcanite x1</li>
                    <li>🛡️ Divine Crest</li>
                    <li>🍀 Lucky Relic <span style={{ color: '#aaa', fontStyle: 'italic' }}>(Optional - Increase Success Rate +10%)</span></li>
                  </ul>
                  <li><strong>Rules & Rates:</strong></li>
                  <ul style={{ paddingLeft: '16px', marginTop: '4px', marginBottom: '8px', color: '#ddd' }}>
                    <li>• Weapon Enhancement increases <strong>ATK</strong> (+10% per level).</li>
                    <li>• Armor/Shield Enhancement increases <strong>HP & DEF</strong> (+10% per level).</li>
                    <li>• <strong>Level +1 ~ +5 (Safe Levels)</strong>: Failure costs materials, but equipment remains safe.</li>
                    <li>• <strong>Level +6 ~ +8 (Destruction Levels)</strong>: Failure costs materials and <strong>DESTROYS</strong> the equipment.</li>
                    <li>• There is no downgrade mechanic. Lucky Relic does NOT prevent destruction.</li>
                  </ul>
                </ul>
                
                <div style={{ marginTop: '12px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr 2.5fr', gap: '4px', borderBottom: '1px solid rgba(255,255,255,0.2)', paddingBottom: '4px', color: '#00e5ff', fontWeight: 'bold', fontSize: '12px' }}>
                    <span>Level</span>
                    <span>Crest Cost</span>
                    <span>Success Rate (Base / Lucky)</span>
                  </div>
                  {[20, 40, 60, 80, 100, 120, 150, 200].map((cost, idx) => {
                    const baseRates = [100, 90, 70, 50, 35, 20, 10, 5]
                    const baseRate = baseRates[idx]
                    const luckyRate = Math.min(100, baseRate + 10)
                    return (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr 2.5fr', gap: '4px', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0', fontSize: '12px' }}>
                        <span>+{idx + 1}</span>
                        <span>x{cost}</span>
                        <span>{baseRate}% / <span style={{ color: '#00ff88' }}>{luckyRate}%</span></span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>👥 Friend / Social System</div>
                <ul style={styles.list}>
                  <li><strong>Friend Capacity:</strong> Up to 100 friends.</li>
                  <li><strong>Add Friend:</strong> Search for a Player ID in the Social tab, then click <strong>+ Add</strong>.</li>
                  <li><strong>Whisper &amp; Party:</strong> Send a direct message (Whisper) or invite a friend to your Party.</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🏰 Guild System &amp; Management</div>
                <ul style={styles.list}>
                  <li><strong>Creation Requirements:</strong> Minimum Level 30 and a fee of 10,000,000 CRD.</li>
                  <li><strong>Ranks &amp; Buffs:</strong>
                    <ul style={{ paddingLeft: 16, marginTop: 4 }}>
                      <li>👑 Guildmaster: HP +3%, ATK +3%, DEF +3%</li>
                      <li>⭐ Vice Guildmaster: HP +2%, ATK +2%, DEF +2%</li>
                      <li>👥 Member: Standard status</li>
                    </ul>
                  </li>
                  <li><strong>Guild Management:</strong> The Guildmaster can Accept or Reject applicants in the Applicants tab, Promote or Demote members, and Kick them.</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>👹 World Boss &amp; Pit Boss Encounters</div>
                <ul style={styles.list}>
                  <li><strong>Spawn Chance:</strong> Every grinding session and dungeon boss has a 15% chance to trigger a <strong>Pit Boss (World Boss)</strong>.</li>
                  <li><strong>Combat Mechanics:</strong> A Pit Boss has far higher HP and ATK than a normal boss.</li>
                  <li><strong>Profile Stats:</strong> Pit Boss kills are recorded in your character profile stats under <strong>World Boss Kill</strong>.</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>⚡ Premium Boosters &amp; Potions</div>
                <ul style={styles.list}>
                  <li><strong>EXP Booster:</strong> Multiplies grinding EXP by 2x (Double) or 3x (Triple) while the booster is active.</li>
                  <li><strong>Drop Rate Booster:</strong> Adds a drop rate bonus (+5% per booster) for rare items, potions and Arcanites.</li>
                  <li><strong>ATK &amp; DEF Potions:</strong> Instantly grants a massive +25% ATK and +25% DEF while the potion is active (3 minutes).</li>
                </ul>
              </div>

            </div>
          )}

          {tab === 'equip' && (
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>⚙️ Equipment Database</h3>
              
              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <button 
                  style={equipFaction === 'arctron' ? styles.subTabActive : styles.subTab}
                  onClick={() => setEquipFaction('arctron')}
                >Arctron</button>
                <button 
                  style={equipFaction === 'bionex' ? styles.subTabActive : styles.subTab}
                  onClick={() => setEquipFaction('bionex')}
                >Bionex</button>
                <button 
                  style={equipFaction === 'celestra' ? styles.subTabActive : styles.subTab}
                  onClick={() => setEquipFaction('celestra')}
                >Celestra</button>
                <button 
                  style={equipFaction === 'accessories' ? styles.subTabActive : styles.subTab}
                  onClick={() => setEquipFaction('accessories')}
                >Global (Acc)</button>
              </div>

              {equipFaction === 'arctron' && (
                <>
                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>⚔️ Free Weapons</div>
                    {arctronGears.genericWeapons && arctronGears.genericWeapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <div style={{ textAlign: 'right', fontSize: 12 }}>
                          <span style={{ color: '#00e5ff' }}>
                            {w.atk ? (String(w.atk).includes('-') ? `${w.atk} ATK` : `+${w.atk} ATK`) : ''}
                            {w.forceAtk ? (String(w.forceAtk).includes('-') ? ` / ${w.forceAtk} FORCE ATK` : ` / +${w.forceAtk} FORCE ATK`) : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🛡️ Armor Sets</div>
                    {arctronGears.armorSets.map((set, i) => (
                      <div key={i} style={{ marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                        <div style={{ color: '#00e5ff', fontWeight: 'bold' }}>{set.grade} - {set.name}</div>
                        <div style={{ fontSize: 12, color: '#aaa' }}>Pieces: {set.parts.join(', ')}</div>
                        <div style={{ fontSize: 12, color: '#f5a623' }}>[Stats still in development]</div>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>⚔️ Warrior Weapons</div>
                    {arctronGears.warrior.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🛡️ Warrior Shields</div>
                    {arctronGears.warrior.shields.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00ff88' }}>
                          {w.def ? `+${w.def} DEF ` : ''}
                          {w.defPct ? `+${w.defPct}% ADR ` : ''}
                          {w.dmgShieldRate ? `+${w.dmgShieldRate}% DSR ` : ''}
                          {w.dodge ? (w.dodge > 0 ? `+${w.dodge}% Dodge` : `${w.dodge}% Dodge`) : ''}
                          {w.special ? ` [Special: ${w.special}]` : ''}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🏹 Ranger Weapons</div>
                    {arctronGears.ranger.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🔧 Technician Weapons</div>
                    {arctronGears.technician.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>📿 Amulets</div>
                    {arctronGears.amulets.map((a, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '6px 0' }}>
                        {a.image && (
                          <img src={a.image} alt={a.name} style={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <div><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{a.grade}</span> {a.name}</div>
                          <div style={{ fontSize: 12, color: '#00ff88' }}>+{a.hp} HP / +{a.def} DEF</div>
                        </div>
                      </div>
                    ))}
                    <div style={{ fontSize: 11, color: '#f5a623', marginTop: 6 }}>[Drop source: not decided yet]</div>
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>💍 Rings</div>
                    {arctronGears.rings.map((r, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '6px 0' }}>
                        {r.image && (
                          <img src={r.image} alt={r.name} style={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <div><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{r.grade}</span> {r.name}</div>
                          <div style={{ fontSize: 12, color: '#00e5ff' }}>
                            {r.atk ? `+${r.atk} ATK` : ''}
                            {r.def ? ` / +${r.def} DEF` : ''}
                            {r.dodge ? ` / +${r.dodge} Dodge` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div style={{ fontSize: 11, color: '#f5a623', marginTop: 6 }}>[Drop source: not decided yet]</div>
                  </div>
                </>
              )}

              {equipFaction === 'bionex' && (
                <>
                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>⚔️ Free Weapons</div>
                    {bionexGears.genericWeapons && bionexGears.genericWeapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <div style={{ textAlign: 'right', fontSize: 12 }}>
                          <span style={{ color: '#00e5ff' }}>
                            {w.atk ? (String(w.atk).includes('-') ? `${w.atk} ATK` : `+${w.atk} ATK`) : ''}
                            {w.forceAtk ? (String(w.forceAtk).includes('-') ? ` / ${w.forceAtk} FORCE ATK` : ` / +${w.forceAtk} FORCE ATK`) : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🛡️ Armor Sets</div>
                    {bionexGears.armorSets.map((set, i) => (
                      <div key={i} style={{ marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                        <div style={{ color: '#00e5ff', fontWeight: 'bold' }}>{set.grade} - {set.name}</div>
                        <div style={{ fontSize: 12, color: '#aaa' }}>Pieces: {set.parts.join(', ')}</div>
                        <div style={{ fontSize: 12, color: '#f5a623' }}>[Stats still in development]</div>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>⚔️ Guardian Weapons</div>
                    {bionexGears.guardian.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🛡️ Guardian Shields</div>
                    {bionexGears.guardian.shields.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00ff88' }}>
                          {w.def ? `+${w.def} DEF ` : ''}
                          {w.defPct ? `+${w.defPct}% ADR ` : ''}
                          {w.dmgShieldRate ? `+${w.dmgShieldRate}% DSR ` : ''}
                          {w.dodge ? (w.dodge > 0 ? `+${w.dodge}% Dodge` : `${w.dodge}% Dodge`) : ''}
                          {w.special ? ` [Special: ${w.special}]` : ''}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🎯 Marksman Weapons</div>
                    {bionexGears.marksman.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🔧 Engineer Weapons</div>
                    {bionexGears.engineer.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🔮 Psion Weapons</div>
                    {bionexGears.psion.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>📿 Amulets</div>
                    {bionexGears.amulets.map((a, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '6px 0' }}>
                        {a.image && (
                          <img src={a.image} alt={a.name} style={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <div><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{a.grade}</span> {a.name}</div>
                          <div style={{ fontSize: 12, color: '#00ff88' }}>+{a.hp} HP / +{a.def} DEF</div>
                        </div>
                      </div>
                    ))}
                    <div style={{ fontSize: 11, color: '#f5a623', marginTop: 6 }}>[Drop source: not decided yet]</div>
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>💍 Rings</div>
                    {bionexGears.rings.map((r, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '6px 0' }}>
                        {r.image && (
                          <img src={r.image} alt={r.name} style={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <div><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{r.grade}</span> {r.name}</div>
                          <div style={{ fontSize: 12, color: '#00e5ff' }}>
                            {r.atk ? `+${r.atk} ATK` : ''}
                            {r.def ? ` / +${r.def} DEF` : ''}
                            {r.dodge ? ` / +${r.dodge} Dodge` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div style={{ fontSize: 11, color: '#f5a623', marginTop: 6 }}>[Drop source: not decided yet]</div>
                  </div>
                </>
              )}

              {equipFaction === 'celestra' && (
                <>
                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>⚔️ Free Weapons</div>
                    {celestraGears.genericWeapons && celestraGears.genericWeapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <div style={{ textAlign: 'right', fontSize: 12 }}>
                          <span style={{ color: '#00e5ff' }}>
                            {w.atk ? (String(w.atk).includes('-') ? `${w.atk} ATK` : `+${w.atk} ATK`) : ''}
                            {w.forceAtk ? (String(w.forceAtk).includes('-') ? ` / ${w.forceAtk} FORCE ATK` : ` / +${w.forceAtk} FORCE ATK`) : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🛡️ Armor Sets</div>
                    {celestraGears.armorSets.map((set, i) => (
                      <div key={i} style={{ marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                        <div style={{ color: '#00e5ff', fontWeight: 'bold' }}>{set.grade} - {set.name}</div>
                        <div style={{ fontSize: 12, color: '#aaa' }}>Pieces: {set.parts.join(', ')}</div>
                        <div style={{ fontSize: 12, color: '#f5a623' }}>[Stats still in development]</div>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>⚔️ Sentinel Weapons</div>
                    {celestraGears.sentinel.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🛡️ Sentinel Shields</div>
                    {celestraGears.sentinel.shields.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00ff88' }}>
                          {w.def ? `+${w.def} DEF ` : ''}
                          {w.defPct ? `+${w.defPct}% ADR ` : ''}
                          {w.dmgShieldRate ? `+${w.dmgShieldRate}% DSR ` : ''}
                          {w.dodge ? (w.dodge > 0 ? `+${w.dodge}% Dodge` : `${w.dodge}% Dodge`) : ''}
                          {w.special ? ` [Special: ${w.special}]` : ''}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🏹 Pathfinder Weapons</div>
                    {celestraGears.pathfinder.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🔮 Oracle Weapons</div>
                    {celestraGears.oracle.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>✨ Arcanist Weapons</div>
                    {celestraGears.arcanist.weapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00e5ff' }}>+{w.atk} ATK</span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>📿 Amulets</div>
                    {celestraGears.amulets.map((a, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '6px 0' }}>
                        {a.image && (
                          <img src={a.image} alt={a.name} style={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <div><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{a.grade}</span> {a.name}</div>
                          <div style={{ fontSize: 12, color: '#00ff88' }}>+{a.hp} HP / +{a.def} DEF</div>
                        </div>
                      </div>
                    ))}
                    <div style={{ fontSize: 11, color: '#f5a623', marginTop: 6 }}>[Drop source: not decided yet]</div>
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>💍 Rings</div>
                    {celestraGears.rings.map((r, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '6px 0' }}>
                        {r.image && (
                          <img src={r.image} alt={r.name} style={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <div><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{r.grade}</span> {r.name}</div>
                          <div style={{ fontSize: 12, color: '#00e5ff' }}>
                            {r.atk ? `+${r.atk} ATK` : ''}
                            {r.def ? ` / +${r.def} DEF` : ''}
                            {r.dodge ? ` / +${r.dodge} Dodge` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div style={{ fontSize: 11, color: '#f5a623', marginTop: 6 }}>[Drop source: not decided yet]</div>
                  </div>
                </>
              )}

              {equipFaction === 'accessories' && (
                <>
                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>⚔️ Free Weapons</div>
                    {accessoriesData.genericWeapons && accessoriesData.genericWeapons.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <div style={{ textAlign: 'right', fontSize: 12 }}>
                          <span style={{ color: '#00e5ff' }}>
                            {w.atk ? (String(w.atk).includes('-') ? `${w.atk} ATK` : `+${w.atk} ATK`) : ''}
                            {w.forceAtk ? (String(w.forceAtk).includes('-') ? ` / ${w.forceAtk} FORCE ATK` : ` / +${w.forceAtk} FORCE ATK`) : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>📿 Amulets (Universal — All Factions)</div>
                    {accessoriesData.amulets.map((a, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '6px 0' }}>
                        {a.image && (
                          <img src={a.image} alt={a.name} style={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <div><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{a.grade}</span> {a.name}</div>
                          <div style={{ fontSize: 12, color: '#00ff88' }}>+{a.hp} HP / +{a.def} DEF</div>
                        </div>
                      </div>
                    ))}
                    <div style={{ fontSize: 11, color: '#f5a623', marginTop: 6 }}>[Drop source: not decided yet]</div>
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>💍 Rings (Universal — All Factions)</div>
                    {accessoriesData.rings.map((r, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '6px 0' }}>
                        {r.image && (
                          <img src={r.image} alt={r.name} style={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <div><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{r.grade}</span> {r.name}</div>
                          <div style={{ fontSize: 12, color: '#00e5ff' }}>
                            {r.atk ? `+${r.atk} ATK` : ''}
                            {r.def ? ` / +${r.def} DEF` : ''}
                            {r.dodge ? ` / +${r.dodge} Dodge` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div style={{ fontSize: 11, color: '#f5a623', marginTop: 6 }}>[Drop source: not decided yet]</div>
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🛡️ Shields (Universal — All Nations)</div>
                    {accessoriesData.shields?.map((w, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '4px 0' }}>
                        <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> {w.name}</span>
                        <span style={{ color: '#00ff88' }}>
                          {w.def ? `+${w.def} DEF ` : ''}
                          {w.defPct ? `+${w.defPct}% ADR ` : ''}
                          {w.dmgShieldRate ? `+${w.dmgShieldRate}% DSR ` : ''}
                          {w.dodge ? (w.dodge > 0 ? `+${w.dodge}% Dodge` : `${w.dodge}% Dodge`) : ''}
                          {w.special ? ` [Special: ${w.special}]` : ''}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div style={styles.itemCard}>
                    <div style={styles.itemTitle}>🦸‍♂️ Capes / Boosters</div>
                    {accessoriesData.capes.map((w, i) => (
                      <div key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '8px 0', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span><span style={{ color: '#aaa', width: 70, display: 'inline-block' }}>{w.grade}</span> <strong>{w.name}</strong></span>
                          <span style={{ color: '#f5a623' }}>+{w.hp} HP / +{w.def} DEF / +{w.dodge}% Dodge</span>
                        </div>
                        {w.materials && (
                          <div style={{ paddingLeft: 70, fontSize: 12, color: '#9db2c2' }}>
                            <div style={{ marginBottom: 4 }}>
                              <span style={{ color: '#00e5ff' }}>{w.craft_cost ? 'Craft Cost' : 'Upgrade Cost'}:</span> {(w.craft_cost || w.upgrade_cost).toLocaleString()} CRD
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                              {w.materials.map((m, mi) => (
                                <span key={mi} style={{ background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: 4 }}>
                                  {m.name} x{m.qty}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}

            </div>
          )}

          {tab === 'zones' && (
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>🌍 Planet Novus Map & Monster Database</h3>
              
              <div style={{ fontSize: 13, color: '#aaa', fontStyle: 'italic', marginBottom: 8, borderLeft: '2px solid #00e5ff', paddingLeft: 8 }}>
                Level ranges for maps and dungeons, with their monsters, bosses and early item drops.
              </div>

              <h4 style={{ color: '#00e5ff', margin: '8px 0 4px 0', fontFamily: 'var(--font-title)', fontSize: '14px' }}>🟢 Leveling Maps (Lv. 1 - 66)</h4>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🟢 Map 1 - Lumora Fields (Lv. 1 - 12)</div>
                <div style={{ margin: '4px 0' }}><strong>Monsters:</strong> Puffling, Moss Hopper, Leaf Boar, Twig Imp</div>
                <div style={{ margin: '4px 0' }}><strong>World Boss:</strong> Lumora Behemoth</div>
                <div style={{ margin: '4px 0', color: '#00ff88' }}><strong>Early Drops:</strong> Weapon/Armor (Common, Advanced), Arcanite, Potion [S]</div>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🟡 Map 2 - Sylvaris Wilds (Lv. 13 - 25)</div>
                <div style={{ margin: '4px 0' }}><strong>Monsters:</strong> Fangclaw, Thornmaw, Sylvan Wolf, Vine Stalker</div>
                <div style={{ margin: '4px 0' }}><strong>World Boss:</strong> Sylvan Fanglord</div>
                <div style={{ margin: '4px 0', color: '#00ff88' }}><strong>Early Drops:</strong> Weapon/Armor (Advanced, Rare), Arcanite, Potion [M]</div>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🧡 Map 3 - Ferrum Expanse (Lv. 26 - 38)</div>
                <div style={{ margin: '4px 0' }}><strong>Monsters:</strong> Steel Hound, Scrap Golem, Iron Wasp, Machawarden</div>
                <div style={{ margin: '4px 0' }}><strong>World Boss:</strong> Iron Juggernaut</div>
                <div style={{ margin: '4px 0', color: '#00ff88' }}><strong>Early Drops:</strong> Weapon/Armor (Rare, Epic), Arcanite, Favor Talic, Potion [M/L]</div>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>❤️ Map 4 - Pyraxis Crater (Lv. 39 - 52)</div>
                <div style={{ margin: '4px 0' }}><strong>Monsters:</strong> Infernox, Flame Fiend, Lava Beetle, Magma Hound</div>
                <div style={{ margin: '4px 0' }}><strong>World Boss:</strong> Pyraxis Overlord</div>
                <div style={{ margin: '4px 0', color: '#00ff88' }}><strong>Early Drops:</strong> Weapon/Armor (Epic, Legendary), Arcanite, Ignorance Talic, Potion [L]</div>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>💜 Map 5 - Trinity Nexus (Lv. 53 - 66)</div>
                <div style={{ margin: '4px 0' }}><strong>Monsters:</strong> Trinity Sentinel, Core Phantom, Nexus Harbinger, Flux Avatar</div>
                <div style={{ margin: '4px 0' }}><strong>World Boss:</strong> Trinity Overlord</div>
                <div style={{ margin: '4px 0', color: '#00ff88' }}><strong>Early Drops:</strong> Weapon/Armor (Legendary, SSR), Arcanite, Divine Crest, Lucky Relic</div>
              </div>

              <h4 style={{ color: '#ff4444', margin: '16px 0 4px 0', fontFamily: 'var(--font-title)', fontSize: '14px' }}>💀 Battle Dungeons (Lv. 30+)</h4>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>💀 Dungeon 1 - Echo Burrow (Lv. 30+)</div>
                <div style={{ margin: '4px 0' }}><strong>Monsters:</strong> Burrow Scorpion, Echo Larva, Cave Imp</div>
                <div style={{ margin: '4px 0' }}><strong>Dungeon Boss:</strong> Burrow King</div>
                <div style={{ margin: '4px 0', color: '#00ff88' }}><strong>Early Drops:</strong> Weapon/Armor (Rare, Epic), Arcanite, Divine Crests, Lucky Relics, Cape Components</div>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🏜️ Dungeon 2 - Infernal Forge (Lv. 50+)</div>
                <div style={{ margin: '4px 0' }}><strong>Monsters:</strong> Forge Imp, Fire Slag, Ash Sentinel</div>
                <div style={{ margin: '4px 0' }}><strong>Dungeon Boss:</strong> Inferno Colossus</div>
                <div style={{ margin: '4px 0', color: '#00ff88' }}><strong>Early Drops:</strong> Weapon/Armor (Epic, Legendary), Arcanite, Divine Crests, Lucky Relics, Cape Components</div>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🧬 Dungeon 3 - Trinity Core Chamber (Lv. 65+)</div>
                <div style={{ margin: '4px 0' }}><strong>Monsters:</strong> Core Sentinel, Trinity Sentry, Flux Phantom</div>
                <div style={{ margin: '4px 0' }}><strong>Dungeon Boss:</strong> Trinity Guardian</div>
                <div style={{ margin: '4px 0', color: '#00ff88' }}><strong>Early Drops:</strong> Weapon/Armor (Legendary, SSR), Arcanite, Divine Crests, Lucky Relics, Cape Components</div>
              </div>

              <h4 style={{ color: '#ffcc00', margin: '16px 0 4px 0', fontFamily: 'var(--font-title)', fontSize: '14px' }}>⛏️ Mining Zone (Trinity Core Mine)</h4>
              <div style={{ fontSize: 12, color: '#aaa', fontStyle: 'italic', marginBottom: 8, borderLeft: '2px solid #ffcc00', paddingLeft: 8 }}>
                This zone is separate from the World Map & Dungeons above — open it from the MINE tab, not from the Target Zone picker on the BASE screen.
              </div>
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>⛏️ Trinity Core Mine</div>
                <div style={{ margin: '4px 0' }}><strong>Activity:</strong> Ore mining (Ignis, Virel, Kryos, Zephra, Umbrix) — not combat grinding.</div>
                <div style={{ margin: '4px 0' }}><strong>Mining Boss:</strong> Kaelgorath 🔮</div>
                <div style={{ margin: '4px 0', color: '#88aadd', fontSize: 12 }}>HP: 1,000,000,000 | ATK: 3,500 | DEF: 2,000 | CRIT: 25%</div>
                <ul style={{ ...styles.list, marginTop: 6 }}>
                  <li>👥 Must be fought in <strong>multiplayer</strong> or with a guild.</li>
                  <li>🏆 Drop <strong>Legendary Equipment</strong> eksklusif.</li>
                  <li>⏰ Respawns every <strong>24 hours</strong> server time.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'logic' && (
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>⚙️ Core Systems & Formulas (RF Classic)</h3>
              
              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>⚔️ Combat Engine</div>
                <ul style={styles.list}>
                  <li><strong>Hit Chance:</strong> Accuracy / (Accuracy + Target Dodge)</li>
                  <li><strong>Block Chance:</strong> Block / (Block + Attacker Ignore Block). On success, damage x50%.</li>
                  <li><strong>Damage (PATK/MATK):</strong> (Attack x Skill Multiplier) - Target DEF. Minimum 1.</li>
                  <li><strong>Critical:</strong> If random &lt;= Crit Rate, damage x150%.</li>
                  <li><strong>Random Variation:</strong> Final Damage varies between 95% ~ 105%.</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>📈 EXP & Leveling System</div>
                <ul style={styles.list}>
                  <li><strong>EXP Formula:</strong> Base EXP × Level Modifier × Server Rate × Event × Premium.</li>
                  <li><strong>Level Modifier Penalty:</strong>
                    <ul style={{ paddingLeft: 16, marginTop: 4 }}>
                      <li>Difference &gt;= 10 levels (stronger enemy): 150% EXP</li>
                      <li>Difference -4 to +4 levels (even match): 100% EXP</li>
                      <li>Difference &lt;= -10 levels (weaker enemy): 50% EXP</li>
                    </ul>
                  </li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>📦 Drop System & CRD</div>
                <ul style={styles.list}>
                  <li><strong>CRD Drop Formula:</strong> Base CRD × Level Modifier × Random(90%~110%) × Server Rate. Boss x5 ~ x20.</li>
                  <li><strong>Independent Loot Roll:</strong> Each item in the drop table is rolled separately (for example, Equip 5% and Potion 30% can drop together).</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🛡️ CP (Contribution Point) PvP</div>
                <ul style={styles.list}>
                  <li><strong>Requirement:</strong> Kill an enemy faction player with the Final Blow.</li>
                  <li><strong>Level Modifier:</strong> Killing a much higher level (+10 Lv) gives 150% CP. Killing a much lower level (-10 Lv) gives 50% CP.</li>
                  <li><strong>Anti-Farming:</strong> Killing the same player = 100% -&gt; 50% -&gt; 25% -&gt; 0% (resets every 30 minutes).</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>🐾 Spirit Ascension System</div>
                <ul style={styles.list}>
                  <li>An Ascension Spirit is <strong>an independent unit</strong> with its own HP, PATK/MATK, DEF and Level.</li>
                  <li>If the Spirit dies, the Player stays alive.</li>
                  <li>It earns its own EXP and has its own AI loop for attacking targets.</li>
                </ul>
              </div>

              <div style={styles.itemCard}>
                <div style={styles.itemTitle}>⛏️ Mining System</div>
                <ul style={styles.list}>
                  <li><strong>Interval:</strong> 5 seconds (Default).</li>
                  <li><strong>Cost:</strong> Uses Battery on every mining cycle.</li>
                  <li><strong>Reward:</strong> Rolled from the Node Drop Table (for example: Ore, Arcanite, Crystal). Stops automatically when the bag is full or the battery runs out.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'recipes' && (
            <div style={styles.section}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px dashed rgba(0,229,255,0.3)', paddingBottom: 8 }}>
                <h3 style={{ margin: 0, color: '#00e5ff', fontSize: 16 }}>🛠️ Crafting & Enhancement Recipes Database</h3>
                <span style={{ fontSize: 11, color: '#00ff88', background: 'rgba(0,255,136,0.1)', padding: '4px 8px', borderRadius: 4, border: '1px solid #00ff88' }}>
                  ⚡ Live Synchronized with Auditor Room
                </span>
              </div>
              <p style={{ color: '#aaa', fontSize: 13, margin: '4px 0 12px 0' }}>
                These are the crafting recipes and enhancement chances set directly by the Game Master / Admin:
              </p>

              {(!liveData?.recipes || liveData.recipes.length === 0) ? (
                <div style={{ padding: 40, textAlign: 'center', color: '#666', border: '1px dashed #333', borderRadius: 8 }}>
                  No special recipes have been published from the Auditor Room yet (`/rahasia-auditor`).
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                  {liveData.recipes.map((rec, idx) => (
                    <div key={idx} style={{ background: 'rgba(0,229,255,0.04)', border: '1px solid rgba(0,229,255,0.2)', borderRadius: 8, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: 8 }}>
                        <span style={{ color: '#fff', fontWeight: 'bold', fontSize: 15 }}>{rec.name || rec.id}</span>
                        <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 4, background: rec.grade === 'SSS' ? '#f00' : rec.grade === 'SR' ? '#a0f' : '#00e5ff', color: '#000', fontWeight: 'bold' }}>{rec.grade || 'Normal'}</span>
                      </div>

                      {rec.materials && rec.materials.length > 0 && (
                        <div>
                          <div style={{ fontSize: 12, color: '#7ab0d0', fontWeight: 'bold', marginBottom: 6 }}>📦 Required Materials:</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {rec.materials.map((mat, mIdx) => (
                              <span key={mIdx} style={{ fontSize: 11, background: 'rgba(255,255,255,0.08)', padding: '4px 8px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.15)', color: '#fff' }}>
                                • {mat.name || mat.id}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {rec.chances && (
                        <div>
                          <div style={{ fontSize: 12, color: '#7ab0d0', fontWeight: 'bold', marginBottom: 6 }}>🎲 Chances (Success / Destroy / Great / Bonus):</div>
                          <div style={{ display: 'flex', gap: 8, fontSize: 11 }}>
                            <span style={{ color: '#00ff88' }}>Success: {rec.chances.success}%</span> |
                            <span style={{ color: '#ff4444' }}>Destroy: {rec.chances.destroy}%</span> |
                            <span style={{ color: '#ffff00' }}>Great: {rec.chances.great}%</span> |
                            <span style={{ color: '#00e5ff' }}>Bonus: {rec.chances.bonus}%</span>
                          </div>
                        </div>
                      )}

                      {rec.stats && rec.stats.length > 0 && (
                        <div style={{ marginTop: 4 }}>
                          <div style={{ fontSize: 12, color: '#00ff88', fontWeight: 'bold' }}>✨ Bonus Stat Result:</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                            {rec.stats.map((s, sIdx) => (
                              <span key={sIdx} style={{ fontSize: 11, background: 'rgba(0,255,136,0.1)', color: '#00ff88', padding: '2px 6px', borderRadius: 4 }}>
                                {s.stat} +{s.val}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const styles = {
  overlay: {
    position: 'fixed', inset: 0, background: '#081020',
    display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
    zIndex: 1000, padding: 0
  },
  subTab: {
    flex: 1, padding: '6px 12px', background: 'rgba(255,255,255,0.05)', 
    border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4,
    color: '#7ab0d0', fontFamily: 'var(--font-title)', fontSize: 13,
    cursor: 'pointer', transition: 'all 0.2s'
  },
  subTabActive: {
    flex: 1, padding: '6px 12px', background: 'rgba(0,229,255,0.15)', 
    border: '1px solid #00e5ff', borderRadius: 4,
    color: '#fff', fontFamily: 'var(--font-title)', fontSize: 13, fontWeight: 'bold',
    cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 0 8px rgba(0,229,255,0.3)'
  },
  modal: {
    width: '100%', height: '100%', maxWidth: 'none', maxHeight: 'none',
    display: 'flex', flexDirection: 'column',
    background: '#081020', border: 'none',
    borderRadius: 0, overflow: 'hidden'
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '16px 20px', borderBottom: '1px solid rgba(0,229,255,0.2)',
    background: 'rgba(0,229,255,0.05)'
  },
  title: {
    margin: 0, fontFamily: 'var(--font-title)', fontSize: 18, color: '#00e5ff', letterSpacing: 1
  },
  closeIconBtn: {
    background: 'none', border: 'none', color: '#7ab0d0', fontSize: 20, cursor: 'pointer'
  },
  tabs: {
    display: 'flex', borderBottom: '1px solid rgba(0,229,255,0.1)'
  },
  tab: {
    flex: 1, padding: '12px 0', background: 'none', border: 'none',
    color: '#7ab0d0', fontFamily: 'var(--font-title)', fontWeight: 800,
    cursor: 'pointer', transition: 'all 0.2s', borderBottom: '2px solid transparent'
  },
  tabActive: {
    flex: 1, padding: '12px 0', background: 'rgba(0,229,255,0.1)', border: 'none',
    color: '#00e5ff', fontFamily: 'var(--font-title)', fontWeight: 800,
    cursor: 'pointer', transition: 'all 0.2s', borderBottom: '2px solid #00e5ff'
  },
  content: {
    padding: '16px 20px 120px 20px', overflowY: 'auto', flex: 1
  },
  section: {
    display: 'flex', flexDirection: 'column', gap: 16
  },
  sectionTitle: {
    margin: '0 0 8px 0', color: '#fff', fontSize: 16, borderBottom: '1px dashed rgba(255,255,255,0.2)', paddingBottom: 6
  },
  itemCard: {
    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 8, padding: 12, color: '#c0dff0', fontSize: 14, lineHeight: 1.5
  },
  itemTitle: {
    fontSize: 15, fontWeight: 'bold', color: '#fff', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6
  },
  subTitle: {
    fontSize: 13, fontWeight: 'bold', color: '#7ab0d0', marginBottom: 4
  },
  list: {
    margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6
  },
  note: {
    fontSize: 12, color: '#aaa', fontStyle: 'italic', paddingLeft: 4, borderLeft: '2px solid #555'
  }
}
