"use client";

import Link from "next/link";
import { BookOpen, UserCircle, Menu, X } from "lucide-react";
import { useState } from "react";

export default function NavBar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-primary font-bold text-xl" onClick={() => setIsMobileMenuOpen(false)}>
          <BookOpen className="w-6 h-6" />
          <span>OdiPrep AI</span>
        </Link>
        
        <div className="hidden md:flex gap-6 font-medium text-sm text-foreground">
          <Link href="/pyq" className="hover:text-primary transition-colors">PYQ Bank</Link>
          <Link href="/mock-tests" className="hover:text-primary transition-colors">Mock Tests</Link>
          <Link href="/ai-practice" className="hover:text-primary transition-colors">AI Practice</Link>
          <Link href="/daily-quiz" className="hover:text-primary transition-colors">Daily Quiz</Link>
        </div>

        <div className="flex items-center gap-4">
          <button className="text-sm font-semibold text-muted-foreground hover:text-foreground">ENG | ଓଡ଼ି</button>
          <button className="hidden md:flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-full font-medium text-sm hover:opacity-90 transition-opacity">
            <UserCircle className="w-4 h-4" />
            Sign In
          </button>
          <button 
            className="md:hidden p-2 text-foreground"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle mobile menu"
          >
             {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white px-4 py-4 space-y-4 shadow-lg pb-6">
          <div className="flex flex-col gap-4 font-medium text-base">
            <Link href="/pyq" className="block py-2 hover:text-primary transition-colors" onClick={() => setIsMobileMenuOpen(false)}>PYQ Bank</Link>
            <Link href="/mock-tests" className="block py-2 hover:text-primary transition-colors" onClick={() => setIsMobileMenuOpen(false)}>Mock Tests</Link>
            <Link href="/ai-practice" className="block py-2 hover:text-primary transition-colors" onClick={() => setIsMobileMenuOpen(false)}>AI Practice</Link>
            <Link href="/daily-quiz" className="block py-2 hover:text-primary transition-colors" onClick={() => setIsMobileMenuOpen(false)}>Daily Quiz</Link>
          </div>
          <button className="w-full mt-4 flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-3 rounded-xl font-medium hover:opacity-90 transition-opacity">
            <UserCircle className="w-5 h-5" />
            Sign In
          </button>
        </div>
      )}
    </nav>
  );
}
