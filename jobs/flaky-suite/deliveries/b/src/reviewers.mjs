/** Picks someone from the team to check an order. Never the person who made it. */
export function pickReviewer(team, author, random = Math.random) {
  const others = team.filter((name) => name !== author);
  if (others.length === 0) throw new Error("Nobody else can review this order");
  return others[Math.floor(random() * others.length)];
}
