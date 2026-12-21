// Prefer a free group, then the one with the fewest soldiers in combat.
// Distance breaks ties and makes the choice deterministic.
export function chooseCompanyForAttack(companies){
  return [...companies].filter(c=>c.count>0).sort((a,b)=>
    Number(a.engaged>0)-Number(b.engaged>0) ||
    a.engaged-b.engaged || a.distance-b.distance || a.id-b.id
  )[0]?.id??null;
}
export function shouldSupportBattle(company){
  return company.count>0 && !company.engaged && !company.hasOrder && !company.hasLootOrder;
}
