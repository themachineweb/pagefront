/**
 * Each code prompt as a markdown file, the repository file
 * commerce/prompts/code-route/code-<platform>.md byte for byte, beside the
 * code-assistant page. The route is prerendered to dist/, so the
 * Content-Type below never reaches production; the type the static host
 * sends comes from public/_headers.
 */
import { CODE_PLATFORMS, codePromptBody } from '../../../../lib/prompts';

export async function getStaticPaths() {
  const paths = [];
  for (const platform of Object.keys(CODE_PLATFORMS)) {
    paths.push({ params: { platform }, props: { body: await codePromptBody(`code-${platform}`) } });
  }
  return paths;
}

export function GET({ props }: { props: { body: string } }) {
  return new Response(props.body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
