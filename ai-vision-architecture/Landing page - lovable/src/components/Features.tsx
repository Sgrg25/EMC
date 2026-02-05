import ScrollReveal from "@/components/ScrollReveal";

const features = [
  {
    number: "01",
    title: "Language Models",
    description: "State-of-the-art LLM integrations with OpenAI, Anthropic, and open-source alternatives. Fine-tuning pipelines included.",
  },
  {
    number: "02",
    title: "Computer Vision",
    description: "Object detection, image segmentation, and video analysis. Pre-trained models ready for production deployment.",
  },
  {
    number: "03",
    title: "Multimodal AI",
    description: "Combine text, image, audio, and video processing in unified pipelines. Cross-modal reasoning out of the box.",
  },
  {
    number: "04",
    title: "Edge Deployment",
    description: "Optimized inference for edge devices. Quantization, pruning, and ONNX export with a single command.",
  },
];

const Features = () => {
  return (
    <section id="features" className="py-24 bg-secondary relative overflow-hidden">
      {/* Animated background grid */}
      <div className="absolute inset-0 opacity-[0.02]">
        <div className="absolute inset-0" style={{
          backgroundImage: `linear-gradient(hsl(var(--foreground)) 1px, transparent 1px),
                           linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)`,
          backgroundSize: '50px 50px'
        }} />
      </div>
      
      <div className="container mx-auto px-6 relative z-10">
        <ScrollReveal>
          <div className="max-w-2xl mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight">
              What's <span className="font-serif italic">inside</span>
            </h2>
            <p className="text-muted-foreground text-lg">
              Everything you need to build, train, and deploy AI systems at scale.
            </p>
          </div>
        </ScrollReveal>
        <div className="grid md:grid-cols-2 gap-6">
          {features.map((feature, index) => (
            <ScrollReveal key={feature.number} delay={index * 100}>
              <div
                className="border-2 border-border bg-background p-8 shadow-sm hover:shadow-md transition-all duration-500 group cursor-pointer relative overflow-hidden hover:translate-y-[-4px]"
              >
                {/* Hover gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-br from-foreground/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="flex items-start justify-between mb-6 relative z-10">
                  <span className="font-mono text-muted-foreground text-sm group-hover:text-foreground transition-colors">
                    {feature.number}
                  </span>
                  <div className="w-8 h-8 border-2 border-border flex items-center justify-center group-hover:bg-foreground group-hover:text-background transition-all duration-300 group-hover:rotate-45">
                    →
                  </div>
                </div>
                <h3 className="text-2xl font-bold mb-4 relative z-10 group-hover:translate-x-1 transition-transform duration-300">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground leading-relaxed relative z-10">
                  {feature.description}
                </p>
                
                {/* Neural pulse indicator */}
                <div className="absolute bottom-4 right-4 w-2 h-2 bg-foreground/20 group-hover:animate-neural-pulse rounded-full" />
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
