// 101824 → "101 824" (как в макете), 1 → "1 like", 5 → "5 likes"
export const formatNumber = (n) => n.toString().replace(/\B(?=(\d{3})+$)/g, ' ');

export const likesText = (n) => `${formatNumber(n)} ${n === 1 ? 'like' : 'likes'}`;
