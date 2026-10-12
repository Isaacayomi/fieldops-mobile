// Screen backgrounds use opaque hex tokens. Choose the icon color with better contrast.
export function statusBarStyle(backgroundColor: string): 'light' | 'dark' {
  const hex = backgroundColor.replace('#', '');
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  if (!/^[\da-f]{6}$/i.test(full))
    throw new Error('Screen background must be an opaque hex color.');
  const channels = [0, 2, 4].map((i) => {
    const value = parseInt(full.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance =
    channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05)
    ? 'dark'
    : 'light';
}
