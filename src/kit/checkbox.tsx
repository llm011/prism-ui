import { Checkbox as P } from '@base-ui/react/checkbox';

export const Checkbox = {
  Root: (props: P.Root.Props) => <P.Root {...props} className={(state) => ['prism-checkbox-root', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Indicator: (props: P.Indicator.Props) => <P.Indicator {...props} className={(state) => ['prism-checkbox-indicator', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
};
