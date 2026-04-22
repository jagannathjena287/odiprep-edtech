import Link from "next/link";
import { BrainCircuit, BookCheck, LineChart, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full bg-gradient-to-br from-primary/10 via-primary/5 to-transparent relative overflow-hidden py-24 sm:py-32">
        <div className="container mx-auto px-4 flex flex-col items-center text-center">
          <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary mb-8 shadow-sm">
            🚀 The #1 Free Platform for Odisha Exams
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground max-w-4xl mb-6 leading-tight">
            Crack OSSC & OSSSC with <br className="hidden md:block"/>
            <span className="text-primary bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-600">AI-Powered Practice</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10 leading-relaxed text-balance">
            Access previous year questions, take full-length mock tests, and let our AI generate unlimited, targeted practice questions—completely free. Available in English & Odia.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center">
            <Link 
              href="/ai-practice" 
              className="bg-primary text-primary-foreground flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3.5 rounded-full font-semibold md:text-lg hover:shadow-lg hover:-translate-y-0.5 transition-all"
            >
              Start Free Practice
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link 
              href="/pyq" 
              className="bg-white border border-gray-200 text-foreground flex items-center justify-center w-full sm:w-auto px-8 py-3.5 rounded-full font-semibold md:text-lg hover:bg-gray-50 transition-colors"
            >
              Browse PYQ Bank
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="w-full py-20 bg-white">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">Why Choose OdiPrep AI?</h2>
          <p className="text-center text-muted-foreground max-w-2xl mx-auto mb-16 text-lg">Designed specifically for aspirants from Odisha, combining smart technology with comprehensive past data.</p>
          
          <div className="grid md:grid-cols-3 gap-10">
            <FeatureCard 
              icon={<BookCheck className="w-10 h-10 text-primary" />}
              title="State-Level PYQs"
              description="A categorized, easily searchable database of past questions from OSSC, OSSSC, and OPSC."
            />
            <FeatureCard 
              icon={<BrainCircuit className="w-10 h-10 text-primary" />}
              title="AI Generator"
              description="Feeling weak in 'Odisha Geography'? Just tell the AI, and it generates an instant custom test for you."
            />
            <FeatureCard 
              icon={<LineChart className="w-10 h-10 text-primary" />}
              title="Deep Analytics"
              description="Get detailed insight into your weak topics, accuracy trends, and overall mock performance."
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="flex flex-col items-start p-8 rounded-2xl bg-gray-50 border border-gray-100 hover:border-primary/20 hover:shadow-xl transition-all duration-300 group">
      <div className="mb-6 p-4 bg-white rounded-xl shadow-sm group-hover:scale-110 transition-transform">{icon}</div>
      <h3 className="text-xl font-bold mb-3">{title}</h3>
      <p className="text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}
