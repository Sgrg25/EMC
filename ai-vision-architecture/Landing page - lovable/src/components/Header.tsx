import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

const Header = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled 
        ? 'bg-background/95 backdrop-blur-md border-b-2 border-border shadow-sm' 
        : 'bg-background/80 backdrop-blur-sm border-b-2 border-border'
    }`}>
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
        <div className="font-mono text-xl font-bold tracking-tight flex items-center gap-2 group cursor-pointer">
          <span className="w-2 h-2 bg-foreground animate-pulse group-hover:animate-neural-pulse" />
          <span className="group-hover:tracking-wider transition-all duration-300">AI_FRAMEWORKS</span>
        </div>
        <nav className="hidden md:flex items-center gap-8">
          {['Features', 'Frameworks', 'Docs'].map((item, index) => (
            <a 
              key={item}
              href={`#${item.toLowerCase()}`} 
              className="text-sm font-medium relative group"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {item}
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-foreground group-hover:w-full transition-all duration-300" />
            </a>
          ))}
        </nav>
        <Button 
          variant="default" 
          className="shadow-xs hover:shadow-sm transition-all duration-300 hover:translate-y-[-1px] relative overflow-hidden group"
        >
          <span className="relative z-10">Get Started</span>
          <span className="absolute inset-0 bg-primary-foreground/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
        </Button>
      </div>
    </header>
  );
};

export default Header;
