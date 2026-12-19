// 统计口径集中在这里，页面只负责展示

// 累计获得的元气（只算正的流水）
export function totalEnergyEarned(ledger = []) {
  return ledger.reduce((sum, row) => (row.delta > 0 ? sum + row.delta : sum), 0)
}
