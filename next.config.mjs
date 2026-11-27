const backend = process.env.NEXT_PUBLIC_SUPABASE_URL
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
if ((backend || publishable) && (!backend || !publishable?.startsWith('sb_publishable_'))) {
  throw new Error('Set the Bloomhaven Supabase URL and a publishable key, or leave both blank for guest play.')
}
const nextConfig = { output: 'export' }
export default nextConfig
