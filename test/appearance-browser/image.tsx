import type { CSSProperties } from "react";
// A otimização HTTP do Next não participa destes testes de interação.
export default function TestImage({ src, alt, fill, className, width, height }: { src: string; alt: string; fill?: boolean; className?: string; width?: number; height?: number }) {
  const style: CSSProperties = fill ? { position: "absolute", width: "100%", height: "100%", inset: 0 } : {};
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} style={style} width={width} height={height} />;
}
