// Constructor mínimo de nodos: usa textContent, así el contenido del JSON nunca se interpreta como HTML.
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue
    if (k === 'class') el.className = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  put(el, ...children)
  return el
}

// Único punto de entrada para añadir hijos: Element.append convertiría null/false
// (resultado de `cond && nodo`) en los textos "null"/"false".
export function put(parent, ...children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false || c === true) continue
    parent.append(c.nodeType ? c : document.createTextNode(String(c)))
  }
  return parent
}
