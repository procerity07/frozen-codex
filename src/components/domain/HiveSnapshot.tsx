import { forwardRef, useImperativeHandle, useRef } from 'react';
import { View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { coordsOf, type Hive } from '@/lib/hive';
import { hiveImageLayout, pieceFill, pieceLabel } from '@/lib/hiveImage';

export interface HiveSnapshotHandle { share(): Promise<boolean> }

/** Phone app: draws the same map image as the website (hidden), then opens the share sheet with it as a PNG. */
export const HiveSnapshot = forwardRef<HiveSnapshotHandle, { hive: Hive }>(function HiveSnapshot({ hive: h }, ref) {
  const svg = useRef<Svg & { toDataURL(cb: (b64: string) => void, o?: object): void }>(null);
  useImperativeHandle(ref, () => ({
    share: () => new Promise<boolean>((resolve) => {
      const s = svg.current;
      if (!s || !h.pieces.length) { resolve(false); return; }
      s.toDataURL((b64) => {
        (async () => {
          const file = new File(Paths.cache, `${h.name.replace(/[^a-z0-9 _-]/gi, '').trim() || 'hive'}.png`);
          if (file.exists) file.delete();
          file.create();
          file.write(b64, { encoding: 'base64' });
          await Sharing.shareAsync(file.uri, { mimeType: 'image/png', dialogTitle: 'Share map image' });
          resolve(true);
        })().catch(() => resolve(false));
      });
    }),
  }), [h]);
  if (!h.pieces.length) return null;
  const L = hiveImageLayout(h);
  return (
    <View style={{ position: 'absolute', left: -10000, top: 0, opacity: 0 }} pointerEvents="none">
      <Svg ref={svg as never} width={L.width} height={L.height}>
        <Rect x={0} y={0} width={L.width} height={L.height} fill="#0F172A" />
        <G stroke="rgba(148,163,184,0.12)">
          {Array.from({ length: L.cols + 1 }, (_, c) => <Line key={`c${c}`} x1={c * L.cell} y1={L.head} x2={c * L.cell} y2={L.height} />)}
          {Array.from({ length: L.rows + 1 }, (_, r) => <Line key={`r${r}`} x1={0} y1={L.head + r * L.cell} x2={L.width} y2={L.head + r * L.cell} />)}
        </G>
        <SvgText x={10} y={27} fill="#F8FAFC" fontSize={20} fontWeight="bold">{h.name}</SvgText>
        {h.pieces.map((p) => {
          const x = (p.col - L.c0) * L.cell, y = L.head + (p.row - L.r0) * L.cell, s = p.size * L.cell, m = Math.min(1, s * 0.1);
          const label = pieceLabel(p); const xy = coordsOf(h, p.col, p.row);
          return (
            <G key={p.id}>
              <Rect x={x + m} y={y + m} width={Math.max(0, s - 2 * m)} height={Math.max(0, s - 2 * m)} fill={pieceFill(p)} />
              {label && s >= 28 ? (
                <>
                  <SvgText x={x + s / 2} y={y + s / 2 - L.cell * 0.22 + L.cell * 0.13} textAnchor="middle" fill="#0B1120" fontWeight="bold" fontSize={Math.max(8, Math.floor(L.cell * 0.38))}>{label.slice(0, 12)}</SvgText>
                  <SvgText x={x + s / 2} y={y + s / 2 + L.cell * 0.28 + L.cell * 0.1} textAnchor="middle" fill="#0B1120" fontSize={Math.max(7, Math.floor(L.cell * 0.3))}>{`${xy.x}:${xy.y}`}</SvgText>
                </>
              ) : null}
            </G>
          );
        })}
      </Svg>
    </View>
  );
});
