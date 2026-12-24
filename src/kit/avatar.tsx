import { Avatar as P } from '@base-ui/react/avatar';

export const Avatar = {
  Root: (props: P.Root.Props) => <P.Root {...props} className={(state) => ['prism-avatar-root', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Image: (props: P.Image.Props) => <P.Image {...props} className={(state) => ['prism-avatar-image', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Fallback: (props: P.Fallback.Props) => <P.Fallback {...props} className={(state) => ['prism-avatar-fallback', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
};
