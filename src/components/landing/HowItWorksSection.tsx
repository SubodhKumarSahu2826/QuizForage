import { FileText, Cpu, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const steps = [
  {
    icon: FileText,
    step: "01",
    title: "Upload Content",
    description: "Paste text, upload a PDF, or simply enter a topic you want to quiz on.",
  },
  {
    icon: Cpu,
    step: "02",
    title: "AI Generates Quiz",
    description: "Our AI instantly creates engaging questions tailored to your content.",
  },
  {
    icon: Users,
    step: "03",
    title: "Host & Play Live",
    description: "Share the room code, invite participants, and watch the leaderboard heat up!",
  },
];

export function HowItWorksSection() {
  return (
    <section className="py-16 md:py-24 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground md:text-4xl mb-4">
            How It Works
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Create and host quizzes in three simple steps
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto">
          {steps.map((step, index) => (
            <Card
              key={step.step}
              variant="elevated"
              className="relative overflow-hidden group animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardContent className="pt-6">
                {/* Step number */}
                <div className="absolute top-4 right-4 text-6xl font-black text-muted/30 group-hover:text-primary/10 transition-colors">
                  {step.step}
                </div>

                {/* Icon */}
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl gradient-primary shadow-custom-md group-hover:shadow-glow transition-all">
                  <step.icon className="h-7 w-7 text-primary-foreground" />
                </div>

                {/* Content */}
                <h3 className="text-xl font-bold text-foreground mb-2">
                  {step.title}
                </h3>
                <p className="text-muted-foreground">
                  {step.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
