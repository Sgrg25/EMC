import { useEffect, useState } from "react";
import ScrollReveal from "@/components/ScrollReveal";

const codeLines = [
  'from ai_frameworks import Pipeline',
  '',
  '# Initialize with your model of choice',
  'pipeline = Pipeline("gpt-4-vision")',
  '',
  '# Process multimodal input',
  'result = pipeline.run(',
  '    text="Describe this image",',
  '    image="./input.jpg",',
  '    output_format="json"',
  ')',
  '',
  'print(result.response)',
];

const CodePreview = () => {
  const [visibleLines, setVisibleLines] = useState<number>(0);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsTyping(true);
        }
      },
      { threshold: 0.3 }
    );

    const element = document.getElementById('code-section');
    if (element) observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isTyping) return;

    const interval = setInterval(() => {
      setVisibleLines((prev) => {
        if (prev >= codeLines.length) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 200);

    return () => clearInterval(interval);
  }, [isTyping]);

  return (
    <section id="code-section" className="py-24 bg-foreground text-background relative overflow-hidden">
      {/* Animated scan lines */}
      <div className="absolute inset-0 opacity-[0.03]">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="absolute inset-x-0 h-px bg-background animate-scan-line"
            style={{ animationDelay: `${i * 1.5}s` }}
          />
        ))}
      </div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <ScrollReveal>
            <div className="space-y-8">
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight">
                Simple <span className="font-serif italic">API</span>
              </h2>
              <p className="text-background/70 text-lg max-w-md">
                Get started in minutes with our intuitive API. 
                No configuration required—just import and build.
              </p>
              <div className="flex items-center gap-4 font-mono text-sm">
                {['npm', 'pip', 'cargo'].map((pkg, i) => (
                  <span 
                    key={pkg}
                    className="px-3 py-1 border border-background/30 hover:border-background hover:bg-background/10 transition-all duration-300 cursor-pointer"
                    style={{ animationDelay: `${i * 0.1}s` }}
                  >
                    {pkg}
                  </span>
                ))}
              </div>
            </div>
          </ScrollReveal>
          <ScrollReveal delay={200}>
            <div className="border-2 border-background/20 bg-background/5 p-6 font-mono text-sm overflow-x-auto relative group">
              {/* Terminal header */}
              <div className="flex items-center gap-2 mb-4 text-background/50">
                <span className="w-3 h-3 rounded-full border border-background/30 group-hover:bg-background/30 transition-colors" />
                <span className="w-3 h-3 rounded-full border border-background/30 group-hover:bg-background/30 transition-colors" style={{ transitionDelay: '50ms' }} />
                <span className="w-3 h-3 rounded-full border border-background/30 group-hover:bg-background/30 transition-colors" style={{ transitionDelay: '100ms' }} />
                <span className="ml-4 flex items-center gap-2">
                  main.py
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                </span>
              </div>
              
              {/* Code with typing effect */}
              <pre className="text-background/90 leading-relaxed">
                {codeLines.slice(0, visibleLines).map((line, index) => (
                  <div key={index} className="animate-fade-in" style={{ animationDelay: `${index * 0.05}s` }}>
                    <span className="text-background/30 select-none mr-4 text-xs">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {line}
                    {index === visibleLines - 1 && visibleLines < codeLines.length && (
                      <span className="inline-block w-2 h-4 bg-background/70 ml-0.5 animate-blink" />
                    )}
                  </div>
                ))}
              </pre>
              
              {/* Output simulation after code is complete */}
              {visibleLines >= codeLines.length && (
                <div className="mt-4 pt-4 border-t border-background/20 animate-fade-in">
                  <div className="text-green-400/80 flex items-center gap-2">
                    <span className="text-background/30">→</span>
                    <span className="animate-pulse">Processing complete</span>
                    <span className="text-background/50">| 0.23s</span>
                  </div>
                </div>
              )}
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
};

export default CodePreview;
