import './style.css'
export const metadata = { title: 'Bloomhaven Online', description: 'A little farm on the banks of the Malaya River.' }
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html> }
