// Swift Sentinel — constantes de fondation (observe-only).
//
// Ces valeurs sont des défauts TRANSPARENTS, déterministes et non propriétaires.
// Aucun paramètre de trading réel, aucune formule secrète et aucun secret ne sont
// embarqués. Chaque seuil est documenté et marqué « à valider » : il pourra être
// ajusté lors de la validation du Sprint 09, jamais par supposition.

// Nombre minimal de bougies OHLCV requises pour produire une analyse.
export const MIN_CANDLES = 5

// Écart relatif entre la dernière clôture et la moyenne des clôtures au-delà
// duquel une tendance (bull/bear) est considérée comme présente.
export const TREND_BIAS = 0.01

// Bande morte utilisée pour la détection de signe : tout mouvement relatif
// inférieur à ce seuil est considéré comme nul (marché plat).
export const SIGN_EPSILON = 0.0005

// Nombre de bougies utilisées pour mesurer le momentum récent.
export const RECENT_LOOKBACK = 3

// Rapport amplitude moyenne (high - low) / prix moyen au-delà duquel la
// volatilité est jugée excessive (aucune opportunité n'est ouverte).
export const EXCESSIVE_VOLATILITY_RATIO = 0.08

// Confiance minimale requise pour qu'une opportunité directionnelle soit
// classée « candidate » (sinon « watch »).
export const CANDIDATE_CONFIDENCE = 0.6
