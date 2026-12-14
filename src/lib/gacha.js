import { CARDS, RARITY_META } from '../data/cards'
import { BADGES, ENERGY_QUALITY_RATE, FIGURE_SERIES } from '../data/collection'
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

// 池子里优先抽没获得的，整池收齐后才允许重复
function pickUnownedFirst(pool, ownedIds, random) {
  const unowned = pool.filter((item) => !ownedIds.has(item.id))
  const candidates = unowned.length > 0 ? unowned : pool
  return candidates[Math.floor(random() * candidates.length)]
}

// 先按 1% 元气 / 99% 普通定品质，再在该品质池里抽
function pickByQuality(normalPool, energyPool, ownedIds, random) {
  const wantEnergy = random() < ENERGY_QUALITY_RATE && energyPool.length > 0
  return pickUnownedFirst(wantEnergy ? energyPool : normalPool, ownedIds, random)
}

// 店铺拆开：盲卡只出卡牌、盲袋只出徽章、盲盒只出手办
// 卡牌与徽章按品质概率抽；手办不区分品质，直接从未获得里抽
export function drawShopItem(kind, ownedIds = new Set(), random = Math.random) {
  if (kind === 'card') {
    const normal = CARDS.filter((card) => card.quality !== 'energy')
    const energy = CARDS.filter((card) => card.quality === 'energy')
    const card = pickByQuality(normal, energy, ownedIds, random)
    return { itemType: 'card', itemId: card.id, quality: card.quality || 'normal', card }
  }

  if (kind === 'bag') {
    const normal = BADGES.filter((badge) => badge.quality !== 'energy')
    const energy = BADGES.filter((badge) => badge.quality === 'energy')
    const badge = pickByQuality(normal, energy, ownedIds, random)
    return { itemType: 'badge', itemId: badge.id, quality: badge.quality || 'normal', badge }
  }

  if (kind === 'box') {
    const figure = pickUnownedFirst(FIGURE_SERIES.items, ownedIds, random)
    return { itemType: 'figure', itemId: figure.id, quality: 'normal', figure }
  }

  throw new Error('未知的商品类型')
}
