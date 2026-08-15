// Mark-to-market (pur) : valorise une position ouverte à la clôture de la bougie
// fournie, sans utiliser aucune donnée future.

import type { OhlcvCandle } from '../sentinel/types'
import type { PaperPosition } from './types'
import { computeGrossPnl } from './position-ledger'

export function markToMarket(position: PaperPosition, candle: OhlcvCandle): PaperPosition {
  if (position.state !== 'paper-open' && position.state !== 'paper-partially-closed') {
    return position
  }

  const markPrice = candle.close
  const gross = computeGrossPnl(position.direction, position.fillPrice, markPrice, position.quantity)

  return {
    ...position,
    lastMarkPrice: markPrice,
    grossPnl: gross,
    unrealizedPnl: gross,
  }
}
