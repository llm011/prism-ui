import { Accordion as P } from '@base-ui/react/accordion';

export const Accordion = {
  Root: (props: P.Root.Props) => <P.Root {...props} className={(state) => ['prism-accordion-root', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Item: (props: P.Item.Props) => <P.Item {...props} className={(state) => ['prism-accordion-item', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Header: (props: P.Header.Props) => <P.Header {...props} className={(state) => ['prism-accordion-header', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Trigger: (props: P.Trigger.Props) => <P.Trigger {...props} className={(state) => ['prism-accordion-trigger', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
  Panel: (props: P.Panel.Props) => <P.Panel {...props} className={(state) => ['prism-accordion-panel', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />,
};
