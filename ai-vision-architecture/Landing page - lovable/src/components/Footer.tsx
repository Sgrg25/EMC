const Footer = () => {
  return (
    <footer id="docs" className="py-16 border-t-2 border-border">
      <div className="container mx-auto px-6">
        <div className="grid md:grid-cols-4 gap-12">
          <div className="md:col-span-2">
            <div className="font-mono text-xl font-bold mb-4">AI_FRAMEWORKS</div>
            <p className="text-muted-foreground max-w-sm mb-6">
              Open-source AI infrastructure for the next generation of intelligent applications.
            </p>
            <div className="flex gap-4 font-mono text-sm">
              <a href="#" className="hover:underline underline-offset-4">GitHub</a>
              <a href="#" className="hover:underline underline-offset-4">Discord</a>
              <a href="#" className="hover:underline underline-offset-4">Twitter</a>
            </div>
          </div>
          <div>
            <h4 className="font-bold mb-4">Resources</h4>
            <ul className="space-y-2 text-muted-foreground">
              <li><a href="#" className="hover:text-foreground transition-colors">Documentation</a></li>
              <li><a href="#" className="hover:text-foreground transition-colors">API Reference</a></li>
              <li><a href="#" className="hover:text-foreground transition-colors">Examples</a></li>
              <li><a href="#" className="hover:text-foreground transition-colors">Changelog</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4">Company</h4>
            <ul className="space-y-2 text-muted-foreground">
              <li><a href="#" className="hover:text-foreground transition-colors">About</a></li>
              <li><a href="#" className="hover:text-foreground transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-foreground transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-foreground transition-colors">Contact</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-16 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
          <div>© 2025 AI Frameworks. All rights reserved.</div>
          <div className="font-mono">Built with precision.</div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
