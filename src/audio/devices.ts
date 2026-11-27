const headphoneCategories = new Set(['Wired Headset', 'Wired Headphones', 'Bluetooth A2DP', 'Bluetooth LE Headset', 'USB Headset']);

export function isHeadphones(category: string): boolean {
  return headphoneCategories.has(category);
}
