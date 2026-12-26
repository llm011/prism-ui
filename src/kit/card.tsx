import { forwardRef, type HTMLAttributes } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Render the prism refraction edge and glass sheen on the card. */
  edge?: boolean;
}

function CardRoot({ edge = true, className, ...props }: CardProps) {
  return <div {...props}
    className={['prism-card', 'prism-root', edge ? 'prism-edge' : undefined, className].filter(Boolean).join(' ')} />;
}

type SectionProps = HTMLAttributes<HTMLDivElement>;
const Title = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(function CardTitle({ className, ...props }, ref) {
  return <h3 {...props} ref={ref} className={['prism-card__title', className].filter(Boolean).join(' ')} />;
});
const Description = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(function CardDescription({ className, ...props }, ref) {
  return <p {...props} ref={ref} className={['prism-card__description', className].filter(Boolean).join(' ')} />;
});
const Content = forwardRef<HTMLDivElement, SectionProps>(function CardContent({ className, ...props }, ref) {
  return <div {...props} ref={ref} className={['prism-card__content', className].filter(Boolean).join(' ')} />;
});
const Header = forwardRef<HTMLDivElement, SectionProps>(function CardHeader({ className, ...props }, ref) {
  return <div {...props} ref={ref} className={['prism-card__header', className].filter(Boolean).join(' ')} />;
});
const Footer = forwardRef<HTMLDivElement, SectionProps>(function CardFooter({ className, ...props }, ref) {
  return <div {...props} ref={ref} className={['prism-card__footer', className].filter(Boolean).join(' ')} />;
});

/** A raised glass surface for grouping related content. Plain HTML uses `.prism-card__*`. */
export const Card = Object.assign(CardRoot, { Header, Title, Description, Content, Footer });
