/* The real datasets besides the student file. Each is read from the page the first time it is needed. */
const lazy = f => {
  let v;
  return () => (v ??= f());
};
const csvOf = id =>
  Papa.parse($('#' + id).textContent.trim(), { header: true, dynamicTyping: true, skipEmptyLines: true })
    .data;
const Real = {
  houses: lazy(() => csvOf('houses-csv')),
  customers: lazy(() => csvOf('customers-csv')),
  digits: lazy(() => {
    const L = $('#digits-txt').textContent.trim().split('\n');
    return { X: L.map(l => [...l.slice(1)].map(c => parseInt(c, 17))), y: L.map(l => +l[0]) };
  }),
  spam: lazy(() => {
    const [v, ...L] = $('#spam-txt').textContent.trim().split('\n'),
      words = v.split(' ');
    return {
      words,
      id: new Map(words.map((w, i) => [w, i])),
      docs: L.map(l =>
        l
          .slice(2)
          .split(' ')
          .filter(Boolean)
          .map(s => parseInt(s, 36)),
      ),
      y: L.map(l => +l[0]),
    };
  }),
};
const GOODS = ['Fresh', 'Milk', 'Grocery', 'Frozen', 'Detergents', 'Deli'];
const logSpend = r => GOODS.map(g => Math.log10(r[g]));
const houseRow = r => [r.age, Math.log(r.mrt), r.stores, r.lat, r.lon]; // price falls steeply near a station and slowly far away, so distance enters as a logarithm
