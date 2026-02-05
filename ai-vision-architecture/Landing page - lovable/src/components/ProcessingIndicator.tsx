import { useEffect, useState } from "react";

const ProcessingIndicator = () => {
  const [dots, setDots] = useState("");
  const messages = [
    "Initializing neural networks",
    "Processing data streams",
    "Analyzing patterns",
    "Optimizing parameters",
    "Computing predictions",
  ];
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const dotsInterval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? "" : prev + "."));
    }, 400);

    const messageInterval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % messages.length);
    }, 3000);

    return () => {
      clearInterval(dotsInterval);
      clearInterval(messageInterval);
    };
  }, []);

  return (
    <div className="inline-flex items-center gap-3 px-4 py-2 border-2 border-border bg-background font-mono text-xs">
      <div className="flex gap-1">
        <span className="w-2 h-2 bg-foreground animate-pulse" style={{ animationDelay: '0ms' }} />
        <span className="w-2 h-2 bg-foreground animate-pulse" style={{ animationDelay: '150ms' }} />
        <span className="w-2 h-2 bg-foreground animate-pulse" style={{ animationDelay: '300ms' }} />
      </div>
      <span className="text-muted-foreground">
        {messages[messageIndex]}{dots}
      </span>
    </div>
  );
};

export default ProcessingIndicator;
