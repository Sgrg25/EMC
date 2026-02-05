import ScrollReveal from "@/components/ScrollReveal";
import { useState } from "react";

const frameworks = [
  { name: "TensorFlow", category: "Deep Learning" },
  { name: "PyTorch", category: "Deep Learning" },
  { name: "Hugging Face", category: "NLP" },
  { name: "LangChain", category: "LLM" },
  { name: "OpenCV", category: "Vision" },
  { name: "Scikit-learn", category: "ML" },
  { name: "JAX", category: "Research" },
  { name: "ONNX", category: "Deployment" },
];

const Frameworks = () => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <section id="frameworks" className="py-24 relative">
      <div className="container mx-auto px-6">
        <ScrollReveal>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-16">
            <div className="max-w-2xl">
              <h2 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight">
                Supported <span className="font-serif italic">frameworks</span>
              </h2>
              <p className="text-muted-foreground text-lg">
                Seamless integration with the tools you already use.
              </p>
            </div>
            <div className="font-mono text-sm text-muted-foreground flex items-center gap-2">
              <span className="w-2 h-2 bg-foreground animate-pulse" />
              50+ integrations available
            </div>
          </div>
        </ScrollReveal>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {frameworks.map((framework, index) => (
            <ScrollReveal key={framework.name} delay={index * 50}>
              <div
                className="border-2 border-border p-6 hover:bg-secondary transition-all duration-300 group cursor-pointer relative overflow-hidden hover:translate-y-[-2px] hover:shadow-sm"
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {/* Connection lines effect */}
                {hoveredIndex !== null && hoveredIndex !== index && (
                  <div className="absolute inset-0 opacity-10">
                    <svg className="w-full h-full">
                      <line 
                        x1="50%" 
                        y1="50%" 
                        x2={hoveredIndex > index ? "100%" : "0%"} 
                        y2="50%" 
                        stroke="currentColor" 
                        strokeWidth="1"
                        strokeDasharray="4"
                        className="text-foreground"
                      />
                    </svg>
                  </div>
                )}
                
                <div className="flex items-start justify-between mb-8 relative z-10">
                  <span className="font-mono text-xs text-muted-foreground group-hover:text-foreground transition-colors">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="text-xs border border-border px-2 py-1 font-mono group-hover:bg-foreground group-hover:text-background transition-all duration-300">
                    {framework.category}
                  </span>
                </div>
                <h3 className="text-xl font-bold group-hover:underline underline-offset-4 relative z-10">
                  {framework.name}
                </h3>
                
                {/* Processing indicator on hover */}
                <div className="absolute bottom-2 left-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="w-1 h-1 bg-foreground animate-pulse" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-1 bg-foreground animate-pulse" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-1 bg-foreground animate-pulse" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Frameworks;
