import { Brain, Users2, Trophy, BarChart3 } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "AI Quiz Generation",
    description: "Transform text, PDFs, or any topic into engaging quizzes instantly.",
    color: "bg-primary/10 text-primary",
  },
  {
    icon: Users2,
    title: "Live Multiplayer",
    description: "Host real-time sessions with unique room codes. Anyone can join.",
    color: "bg-accent/10 text-accent",
  },
  {
    icon: Trophy,
    title: "Real-time Leaderboard",
    description: "Track scores live and celebrate top performers as they compete.",
    color: "bg-success/10 text-success",
  },
  {
    icon: BarChart3,
    title: "Performance Analytics",
    description: "Gain insights with per-question stats and participant performance.",
    color: "bg-primary/10 text-primary",
  },
];

export function FeaturesSection() {
  return (
    <section className="py-16 md:py-24 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground md:text-4xl mb-4">
            Powerful Features
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Everything you need to create, host, and analyze quizzes
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 max-w-6xl mx-auto">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group p-6 rounded-2xl bg-card border border-border shadow-custom-sm hover:shadow-custom-md transition-all duration-300 animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${feature.color} transition-transform group-hover:scale-110`}>
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
