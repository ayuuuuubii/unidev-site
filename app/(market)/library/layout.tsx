import "@/components/library/library.css";

export default function LibraryLayout({ children }: { children: React.ReactNode }) {
  return <div className="lib">{children}</div>;
}
