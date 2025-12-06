import { Link } from "react-router-dom";
import { Sparkles, Users, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden gradient-hero">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-accent/5 blur-3xl" />
      </div>

      <div className="container relative mx-auto px-4 py-16 md:py-24 lg:py-32">
        <div className="mx-auto max-w-4xl text-center">
          {/* Badge */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary animate-fade-in">
            <Sparkles className="h-4 w-4" />
            AI-Powered Quiz Generation
          </div>

          {/* Main heading */}
          <h1 className="mb-6 text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl md:text-6xl lg:text-7xl animate-slide-up">
            Create Engaging Quizzes
            <span className="block text-gradient-primary">in Seconds</span>
          </h1>

          {/* Subtitle */}
          <p className="mb-10 text-lg text-muted-foreground md:text-xl max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: "100ms" }}>
            Transform any text, PDF, or topic into interactive quizzes with AI. Host live sessions and engage your audience like never before.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: "200ms" }}>
            <Link to="/host">
              <Button variant="hero" size="xl" className="w-full sm:w-auto group">
                <Users className="h-5 w-5" />
                Host a Quiz
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link to="/generator">
              <Button variant="accent" size="xl" className="w-full sm:w-auto group">
                <Sparkles className="h-5 w-5" />
                Generate AI Quiz
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </div>

          {/* Quick join */}
          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-muted-foreground animate-fade-in" style={{ animationDelay: "300ms" }}>
            <span>Have a room code?</span>
            <Link to="/join" className="text-primary font-medium hover:underline">
              Join a Quiz →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
