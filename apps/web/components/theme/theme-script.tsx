import { themeInitScript } from "@/lib/theme";

/** Must be rendered in <head> so the theme is applied before the first paint. */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />;
}
