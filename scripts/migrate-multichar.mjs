// Idempotent migration: data/save_<username>.json -> data/accounts/<username>.json + data/chars/<username>/c_1.json
// Never deletes or modifies legacy save_<username>.json or users.json files.
// Usage: node scripts/migrate-multichar.mjs [--data-dir <path>]
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const dirIdx = args.indexOf('--data-dir')
const DATA_DIR = path.resolve(dirIdx >= 0 && args[dirIdx + 1] ? args[dirIdx + 1] : path.join(process.cwd(), 'data'))
const ACCOUNTS_DIR = path.join(DATA_DIR, 'accounts')
const CHARS_DIR = path.join(DATA_DIR, 'chars')
const USERS_FILE = path.join(DATA_DIR, 'users.json')

const today = new Date().toISOString().slice(0, 10)
const BACKUP_DIR = path.join(path.dirname(DATA_DIR), `${path.basename(DATA_DIR)}_backup_${today}`)

function safeId(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9._-]/g, '_')
}

if (!fs.existsSync(DATA_DIR)) {
  console.error(`[migrate] data dir not found: ${DATA_DIR}`)
  process.exit(1)
}

// 1. Backup data/ before writing anything (once per date)
if (!fs.existsSync(BACKUP_DIR)) {
  fs.cpSync(DATA_DIR, BACKUP_DIR, { recursive: true })
  console.log(`[migrate] backup created: ${BACKUP_DIR}`)
} else {
  console.log(`[migrate] backup already exists: ${BACKUP_DIR}`)
}

fs.mkdirSync(ACCOUNTS_DIR, { recursive: true })
fs.mkdirSync(CHARS_DIR, { recursive: true })

// 2. Load users.json (optional metadata source: passwordHash, salt, googleId, createdAt)
let users = []
try {
  users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'))
} catch {
  users = []
}
const userByLower = new Map(users.map((u) => [String(u.username || '').toLowerCase(), u]))

// 3. Migrate every save_<username>.json (idempotent — skip if account file already exists)
const saveFiles = fs.readdirSync(DATA_DIR).filter((f) => f.startsWith('save_') && f.endsWith('.json')).sort()
let migrated = 0
let skipped = 0
let failed = 0
const nowIso = new Date().toISOString()

for (const file of saveFiles) {
  const username = file.slice(5, -5)
  const key = safeId(username)
  const accPath = path.join(ACCOUNTS_DIR, `${key}.json`)
  if (fs.existsSync(accPath)) {
    skipped++
    continue
  }
  try {
    const saveRaw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'))
    const userRec = userByLower.get(username.toLowerCase()) || {}
    const charId = 'c_1'
    const charDir = path.join(CHARS_DIR, key)
    fs.mkdirSync(charDir, { recursive: true })

    const createdAt = saveRaw.createdAt || userRec.createdAt || nowIso
    const lastPlayedAt = saveRaw.savedAt ? new Date(saveRaw.savedAt).toISOString() : nowIso
    const charData = {
      ...saveRaw,
      id: charId,
      name: saveRaw.name || username,
      server: saveRaw.server || 'default',
      createdAt,
      lastPlayedAt,
    }
    fs.writeFileSync(path.join(charDir, `${charId}.json`), JSON.stringify(charData, null, 2))

    const accountData = {
      username: userRec.username || username,
      passwordHash: userRec.passwordHash ?? null,
      salt: userRec.salt ?? null,
      googleId: userRec.googleId ?? null,
      createdAt: userRec.createdAt || createdAt,
      characters: [charId],
      lastCharId: charId,
    }
    fs.writeFileSync(accPath, JSON.stringify(accountData, null, 2))
    migrated++
  } catch (err) {
    failed++
    console.error(`[migrate] failed ${file}:`, err.message)
  }
}

console.log(JSON.stringify({
  dataDir: DATA_DIR,
  backupDir: BACKUP_DIR,
  totalSaves: saveFiles.length,
  migrated,
  skipped,
  failed,
}, null, 2))
