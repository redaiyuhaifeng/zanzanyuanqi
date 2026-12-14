import { CARDS, RARITY_META } from '../data/cards'
import { PITY_EVERY, RARITY_WEIGHTS } from './constants'

// 稀有度抽取：普通 70% / 稀有 25% / 限定 5%
export function pickRarity({ forceRare = false, random = Math.random } = {}) {
  if (forceRare) {
    const rareWeight = RARITY_WEIGHTS.rare
    const limitedWeight = RARITY_WEIGHTS.limited
    return random() * (rareWeight + limitedWeight) < rareWeight ? 'rare' : 'limited'
  }

  const roll = random() * 100
  if (roll < RARITY_WEIGHTS.common) return 'common'
  if (roll < RARITY_WEIGHTS.common + RARITY_WEIGHTS.rare) return 'rare'
  return 'limited'
}

// 抽一张卡：优先没获得的；整档都收齐了才允许重复
// 保底简化实现：每第 PITY_EVERY 次开盒强制稀有及以上，规则集中在这里，日后可替换
export function drawCard({
  ownedIds = [],
  openedCount = 0,
  forceRare = false,
  random = Math.random,
} = {}) {
  const nextIndex = openedCount + 1
  const isPity = !forceRare && nextIndex % PITY_EVERY === 0
  const rarity = pickRarity({ forceRare: forceRare || isPity, random })

  // 稀有度先按「普通」统一，稀有档暂时抽不到卡；池子为空时回退到全部卡，避免报错
  const rarityPool = CARDS.filter((card) => card.rarity === rarity)
  const pool = rarityPool.length ? rarityPool : CARDS
  const unowned = pool.filter((card) => !ownedIds.includes(card.id))
  const candidates = unowned.length > 0 ? unowned : pool
  const card = candidates[Math.floor(random() * candidates.length)]

  return {
    card,
    rarity: card.rarity,
    rarityMeta: RARITY_META[card.rarity],
    pity: isPity,
  }
}

// 距离下一次保底还差几次
export function drawsUntilPity(openedCount = 0) {
  const remainder = openedCount % PITY_EVERY
  return remainder === 0 ? PITY_EVERY : PITY_EVERY - remainder
}
