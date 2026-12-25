export type Food = { id: string; name: string; protein: number; kind: "vegan" | "veg" | "egg" | "meat"; before?: boolean };
/** Everyday Indian food. Protein is a rounded, ordinary serving in grams, so it is a guide and not a measurement. */
export const FOODS: Food[] = [
  { id: "eggs", name: "2 boiled eggs", protein: 12, kind: "egg" },
  { id: "omelette", name: "2 egg omelette with bread", protein: 16, kind: "egg" },
  { id: "egg_curry", name: "Egg curry with roti", protein: 18, kind: "egg" },
  { id: "chicken", name: "Chicken curry with roti", protein: 28, kind: "meat" },
  { id: "fish", name: "Fish curry with rice", protein: 24, kind: "meat" },
  { id: "paneer", name: "Paneer, a palm-sized piece", protein: 14, kind: "veg" },
  { id: "curd", name: "A bowl of curd", protein: 7, kind: "veg" },
  { id: "curd_rice", name: "Curd rice", protein: 8, kind: "veg" },
  { id: "milk", name: "A glass of milk", protein: 8, kind: "veg" },
  { id: "chaas", name: "A glass of chaas", protein: 3, kind: "veg" },
  { id: "oats", name: "Oats with milk", protein: 11, kind: "veg" },
  { id: "roasted_chana", name: "A fistful of roasted chana", protein: 7, kind: "vegan" },
  { id: "peanuts", name: "A fistful of peanuts", protein: 7, kind: "vegan" },
  { id: "sprouts", name: "A bowl of sprouts", protein: 8, kind: "vegan" },
  { id: "dal_roti", name: "Dal with 2 rotis", protein: 13, kind: "vegan" },
  { id: "dal_rice", name: "Dal and rice", protein: 10, kind: "vegan" },
  { id: "rajma", name: "Rajma and rice", protein: 13, kind: "vegan" },
  { id: "chole", name: "Chole with roti", protein: 13, kind: "vegan" },
  { id: "soya", name: "Soya chunk sabzi", protein: 15, kind: "vegan" },
  { id: "sattu", name: "A glass of sattu", protein: 8, kind: "vegan" },
  { id: "besan_chilla", name: "2 besan chillas", protein: 10, kind: "vegan" },
  { id: "moong_chilla", name: "2 moong dal chillas", protein: 12, kind: "vegan" },
  { id: "idli", name: "3 idlis with sambar", protein: 9, kind: "vegan" },
  { id: "dosa", name: "Dosa with sambar", protein: 8, kind: "vegan" },
  { id: "poha", name: "Poha with peanuts", protein: 7, kind: "vegan" },
  { id: "khichdi", name: "A bowl of khichdi", protein: 9, kind: "vegan" },
  { id: "peanut_toast", name: "Peanut butter toast", protein: 9, kind: "vegan" },
  { id: "banana", name: "A banana", protein: 1, kind: "vegan", before: true },
  { id: "dates", name: "3 dates", protein: 1, kind: "vegan", before: true },
  { id: "fruit", name: "A bowl of fruit", protein: 1, kind: "vegan", before: true },
  { id: "nimbu_pani", name: "Nimbu pani with a pinch of salt", protein: 0, kind: "vegan", before: true },
];
const BY = new Map(FOODS.map(f => [f.id, f]));
export const getFood = (id: string) => BY.get(id);

const NO = /\b(no|not|never|without|avoids?|allergic|intolerant|stopped|doesn't|don't|can't|cannot)\b/, PLAIN = new Set("eat eats eating drink drinks drinking have has take takes like likes with and the any food foods not never no without avoid avoids allergic intolerant stopped can cannot does doesn don".split(" "));
const ALSO: Record<string, string[]> = { dairy: ["milk", "curd", "paneer", "chaas"], lactose: ["milk", "curd", "paneer", "chaas"], gluten: ["roti", "bread", "toast", "oats"], wheat: ["roti", "bread", "toast"] };

/** Three things to eat after training, new every day. Until we know what you eat, only what almost everyone eats. */
export function foodsFor(facts: string[], today: string): Food[] {
  const all = facts.map(f => f.toLowerCase().replaceAll("’", "'")), yes = all.filter(f => !NO.test(f)).join(" "), any = all.join(" ");
  const kinds = ["vegan", ...(/vegan|jain/.test(any) ? [] : ["veg"]), ...(/\begg/.test(yes) ? ["egg"] : []), ...(/non.?veg|meat|chicken|fish|mutton/.test(yes) ? ["egg", "meat"] : [])];
  const out = all.filter(f => NO.test(f)).flatMap(f => f.match(/[a-z]{3,}/g) ?? []).filter(w => !PLAIN.has(w)).flatMap(w => ALSO[w] ?? [w.replace(/s$/, "")]);
  const list = FOODS.filter(x => !x.before && x.protein >= 6 && kinds.includes(x.kind) && !out.some(w => `${x.id} ${x.name}`.toLowerCase().includes(w))), at = Number(today.replaceAll("-", "")) * 3;
  return [...new Set([0, 1, 2].map(i => list[(at + i) % list.length]).filter(Boolean))];
}
