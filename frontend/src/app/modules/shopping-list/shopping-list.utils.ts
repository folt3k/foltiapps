import { ShoppingItemNameParts } from './shopping-list.models';

export function parseShoppingItemName(name: string): ShoppingItemNameParts {
  const match = name.match(/^(.*)\s+\((\d+)\s*(szt\.|kg|dag|g|ml|l)\)$/);
  if (!match) {
    return { text: name, badge: '' };
  }
  const badge = match[3] === 'szt.' ? `${match[2]} szt.` : `${match[2]}${match[3]}`;
  return { text: match[1], badge };
}
