import { Progress as P } from '@base-ui/react/progress';

export const Progress = {
  Root: (props: P.Root.Props) => <P.Root {...props} className={(state) => ['prism-progress-root', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Label: (props: P.Label.Props) => <P.Label {...props} className={(state) => ['prism-progress-label', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Track: (props: P.Track.Props) => <P.Track {...props} className={(state) => ['prism-progress-track', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Indicator: (props: P.Indicator.Props) => <P.Indicator {...props} className={(state) => ['prism-progress-indicator', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Value: (props: P.Value.Props) => <P.Value {...props} className={(state) => ['prism-progress-value', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
};
