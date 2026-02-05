import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Features from "@/components/Features";
import Frameworks from "@/components/Frameworks";
import CodePreview from "@/components/CodePreview";
import Footer from "@/components/Footer";
import NeuralBackground from "@/components/NeuralBackground";

const Index = () => {
  return (
    <div className="min-h-screen bg-background relative">
      <NeuralBackground />
      <Header />
      <main className="relative z-10">
        <Hero />
        <Features />
        <Frameworks />
        <CodePreview />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
