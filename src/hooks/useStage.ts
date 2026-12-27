import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Live window plus the area clear of notches, home bar and the iPhone Duo rail.
 * Always read at render time: the window changes when a foldable opens.
 * `turned` gives the stage inside a QuarterTurn.
 */
export function useStage(turned = false) {
  const window = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const width = turned ? window.height : window.width;
  const height = turned ? window.width : window.height;
  const insets = turned ? { left: safe.top, top: safe.right, right: safe.bottom, bottom: safe.left } : safe;
  const w = width - insets.left - insets.right;
  const h = height - insets.top - insets.bottom;
  const box = { x: insets.left, y: insets.top, w, h };
  return {
    width, height, insets, box,
    ...wheel(box.x, w, height),
    /**
     * Distance of floating buttons from each side. Screens without a top or bottom
     * inset (the iPhone Duo) have round corners, so buttons still keep clear of them.
     */
    edge: {
      left: insets.left + 22, right: insets.right + 22,
      top: Math.max(insets.top + 8, 22), bottom: Math.max(insets.bottom + 12, 26),
    },
  };
}

function wheel(x: number, w: number, height: number) {
  /** Wheel unit: the "phone width" every wheel measurement is a fraction of. */
  const unit = Math.min(w, height / 1.42, 680);
  return {
    unit,
    /** Left edge of the unit-wide composition, centred in its space. */
    originX: x + (w - unit) / 2,
    centerY: height * 0.515,
  };
}

/** The same stage with the wheel laid out in the left `w` points only. */
export const leftPane = (stage: Stage, w: number): Stage => ({ ...stage, ...wheel(stage.box.x, w, stage.height) });

/** Height of the round buttons that make up the header and footer rows. */
export const BUTTON = 48;
export type Stage = ReturnType<typeof useStage>;
