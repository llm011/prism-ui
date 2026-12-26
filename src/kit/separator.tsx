import { Separator as Primitive } from '@base-ui/react/separator';
import { forwardRef } from 'react';

export type SeparatorProps = Primitive.Props;

/** Separates content horizontally or vertically. Plain HTML: `.prism-separator[data-orientation]`. */
export const Separator = forwardRef<HTMLDivElement, SeparatorProps>(function Separator(
  { className, orientation = 'horizontal', ...props }, ref,
) {
  return <Primitive {...props} ref={ref} orientation={orientation}
    className={(state) => ['prism-separator', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});
