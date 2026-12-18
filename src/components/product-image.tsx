import Image, { type ImageProps } from "next/image";

/** Image produit : les visuels provisoires en SVG ne passent pas par l'optimiseur. */
export function ProductImage(props: ImageProps) {
  const src = typeof props.src === "string" ? props.src : "";
  const unoptimized = props.unoptimized ?? src.endsWith(".svg");
  return <Image {...props} unoptimized={unoptimized} alt={props.alt} />;
}
