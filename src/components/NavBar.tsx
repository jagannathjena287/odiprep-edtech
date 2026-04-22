import Link from "next/link";
import { BookOpen, UserCircle, Menu } from "lucide-react";

export default function NavBar() {
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-primary font-bold text-xl">
          <BookOpen className="w-6 h-6" />
          <span>OdiPrep AI</span>
        </Link>
        
        <div className="hidden md:flex gap-6 font-medium text-sm text-foreground">
          <Link href="/pyq" className="hover:text-primary transition-colors">PYQ Bank</Link>
          <Link href="/mock-tests" className="hover:text-primary transition-colors">Mock Tests</Link>
          <Link href="/ai-practice" className="hover:text-primary transition-colors">AI Practice</Link>
        </div>

        <div className="flex items-center gap-4">
          <button className="text-sm font-semibold text-muted-foreground hover:text-foreground">ENG | ଓଡ଼ି</button>
          <button className="hidden md:flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-full font-medium text-sm hover:opacity-90 transition-opacity">
            <UserCircle className="w-4 h-4" />
            Sign In
          </button>
          <button className="md:hidden p-2">
             <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>
    </nav>
  );
}
