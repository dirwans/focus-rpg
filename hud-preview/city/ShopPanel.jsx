/* Panel toko kutha: siji-siji NPC duwe menu dhewe. Aturan lan rega tetep saka gameStore; NpcModal lawas (app sing urip) ora disenggol. */
import { useEffect, useMemo, useRef, useState } from 'react'
import './shop.css'
import { useGameStore, addToInventory, resolveItemImage } from '../../src/store/gameStore'
import itemsRaw from '../../src/data/items.json'
import gearA from '../../src/data/arctron_gears.json'
import gearB from '../../src/data/bionex_gears.json'
import gearC from '../../src/data/celestra_gears.json'
import gearU from '../../src/data/universal_gears.json'

const ITEMS = [...(itemsRaw.items || []), ...(itemsRaw.materials || []), ...gearA, ...gearB, ...gearC, ...gearU], itemOf = (id) => ITEMS.find((i) => i.id === id)
const store = () => useGameStore.getState(), fmt = (n) => Math.round(n || 0).toLocaleString('en-US'), short = (n) => (n >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' : +(n / 1e3).toFixed(1) + 'K')
const qty = (i) => i.count || i.qty || 1, countOf = (inv, id) => inv.reduce((s, i) => s + (i.id === id ? qty(i) : 0), 0), clean = (n = '') => n.replace(/^\[\w+\]\s*/, '')
const RARE = { C: '#b9b3ae', U: '#6fd08c', R: '#5aa9ff', E: '#b98aff', S: '#ffb347', SR: '#ffb347', SSR: '#ff7a4d', L: '#ffb347' }

/* ---------- gambar ---------- */
const P = {
  weapon: 'M19 2 9 12l3 3L22 5V2zM8 13l-2 2 1 1-4 4 1 1 4-4 1 1 2-2z', shield: 'M12 2 4 5v6c0 5 3.500 9 8 11 4.500-2 8-6 8-11V5zm0 3 5 2v4c0 3.500-2 6.200-5 7.800z', helmet: 'M12 3c-5 0-8 3.500-8 8v6l5 4v-6l-2-1v-2l5 1 5-1v2l-2 1v6l5-4v-6c0-4.500-3-8-8-8z',
  armor: 'M8 3 3 6l1 6 3-1v9l5 2 5-2v-9l3 1 1-6-5-3-2 3h-4zm4 6 2 2-2 5-2-5z', pants: 'M6 3h12l1 18h-5l-2-11-2 11H5z', gloves: 'M7 3h8v8l3-3 2 2-4 7v4H7z', boots: 'M8 2h7v11l6 4v4H6l1-8z', cape: 'M8 3h8l4 17-4-2-4 3-4-3-4 2zm2 2-1 9 3 2 3-2-1-9z', staff: 'M12 2 8 6l3 4v12h2V10l3-4zm0 3 1.500 1.500L12 8l-1.500-1.500z', mantle: 'M8 3h8l5 7-4 2-1 9H8l-1-9-4-2z',
  ring: 'M9 2h6l1 3-2 2a7 7 0 1 1-4 0L8 5zm3 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', amulet: 'M4 2h2l6 9 6-9h2l-7 11 3 4-4 5-4-5 3-4z', crest: 'M12 2l8 5v10l-8 5-8-5V7zm0 4-4 2.500v5L12 18l4-4.500v-5z', relic: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
  box: 'M3 6l9-4 9 4v12l-9 4-9-4zm9 0L7 8v2l5 2 5-2V8z', gem: 'M6 3h12l4 6-10 13L2 9zm2 2L6 9h12l-2-4z', trade: 'M3 7h12V3l6 6-6 6v-4H3zm18 14H9v3l-6-6 6-6v4h12z', scroll: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zm3 4v2h8V7zm0 5v2h6v-2z', guild: 'M3 3h4v3h3V3h4v3h3V3h4v18h-7v-6h-4v6H3z', star: 'M12 2l3 7 7 .500-5.500 4.500 2 7.500L12 17l-6.500 4.500 2-7.500L2 9.500 9 9z', bolt: 'M13 2 4 14h6l-1 8 9-12h-6z',
}
const Ico = ({ n }) => <svg className="sp-ico" viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d={P[n] || P.box} /></svg>
const Flask = ({ c }) => <svg className="sp-flask" viewBox="0 0 48 48" aria-hidden="true"><path d="M19 5h10v4h-2v9l12 19c2 4 0 7-4 7H13c-4 0-6-3-4-7l12-19V9h-2z" fill="#1b2126" stroke="#aebac0" strokeWidth="2" /><path d="M17.500 28h13l6 10c1 2 0 4-2 4h-21c-2 0-3-2-2-4z" fill={c} /><path d="M20 31l-4 7" stroke="#fff" strokeWidth="2" opacity=".55" /></svg>
const slotIcon = (id = '') => ['helmet', 'armor', 'pants', 'gloves', 'boots', 'cape', 'staff', 'shield', 'mantle', 'ring', 'amulet', 'weapon'].find((k) => id.includes(k)) || 'box'
/** Gambar barang; sing gambare ora ana (utawa isih nyantol ing situs liya) diganti ikon. */
function Pic({ item, id, icon }) {
  const p = store().player, it = item || itemOf(id), [bad, setBad] = useState(false); let u = it && resolveItemImage(it, p.race, p.job)
  if (it?.type === 'armor' && p.race === 'arctron' && (!u || /^http/.test(u))) u = `/assets/arctron/def_warrior_armor_set_lv${[55, 42, 32].find((l) => (it.level || 1) >= l) || 1}/armor.png`
  if (it?.id === 'pot_hp' || it?.id === 'pot_fp') return <Flask c={it.id === 'pot_hp' ? '#e2463a' : '#3f8cf0'} />
  if (!u || bad || /^http/.test(u)) return <Ico n={icon || (it?.id === 'mat_divine_crest' ? 'crest' : it?.id === 'mat_lucky_relic' ? 'relic' : slotIcon((it?.id || '') + (it?.type || '')))} />
  return <img src={u} alt="" loading="lazy" onError={() => setBad(true)} />
}

/* ---------- potongan sing dienggo bareng ---------- */
const Price = ({ n, have, cur = 'CRD' }) => <span className={'sp-price' + (have < n ? ' no' : '')}>{fmt(n)}<small>{cur}</small></span>
const Head = ({ t, children }) => <h3 className="sp-h"><span>{t}</span>{children}</h3>
const Need = ({ id, name, own, need }) => <li className={own < need ? 'no' : ''}><i><Pic id={id} /></i><b>{name}</b><span>{fmt(own)}<small> of {fmt(need)}</small></span></li>
const Item = ({ pic, name, note, children, tone }) => <article className="sp-item" style={tone && { '--r': tone }}><i>{pic}</i><div><b>{name}</b>{note && <p>{note}</p>}</div>{children}</article>
/** Pesen saka gameStore (alert) dadi omongane NPC, dudu kothak browser. */
function hear(fn) { const old = window.alert; let msg = ''; window.alert = (m) => { msg = String(m) }; try { return [fn(), msg] } finally { window.alert = old } }

/** Tuku barang kanthi rega pasti (potion, piranti tambang): aturane padha karo toko potion lawas. */
function buyFixed(id, price) {
  const { player: p } = store(), it = itemOf(id); if (!it) return 'That item is out of stock.'; if ((p.resources.crd || 0) < price) return `You need ${fmt(price)} CRD for that.`
  if (p.inventory.length >= (p.inventorySlots || 100) && !p.inventory.some((i) => i.id === id && qty(i) < 99)) return 'Your bag is full. Free up a slot first.'
  useGameStore.setState((s) => ({ player: { ...s.player, inventory: addToInventory(s.player.inventory, it, 1), resources: { ...s.player.resources, crd: s.player.resources.crd - price }, savedAt: Date.now() } })); return ''
}

/* ---------- senjata lan armor ---------- */
const BASE = [125000, 225000, 450000, 900000, 1800000], LV = ['1-12', '13-25', '26-38', '39-52', '53-66']
const pool = (p, type) => ITEMS.filter((it) => { if (it.type !== type || it.rarity !== 'C' || it.level > p.level + 5) return false; const r = it.race && [].concat(it.race), j = it.job && [].concat(it.job); return !(r && !r.includes('All') && !r.includes(p.race)) && !(j && !j.includes(p.job)) }).sort((a, b) => (a.level || 1) - (b.level || 1))
const Ladder = ({ sec, mult = 1 }) => <ol className="sp-ladder">{BASE.map((b, i) => <li key={i} className={i === sec ? 'on' : ''}><b>Map {i + 1}</b><span>Lv.{LV[i]}</span><em>{short(b * mult)}</em></li>)}</ol>
function useGearBuy(say) { return (type, label) => { const had = new Set(store().player.inventory.map((i) => i.uid)), [ok, msg] = hear(() => store().buyFromNpc(type)), got = store().player.inventory.find((i) => !had.has(i.uid)); if (ok === false) say(msg || 'I cannot sell you that.', 'no'); else say(got ? `${clean(got.name)}. Wear it well.` : `One ${label}, in your bag.`, 'yes') } }

function Weapons({ p, say }) {
  const buy = useGearBuy(say), sec = Math.min((p.sector || 1) - 1, 4), list = useMemo(() => pool(p, 'weapon'), [p.level, p.race, p.job]), [i, set] = useState(list.length - 1), it = list[Math.min(i, list.length - 1)]
  return <><div className="sp-show"><i>{it && <Pic key={it.id} item={it} />}</i><div><b>{it ? clean(it.name).replace(/^Lv\.\d+ /, '') : 'Out of stock'}</b><p>Lv.{it?.level || 1} common. Attack +{it?.bonus?.atk || 0}</p></div></div>
    <Head t="On the rack">{list.length} possible</Head><div className="sp-rack">{list.map((w, k) => <button key={w.id} aria-pressed={k === i} aria-label={clean(w.name)} onClick={() => set(k)}><Pic item={w} /><small>Lv.{w.level || 1}</small></button>)}</div>
    <div className="sp-pay"><p>You get one of these at random.</p><Price n={BASE[sec]} have={p.resources.crd} /><button className="sp-go" onClick={() => buy('weapon', 'weapon')}>Buy a weapon</button></div>
    <Head t="Price by map" /><Ladder sec={sec} /></>
}
const PARTS = [['helmet', 'Helmet', 0.5], ['armor', 'Chest plate', 1], ['shield', 'Shield', 0.8], ['gloves', 'Gauntlets', 0.4], ['pants', 'Leg guard', 0.8], ['boots', 'Greaves', 0.4]]
function Armor({ p, say }) {
  const buy = useGearBuy(say), sec = Math.min((p.sector || 1) - 1, 4), [k, set] = useState(1), [type, label, mult] = PARTS[k], tops = useMemo(() => PARTS.map(([t]) => pool(p, t)), [p.level, p.race, p.job]), n = tops[k]
  return <><div className="sp-grid3">{PARTS.map(([t, l, m], i) => <button key={t} className="sp-tile" aria-pressed={i === k} onClick={() => set(i)}><i><Pic item={tops[i].at(-1)} icon={t} /></i><b>{l}</b><small>{short(BASE[sec] * m)}</small></button>)}</div>
    <div className="sp-pay"><p>One random common piece, up to Lv.{n.at(-1)?.level || 1}.</p><Price n={BASE[sec] * mult} have={p.resources.crd} /><button className="sp-go" onClick={() => buy(type, label.toLowerCase())}>Buy {label.toLowerCase()}</button></div>
    <Head t={label + ' price by map'} /><Ladder sec={sec} mult={mult} /></>
}

/* ---------- potion lan tambang ---------- */
function Fixed({ p, say, list }) {
  return <div className="sp-list">{list.map(([id, name, note, cost, line]) => <Item key={id} pic={<Pic id={id} />} name={name} note={<>{note}<br /><em>{fmt(countOf(p.inventory, id))} in your bag</em></>}><div className="sp-buy"><Price n={cost} have={p.resources.crd} /><button className="sp-go" onClick={() => { const e = buyFixed(id, cost); say(e || line, e ? 'no' : 'yes') }}>Buy<span className="sp-sr"> {name}</span></button></div></Item>)}</div>
}
const POTIONS = [['pot_hp', 'HP Potion', 'Restores 1,000 HP at once.', 2500, 'Freshly brewed. Mind the cork.'], ['pot_fp', 'FP Potion', 'Restores 2,500 FP at once.', 10000, 'That one tingles. Good sign.']]
const MINING = [['tool_mining_pickaxe', 'Mining Tool', 'Digs ore by hand.', 50000, 'Swing from the hip, not the wrist.'], ['tool_auto_mining', 'Auto Mining Tool', 'Keeps digging without you.', 150000, 'Let it do the hard work.'], ['pot_mining_battery_s', 'Battery S', 'One unit of mining fuel.', 25000, 'Enough for a short shift.'], ['pot_mining_battery_m', 'Battery M', 'Three units of mining fuel.', 60000, 'A full shift in a box.'], ['pot_mining_battery_l', 'Battery L', 'Ten units of mining fuel.', 150000, 'Heavy, but it lasts.']]

/* ---------- enchant ---------- */
const CREST = [20, 40, 60, 80, 100, 120, 150, 200], RATE = [100, 90, 70, 50, 35, 20, 10, 5], ARC = [['fury', '#ffc93d'], ['ruin', '#ff5a4a'], ['spirit', '#a96bff'], ['vital', '#4fdc8a'], ['guard', '#5aa9ff'], ['precision', '#e9edf2'], ['agility', '#4fe0e0'], ['focus', '#ff9a3d']]
function Enchant({ p, say }) {
  const slots = Object.entries(p.equipment || {}).filter(([s, i]) => i && !['amulet1', 'amulet2', 'ring1', 'ring2', 'ascension_arms'].includes(s)), [slot, setSlot] = useState(slots[0]?.[0] || ''), [arc, setArc] = useState('mat_arcanite_fury'), [relic, setRelic] = useState(false), [busy, setBusy] = useState(false), alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const it = p.equipment?.[slot]; if (!it) return <p className="sp-empty">You are not wearing any gear. Equip a piece, then come back.</p>
  const lv = it.enhancement || 0, max = lv >= 8, mat = it.arcanite_type || arc, own = countOf(p.inventory, mat), crest = countOf(p.inventory, 'mat_divine_crest'), luck = countOf(p.inventory, 'mat_lucky_relic'), rate = Math.min(100, (RATE[lv] || 0) + (relic ? 10 : 0) + ((p.pt?.production?.val || 0) >= 99 ? 3 : 0)), ok = !max && own >= 1 && crest >= CREST[lv] && (!relic || luck >= 1)
  const stat = [['Attack', 'atk'], ['Defense', 'def'], ['HP', 'hp']].filter(([, k]) => it.bonus?.[k]), at = (k, l) => fmt(Math.floor(it.bonus[k] * (1 + l * 0.1)))
  const go = () => { setBusy(true); say('Hold still. The current is rising...'); setTimeout(() => { if (!alive.current) return; const [r, msg] = hear(() => store().enhanceItem(slot, relic, mat)); setBusy(false); say(r?.status === 'success' ? `It held. Your gear is now +${r.level ?? lv + 1}.` : r?.status === 'fail' ? 'It slipped. The materials are gone, your gear is safe.' : r?.status === 'destroyed' ? 'It broke. I am sorry, that piece is gone.' : msg || 'I cannot work on that.', r?.status === 'success' ? 'yes' : 'no') }, 1000) }
  return <><div className="sp-rack">{slots.map(([s, i]) => <button key={s} aria-pressed={s === slot} aria-label={clean(i.name)} onClick={() => setSlot(s)}><Pic item={i} /><small>+{i.enhancement || 0}</small></button>)}</div>
    <div className={'sp-ench' + (busy ? ' busy' : '')}><i><Pic key={slot} item={it} /></i><div><b>{clean(it.name)}</b><ol className="sp-pips" aria-label={`Level ${lv} of 8`}>{RATE.map((_, i) => <li key={i} className={(i < lv ? 'on' : '') + (i >= 5 ? ' risk' : '')} />)}</ol>{stat.map(([n, k]) => <p key={k}>{n} <span>{at(k, lv)}</span>{!max && <em>{at(k, lv + 1)}</em>}</p>)}</div>{!max && <strong>{rate}%<small>chance</small></strong>}</div>
    {max ? <p className="sp-empty">This piece is at +8, the highest level.</p> : <>
      {!(it.arcanite_type && lv) && <><Head t="Arcanite" /><div className="sp-arc">{ARC.map(([n, c]) => <button key={n} aria-pressed={mat === 'mat_arcanite_' + n} style={{ '--r': c }} onClick={() => setArc('mat_arcanite_' + n)}><Pic id={'mat_arcanite_' + n} /><small>{n}</small></button>)}</div></>}
      <Head t="Materials" /><ul className="sp-need"><Need id={mat} name="Arcanite" own={own} need={1} /><Need id="mat_divine_crest" name="Divine Crest" own={crest} need={CREST[lv]} /></ul>
      <label className="sp-check"><input type="checkbox" checked={relic} onChange={(e) => setRelic(e.target.checked)} /><span>Add a Lucky Relic for +10% chance<small>{fmt(luck)} in your bag</small></span></label>
      <div className="sp-pay"><p className={lv >= 5 ? 'warn' : ''}>{lv >= 5 ? 'If this fails, the piece is destroyed.' : 'If this fails, the piece stays safe.'}</p><button className="sp-go" disabled={!ok || busy} onClick={go}>{busy ? 'Working...' : ok ? `Upgrade to +${lv + 1}` : 'Not enough materials'}</button></div></>}</>
}

/* ---------- craft ---------- */
const cap = (s) => s[0].toUpperCase() + s.slice(1)
const RECIPES = { Shards: ['common', 'rare', 'epic'].map((t, i) => ({ id: 'shard_' + t, name: cap(t) + ' Shard', need: [['ore_' + t, cap(t) + ' Ore', 5]], cost: [10000, 25000, 50000][i], run: () => store().craftShard(t) })), Arcanite: ARC.map(([n]) => ({ id: 'mat_arcanite_' + n, name: cap(n) + ' Arcanite', need: [['shard_epic', 'Epic Shard', 2]], cost: 100000, run: () => store().craftArcanite('mat_arcanite_' + n) })),
  Legendary: [['weapon', 'weapon', 6], ['armor', 'armor', 4], ['helmet', 'armor', 4], ['mantle', 'armor', 4], ['gloves', 'armor', 4], ['boots', 'armor', 4], ['shield', 'armor', 4], ['ring', 'ring', 5], ['amulet', 'amulet', 5], ['cape', 'cape', 5]].map(([n, b, s]) => ({ id: 'leg_' + n, icon: n, name: 'Legendary ' + cap(n), need: [['mat_epic_' + b, 'Epic ' + cap(b), 1], ['shard_epic', 'Epic Shard', s * 5]], cost: 0, run: () => store().craftLegendary('leg_' + n) })) }
const Tabs = ({ list, on, set }) => <div className="sp-tabs" role="tablist">{list.map((t) => <button key={t} role="tab" aria-selected={t === on} onClick={() => set(t)}>{t}</button>)}</div>
function Craft({ p, say }) {
  const [tab, setTab] = useState('Shards'), [id, setId] = useState('shard_common'), r = RECIPES[tab].find((x) => x.id === id) || RECIPES[tab][0], ok = r.need.every(([m, , n]) => countOf(p.inventory, m) >= n) && p.resources.crd >= r.cost
  return <><Tabs list={Object.keys(RECIPES)} on={tab} set={(t) => { setTab(t); setId(RECIPES[t][0].id) }} /><div className="sp-rack wide">{RECIPES[tab].map((x) => <button key={x.id} aria-pressed={x === r} onClick={() => setId(x.id)}>{x.icon ? <Ico n={x.icon} /> : <Pic id={x.id} />}<small>{x.name.replace(/^Legendary | Arcanite$| Shard$/g, '')}</small></button>)}</div>
    <Head t={r.name} /><ul className="sp-need">{r.need.map(([m, n, q]) => <Need key={m} id={m} name={n} own={countOf(p.inventory, m)} need={q} />)}</ul>
    <div className="sp-pay">{r.cost ? <><p>Forge fee</p><Price n={r.cost} have={p.resources.crd} /></> : <p>No forge fee for legendary work.</p>}<button className="sp-go" disabled={!ok} onClick={() => { const [q] = hear(r.run); say(q?.ok ? `Still hot. One ${r.name}, as promised.` : q?.msg || 'The forge refused it.', q?.ok ? 'yes' : 'no') }}>{ok ? 'Craft it' : 'Not enough materials'}</button></div></>
}

/* ---------- gudang ---------- */
function Warehouse({ p, say }) {
  const [side, set] = useState('Bag'), bag = side === 'Bag', list = bag ? p.inventory : p.warehouse || [], sizes = { Bag: [p.inventory.length, p.inventorySlots || 100, 300, 20, 1e6, 'upgradeInventorySlots'], Vault: [(p.warehouse || []).length, p.warehouseSlots || 200, 600, 50, 2.5e6, 'upgradeWarehouseSlots'] }, [used, size, top, add, cost, fn] = sizes[side]
  const move = (i) => { const n = list.length, [, m] = hear(() => store()[bag ? 'depositToWarehouse' : 'withdrawFromWarehouse'](i.uid)); const now = (bag ? store().player.inventory : store().player.warehouse || []).length; say(now < n ? (bag ? `${clean(i.name)}, locked away.` : `${clean(i.name)}, back in your bag.`) : m || 'There is no room for that.', now < n ? 'yes' : 'no') }
  return <><Tabs list={['Bag', 'Vault']} on={side} set={set} /><div className="sp-size"><span>{used} of {size} slots used</span><i style={{ '--v': used / size }} /></div>
    {list.length ? <div className="sp-list tight">{list.map((i) => <Item key={i.uid} tone={RARE[i.rarity]} pic={<Pic item={i} />} name={clean(i.name) + (i.enhancement ? ' +' + i.enhancement : '')} note={cap(i.type || 'item') + (qty(i) > 1 ? ', ' + qty(i) + ' pieces' : '')}><button className="sp-alt" onClick={() => move(i)}>{bag ? 'Store' : 'Take out'}</button></Item>)}</div> : <p className="sp-empty">{bag ? 'Your bag is empty.' : 'Your vault is empty. Store something from your bag.'}</p>}
    <div className="sp-pay"><p>{size >= top ? `Your ${side.toLowerCase()} is at its largest size.` : `Add ${add} slots to your ${side.toLowerCase()}`}</p>{size < top && <><Price n={cost} have={p.resources.crd} /><button className="sp-go" onClick={() => { const [, m] = hear(() => store()[fn]()); say(m || `Done. ${add} more slots for you.`, m ? 'no' : 'yes') }}>Expand</button></>}</div></>
}

/* ---------- lawang menyang layar liya ---------- */
const Door = ({ icon, title, text, facts, label, go }) => <div className="sp-door"><Ico n={icon} /><h2>{title}</h2><p>{text}</p>{facts && <dl>{facts.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}{label && <button className="sp-go" onClick={go}>{label}</button>}</div>
const leave = (screen) => () => store().setScreen(screen) // CityApp ngganti jendhelane dhewe; yen ditutup saka kene, layare malah bali menyang kutha

/* ---------- eminence ---------- */
const S6 = ['helmet', 'armor', 'gloves', 'pants', 'boots', 'cape'], SETS = [['Eminence', 'eminence', 'eminence', 1e8, 'Attack +100, Defense +100, HP +2,000, Crit +2%', [...S6, 'staff'], '#f0b04a'], ['Vice', 'vice_eminence', 'vice', 7.5e7, 'Attack +80, Defense +80, HP +1,500, Crit +1%', S6, '#d8c48a'], ['Attack', 'council_atk', 'council_atk', 5e7, 'Attack +100, Defense +50, HP +1,200', S6, '#ff6a55'], ['Defense', 'council_def', 'council_def', 5e7, 'Attack +50, Defense +100, HP +1,200', S6, '#5aa9ff'], ['Support', 'council_sup', 'council_sup', 5e7, 'Attack +70, Defense +70, HP +1,200', S6, '#55d6a0']]
function Eminence({ p, say }) {
  const [t, set] = useState('Eminence'), [name, , pre, cost, bonus, parts, tone] = SETS.find((s) => s[0] === t), has = (id) => p.inventory.some((i) => i.id === id) || Object.values(p.equipment || {}).some((e) => e?.id === id), n = parts.filter((x) => has(pre + '_' + x)).length
  return <><Tabs list={SETS.map((s) => s[0])} on={t} set={set} /><div className="sp-set" style={{ '--r': tone }}><b>{name} set<span>{n} of {parts.length} owned</span></b><p>Full set: {bonus}</p></div>
    <div className="sp-list tight">{parts.map((x) => { const id = pre + '_' + x, c = x === 'staff' ? 2e8 : cost, own = has(id); return <Item key={id} tone={tone} pic={<Ico n={x} />} name={x === 'staff' ? 'Leadership Staff' : cap(x)} note={<Price n={c} have={own ? c : p.resources.crd} />}><button className={own ? 'sp-alt' : 'sp-go'} disabled={own || p.resources.crd < c} onClick={() => { const [r] = hear(() => store().buySetItem(id)); say(r?.ok ? 'Signed and sealed. Represent us well.' : r?.msg || 'Request denied.', r?.ok ? 'yes' : 'no') }}>{own ? 'Owned' : 'Buy'}</button></Item> })}</div></>
}

/* ---------- guild ---------- */
const UP = [0, 1e7, 2e7, 4e7, 8e7, 1.5e8, 3e8, 5e8, 7.5e8, 1e9], PERK = { Guildmaster: '+3% HP, attack and defense', 'Vice Guildmaster': '+2% HP, attack and defense', Member: 'No bonus' }
function Guild({ p, say }) {
  const g = p.guild, [name, setName] = useState(''), [tab, setTab] = useState('Overview'), [kick, setKick] = useState(null)
  if (!g) { const lv = p.level >= 30, rich = p.resources.crd >= 1e7, ok = lv && rich && name.trim().length >= 3
    return <><Head t="Found a guild" /><ul className="sp-terms"><li className={lv ? '' : 'no'}><b>Level 30</b><span>You are level {p.level}</span></li><li className={rich ? '' : 'no'}><b>10,000,000 CRD</b><span>You have {fmt(p.resources.crd)}</span></li></ul>
      <Head t="Rank bonuses" /><ul className="sp-terms plain">{Object.entries(PERK).map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</ul>
      <label className="sp-field">Guild name<input value={name} maxLength={16} placeholder="3 to 16 letters" onKeyDown={(e) => e.key !== 'Escape' && e.stopPropagation()} onChange={(e) => setName(e.target.value)} /></label>
      <button className="sp-go full" disabled={!ok} onClick={() => { const n = name.trim(); say(store().createGuild(n) ? `${n}. The banner is yours, Guildmaster.` : 'The council says no.', store().player.guild ? 'yes' : 'no') }}>{!lv ? 'Reach level 30 first' : !rich ? 'Not enough CRD' : 'Found the guild'}</button></> }
  const boss = g.role === 'Guildmaster', cost = UP[g.level], list = g.membersList || [{ id: 'gm', name: p.username || p.name, role: 'Guildmaster', level: p.level, online: true }]
  return <><div className="sp-set"><b>{g.name}<span>Level {g.level}</span></b><p>You are {g.role}. {PERK[g.role]}</p></div><Tabs list={boss ? ['Overview', 'Members', 'Applicants'] : ['Overview', 'Members']} on={tab} set={setTab} />
    {tab === 'Overview' && <><div className="sp-size"><span>{g.members} of {15 + g.level * 5} members</span><i style={{ '--v': g.members / (15 + g.level * 5) }} /></div>{boss && (g.level < 10 ? <div className="sp-pay"><p>Upgrade to level {g.level + 1}</p><Price n={cost} have={p.resources.crd} /><button className="sp-go" disabled={p.resources.crd < cost} onClick={() => say(store().upgradeGuild() ? 'Our hall grows.' : 'Not yet.', 'yes')}>Upgrade</button></div> : <p className="sp-empty">Your guild is at the highest level.</p>)}</>}
    {tab === 'Members' && <div className="sp-list tight">{list.map((m) => <Item key={m.id} pic={<Ico n={m.role === 'Member' ? 'shield' : 'star'} />} name={`${m.name}, Lv.${m.level}`} note={`${m.role}, ${m.online !== false ? 'online' : 'offline'}`}>{boss && m.id !== 'gm' && <div className="sp-two"><button className="sp-alt" onClick={() => store().promoteMember(m.id)}>{m.role === 'Member' ? 'Promote' : 'Demote'}</button><button className="sp-alt bad" onClick={() => { if (kick !== m.id) return setKick(m.id); store().kickMember(m.id); setKick(null); say(`${m.name} is out.`) }}>{kick === m.id ? 'Confirm' : 'Remove'}</button></div>}</Item>)}</div>}
    {tab === 'Applicants' && (g.applicants?.length ? <div className="sp-list tight">{g.applicants.map((a) => <Item key={a.id} pic={<Ico n="shield" />} name={`${a.name}, Lv.${a.level}`} note="Wants to join"><div className="sp-two"><button className="sp-go" onClick={() => { store().acceptApplicant(a.id); say(`Welcome, ${a.name}.`, 'yes') }}>Accept</button><button className="sp-alt bad" onClick={() => store().rejectApplicant(a.id)}>Decline</button></div></Item>)}</div> : <p className="sp-empty">No one is waiting to join.</p>)}</>
}

/** Salam pambuka lan menu saben NPC. */
export const SHOPS = {
  arsenal_keeper: ['Every warrior needs a reliable blade. Look at the rack.', Weapons], armory_keeper: ['A good plate saves your life. Which part are you missing?', Armor], potion_merchant: ['Red mends the frame, blue wakes the core. How many?', (q) => <Fixed {...q} list={POTIONS} />], mining_supplier: ['Going down to the Trinity Core? Not without fuel.', (q) => <Fixed {...q} list={MINING} />],
  forge_master: ['Give me your gear and the sacred stones. I will push it further.', Enchant], master_artisan: ['Bring me rare parts and I will bring the fire.', Craft], vault_keeper: ['Nothing leaves this vault without your word.', Warehouse],
  trade_broker: ['Pilots all over the galaxy are bidding. Shall we?', () => <Door icon="trade" title="Auction House" text="Buy and sell gear, capes and materials with other pilots." label="Enter the auction" go={leave('trade')} />],
  premium_shop_mgr: ['Only the finest pieces here. NXC accepted.', ({ p }) => <Door icon="gem" title="Premium collection" text="Boosts, looks and rare supplies, paid with NXC." facts={[['Your NXC', fmt(p.resources.nxc)]]} label="See the collection" go={leave('premium')} />],
  guild_steward: ['A banner needs a name, and someone to carry it.', Guild], grand_warden: ['The mission board is still being wired. Come back soon.', () => <Door icon="scroll" title="Mission board" text="Guild and faction quests will open here. They are not ready yet." />], eminence_qm: ['Council equipment. Papers first, then the armor.', Eminence],
}
export default function ShopPanel({ npc, say }) { const p = useGameStore((s) => s.player), Body = SHOPS[npc][1]; return <div className="sp"><div className="sp-top"><span>Your credits</span><b>{fmt(p.resources.crd)}<small>CRD</small></b></div><div className="sp-body"><Body p={p} say={say} /></div></div> }
