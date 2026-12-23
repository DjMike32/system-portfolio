import {
  siAstro,
  siClaude,
  siDocker,
  siDotnet,
  siElasticsearch,
  siElevenlabs,
  siExpo,
  siFastapi,
  siGit,
  siGithub,
  siGithubactions,
  siGmail,
  siGo,
  siGooglegemini,
  siGsap,
  siJavascript,
  siJenkins,
  siKubernetes,
  siLinux,
  siNodedotjs,
  siNtfy,
  siOpenjdk,
  siPinia,
  siPostgresql,
  siPwa,
  siPython,
  siReact,
  siSentry,
  siSqlalchemy,
  siSqlite,
  siSupabase,
  siSwagger,
  siTailwindcss,
  siTeamcity,
  siTelegram,
  siThreedotjs,
  siTypescript,
  siVercel,
  siVite,
  siVitest,
  siVuedotjs,
  siWhatsapp,
  siYoutube,
  type SimpleIcon,
} from 'simple-icons'

/**
 * Marca de cada tecnología, impresa como tinta de un solo color.
 * Clave = etiqueta normalizada (minúsculas, sin espacios ni puntos).
 * Lo que no tiene marca libre (C#, SQL Server, IBM i, RPG...) usa sus
 * iniciales en el mismo disco, nunca un emoji.
 */
const ICONS: Record<string, SimpleIcon> = {
  astro: siAstro,
  claude: siClaude,
  docker: siDocker,
  net: siDotnet,
  dotnet: siDotnet,
  netminimalapis: siDotnet,
  aspnet: siDotnet,
  aspnetwebforms: siDotnet,
  elasticsearch: siElasticsearch,
  elevenlabs: siElevenlabs,
  expo: siExpo,
  fastapi: siFastapi,
  git: siGit,
  github: siGithub,
  githubactions: siGithubactions,
  cicdgithubactions: siGithubactions,
  gmail: siGmail,
  gmailapi: siGmail,
  go: siGo,
  gemini: siGooglegemini,
  googlegemini: siGooglegemini,
  gsap: siGsap,
  javascript: siJavascript,
  jenkins: siJenkins,
  kubernetes: siKubernetes,
  linux: siLinux,
  linuxwsl: siLinux,
  node: siNodedotjs,
  nodejs: siNodedotjs,
  ntfy: siNtfy,
  java: siOpenjdk,
  pinia: siPinia,
  postgresql: siPostgresql,
  postgres: siPostgresql,
  postgresqlsupabase: siSupabase,
  pwa: siPwa,
  python: siPython,
  react: siReact,
  reactnative: siReact,
  reactreactnative: siReact,
  sentry: siSentry,
  sqlalchemy: siSqlalchemy,
  sqlite: siSqlite,
  supabase: siSupabase,
  swagger: siSwagger,
  swaggeropenapi: siSwagger,
  openapi: siSwagger,
  tailwind: siTailwindcss,
  tailwindcss: siTailwindcss,
  csstailwind: siTailwindcss,
  teamcity: siTeamcity,
  telegram: siTelegram,
  threejs: siThreedotjs,
  typescript: siTypescript,
  vercel: siVercel,
  vite: siVite,
  vitest: siVitest,
  vue: siVuedotjs,
  vue3: siVuedotjs,
  vuejs: siVuedotjs,
  whatsapp: siWhatsapp,
  youtube: siYoutube,
  youtubedataapi: siYoutube,
}

export function techKey(label: string): string {
  return label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

export function techIcon(label: string): SimpleIcon | undefined {
  return ICONS[techKey(label)]
}

function initials(label: string): string {
  const clean = label.replace(/[^\p{L}\p{N}#+/ ]/gu, '').trim()
  const parts = clean.split(/[\s/]+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 3)
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
}

interface TechIconProps {
  label: string
  size?: number
  className?: string
}

/** Marca impresa en tinta (currentColor); decorativa: la etiqueta va al lado. */
export function TechIcon({ label, size = 16, className }: TechIconProps) {
  const icon = techIcon(label)
  if (icon) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className} aria-hidden>
        <path d={icon.path} />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden>
      <text
        x="12"
        y="12"
        dy="0.36em"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="var(--font-data)"
        fontSize={initials(label).length > 2 ? 8.5 : 10.5}
        fontWeight={700}
      >
        {initials(label)}
      </text>
    </svg>
  )
}
