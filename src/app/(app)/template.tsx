// A template re-mounts on every navigation: each page rises in softly.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-rise">{children}</div>;
}
