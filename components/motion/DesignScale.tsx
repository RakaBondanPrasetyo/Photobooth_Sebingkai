import type { CSSProperties, ReactNode, Ref } from "react";

/**
 * Renders a fixed-size Figma composition (w × h design px) scaled to the width of its
 * container, keeping the ratio. Children are positioned in design px.
 * See `.design-scale` in app/globals.css.
 */
export function DesignScale({
  w,
  h,
  className = "",
  canvasClassName = "",
  style,
  ref,
  children,
}: {
  w: number;
  h: number;
  className?: string;
  canvasClassName?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}) {
  return (
    <div
      ref={ref}
      className={`design-scale ${className}`}
      style={{ ["--design-w" as string]: `${w}px`, ["--design-ratio" as string]: `${w} / ${h}`, ...style }}
    >
      <div className={`design-canvas ${canvasClassName}`} style={{ width: w, height: h }}>
        {children}
      </div>
    </div>
  );
}
