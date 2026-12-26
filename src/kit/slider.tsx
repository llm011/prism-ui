import { Slider as P } from '@base-ui/react/slider';
import { forwardRef } from 'react';

export type SliderProps = P.Root.Props;

/** Styled slider: `Slider.Root` wraps `Label`/`Control`/`Track`/`Indicator`/`Thumb`. */
export const Slider = {
  Root: forwardRef<HTMLDivElement, P.Root.Props>(function SliderRoot({ className, orientation = 'horizontal', ...props }, ref) {
    return <P.Root {...props} ref={ref} orientation={orientation}
      className={(state) => ['prism-slider-root', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
  }),
  Label: (props: P.Label.Props) => <P.Label {...props}
    className={(state) => ['prism-slider-label', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Value: (props: P.Value.Props) => <P.Value {...props}
    className={(state) => ['prism-slider-value', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Control: (props: P.Control.Props) => <P.Control {...props}
    className={(state) => ['prism-slider-control', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Track: (props: P.Track.Props) => <P.Track {...props}
    className={(state) => ['prism-slider-track', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Indicator: (props: P.Indicator.Props) => <P.Indicator {...props}
    className={(state) => ['prism-slider-indicator', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Thumb: forwardRef<HTMLDivElement, P.Thumb.Props>(function SliderThumb({ className, ...props }, ref) {
    return <P.Thumb {...props} ref={ref}
      className={(state) => ['prism-slider-thumb', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
  }),
};
