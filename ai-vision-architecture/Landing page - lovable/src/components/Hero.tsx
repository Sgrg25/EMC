import { Button } from "@/components/ui/button";
import heroImage from "@/assets/hero-abstract.jpg";
import AnimatedText from "@/components/AnimatedText";
import ProcessingIndicator from "@/components/ProcessingIndicator";

const Hero = () => {
  return (
    <section className="min-h-screen flex flex-col justify-center pt-20 relative overflow-hidden">
      <div className="container mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="inline-block border-2 border-border px-4 py-2 font-mono text-sm shadow-xs animate-fade-in-up opacity-0" style={{ animationDelay: '0.2s' }}>
              v2.0 — Now with multimodal support
            </div>
            <h1 className="text-5xl md:text-7xl font-bold leading-tight tracking-tight">
              <span className="inline-block animate-fade-in-up opacity-0" style={{ animationDelay: '0.4s' }}>
                Build AI.
              </span>
              <br />
              <span className="font-serif italic inline-block animate-fade-in-up opacity-0" style={{ animationDelay: '0.6s' }}>
                <AnimatedText text="Faster." delay={800} />
              </span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-md leading-relaxed animate-fade-in-up opacity-0" style={{ animationDelay: '0.8s' }}>
              A unified collection of production-ready AI frameworks. 
              From LLMs to computer vision, deploy intelligent systems 
              with minimal friction.
            </p>
            <div className="flex flex-wrap gap-4 animate-fade-in-up opacity-0" style={{ animationDelay: '1s' }}>
              <Button 
                size="lg" 
                className="shadow-sm hover:shadow-md transition-all duration-300 hover:translate-y-[-2px] group"
              >
                <span className="relative">
                  Explore Frameworks
                  <span className="absolute inset-0 bg-primary-foreground/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500 skew-x-12" />
                </span>
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="shadow-xs hover:shadow-sm transition-all duration-300 hover:translate-y-[-2px]"
              >
                Read Documentation
              </Button>
            </div>
            <div className="animate-fade-in-up opacity-0" style={{ animationDelay: '1.2s' }}>
              <ProcessingIndicator />
            </div>
            <div className="flex items-center gap-8 pt-4 text-sm text-muted-foreground font-mono animate-fade-in-up opacity-0" style={{ animationDelay: '1.4s' }}>
              <div className="group cursor-default">
                <span className="text-foreground font-bold text-2xl group-hover:animate-pulse-glow inline-block transition-all">50+</span>
                <br />frameworks
              </div>
              <div className="w-px h-12 bg-border" />
              <div className="group cursor-default">
                <span className="text-foreground font-bold text-2xl group-hover:animate-pulse-glow inline-block transition-all">10M+</span>
                <br />downloads
              </div>
              <div className="w-px h-12 bg-border" />
              <div className="group cursor-default">
                <span className="text-foreground font-bold text-2xl group-hover:animate-pulse-glow inline-block transition-all">99.9%</span>
                <br />uptime
              </div>
            </div>
          </div>
          <div className="relative animate-fade-in-up opacity-0" style={{ animationDelay: '0.6s' }}>
            <div className="border-2 border-border shadow-lg overflow-hidden group">
              <div className="relative overflow-hidden">
                <img 
                  src={heroImage} 
                  alt="AI Neural Network Visualization" 
                  className="w-full h-auto transition-transform duration-700 group-hover:scale-105"
                />
                {/* Scan line overlay on image */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-foreground/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-scan-line" />
              </div>
            </div>
            <div className="absolute -bottom-4 -right-4 w-32 h-32 border-2 border-border bg-background shadow-md flex items-center justify-center animate-float hover:animate-neural-pulse transition-all cursor-pointer group">
              <div className="text-center font-mono text-xs">
                <div className="text-2xl font-bold group-hover:animate-spin-slow transition-transform">↗</div>
                <div>MIT License</div>
              </div>
            </div>
            {/* Decorative neural nodes */}
            <div className="absolute -top-4 -left-4 w-4 h-4 border-2 border-border bg-foreground animate-neural-pulse" />
            <div className="absolute top-1/2 -left-4 w-3 h-3 border-2 border-border bg-background animate-neural-pulse" style={{ animationDelay: '0.5s' }} />
            <div className="absolute -top-4 left-1/2 w-3 h-3 border-2 border-border bg-background animate-neural-pulse" style={{ animationDelay: '1s' }} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
