type BrandLogoProps = {
  alt?: string;
  className?: string;
};

export function BrandLogo({
  alt = "Elora Logo",
  className
}: BrandLogoProps) {
  return (
    <img
      src="/logo/eloraderm-logo.svg"
      alt={alt}
      className={className}
    />
  );
}
