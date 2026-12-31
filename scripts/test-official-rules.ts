import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { momentumBonus, signedPercent, MOMENTUM_RULES } from '../lib/momentum'
import { getAllUpdates } from '../lib/data'
import { buildSearchIndex } from '../lib/searchIndex'

for (const [points,hit,normal,special] of [[10,10,5,2],[7,7,3,1],[5,5,2,1],[3,3,1,0],[0,0,0,0],[-3,-3,-1,0],[-5,-5,-2,-1],[-10,-10,-5,-2]]) {
  const bonus = momentumBonus(points)
  assert.equal(bonus.hit, hit)
  assert.equal(Math.trunc(bonus.normal) || 0, normal)
  assert.equal(Math.trunc(bonus.special) || 0, special)
}
assert.equal(momentumBonus(100).points,10)
assert.equal(momentumBonus(-100).points,-10)
assert.equal(momentumBonus(Number.NaN).points,0)
assert.equal(momentumBonus(5).normal,2.5)
assert.equal(momentumBonus(5).special,1.25)
assert.equal(signedPercent(-0.75,true),'0%')
assert.equal(signedPercent(2.5,true),'+2%')
assert.equal(MOMENTUM_RULES.decay,0.85)
assert.equal(MOMENTUM_RULES.events.find((e) => e.name === '遭招架反傷')?.attacker,-4)
assert.deepEqual(MOMENTUM_RULES.reset,['戰鬥結束','死亡','逃跑','打坐','吐納','斷線'])

type Note = { id: string; date: string; content: string; sourceFile?: string; sourceUrl?: string; verifiedAt?: string }
const updates: Note[] = JSON.parse(readFileSync(new URL('../data/updates.json',import.meta.url),'utf8'))
assert.equal(new Set(updates.map((u) => u.id)).size,updates.length)
const newNotes = [
  ['update-official-23-dec-2026', '23 Dec 2026', /每 3 小時[\s\S]*身法 ÷ 2[\s\S]*60%/],
  ['update-official-13-dec-2026', '13 Dec 2026', /每 30 分鐘[\s\S]*全服前三名[\s\S]*共 13 項/],
  ['update-official-07-dec-2026', '07 Dec 2026', /獨立的 50%[\s\S]*聽風斗笠[\s\S]*踏雪無痕靴[\s\S]*未公布減傷的觸發機率/],
  ['update-official-05-dec-2026', '05 Dec 2026', /每小時[\s\S]*兩倍[\s\S]*20,000 經驗[\s\S]*一小時內/],
  ['update-official-10-nov-2026', '10 Nov 2026', /1% 機率掉落三尸清心丸[\s\S]*10% 機率掉落潛能神丹[\s\S]*互斥/],
] as const
const sorted = getAllUpdates()
const searchIndex = buildSearchIndex()
for (const [id, date, rule] of newNotes) {
  const note = sorted.find((u) => u.id === id)
  assert.ok(note, id)
  assert.equal(note.date, date)
  assert.equal(note.sourceFile, 'official')
  assert.match(note.content, rule)
  assert.ok(searchIndex.some((entry) => entry.href === `/updates#${id}` && entry.group === '公告'))
}
assert.deepEqual(
  sorted.filter((note) => newNotes.some(([id]) => id === note.id)).map((note) => note.id),
  newNotes.map(([id]) => id),
)
const sept = updates.find((u) => u.id === 'update-official-02-sep-2026')!
assert.match(sept.content,/732,000,000/)
assert.match(sept.content,/2000–2800/)
assert.match(updates.find((u) => u.id === 'update-manual-15-jun-2026-0')!.content,/60 分鐘/)
assert.match(updates.find((u) => u.id === 'update-official-31-mar-2026')!.content,/火焰刀＋草上飛/)
assert.match(updates.find((u) => u.id === 'update-official-22-feb-2026')!.content,/5 分鐘/)
for (const u of updates.filter((u) => u.id.startsWith('update-official-'))) {
  assert.equal(u.sourceUrl,'https://eokatok.mystrikingly.com/')
  assert.ok(u.verifiedAt)
  assert.match(u.verifiedAt,/^\d{4}-\d{2}-\d{2}$/)
  assert.ok(Date.parse(u.verifiedAt) >= Date.parse(u.date), u.id)
}

const officialBossUpdate = '/updates#update-official-10-nov-2026'
const { quests } = JSON.parse(readFileSync(new URL('../data/quests_integrated.json',import.meta.url),'utf8'))
const worldBosses = quests.filter((q: { category?: string }) => q.category === '世界BOSS')
assert.equal(worldBosses.length,3)
for (const [bossId, gold, respawn] of [
  ['jiangshangyou',100,1], ['qiyunao',300,3], ['huogongtoutuo',1000,6],
] as const) {
  const boss = worldBosses.find((q: { id: string }) => q.id === `quest-world-boss-${bossId}`)
  assert.ok(boss, bossId)
  assert.ok(boss.rewards.includes(`${gold} 兩黃金（僅尾刀玩家獲得）`))
  assert.match(boss.rewards.join('\n'),/1% 三尸清心丸或 10% 潛能神丹，兩者互斥/)
  assert.ok(boss.notes.includes(`重生時間：${respawn} 小時`))
  assert.ok(boss.versionNotes.some((note: { date?: string; href?: string }) =>
    note.date === '2026-11-10' && note.href === officialBossUpdate))
}
console.log('Official-rule tests passed: quick-reference values, caps, rounding, provenance and latest updates.')
