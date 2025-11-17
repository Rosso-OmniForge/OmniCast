interface MenuPageProps {
  htmlContent: string;
}

export default function MenuPage({ htmlContent }: MenuPageProps) {
  return (
    <div
      className="prose dark:prose-invert"
      // WARNING: The following line uses dangerouslySetInnerHTML, which can be risky
      // if the HTML content is not from a trusted source.
      // Make sure to sanitize the HTML content to prevent XSS attacks.
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
}
