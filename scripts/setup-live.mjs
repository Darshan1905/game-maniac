#!/usr/bin/env node
/**
 * Paste Firebase web config → writes .env, builds, deploys hosting + rules.
 *
 *   node scripts/setup-live.mjs
 */
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function parseConfig(raw) {
  const cleaned = raw
    .replace(/^\s*(?:const|var|let)\s+firebaseConfig\s*=\s*/, '')
    .replace(/;\s*$/, '')
    .trim()
  const jsonish = cleaned
    .replace(/([,{]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
    .replace(/'/g, '"')
  return JSON.parse(jsonish)
}

console.log(`
Game Maniac — go live
---------------------
1. Open https://console.firebase.google.com/  (sign in as gamemaniac2k26@gmail.com)
2. Create project (or open existing)
3. Build → Firestore Database → Create database (test mode is fine)
4. Gear → Project settings → Your apps → Web </> → Register "Game Maniac"
5. Copy the firebaseConfig { ... } block
`)

const rl = createInterface({ input: process.stdin, output: process.stdout })
console.log('Paste firebaseConfig below. When finished, press Enter on an empty line:\n')

const lines = []
await new Promise((resolve) => {
  rl.on('line', (line) => {
    if (line.trim() === '' && lines.some((l) => l.includes('}'))) {
      rl.close()
      resolve()
      return
    }
    lines.push(line)
  })
})

let config
try {
  config = parseConfig(lines.join('\n'))
} catch (err) {
  console.error('Could not parse config:', err.message)
  process.exit(1)
}

if (!config.apiKey || !config.projectId || !config.appId) {
  console.error('Config missing apiKey / projectId / appId')
  process.exit(1)
}

writeFileSync(
  join(root, '.env'),
  `VITE_FIREBASE_API_KEY=${config.apiKey}
VITE_FIREBASE_AUTH_DOMAIN=${config.authDomain || ''}
VITE_FIREBASE_PROJECT_ID=${config.projectId}
VITE_FIREBASE_STORAGE_BUCKET=${config.storageBucket || ''}
VITE_FIREBASE_MESSAGING_SENDER_ID=${config.messagingSenderId || ''}
VITE_FIREBASE_APP_ID=${config.appId}
`,
)

writeFileSync(
  join(root, '.firebaserc'),
  JSON.stringify({ projects: { default: config.projectId } }, null, 2) + '\n',
)

console.log(`\nSaved .env for project ${config.projectId}`)
console.log('Building…')
let r = spawnSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit', shell: true })
if (r.status !== 0) process.exit(r.status || 1)

console.log('\nDeploying (needs: firebase login)…')
r = spawnSync('firebase', ['deploy', '--only', 'firestore:rules,hosting'], {
  cwd: root,
  stdio: 'inherit',
  shell: true,
})
if (r.status !== 0) {
  console.error('\nIf deploy failed, run in this folder:\n  firebase login\n  npm run deploy\n')
  process.exit(r.status || 1)
}

console.log('\nLive. Use the Hosting URL on every phone / PC. Data syncs in the cloud.')
