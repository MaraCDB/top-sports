/** Creates an element, setting each prop as a property when it has one, as an attribute otherwise. */
export function element(document, tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name in node) node[name] = value;
    else node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

/** Markup of a line icon on a 24x24 grid, from trusted shapes. */
export const icon = (shapes) => `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes}</svg>`;
