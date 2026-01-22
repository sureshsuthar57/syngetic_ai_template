import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Home, Search, ArrowRight, Sparkles, Zap, AlertCircle } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
    setTimeout(() => setIsVisible(true), 100);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/10 relative overflow-hidden flex items-center justify-center p-4">
      {/* Sophisticated animated background */}
      <div className="absolute inset-0 opacity-30">
        {/* Grid pattern */}
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, hsl(var(--border)) 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />
        
        {/* Animated gradient orbs */}
        <div 
          className="absolute top-20 left-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl"
          style={{
            animation: 'float 8s ease-in-out infinite',
            willChange: 'transform'
          }}
        />
        <div 
          className="absolute bottom-20 right-20 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl"
          style={{
            animation: 'float 10s ease-in-out infinite',
            animationDelay: '1s',
            willChange: 'transform'
          }}
        />
      </div>

      {/* Main content */}
      <div 
        className="relative z-10 w-full max-w-2xl"
        style={{
          opacity: isVisible ? 1 : 0,
          transform: isVisible ? 'translateY(0)' : 'translateY(30px)',
          transition: 'all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)',
          willChange: 'transform, opacity'
        }}
      >
        <Card className="backdrop-blur-xl bg-card/80 border-2 shadow-2xl">
          <CardHeader className="text-center space-y-6 pb-4">
            {/* 404 Display */}
            <div className="relative">
              <div className="text-8xl md:text-9xl font-black bg-gradient-to-r from-primary via-purple-500 to-primary bg-clip-text text-transparent animate-glow">
                404
              </div>
              <div className="absolute -top-4 -right-4">
                <div className="w-16 h-16 bg-gradient-to-r from-primary to-purple-500 rounded-full flex items-center justify-center shadow-lg animate-float">
                  <AlertCircle className="w-8 h-8 text-primary-foreground" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <CardTitle className="text-3xl md:text-4xl font-bold text-foreground">
                Page Not Found
              </CardTitle>
              <CardDescription className="text-lg text-muted-foreground max-w-md mx-auto">
                The page you're looking for seems to have wandered off into the digital void.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-6 pt-2">
            {/* Error Details */}
            <div className="bg-muted/50 rounded-xl p-4 border border-border/50">
              <div className="flex items-start gap-3 mb-2">
                <Search className="w-5 h-5 text-primary mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground mb-1">Attempted Route</p>
                  <code className="block bg-background px-3 py-2 rounded-lg text-sm font-mono text-muted-foreground break-all border border-border">
                    {location.pathname}
                  </code>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                onClick={() => window.history.back()}
                variant="outline"
                size="lg"
                className="group flex-1"
              >
                <ArrowRight className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
                Go Back
              </Button>

              <Button
                onClick={() => window.location.href = '/'}
                size="lg"
                className="group flex-1 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
              >
                <Home className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                Return Home
              </Button>
            </div>

            {/* Help Text */}
            <div className="text-center pt-2">
              <div className="inline-flex items-center gap-2 text-sm text-muted-foreground bg-muted/30 px-4 py-2 rounded-full border border-border/50">
                <Sparkles className="w-4 h-4 text-primary animate-glow" />
                <span>Need help? Try going back or visiting the home page</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div 
          className="text-center mt-6"
          style={{
            opacity: isVisible ? 1 : 0,
            transition: 'opacity 1s ease-out 0.3s'
          }}
        >
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <Zap className="w-4 h-4 text-primary animate-glow" />
            <span className="text-sm font-medium">Powered by AI</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
