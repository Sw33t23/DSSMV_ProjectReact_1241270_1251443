export const POINTS_PER_SACK = {
  yellow: 10, // Plástico/Metal
  green: 10,  // Vidro
  blue: 10,   // Papel/Cartão
};

export const BADGES = [
  { level: 1, title: 'Eco-Iniciante', minPoints: 0, icon: '🌱' },
  { level: 2, title: 'Reciclador Júnior', minPoints: 50, icon: '🌿' },
  { level: 3, title: 'Amigo do Ambiente', minPoints: 100, icon: '♻️' },
  { level: 4, title: 'Guardião do Papel', minPoints: 150, icon: '📘' },
  { level: 5, title: 'Protetor do Plástico', minPoints: 200, icon: '🟡' },
  { level: 6, title: 'Mestre do Vidro', minPoints: 250, icon: '🟢' },
  { level: 7, title: 'Defensor Energético', minPoints: 300, icon: '🔋' },
  { level: 8, title: 'Eco-Ativista', minPoints: 350, icon: '🌍' },
  { level: 9, title: 'Guardião da Floresta', minPoints: 400, icon: '🌳' },
  { level: 10, title: 'Protetor dos Oceanos', minPoints: 450, icon: '💧' },
  { level: 11, title: 'Herói Sustentável', minPoints: 500, icon: '⭐' },
];

export function calculateSacksPoints({ sacksYellow = 0, sacksGreen = 0, sacksBlue = 0 }) {
  const y = Math.max(0, parseInt(sacksYellow, 10) || 0);
  const g = Math.max(0, parseInt(sacksGreen, 10) || 0);
  const b = Math.max(0, parseInt(sacksBlue, 10) || 0);

  return (
      y * POINTS_PER_SACK.yellow +
      g * POINTS_PER_SACK.green +
      b * POINTS_PER_SACK.blue
  );
}

export function buildRecycleRecordPayload({
                                            sacksYellow,
                                            sacksGreen,
                                            sacksBlue,
                                            userId,
                                            ecopontoId = null,
                                          }) {
  const y = Math.max(0, parseInt(sacksYellow, 10) || 0);
  const g = Math.max(0, parseInt(sacksGreen, 10) || 0);
  const b = Math.max(0, parseInt(sacksBlue, 10) || 0);

  if (y + g + b <= 0) {
    throw new Error('Introduz pelo menos 1 saco em uma das categorias.');
  }
  if (!userId) {
    throw new Error('Tens de iniciar sessão para registar reciclagem.');
  }

  return {
    sacks_yellow: y,
    sacks_green: g,
    sacks_blue: b,
    points_earned: calculateSacksPoints({ sacksYellow: y, sacksGreen: g, sacksBlue: b }),
    user_id: userId,
    ecoponto_id: ecopontoId,
  };
}

export function getBadgeProgress(totalPoints = 0) {
  const pts = Number(totalPoints) || 0;
  let current = BADGES[0];
  let next = BADGES[1] || null;

  for (let i = 0; i < BADGES.length; i++) {
    if (pts >= BADGES[i].minPoints) {
      current = BADGES[i];
      next = BADGES[i + 1] || null;
    }
  }

  const progressRatio = next
      ? Math.min(1, Math.max(0, (pts - current.minPoints) / (next.minPoints - current.minPoints)))
      : 1;

  return { current, next, progressRatio };
}

export function getDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}