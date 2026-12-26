import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";

// The look has a few rules that are easy to break by accident. They are written down in docs/design-language.md.
const css = fs.readFileSync("app/globals.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, ""), pages = fs.readdirSync("components").map(f => fs.readFileSync(`components/${f}`, "utf8")).join("\n");
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ who: m[1].trim(), what: m[2] })), having = (r: RegExp) => rules.filter(x => r.test(x.what));

test("text has seven sizes, and only numbers are bigger or in between", () => {
  const seven = [15, 17, 19, 21, 24, 30, 40], odd = having(/font(-size)?: *[^;]*\dpx/).flatMap(x => [...x.what.matchAll(/font(?:-size)?: *([^;]*\dpx)/g)].flatMap(m => m[1].match(/[\d.]+(?=px)/g)!.map(Number)).filter(n => !seven.includes(n)).map(n => `${x.who} ${n}`));
  assert.deepEqual(odd.filter(x => !/^\.(disc|big) /.test(x)), []);
  assert.deepEqual([...pages.matchAll(/fontSize: *([\d.]+)/g)].map(m => Number(m[1])).filter(n => !seven.includes(n)), []);
});
test("gold belongs to one more and to Jugnu", () => {
  const gold = having(/var\(--moon\)/).map(x => x.who); assert.deepEqual(gold.filter(x => !/gold|onemore|\.tag em|\.jugnu/.test(x)), []);
  assert.doesNotMatch(pages.replaceAll('gold ? "var(--moon)"', ""), /--moon|#dbbc7f/); // the ring of a "one more" set
});
test("berry belongs to the court, and to what can't be taken back", () => assert.deepEqual(having(/var\(--berry\)/).map(x => x.who).filter(x => !/berry|\.tape|\.bars|\.sure/.test(x)), []));
test("everything you tap is at least 44 high", () => assert.deepEqual(rules.filter(x => /button|btn|link|chip|item|streak|today/.test(x.who) && !/::|svg/.test(x.who)).flatMap(x => [...x.what.matchAll(/(?:^|[ ;])(?:min-)?height: *([\d.]+)px/g)].map(m => Number(m[1])).filter(n => n > 0 && n < 44).map(n => `${x.who} ${n}`)), []));
test("on a short screen the ring gives way, never the words below it", () => {
  const of = (who: string) => rules.filter(x => x.who.split(",").some(w => w.trim() === who)).map(x => x.what).join(";");
  assert.match(of(".under"), /flex: none/); assert.match(of(".clearing"), /flex: 1 1 0/); assert.match(of(".ringbox"), /height: min\(100%,/); assert.match(of(".big"), /cqh/);
});
test("words we didn't write ourselves always wrap, however long they are", () => {
  const free = having(/overflow-wrap: anywhere/).flatMap(x => x.who.split(",").map(w => w.trim())); // what you say, what Jugnu and the court answer, what he remembers
  assert.deepEqual([".heard", ".reply", ".line", ".fact"].filter(w => !free.includes(w)), []);
  assert.match(rules.find(x => x.who === ".fact button")!.what, /flex: none/); // and the way to delete it stays in view
});
test("an iPhone from before iOS 16.4 can read every line of code: one it can't read stops the whole app", () => {
  const code = ["lib", "components", "app"].flatMap(d => fs.readdirSync(d).filter(f => /\.tsx?$/.test(f)).map(f => `${d}/${f}`)).concat("public/sw.js"); assert.ok(code.length > 30);
  assert.deepEqual(code.filter(f => /\(\?<[=!]/.test(fs.readFileSync(f, "utf8"))), []); // patterns that look behind
});
