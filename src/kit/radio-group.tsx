import { Radio as RadioPrimitive, type RadioRootProps } from '@base-ui/react/radio';
import { RadioGroup as GroupPrimitive } from '@base-ui/react/radio-group';
import { forwardRef, type ReactNode } from 'react';

export type RadioGroupProps<Value = any> = GroupPrimitive.Props<Value>;

export interface RadioGroupItemProps extends RadioRootProps {
  /** Visible label rendered beside the radio dot. */
  label?: ReactNode;
}

/** Styled radio group: `RadioGroup.Root` wraps one or more `RadioGroup.Item`s. */
export const RadioGroup = {
  Root: function RadioGroupRoot<Value = any>(props: RadioGroupProps<Value>) {
    return <GroupPrimitive {...props}
      className={(state) => ['prism-radio-group', typeof props.className === 'function' ? props.className(state) : props.className].filter(Boolean).join(' ')} />;
  },
  Item: forwardRef<HTMLSpanElement, RadioGroupItemProps>(function RadioGroupItem(
    { className, label, children, ...props }, ref,
  ) {
    return (
      <label className="prism-radio">
        <RadioPrimitive.Root {...props} ref={ref}
          className={(state) => ['prism-radio-root', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')}>
          <RadioPrimitive.Indicator className="prism-radio-indicator" />
        </RadioPrimitive.Root>
        {(label ?? children) != null && <span className="prism-radio-label">{label ?? children}</span>}
      </label>
    );
  }),
};
