// 仕様: docs/spec/design.md#受入基準 15（起動直後の背景）
// iPhone は端末の画面サイズと一致する起動画像が無いと、起動直後が白くなることがあるため、背景色だけの画像を用意する。
// [幅, 高さ, 倍率]（縦向き）。画像は public/splash/<幅×倍率>x<高さ×倍率>.png
export const IPHONE_SCREENS = [
  [375, 667, 2],
  [414, 736, 3],
  [375, 812, 3],
  [414, 896, 2],
  [414, 896, 3],
  [390, 844, 3],
  [428, 926, 3],
  [393, 852, 3],
  [430, 932, 3],
  [402, 874, 3],
  [420, 912, 3],
  [440, 956, 3],
] as const;

export const startupImages = IPHONE_SCREENS.map(([w, h, r]) => ({
  url: `/splash/${w * r}x${h * r}.png`,
  media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
}));
