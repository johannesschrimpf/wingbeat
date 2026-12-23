import { fill } from "../language";

interface Props {
  text: string;
  values?: Record<string, string | number>;
}

/** A text from `texts/` with its values, its **bold** words and its [links](#live). */
export function Rich({ text, values = {} }: Props) {
  return text.split(/(\*\*.+?\*\*|\[.+?\]\(#[\w-]+\))/).map((part, i) => {
    const link = part.match(/^\[(.+)\]\((#.+)\)$/);
    if (link) {
      return (
        <a key={i} href={link[2]}>
          {fill(link[1], values)}
        </a>
      );
    }
    if (part.startsWith("**")) return <strong key={i}>{fill(part.slice(2, -2), values)}</strong>;
    return fill(part, values);
  });
}
