import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Trophy, Users, Target, TrendingUp, Medal } from "lucide-react";

const leaderboardData = [
  { rank: 1, name: "Alex Thompson", score: 2840, avatar: "A" },
  { rank: 2, name: "Sarah Chen", score: 2720, avatar: "S" },
  { rank: 3, name: "Mike Johnson", score: 2650, avatar: "M" },
  { rank: 4, name: "Emma Wilson", score: 2480, avatar: "E" },
  { rank: 5, name: "James Brown", score: 2320, avatar: "J" },
  { rank: 6, name: "Lisa Garcia", score: 2180, avatar: "L" },
  { rank: 7, name: "David Lee", score: 2050, avatar: "D" },
  { rank: 8, name: "Amy Taylor", score: 1920, avatar: "A" },
];

const questionStats = [
  { question: "Q1: Capital of France", correct: 92 },
  { question: "Q2: Red Planet", correct: 88 },
  { question: "Q3: Largest mammal", correct: 76 },
  { question: "Q4: Speed of light", correct: 54 },
  { question: "Q5: H2O compound", correct: 96 },
  { question: "Q6: Shakespeare play", correct: 68 },
];

const rankColors = {
  1: "from-yellow-400 to-yellow-600",
  2: "from-gray-300 to-gray-500",
  3: "from-amber-500 to-amber-700",
};

export default function LeaderboardAnalytics() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar isLoggedIn userRole="educator" />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">Leaderboard & Analytics</h1>
            <p className="text-muted-foreground mt-2">
              Results for "World History 101" - December 1, 2024
            </p>
          </div>

          {/* Summary Stats */}
          <div className="grid gap-4 sm:grid-cols-3 mb-8">
            <Card variant="stat" className="animate-slide-up">
              <CardContent className="pt-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Average Score</p>
                    <p className="text-3xl font-bold text-foreground mt-1">76%</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Target className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card variant="stat" className="animate-slide-up" style={{ animationDelay: "100ms" }}>
              <CardContent className="pt-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Participants</p>
                    <p className="text-3xl font-bold text-foreground mt-1">47</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card variant="stat" className="animate-slide-up" style={{ animationDelay: "200ms" }}>
              <CardContent className="pt-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Completion Rate</p>
                    <p className="text-3xl font-bold text-foreground mt-1">94%</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <TrendingUp className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            {/* Leaderboard */}
            <div className="lg:col-span-3">
              <Card variant="elevated">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-accent" />
                    Leaderboard
                  </CardTitle>
                  <CardDescription>Top performers from this session</CardDescription>
                </CardHeader>
                <CardContent>
                  {/* Top 3 */}
                  <div className="flex justify-center items-end gap-4 mb-8">
                    {/* 2nd Place */}
                    <div className="text-center animate-slide-up" style={{ animationDelay: "100ms" }}>
                      <div className={`w-16 h-16 mx-auto rounded-full bg-gradient-to-br ${rankColors[2]} flex items-center justify-center text-2xl font-bold text-foreground mb-2`}>
                        {leaderboardData[1].avatar}
                      </div>
                      <Medal className="h-6 w-6 mx-auto text-gray-400 mb-1" />
                      <p className="font-semibold text-foreground text-sm">{leaderboardData[1].name.split(" ")[0]}</p>
                      <p className="text-primary font-bold">{leaderboardData[1].score}</p>
                    </div>

                    {/* 1st Place */}
                    <div className="text-center animate-slide-up">
                      <div className={`w-20 h-20 mx-auto rounded-full bg-gradient-to-br ${rankColors[1]} flex items-center justify-center text-3xl font-bold text-foreground mb-2 ring-4 ring-yellow-400/30`}>
                        {leaderboardData[0].avatar}
                      </div>
                      <Medal className="h-8 w-8 mx-auto text-yellow-500 mb-1" />
                      <p className="font-semibold text-foreground">{leaderboardData[0].name.split(" ")[0]}</p>
                      <p className="text-primary font-bold text-lg">{leaderboardData[0].score}</p>
                    </div>

                    {/* 3rd Place */}
                    <div className="text-center animate-slide-up" style={{ animationDelay: "200ms" }}>
                      <div className={`w-16 h-16 mx-auto rounded-full bg-gradient-to-br ${rankColors[3]} flex items-center justify-center text-2xl font-bold text-foreground mb-2`}>
                        {leaderboardData[2].avatar}
                      </div>
                      <Medal className="h-6 w-6 mx-auto text-amber-600 mb-1" />
                      <p className="font-semibold text-foreground text-sm">{leaderboardData[2].name.split(" ")[0]}</p>
                      <p className="text-primary font-bold">{leaderboardData[2].score}</p>
                    </div>
                  </div>

                  {/* Rest of leaderboard */}
                  <div className="space-y-2">
                    {leaderboardData.slice(3).map((player, index) => (
                      <div
                        key={player.rank}
                        className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors animate-slide-in"
                        style={{ animationDelay: `${(index + 3) * 50}ms` }}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 flex items-center justify-center rounded-full bg-muted text-muted-foreground font-bold text-sm">
                            {player.rank}
                          </span>
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                            {player.avatar}
                          </div>
                          <span className="font-medium text-foreground">{player.name}</span>
                        </div>
                        <span className="font-bold text-primary">{player.score}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Question Analytics */}
            <div className="lg:col-span-2">
              <Card variant="elevated">
                <CardHeader>
                  <CardTitle>Question Performance</CardTitle>
                  <CardDescription>Correct answer percentage per question</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {questionStats.map((q, index) => (
                      <div
                        key={q.question}
                        className="animate-slide-in"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-muted-foreground truncate flex-1 mr-2">
                            {q.question}
                          </span>
                          <Badge
                            className={
                              q.correct >= 80
                                ? "bg-success/10 text-success"
                                : q.correct >= 60
                                ? "bg-warning/10 text-warning"
                                : "bg-destructive/10 text-destructive"
                            }
                          >
                            {q.correct}%
                          </Badge>
                        </div>
                        <Progress
                          value={q.correct}
                          className={`h-2 ${
                            q.correct >= 80
                              ? "[&>div]:bg-success"
                              : q.correct >= 60
                              ? "[&>div]:bg-warning"
                              : "[&>div]:bg-destructive"
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
