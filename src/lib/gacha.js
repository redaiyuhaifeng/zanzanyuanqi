import { CARDS } from '../data/cards'
import { BADGES, ENERGY_QUALITY_RATE, FIGURE_SERIES } from '../data/collection'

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
