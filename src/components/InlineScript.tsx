/** A script that runs while the HTML is parsed. The type swap keeps React from warning about it
 * (see Next's "preventing flash before hydration" guide). */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
