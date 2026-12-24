import { Tabs as P } from '@base-ui/react/tabs';

export const Tabs = {
  Root: (props: P.Root.Props) => <P.Root {...props} className={(state) => ['prism-tabs-root', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  List: (props: P.List.Props) => <P.List {...props} className={(state) => ['prism-tabs-list', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Tab: (props: P.Tab.Props) => <P.Tab {...props} className={(state) => ['prism-tabs-tab', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Panel: (props: P.Panel.Props) => <P.Panel {...props} className={(state) => ['prism-tabs-panel', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
};
